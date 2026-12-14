import {
  COLOR_BITS, COLOR_NAMES, COLORS, COLOR_TOKENS,
  type Color, type ColorSelection, type ColorState, type ColorToken,
} from '../data/contracts';

/**
 * Commander color logic — Explorer spec v0.2 F07 with owner decisions D-21 and D-30:
 * - Each control cycles neutral → required → optional → neutral.
 * - Neutral means excluded. Required colors must all be present; optional colors are allowed.
 * - All six neutral means "Any colors" (no color filter).
 * - Required colorless + any required color is invalid and blocks the search.
 */

export const CYCLE: Record<ColorState, ColorState> = {
  neutral: 'required', required: 'optional', optional: 'neutral',
};

export function emptySelection(): ColorSelection {
  return { W: 'neutral', U: 'neutral', B: 'neutral', R: 'neutral', G: 'neutral', C: 'neutral' };
}

export function cycle(sel: ColorSelection, token: ColorToken): ColorSelection {
  return { ...sel, [token]: CYCLE[sel[token]] };
}

function maskOf(sel: ColorSelection, state: ColorState): number {
  return COLORS.reduce((m, c) => (sel[c] === state ? m | COLOR_BITS[c] : m), 0);
}

export function isAllNeutral(sel: ColorSelection): boolean {
  return COLOR_TOKENS.every((t) => sel[t] === 'neutral');
}

export interface SelectionCheck {
  valid: boolean;
  conflicts: string[];
  notices: string[];
}

export function checkSelection(sel: ColorSelection): SelectionCheck {
  const req = maskOf(sel, 'required');
  const opt = maskOf(sel, 'optional');
  const conflicts: string[] = [];
  const notices: string[] = [];
  if (sel.C === 'required' && req !== 0) {
    conflicts.push('Colorless can’t be required together with a required color. Change one of them to search.');
  }
  if (sel.C === 'required' && opt !== 0) {
    notices.push('Optional colors have no effect while colorless is required.');
  }
  if (sel.C === 'optional' && req !== 0) {
    notices.push('Optional colorless has no effect while a color is required.');
  }
  return { valid: conflicts.length === 0, conflicts, notices };
}

/** Hard filter. Assumes the selection is valid. */
export function matchesIdentity(identity: number, sel: ColorSelection): boolean {
  if (isAllNeutral(sel)) return true;
  if (sel.C === 'required') return identity === 0;
  const req = maskOf(sel, 'required');
  const allowed = req | maskOf(sel, 'optional');
  if (identity === 0) return sel.C === 'optional' && req === 0;
  return (identity & req) === req && (identity & ~allowed) === 0;
}

/** Provisional ranking boost for optional colors (D-02: weight to be usability-tested). */
export function optionalBoost(identity: number, sel: ColorSelection): number {
  const opt = maskOf(sel, 'optional');
  let n = 0;
  for (let b = opt & identity; b; b &= b - 1) n++;
  if (sel.C === 'optional' && identity === 0) n++;
  return n;
}

/** Live plain-language summary shown under the selector. */
export function summarize(sel: ColorSelection): string {
  if (isAllNeutral(sel)) return 'Any colors';
  if (sel.C === 'required') return 'Colorless only';
  const req = COLORS.filter((c) => sel[c] === 'required');
  const opt = COLORS.filter((c) => sel[c] === 'optional');
  const parts: string[] = [];
  if (req.length) parts.push(`must include ${req.join(' ')}`);
  if (opt.length) parts.push(`may include ${opt.join(' ')}`);
  if (sel.C === 'optional' && req.length === 0) parts.push('colorless allowed');
  return `Within ${[...req, ...opt].join(' ') || 'colorless'}: ${parts.join('; ')}`;
}

export function identityToColors(mask: number): Color[] {
  return COLORS.filter((c) => (mask & COLOR_BITS[c]) !== 0);
}

export function identityLabel(mask: number): string {
  const cs = identityToColors(mask);
  return cs.length === 0 ? 'Colorless' : cs.map((c) => COLOR_NAMES[c]).join(', ');
}

export function maskFromColors(cs: readonly Color[]): number {
  return cs.reduce((m, c) => m | COLOR_BITS[c], 0);
}

/** URL serialization: "W=r,B=o" style, compact and stable. */
export function encodeSelection(sel: ColorSelection): string {
  return COLOR_TOKENS.filter((t) => sel[t] !== 'neutral')
    .map((t) => `${t}${sel[t] === 'required' ? '!' : '?'}`)
    .join('');
}

export function decodeSelection(s: string | null): ColorSelection {
  const sel = emptySelection();
  if (!s) return sel;
  const re = /([WUBRGC])([!?])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    sel[m[1] as ColorToken] = m[2] === '!' ? 'required' : 'optional';
  }
  return sel;
}
