import vectors from '../../../../../contracts/test-vectors/colors.json';
import type { Color } from '../data/contracts';
import {
  checkSelection, cycle, decodeSelection, emptySelection, encodeSelection,
  matchesIdentity, optionalBoost, summarize, maskFromColors,
} from './colors';

const mask = (s: string) => maskFromColors(s.split('').filter(Boolean) as Color[]);

describe('color cycle (T21)', () => {
  it('goes neutral → required → optional → neutral', () => {
    let s = emptySelection();
    s = cycle(s, 'W'); expect(s.W).toBe('required');
    s = cycle(s, 'W'); expect(s.W).toBe('optional');
    s = cycle(s, 'W'); expect(s.W).toBe('neutral');
  });
});

describe('shared color vectors (T22–T24)', () => {
  for (const c of vectors.cases) {
    it(c.name, () => {
      const sel = decodeSelection(c.selection);
      const check = checkSelection(sel);
      expect(check.valid).toBe(c.valid);
      if (!c.valid) return;
      if ('notices' in c) expect(check.notices).toHaveLength(c.notices as number);
      const got = vectors.identities.filter((id) => matchesIdentity(mask(id), sel));
      expect(got).toEqual(c.matches);
    });
  }
});

describe('summary and encoding (T25)', () => {
  it('labels the all-neutral case "Any colors"', () => {
    expect(summarize(emptySelection())).toBe('Any colors');
  });
  it('states allowed colors', () => {
    expect(summarize(decodeSelection('W!B?'))).toBe('Within W B: must include W; may include B');
  });
  it('round-trips URL encoding', () => {
    const s = decodeSelection('W!B?C?');
    expect(decodeSelection(encodeSelection(s))).toEqual(s);
  });
  it('boosts optional colors present in identity', () => {
    expect(optionalBoost(mask('WB'), decodeSelection('W!B?'))).toBe(1);
    expect(optionalBoost(mask('W'), decodeSelection('W!B?'))).toBe(0);
  });
});
