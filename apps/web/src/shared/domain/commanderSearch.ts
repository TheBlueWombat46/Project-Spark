import {
  PLAYSTYLE_LABELS,
  type CardIdentity, type CommanderCriteria, type CommanderProfile, type CommanderResultItem,
  type CommanderSearchResult, type PreferenceKey, type PreferenceLevel, type PlaystyleTag,
  type RandomResult,
} from '../data/contracts';
import { checkSelection, emptySelection, matchesIdentity, optionalBoost, isAllNeutral } from './colors';
import { pickUniform } from './sampler';

/**
 * Deterministic commander search — Explorer spec v0.2 F07–F10 with D-21, D-22, D-23, D-30.
 * Primary playstyle filters (D-22). Commanders with no profile go to a separate
 * "Not yet evaluated" group instead of disappearing (unknown ≠ 0).
 * Primary "Other" applies no playstyle match (D-23).
 */

export interface Candidate { card: CardIdentity; profile: CommanderProfile | null }

const LEVEL_MIN: Record<Exclude<PreferenceLevel, 'any'>, number> = { low: 1, medium: 3, high: 4 };
const PREF_METRIC: Record<PreferenceKey, string> = {
  consistency: 'consistency', resilience: 'resilience', complexity: 'complexity', explosive: 'explosive',
};

export function defaultCriteria(): CommanderCriteria {
  return {
    colors: emptySelection(),
    primary: null,
    secondary: null,
    otherText: '',
    preferences: {
      consistency: { level: 'any', strictness: 'soft' },
      resilience: { level: 'any', strictness: 'soft' },
      complexity: { level: 'any', strictness: 'soft' },
      explosive: { level: 'any', strictness: 'soft' },
    },
  };
}

function metricValue(p: CommanderProfile | null, key: string): number | null {
  return p?.metrics.find((m) => m.key === key)?.value ?? null;
}

/** Does a value satisfy a preference level? Complexity "low" means at most 2. */
function meetsLevel(key: PreferenceKey, level: Exclude<PreferenceLevel, 'any'>, v: number): boolean {
  if (key === 'complexity') {
    if (level === 'low') return v <= 2;
    if (level === 'medium') return v === 3;
    return v >= 4;
  }
  return v >= LEVEL_MIN[level];
}

function hasTag(p: CommanderProfile, tag: PlaystyleTag) {
  return p.playstyles.find((s) => s.tag === tag);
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
      if (!cand.profile) {
        notEvaluated.push({ ...cand, relevance: 0 });
        continue;
      }
      const s = hasTag(cand.profile, primaryTag);
      if (!s) continue;
      relevance += s.strength * 5;
    }
    if (c.secondary && cand.profile) {
      const s = hasTag(cand.profile, c.secondary);
      if (s) relevance += s.strength * 2;
    }

    let excludedByHard = false;
    let unknownHard = false;
    for (const key of Object.keys(c.preferences) as PreferenceKey[]) {
      const pref = c.preferences[key];
      if (pref.level === 'any') continue;
      const v = metricValue(cand.profile, PREF_METRIC[key]);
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
    if (p.level !== 'any' && p.strictness === 'hard') {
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
  const suggested = prof ? [...prof.playstyles].sort((a, b) => b.strength - a.strength)[0]?.tag ?? null : null;
  return { kind: 'ok', cardId, poolSize: pool.length, suggestedPlaystyle: suggested };
}
