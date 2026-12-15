import type { CardIdentity, Finish, Printing } from '../data/contracts';
import { norm } from './cardSearch';

/**
 * Collection import (D-M4b-06): Moxfield and Archidekt CSV exports, plain CSV
 * (name, set, number, quantity, foil) and pasted lists ("2 Sol Ring (C21) 263 *F*").
 * Rows are matched to real printings; nothing is guessed silently: every row reports how it matched.
 */

export type ImportFormat = 'moxfield' | 'archidekt' | 'csv' | 'list';
export interface ImportRow { line: number; quantity: number; name: string; set: string | null; number: string | null; finish: Finish }
export interface ParseResult { format: ImportFormat; rows: ImportRow[]; problems: { line: number; text: string; reason: string }[] }

/* ---------- CSV ---------- */

/** RFC 4180-style CSV: quoted fields, doubled quotes, commas and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); out.push(row); row = []; field = '';
    } else field += ch;
  }
  if (field !== '' || row.length) { row.push(field); out.push(row); }
  return out.filter((r) => r.some((c) => c.trim() !== ''));
}

const HEADER: Record<'quantity' | 'name' | 'set' | 'number' | 'finish', string[]> = {
  quantity: ['count', 'quantity', 'qty', 'amount'],
  name: ['name', 'card name', 'card'],
  set: ['edition code', 'set code', 'edition', 'set'],
  number: ['collector number', 'collector_number', 'number', 'card number', 'cn'],
  finish: ['foil', 'finish', 'printing', 'foiling'],
};

function finishOf(v: string): Finish {
  const s = v.trim().toLowerCase();
  if (s.includes('etched')) return 'etched';
  if (['foil', 'yes', 'true', '1', 'y'].includes(s) || s.startsWith('foil')) return 'foil';
  return 'nonfoil';
}

function fromCsv(text: string): ParseResult {
  const grid = parseCsv(text);
  const problems: ParseResult['problems'] = [];
  const header = (grid[0] ?? []).map((h) => h.trim().toLowerCase());
  const col = (k: keyof typeof HEADER) => {
    for (const alias of HEADER[k]) { const i = header.indexOf(alias); if (i >= 0) return i; }
    return -1;
  };
  const iq = col('quantity'), iname = col('name'), iset = col('set'), inum = col('number'), ifin = col('finish');
  const format: ImportFormat = header.includes('tradelist count') ? 'moxfield'
    : header.includes('edition code') || header.includes('scryfall id') || header.includes('date added') ? 'archidekt' : 'csv';
  const rows: ImportRow[] = [];
  grid.slice(1).forEach((r, i) => {
    const line = i + 2;
    const name = (r[iname] ?? '').trim();
    const qtyText = iq >= 0 ? (r[iq] ?? '').trim() : '1';
    const quantity = Number.parseInt(qtyText || '1', 10);
    if (!name) { problems.push({ line, text: r.join(','), reason: 'No card name' }); return; }
    if (!Number.isFinite(quantity) || quantity <= 0) { problems.push({ line, text: r.join(','), reason: `Quantity “${qtyText}” isn’t a positive number` }); return; }
    const set = iset >= 0 ? (r[iset] ?? '').trim() : '';
    rows.push({
      line, quantity, name,
      // Archidekt's "Edition" column is a set's full name; only short codes are used as codes.
      set: set && /^[A-Za-z0-9]{2,6}$/.test(set) ? set.toUpperCase() : null,
      number: inum >= 0 ? ((r[inum] ?? '').trim() || null) : null,
      finish: ifin >= 0 ? finishOf(r[ifin] ?? '') : 'nonfoil',
    });
  });
  return { format, rows, problems };
}

/* ---------- Pasted lists ---------- */

const LIST_LINE = /^\s*(\d+)\s*x?\s+(.+?)(?:\s+\(([A-Za-z0-9]{2,6})\)(?:\s+([A-Za-z0-9★-]+))?)?(\s+\*(?:F|E)\*)?\s*$/;

function fromList(text: string): ParseResult {
  const rows: ImportRow[] = [];
  const problems: ParseResult['problems'] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const t = raw.trim();
    if (!t || /^(\/\/|#)/.test(t) || /^(deck|sideboard|commander|maybeboard)\s*:?$/i.test(t)) return;
    const m = LIST_LINE.exec(t);
    if (!m) { problems.push({ line: i + 1, text: t, reason: 'Expected “quantity name”, e.g. “2 Sol Ring”' }); return; }
    const mark = (m[5] ?? '').trim();
    rows.push({
      line: i + 1, quantity: Number(m[1]), name: m[2]!.trim(), set: m[3] ? m[3].toUpperCase() : null, number: m[4] ?? null,
      finish: mark === '*E*' ? 'etched' : mark === '*F*' ? 'foil' : 'nonfoil',
    });
  });
  return { format: 'list', rows, problems };
}

export function parseImport(text: string): ParseResult {
  const first = text.split(/\r?\n/).find((l) => l.trim()) ?? '';
  const looksCsv = first.includes(',') && HEADER.name.some((h) => first.toLowerCase().split(',').map((x) => x.replace(/"/g, '').trim()).includes(h));
  return looksCsv ? fromCsv(text) : fromList(text);
}

/* ---------- Matching ---------- */

export type MatchQuality = 'exact' | 'set' | 'name';
export interface MatchedRow { row: ImportRow; card: CardIdentity; printing: Printing; quality: MatchQuality; finishAdjusted: boolean }
export interface MatchResult { matched: MatchedRow[]; unmatched: { row: ImportRow; reason: string }[] }

/** Index for name lookups: full names, face names ("Fire // Ice", "Fire") and front faces of double-faced cards. */
export function nameIndex(cards: CardIdentity[]): Map<string, CardIdentity> {
  const ix = new Map<string, CardIdentity>();
  for (const c of cards) {
    for (const n of [c.name, ...c.faces.map((f) => f.name)]) {
      const k = norm(n);
      if (!ix.has(k)) ix.set(k, c);
    }
  }
  return ix;
}

/**
 * Matches rows to printings: set + collector number ("exact"), else set ("set"), else the newest
 * paper printing ("name"). A finish the printing doesn't come in falls back to its first finish
 * and is reported. Cards not in the catalog are listed, never guessed.
 */
export async function matchRows(
  rows: ImportRow[], ix: Map<string, CardIdentity>, printingsOf: (cardId: string) => Promise<Printing[]>,
): Promise<MatchResult> {
  const matched: MatchedRow[] = [];
  const unmatched: MatchResult['unmatched'] = [];
  for (const row of rows) {
    const card = ix.get(norm(row.name)) ?? ix.get(norm(row.name.split(' // ')[0]!));
    if (!card) { unmatched.push({ row, reason: 'Not found in the catalog (check the spelling, or it may be a token or digital-only card)' }); continue; }
    const prints = await printingsOf(card.id);
    if (prints.length === 0) { unmatched.push({ row, reason: 'No paper printing in the catalog' }); continue; }
    const inSet = row.set ? prints.filter((p) => p.setCode === row.set) : [];
    const exact = row.number ? inSet.find((p) => p.collectorNumber.toLowerCase() === row.number!.toLowerCase()) : undefined;
    const printing = exact ?? inSet[0] ?? prints[0]!;
    const quality: MatchQuality = exact ? 'exact' : inSet.length ? 'set' : 'name';
    const finishAdjusted = !printing.finishes.includes(row.finish);
    matched.push({ row: finishAdjusted ? { ...row, finish: printing.finishes[0] ?? 'nonfoil' } : row, card, printing, quality, finishAdjusted });
  }
  return { matched, unmatched };
}
