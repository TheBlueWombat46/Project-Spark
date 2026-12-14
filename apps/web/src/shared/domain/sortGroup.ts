import type { CardIdentity, GroupKey, SortKey } from '../data/contracts';
import { identityLabel } from './colors';

export interface Sortable { card: CardIdentity; relevance?: number }

/** Stable sort with ID tie-break (F11). Relevance sorts high → low. */
export function sortItems<T extends Sortable>(items: readonly T[], key: SortKey): T[] {
  return [...items].sort((a, b) => {
    let d =
      key === 'name' ? a.card.name.localeCompare(b.card.name)
      : key === 'manaValue' ? a.card.manaValue - b.card.manaValue
      : (b.relevance ?? 0) - (a.relevance ?? 0);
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
