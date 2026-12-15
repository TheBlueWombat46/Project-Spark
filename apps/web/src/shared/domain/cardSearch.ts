import type { CardFilters, CardIdentity, ColorSelection, Printing } from '../data/contracts';
import { checkSelection, emptySelection, isAllNeutral, maskFromColors, matchesIdentity } from './colors';

/** Basic + advanced card search (F06). Pure and deterministic. */

export function emptyFilters(): CardFilters {
  return {
    name: '', cardColors: emptySelection(), identity: emptySelection(), typeLine: '', oracleText: '', keywords: [],
    mvMin: '', mvMax: '', powMin: '', powMax: '', touMin: '', touMax: '',
    commanderLegal: 'any', gameChanger: 'any', rarity: 'any', set: '', finish: 'any', ownership: 'any',
  };
}

export const FILTER_CATEGORIES = {
  identity: ['name', 'cardColors', 'identity', 'typeLine'],
  abilities: ['oracleText', 'keywords'],
  characteristics: ['mvMin', 'mvMax', 'powMin', 'powMax', 'touMin', 'touMax'],
  legality: ['commanderLegal', 'gameChanger'],
  printing: ['rarity', 'set', 'finish'],
  ownership: ['ownership'],
} as const satisfies Record<string, readonly (keyof CardFilters)[]>;
export type FilterCategory = keyof typeof FILTER_CATEGORIES;

function isActive(f: CardFilters, k: keyof CardFilters): boolean {
  const v = f[k];
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === 'object') return !isAllNeutral(v as ColorSelection);
  return v !== '' && v !== 'any';
}

export function activeCount(f: CardFilters, cat: FilterCategory): number {
  return FILTER_CATEGORIES[cat].filter((k) => isActive(f, k)).length;
}

export function totalActive(f: CardFilters): number {
  return (Object.keys(FILTER_CATEGORIES) as FilterCategory[]).reduce((n, c) => n + activeCount(f, c), 0);
}

export const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

/** Per-card normalized text, computed once (the real catalog has ~34,000 cards). */
interface Haystack { names: string[]; types: string[]; text: string; colorMask: number; power: number | null; toughness: number | null }
const haystacks = new WeakMap<CardIdentity, Haystack>();
export function haystack(c: CardIdentity): Haystack {
  let h = haystacks.get(c);
  if (!h) {
    h = {
      names: [norm(c.name), ...c.faces.map((f) => norm(f.name))],
      types: c.faces.map((f) => norm(f.typeLine)),
      text: norm(c.faces.map((f) => `${f.typeLine}\n${f.oracleText}`).join('\n')),
      colorMask: maskFromColors(c.faces.flatMap((x) => x.colors)),
      power: num(c.faces[0]?.power ?? ''),
      toughness: num(c.faces[0]?.toughness ?? ''),
    };
    haystacks.set(c, h);
  }
  return h;
}

function num(s: string): number | null {
  if (s.trim() === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Problems that block a search (e.g. required colorless + a required color). */
export function filterConflicts(f: CardFilters): string[] {
  return [
    ...checkSelection(f.cardColors).conflicts.map((m) => `Card color: ${m}`),
    ...checkSelection(f.identity).conflicts.map((m) => `Color identity: ${m}`),
  ];
}

export interface OwnershipLookup { (cardId: string): 'owned' | 'not_owned' | 'unknown' }

export function filterCards(
  cards: CardIdentity[],
  printings: Printing[],
  f: CardFilters,
  ownership: OwnershipLookup,
): CardIdentity[] {
  const nameQ = norm(f.name.trim());
  const typeQ = norm(f.typeLine.trim());
  const textQ = norm(f.oracleText.trim());
  const mvMin = num(f.mvMin), mvMax = num(f.mvMax), pMin = num(f.powMin), pMax = num(f.powMax);
  const tMin = num(f.touMin), tMax = num(f.touMax);
  if (filterConflicts(f).length) return [];
  // Sample data has no per-card summaries, so its printings are read directly.
  const needs = f.rarity !== 'any' || f.set !== '' || f.finish !== 'any';
  const byCard = needs && cards.some((c) => !c.rarities) ? new Map<string, Set<string>>() : null;
  if (byCard) {
    for (const p of printings) {
      const s = byCard.get(p.cardId) ?? byCard.set(p.cardId, new Set()).get(p.cardId)!;
      s.add(`r:${p.rarity}`); s.add(`s:${p.setCode}`);
      for (const fin of p.finishes) s.add(`f:${fin}`);
    }
  }
  const setCode = f.set.trim().toUpperCase();

  return cards.filter((c) => {
    const h = haystack(c);
    if (nameQ && !h.names.some((n) => n.includes(nameQ))) return false;
    if (!matchesIdentity(h.colorMask, f.cardColors)) return false;
    if (!matchesIdentity(c.identityMask, f.identity)) return false;
    if (typeQ && !h.types.some((t) => t.includes(typeQ))) return false;
    if (textQ && !h.text.includes(textQ)) return false;
    if (f.keywords.some((k) => !c.keywords.includes(k))) return false;
    if (mvMin !== null && c.manaValue < mvMin) return false;
    if (mvMax !== null && c.manaValue > mvMax) return false;
    if (pMin !== null || pMax !== null) {
      const p = h.power;
      if (p === null) return false;
      if (pMin !== null && p < pMin) return false;
      if (pMax !== null && p > pMax) return false;
    }
    if (tMin !== null || tMax !== null) {
      const t = h.toughness;
      if (t === null) return false;
      if (tMin !== null && t < tMin) return false;
      if (tMax !== null && t > tMax) return false;
    }
    // Unknown Game Changer status matches neither "yes" nor "no" (unknown ≠ no).
    if (f.gameChanger !== 'any' && c.gameChanger !== (f.gameChanger === 'yes')) return false;
    if (f.commanderLegal !== 'any' && c.legalities.commander !== f.commanderLegal) return false;
    if (f.rarity !== 'any' && !(c.rarities ? c.rarities.includes(f.rarity) : byCard?.get(c.id)?.has(`r:${f.rarity}`))) return false;
    if (setCode && !(c.sets ? c.sets.includes(setCode) : byCard?.get(c.id)?.has(`s:${setCode}`))) return false;
    if (f.finish !== 'any' && !(c.finishes ? c.finishes.includes(f.finish) : byCard?.get(c.id)?.has(`f:${f.finish}`))) return false;
    if (f.ownership !== 'any') {
      const o = ownership(c.id);
      if (o === 'unknown') return false;
      if (o !== f.ownership) return false;
    }
    return true;
  });
}

/** Autocomplete: prefix matches first, then word-start, then substring. */
export function autocomplete(cards: CardIdentity[], q: string, limit = 6): CardIdentity[] {
  const n = norm(q.trim());
  if (n.length < 2) return [];
  const score = (s: string) => {
    if (s.startsWith(n)) return 0;
    if (s.split(/[\s,'-]+/).some((w) => w.startsWith(n))) return 1;
    if (s.includes(n)) return 2;
    return -1;
  };
  const hits: { c: CardIdentity; s: number }[] = [];
  for (const c of cards) {
    let best = 9;
    for (const name of haystack(c).names) {
      const x = score(name);
      if (x >= 0 && x < best) best = x;
    }
    if (best < 9) hits.push({ c, s: best });
  }
  return hits
    .sort((a, b) => a.s - b.s || a.c.name.localeCompare(b.c.name))
    .slice(0, limit)
    .map((x) => x.c);
}
