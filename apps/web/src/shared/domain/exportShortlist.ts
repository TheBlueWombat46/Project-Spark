import type { CardIdentity, CommanderProfile } from '../data/contracts';
import { identityLabel } from './colors';

/** Shortlist export (F15). Values stay "unknown" rather than blank or zero. */
export interface ShortlistRow { card: CardIdentity; profile: CommanderProfile | null }

function csvCell(v: string): string {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

const strategyText = (p: CommanderProfile) =>
  p.goodStuff ? 'good-stuff' : p.strategies.map((st) =>
    `${st.name}${st.dependence ? ` (dependence ${st.dependence.level}; support ${st.support?.level ?? 'unknown'})` : st.source === 'suggested' ? ' (suggested)' : ''}`).join('; ');

export function toCsv(rows: ShortlistRow[]): string {
  const header = ['name', 'color_identity', 'mana_value', 'profile', 'removal_resilience', 'strategies', 'floor', 'ceiling', 'method', 'sample_data'];
  const lines = rows.map(({ card, profile }) => [
    card.name,
    identityLabel(card.identityMask),
    String(card.manaValue),
    profile ? (profile.tier === 'curated' ? 'reviewed' : 'automatic') + (profile.stale ? ' (may be out of date)' : '') : 'not yet evaluated',
    profile?.resilience.level ?? 'unknown',
    profile ? strategyText(profile) || 'unknown' : 'unknown',
    profile?.floor ?? 'unknown',
    profile?.ceiling ?? 'unknown',
    profile?.method ?? '',
    profile?.isSample ? 'yes' : 'no',
  ].map(csvCell).join(','));
  return [header.join(','), ...lines].join('\n');
}

export function toJson(rows: ShortlistRow[]): string {
  return JSON.stringify({
    note: 'Commander profiles under MTG Companion framework v0.3. Levels are judgments from card text, not win rates.',
    exportedAt: new Date().toISOString(),
    commanders: rows.map(({ card, profile }) => ({
      id: card.id,
      name: card.name,
      colorIdentity: identityLabel(card.identityMask),
      manaValue: card.manaValue,
      profile: profile
        ? {
            method: profile.method, tier: profile.tier, stale: profile.stale, sample: profile.isSample,
            removalResilience: profile.resilience, goodStuff: profile.goodStuff,
            strategies: profile.strategies, floor: profile.floor, ceiling: profile.ceiling,
          }
        : null,
    })),
  }, null, 2);
}
