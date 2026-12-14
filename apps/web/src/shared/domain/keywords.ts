/**
 * Keywords offered in Advanced search (owner decision D-M4a-11, 13 Dec 2026).
 *
 * Only combat and protection keyword abilities that players filter by. Provider keyword lists
 * also contain ability words, triggered mechanics and even card names, which would flood the
 * picker. A second category (e.g. Affinity, Alliance, Buyback) can be added if M3 testing asks for it.
 * The search itself accepts any keyword; this list only controls what the picker offers.
 */
export const COMBAT_KEYWORDS = [
  'Deathtouch', 'Defender', 'Double strike', 'First strike', 'Flying', 'Haste', 'Hexproof', 'Indestructible',
  'Lifelink', 'Menace', 'Protection', 'Reach', 'Shroud', 'Trample', 'Vigilance', 'Ward',
] as const;

/** The curated list, keeping only keywords that at least one card in the catalog has. */
export function pickerKeywords(available: Iterable<string>): string[] {
  const have = new Set(available);
  return COMBAT_KEYWORDS.filter((k) => have.has(k));
}
