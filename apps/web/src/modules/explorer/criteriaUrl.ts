import {
  PLAYSTYLES,
  type CardFilters, type CommanderCriteria, type PlaystyleChoice, type PlaystyleTag,
  type PreferenceKey, type PreferenceLevel,
} from '../../shared/data/contracts';
import { emptyFilters } from '../../shared/domain/cardSearch';
import { decodeSelection, encodeSelection } from '../../shared/domain/colors';
import { defaultCriteria } from '../../shared/domain/commanderSearch';

/** Criteria live in the URL so browser back, refresh and the internal back arrow agree (R7). */

export function commanderToParams(c: CommanderCriteria): URLSearchParams {
  const p = new URLSearchParams({ type: 'commanders' });
  const colors = encodeSelection(c.colors);
  if (colors) p.set('c', colors);
  if (c.primary) p.set('p', c.primary);
  if (c.secondary) p.set('s', c.secondary);
  if (c.primary === 'other' && c.otherText.trim()) p.set('o', c.otherText.trim());
  const prefs = (Object.keys(c.preferences) as PreferenceKey[])
    .filter((k) => c.preferences[k].level !== 'any')
    .map((k) => `${k}.${c.preferences[k].level}.${c.preferences[k].strictness}`);
  if (prefs.length) p.set('pref', prefs.join(','));
  return p;
}

const isTag = (s: string | null): s is PlaystyleTag => !!s && (PLAYSTYLES as readonly string[]).includes(s);

export function paramsToCommander(p: URLSearchParams): CommanderCriteria {
  const c = defaultCriteria();
  c.colors = decodeSelection(p.get('c'));
  const primary = p.get('p');
  c.primary = primary === 'other' ? 'other' : isTag(primary) ? primary : null;
  const s = p.get('s');
  c.secondary = isTag(s) && s !== c.primary ? s : null;
  c.otherText = p.get('o') ?? '';
  for (const part of (p.get('pref') ?? '').split(',').filter(Boolean)) {
    const [k, level, strict] = part.split('.') as [PreferenceKey, PreferenceLevel, string];
    if (k in c.preferences && ['low', 'medium', 'high'].includes(level)) {
      c.preferences[k] = { level, strictness: strict === 'hard' ? 'hard' : 'soft' };
    }
  }
  return c;
}

export function filtersToParams(f: CardFilters): URLSearchParams {
  const p = new URLSearchParams({ type: 'cards' });
  const d = emptyFilters();
  for (const k of Object.keys(f) as (keyof CardFilters)[]) {
    const v = f[k];
    if (k === 'cardColors' || k === 'identity') { const e = encodeSelection(f[k]); if (e) p.set(k, e); }
    else if (Array.isArray(v)) { if (v.length) p.set(k, v.join('|')); }
    else if (v !== d[k]) p.set(k, String(v).trim());
  }
  return p;
}

export function paramsToFilters(p: URLSearchParams): CardFilters {
  const f = emptyFilters();
  for (const k of Object.keys(f) as (keyof CardFilters)[]) {
    const v = p.get(k);
    if (v === null) continue;
    if (k === 'cardColors' || k === 'identity') f[k] = decodeSelection(v);
    else if (k === 'keywords') f.keywords = v.split('|').filter(Boolean);
    else (f as unknown as Record<string, string>)[k] = v;
  }
  return f;
}

export const primaryLabel = (p: PlaystyleChoice | null) => p ?? 'none';
