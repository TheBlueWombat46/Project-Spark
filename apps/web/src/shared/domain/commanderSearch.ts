import {
  PLAYSTYLE_LABELS,
  type CardIdentity, type CommanderCriteria, type CommanderProfile, type CommanderResultItem,
  type CommanderSearchResult, type Level, type PreferenceKey, type PreferenceLevel, type PlaystyleTag,
  type ProfileStrategy, type RandomResult, UNAVAILABLE_PREFERENCES,
} from '../data/contracts';
import { checkSelection, emptySelection, matchesIdentity, optionalBoost, isAllNeutral } from './colors';
import { pickUniform } from './sampler';

/**
 * Deterministic commander search — Explorer spec v0.2 F07–F10 with D-21, D-22, D-23, D-30.
 * Primary playstyle filters (D-22). Commanders with no profile go to a separate
 * "Not yet evaluated" group instead of disappearing (unknown ≠ 0).
 * Primary "Other" applies no playstyle match (D-23).
 *
 * M7 (framework v0.3, D-M7-03/04): a playstyle matches a strategy tagged with it. A curated profile without
 * that tag doesn't match; a computed profile without it goes to "Not yet evaluated", because suggestions
 * only cover the audited patterns. Preferences: removal resilience (at least the level) and commander
 * dependence for the primary playstyle (exactly the level). Consistency, complexity and explosive have no
 * source yet and are never matched.
 */

export interface Candidate { card: CardIdentity; profile: CommanderProfile | null }

const RANK: Record<Level, number> = { Low: 1, Medium: 2, High: 3 };
const PREF_RANK: Record<Exclude<PreferenceLevel, 'any'>, number> = { low: 1, medium: 2, high: 3 };

export function defaultCriteria(): CommanderCriteria {
  return {
    colors: emptySelection(),
    primary: null,
    secondary: null,
    otherText: '',
    preferences: {
      consistency: { level: 'any', strictness: 'soft' },
      resilience: { level: 'any', strictness: 'soft' },
      dependence: { level: 'any', strictness: 'soft' },
      complexity: { level: 'any', strictness: 'soft' },
      explosive: { level: 'any', strictness: 'soft' },
    },
  };
}

/** The strategy that carries a playstyle: curated before suggested. */
export function strategyFor(p: CommanderProfile | null, tag: PlaystyleTag): ProfileStrategy | undefined {
  const all = p?.strategies.filter((x) => x.tag === tag) ?? [];
  return all.find((x) => x.source === 'curated') ?? all[0];
}

/** The level a preference reads, or null when unknown. */
function preferenceValue(p: CommanderProfile | null, key: PreferenceKey, primary: PlaystyleTag | null): Level | null {
  if (!p) return null;
  if (key === 'resilience') return p.resilience.level;
  if (key === 'dependence') return primary ? strategyFor(p, primary)?.dependence?.level ?? null : null;
  return null;
}

/** Resilience: at least the chosen level. Dependence: exactly it (neither end is better). */
function meetsLevel(key: PreferenceKey, level: Exclude<PreferenceLevel, 'any'>, v: Level): boolean {
  return key === 'dependence' ? RANK[v] === PREF_RANK[level] : RANK[v] >= PREF_RANK[level];
}

export function searchCommanders(all: Candidate[], c: CommanderCriteria): CommanderSearchResult {
  const notices: string[] = [];
  const check = checkSelection(c.colors);
  if (!check.valid) return { matches: [], notEvaluated: [], unknownForPreferences: 0, notices: check.conflicts };
  notices.push(...check.notices);

  const primaryTag: PlaystyleTag | null = c.primary && c.primary !== 'other' ? c.primary : null;
  if (c.primary === 'other') {
    notices.push('“Other” playstyle is saved but not used for matching yet.');
  }

  const matches: CommanderResultItem[] = [];
  const notEvaluated: CommanderResultItem[] = [];
  let unknownForPreferences = 0;

  for (const cand of all) {
    if (!cand.card.commanderEligible) continue;
    if (!matchesIdentity(cand.card.identityMask, c.colors)) continue;

    let relevance = optionalBoost(cand.card.identityMask, c.colors) * 10;

    if (primaryTag) {
      const s = strategyFor(cand.profile, primaryTag);
      if (!s) {
        if (!cand.profile || cand.profile.tier === 'computed') notEvaluated.push({ ...cand, relevance: 0 });
        continue;
      }
      relevance += s.source === 'curated' ? 10 : 6;
    }
    if (c.secondary) {
      const s = strategyFor(cand.profile, c.secondary);
      if (s) relevance += s.source === 'curated' ? 4 : 2;
    }

    let excludedByHard = false;
    let unknownHard = false;
    for (const key of Object.keys(c.preferences) as PreferenceKey[]) {
      const pref = c.preferences[key];
      if (pref.level === 'any' || UNAVAILABLE_PREFERENCES.includes(key)) continue;
      const v = preferenceValue(cand.profile, key, primaryTag);
      if (v === null) {
        if (pref.strictness === 'hard') unknownHard = true;
        continue;
      }
      const ok = meetsLevel(key, pref.level, v);
      if (pref.strictness === 'hard' && !ok) excludedByHard = true;
      if (pref.strictness === 'soft' && ok) relevance += 3;
    }
    if (excludedByHard) continue;
    if (unknownHard) { unknownForPreferences++; continue; }

    matches.push({ ...cand, relevance });
  }
  const ignored = UNAVAILABLE_PREFERENCES.filter((k) => c.preferences[k]?.level !== 'any' && c.preferences[k] !== undefined);
  if (ignored.length) notices.push(`${ignored.map((k) => k[0]!.toUpperCase() + k.slice(1)).join(', ')} isn’t available yet, so it isn’t used.`);
  if (unknownForPreferences > 0) {
    notices.push(`${unknownForPreferences} commander(s) hidden because a required preference is unknown for them.`);
  }
  return { matches, notEvaluated, unknownForPreferences, notices };
}

export function countCommanders(all: Candidate[], c: CommanderCriteria): number {
  const r = searchCommanders(all, c);
  return r.matches.length + r.notEvaluated.length;
}

export interface Relaxation { label: string; criteria: CommanderCriteria; count: number }

/** Suggestions shown when a search returns nothing (F09). */
export function suggestRelaxations(all: Candidate[], c: CommanderCriteria): Relaxation[] {
  const options: { label: string; criteria: CommanderCriteria }[] = [];
  for (const t of ['W', 'U', 'B', 'R', 'G', 'C'] as const) {
    if (c.colors[t] === 'required') {
      options.push({ label: `Make ${t} optional`, criteria: { ...c, colors: { ...c.colors, [t]: 'optional' } } });
    }
  }
  if (c.primary) {
    options.push({ label: `Remove primary playstyle (${PLAYSTYLE_LABELS[c.primary]})`, criteria: { ...c, primary: null, secondary: null } });
  }
  for (const key of Object.keys(c.preferences) as PreferenceKey[]) {
    const p = c.preferences[key];
    if (p.level !== 'any' && p.strictness === 'hard' && !UNAVAILABLE_PREFERENCES.includes(key)) {
      options.push({
        label: `Make ${key} a preference instead of a requirement`,
        criteria: { ...c, preferences: { ...c.preferences, [key]: { ...p, strictness: 'soft' } } },
      });
    }
  }
  if (!isAllNeutral(c.colors)) {
    options.push({ label: 'Clear all colors (Any colors)', criteria: { ...c, colors: emptySelection() } });
  }
  return options
    .map((o) => ({ ...o, count: countCommanders(all, o.criteria) }))
    .filter((o) => o.count > 0)
    .sort((a, b) => b.count - a.count);
}

/**
 * Chaos selection (F10, D-06 default): uniform over eligible single commanders that satisfy
 * the hard constraints — color rules and primary playstyle. Secondary is ignored.
 * Never uses a language model; seeded for reproducible tests.
 */
export function randomCommander(all: Candidate[], c: CommanderCriteria, seed: number): RandomResult {
  const check = checkSelection(c.colors);
  if (!check.valid) return { kind: 'empty', reason: check.conflicts.join(' ') };
  const relaxed: CommanderCriteria = {
    ...c,
    secondary: null,
    preferences: defaultCriteria().preferences,
  };
  const r = searchCommanders(all, relaxed);
  const pool = r.matches.map((m) => m.card.id).sort();
  if (pool.length === 0) {
    return { kind: 'empty', reason: 'No eligible commanders match your colors and primary playstyle. Try making a required color optional or removing the playstyle.' };
  }
  const cardId = pickUniform(pool, seed);
  const prof = all.find((a) => a.card.id === cardId)?.profile ?? null;
  const tagged = prof?.strategies.filter((x) => x.tag) ?? [];
  const suggested = (tagged.find((x) => x.source === 'curated') ?? tagged[0])?.tag ?? null;
  return { kind: 'ok', cardId, poolSize: pool.length, suggestedPlaystyle: suggested };
}
