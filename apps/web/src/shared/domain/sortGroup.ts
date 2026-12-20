import type { CardIdentity, CommanderProfile, GroupKey, Level, PlaystyleTag, SortKey } from '../data/contracts';
import { identityLabel } from './colors';

export interface Sortable { card: CardIdentity; relevance?: number; profile?: CommanderProfile | null }

const RANK: Record<Level, number> = { Low: 1, Medium: 2, High: 3 };

/** Commander dependence for sorting: the primary playstyle's strategy, else the lowest rated one. */
export function dependenceOf(p: CommanderProfile | null | undefined, primary: PlaystyleTag | null): Level | null {
  const rated = (p?.strategies ?? []).filter((s) => s.dependence && (!primary || s.tag === primary));
  if (!rated.length) return null;
  return rated.map((s) => s.dependence!.level).sort((x, y) => RANK[x] - RANK[y])[0]!;
}

/**
 * Stable sort with ID tie-break (F11). Relevance sorts high → low. Removal resilience sorts High first;
 * commander dependence Low first. Unknown values always go last (unknown isn't zero).
 */
export function sortItems<T extends Sortable>(items: readonly T[], key: SortKey, primary: PlaystyleTag | null = null): T[] {
  const spec = (it: T): number | null =>
    key === 'resilience' ? (it.profile?.resilience.level ? -RANK[it.profile.resilience.level] : null)
    : key === 'dependence' ? (() => { const l = dependenceOf(it.profile, primary); return l ? RANK[l] : null; })()
    : 0;
  return [...items].sort((a, b) => {
    let d: number;
    if (key === 'resilience' || key === 'dependence') {
      const x = spec(a), y = spec(b);
      d = x === null || y === null ? (x === null ? 1 : 0) - (y === null ? 1 : 0) : x - y;
      if (d === 0) d = (b.relevance ?? 0) - (a.relevance ?? 0);
    } else {
      d = key === 'name' ? a.card.name.localeCompare(b.card.name)
        : key === 'manaValue' ? a.card.manaValue - b.card.manaValue
        : (b.relevance ?? 0) - (a.relevance ?? 0);
    }
    if (d === 0 && key !== 'name') d = a.card.name.localeCompare(b.card.name);
    return d !== 0 ? d : a.card.id.localeCompare(b.card.id);
  });
}

const TYPE_ORDER = ['Creature', 'Planeswalker', 'Instant', 'Sorcery', 'Artifact', 'Enchantment', 'Land'];

export function primaryType(card: CardIdentity): string {
  return TYPE_ORDER.find((t) => card.types.includes(t)) ?? card.types[0] ?? 'Other';
}

export function groupItems<T extends Sortable>(items: readonly T[], key: GroupKey): { label: string; items: T[] }[] {
  if (key === 'none') return [{ label: '', items: [...items] }];
  const label = (it: T): string => {
    if (key === 'type') return primaryType(it.card);
    if (key === 'color') return identityLabel(it.card.identityMask);
    return `Mana value ${it.card.manaValue}`;
  };
  const order: string[] = [];
  const map = new Map<string, T[]>();
  for (const it of items) {
    const l = label(it);
    if (!map.has(l)) { map.set(l, []); order.push(l); }
    map.get(l)!.push(it);
  }
  const sorted = key === 'manaValue'
    ? order.sort((a, b) => Number(a.split(' ').pop()) - Number(b.split(' ').pop()))
    : key === 'type' ? order.sort((a, b) => TYPE_ORDER.indexOf(a) - TYPE_ORDER.indexOf(b))
    : order.sort();
  return sorted.map((l) => ({ label: l, items: map.get(l)! }));
}
