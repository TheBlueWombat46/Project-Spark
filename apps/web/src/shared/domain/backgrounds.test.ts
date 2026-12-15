import { describe, expect, it } from 'vitest';
import type { CardIdentity, Color } from '../data/contracts';
import { canChooseBackground, groupBackgrounds } from './backgrounds';
import { maskFromColors } from './colors';

const card = (name: string, colors: string, extra: Partial<CardIdentity> = {}): CardIdentity => ({
  id: name, name, faces: [], layout: 'normal', identityMask: maskFromColors([...colors] as Color[]), manaValue: 0,
  types: [], subtypes: [], keywords: [], legalities: { commander: 'legal' }, commanderEligible: false, gameChanger: false,
  printingIds: [], ...extra,
});

describe('Backgrounds for a "Choose a Background" commander (D-M4a-03)', () => {
  const wilson = card('Wilson', 'G', { commanderEligible: true, pairings: ['choose_background'] });
  const bgs = [card('Zeta Green', 'G'), card('Alpha Blue', 'U'), card('Beta Red', 'R'), card('Gamma Azorius', 'WU'), card('Aardvark Green', 'G')];

  it('groups by colors added, "adds no colors" first, then fewer before more, WUBRG order, names A–Z', () => {
    const g = groupBackgrounds(wilson, bgs);
    expect(g.map((x) => x.label)).toEqual([
      'Adds no colors (stays green)', 'Adds blue', 'Adds red', 'Adds white, blue',
    ]);
    expect(g[0]!.items.map((c) => c.name)).toEqual(['Aardvark Green', 'Zeta Green']);
  });

  it('only "Choose a Background" commanders can take one', () => {
    expect(canChooseBackground(wilson)).toBe(true);
    expect(canChooseBackground(card('Tymna', 'WB', { pairings: ['partner'] }))).toBe(false);
  });
});
