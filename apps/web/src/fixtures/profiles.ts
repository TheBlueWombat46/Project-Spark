/**
 * SAMPLE FIXTURE — commander profiles for interface testing only.
 * Playstyle tags are hand-assigned placeholders. Metric values are GENERATED from a hash
 * of the card ID: they are not evaluations and must never be presented as ratings.
 * Popularity, hidden-gem and deck-cost values are unknown because no authorized source exists yet.
 */
import type { CommanderProfile, Confidence, Metric, MetricKey, PlaystyleTag } from '../shared/data/contracts';

const TAGS: Record<string, [PlaystyleTag, 1 | 2 | 3][]> = {
  giada: [['counters', 2], ['combat', 2]],
  sram: [['voltron', 3], ['artifacts', 2]],
  kenrith: [['politics', 3], ['reanimator', 1], ['counters', 1]],
  talrand: [['spellslinger', 3], ['tokens', 2]],
  'teferi-ta': [['control', 2], ['combo', 2]],
  ayara: [['aristocrats', 2], ['lifegain', 2]],
  sheoldred: [['control', 2], ['lifegain', 2]],
  krenko: [['tokens', 3], ['combo', 2]],
  najeela: [['combat', 3], ['tokens', 2], ['combo', 1]],
  marwyn: [['counters', 2], ['combo', 2]],
  'omnath-mana': [['combo', 2]],
  'karn-golem': [['artifacts', 3]],
  brago: [['control', 3], ['artifacts', 1]],
  yuriko: [['combat', 3]],
  'teysa-k': [['aristocrats', 3], ['tokens', 2]],
  'niv-parun': [['spellslinger', 3], ['combo', 2]],
  feather: [['spellslinger', 2], ['voltron', 2]],
  wulfgar: [['combat', 3]],
  meren: [['reanimator', 3], ['aristocrats', 2]],
  lathril: [['tokens', 3], ['combat', 1]],
  tatyova: [['lifegain', 1], ['control', 1]],
  thrasios: [['combo', 3], ['control', 1]],
  valki: [['control', 2], ['politics', 1]],
  kaalia: [['combat', 3], ['voltron', 1]],
  edgar: [['tokens', 3], ['combat', 2], ['counters', 1]],
  muldrotha: [['reanimator', 3], ['artifacts', 1], ['enchantments', 1]],
  chulane: [['combo', 2], ['control', 1]],
  zur: [['enchantments', 3], ['voltron', 2]],
  kess: [['spellslinger', 3], ['control', 2]],
  prossh: [['aristocrats', 3], ['tokens', 2], ['combo', 2]],
  gishath: [['combat', 3]],
  animar: [['counters', 2], ['combo', 2]],
  ghave: [['counters', 3], ['aristocrats', 2], ['combo', 2]],
  atraxa: [['counters', 3], ['control', 1]],
  breya: [['artifacts', 3], ['combo', 2]],
  saskia: [['combat', 2], ['politics', 1], ['voltron', 1]],
  'ur-dragon': [['combat', 2]],
  // 'kozilek-gd' and 'rhys' intentionally have no profile ("Not yet evaluated").
};

/** Profiles with deliberate gaps, to exercise "Unknown" handling. */
const GAPS: Record<string, MetricKey[]> = {
  'omnath-mana': ['consistency', 'resilience', 'flexibility', 'bracket'],
  tatyova: ['explosive', 'complexity'],
  valki: ['consistency', 'dependency'],
  'ur-dragon': ['resilience'],
  thrasios: ['bracket', 'flexibility'],
};

const LABELS: Record<MetricKey, string> = {
  consistency: 'Consistency', resilience: 'Resilience', explosive: 'Explosive potential',
  flexibility: 'Flexibility', dependency: 'Commander dependency', complexity: 'Piloting complexity',
  bracket: 'Typical build bracket', popularity: 'Popularity', hiddenGem: 'Hidden gem (global)',
  deckCost: 'Median deck cost',
};

const ESTIMATED: MetricKey[] = ['consistency', 'resilience', 'explosive', 'flexibility', 'dependency', 'complexity', 'bracket'];
const UNSOURCED: MetricKey[] = ['popularity', 'hiddenGem', 'deckCost'];
const CONF: Confidence[] = ['low', 'medium', 'high'];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function metric(id: string, key: MetricKey): Metric {
  if (UNSOURCED.includes(key)) {
    return {
      key, label: LABELS[key], kind: key === 'hiddenGem' ? 'estimated' : 'observed', value: null, confidence: null,
      rationale: 'Unknown — no authorized popularity or price source has been approved yet (M2).', evidence: [],
    };
  }
  if (GAPS[id]?.includes(key)) {
    return { key, label: LABELS[key], kind: 'estimated', value: null, confidence: null,
      rationale: 'Unknown — not included in this sample profile.', evidence: [] };
  }
  const h = hash(`${id}:${key}`);
  const value = key === 'bracket' ? 2 + (h % 3) : 1 + (h % 5);
  return {
    key, label: LABELS[key], kind: 'estimated', value, confidence: CONF[(h >>> 4) % 3] ?? 'low',
    rationale: 'Placeholder value generated for layout testing. Not an evaluation.',
    evidence: ['Sample fixture — no evidence attached'],
  };
}

export const SAMPLE_PROFILES: readonly CommanderProfile[] = Object.entries(TAGS).map(([cardId, tags]) => ({
  cardId,
  rubricVersion: 'sample-0',
  evaluatedAt: '2026-12-13',
  isSample: true as const,
  playstyles: tags.map(([tag, strength]) => ({ tag, strength })),
  strengths: tags.slice(0, 2).map(([t]) => `Supports a ${t} plan (sample text)`),
  weaknesses: ['Sample text — weaknesses are written during Commander Intelligence (M7)'],
  metrics: [...ESTIMATED, ...UNSOURCED].map((k) => metric(cardId, k)),
  limitations: 'Sample profile for interface testing. Values are generated placeholders, not ratings.',
}));
