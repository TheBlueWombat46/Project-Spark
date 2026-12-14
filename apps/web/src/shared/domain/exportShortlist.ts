import type { CardIdentity, CommanderProfile } from '../data/contracts';
import { identityLabel } from './colors';

/** Shortlist export (F15). Values stay "unknown" rather than blank or zero. */
export interface ShortlistRow { card: CardIdentity; profile: CommanderProfile | null }

const METRICS = ['consistency', 'resilience', 'explosive', 'flexibility', 'dependency', 'complexity', 'bracket', 'popularity', 'hiddenGem', 'deckCost'] as const;

function csvCell(v: string): string {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function toCsv(rows: ShortlistRow[]): string {
  const header = ['name', 'color_identity', 'mana_value', 'playstyles', ...METRICS, 'profile_rubric', 'sample_data'];
  const lines = rows.map(({ card, profile }) => [
    card.name,
    identityLabel(card.identityMask),
    String(card.manaValue),
    profile ? profile.playstyles.map((p) => p.tag).join(' ') : 'not yet evaluated',
    ...METRICS.map((k) => {
      const v = profile?.metrics.find((m) => m.key === k)?.value;
      return v === null || v === undefined ? 'unknown' : String(v);
    }),
    profile?.rubricVersion ?? '',
    'yes',
  ].map(csvCell).join(','));
  return [header.join(','), ...lines].join('\n');
}

export function toJson(rows: ShortlistRow[]): string {
  return JSON.stringify({
    note: 'Prototype sample data. Ratings are generated placeholders, not evaluations.',
    exportedAt: new Date().toISOString(),
    commanders: rows.map(({ card, profile }) => ({
      id: card.id,
      name: card.name,
      colorIdentity: identityLabel(card.identityMask),
      manaValue: card.manaValue,
      profile: profile
        ? {
            rubricVersion: profile.rubricVersion,
            playstyles: profile.playstyles,
            metrics: Object.fromEntries(profile.metrics.map((m) => [m.key, { value: m.value, confidence: m.confidence, kind: m.kind }])),
          }
        : null,
    })),
  }, null, 2);
}
