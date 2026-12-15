import type { CardIdentity } from '../data/contracts';
import { identityLabel, identityToColors } from './colors';

export interface BackgroundGroup {
  /** Colors the Background adds to the commander's identity (0 = none). */
  addedMask: number;
  label: string;
  items: CardIdentity[];
}

/**
 * Backgrounds for a "Choose a Background" commander (D-M4a-03): every Background can join, and the
 * deck's color identity becomes the pair's combined identity. Groups by the colors a Background adds,
 * "adds no colors" first, then fewer added colors before more, WUBRG order, names A–Z inside a group.
 */
export function groupByAddedColors(commander: CardIdentity, backgrounds: CardIdentity[]): BackgroundGroup[] {
  const groups = new Map<number, CardIdentity[]>();
  for (const b of backgrounds) {
    const added = b.identityMask & ~commander.identityMask;
    (groups.get(added) ?? groups.set(added, []).get(added)!).push(b);
  }
  const order = (m: number) => identityToColors(m).length * 100 + m;
  return [...groups.entries()]
    .sort(([a], [b]) => order(a) - order(b))
    .map(([addedMask, items]) => ({
      addedMask,
      label: addedMask === 0 ? `Adds no colors (stays ${identityLabel(commander.identityMask).toLowerCase()})` : `Adds ${identityLabel(addedMask).toLowerCase()}`,
      items: items.sort((x, y) => x.name.localeCompare(y.name)),
    }));
}

export const canChooseBackground = (c: CardIdentity) => (c.pairings ?? []).includes('choose_background');

/** Kept for the Background page. */
export const groupBackgrounds = groupByAddedColors;
