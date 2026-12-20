/**
 * Data contracts shared by the UI and every data adapter.
 * They mirror the API contracts in Shared Technical Architecture v0.2 §03.
 * The fixture adapter implements them in M1; an HTTP adapter replaces it in M4.
 */

export type Color = 'W' | 'U' | 'B' | 'R' | 'G';
export type ColorToken = Color | 'C';
export const COLORS: readonly Color[] = ['W', 'U', 'B', 'R', 'G'];
export const COLOR_TOKENS: readonly ColorToken[] = ['W', 'U', 'B', 'R', 'G', 'C'];
export const COLOR_BITS: Record<Color, number> = { W: 1, U: 2, B: 4, R: 8, G: 16 };
export const COLOR_NAMES: Record<ColorToken, string> = {
  W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green', C: 'Colorless',
};

export type LegalityStatus = 'legal' | 'not_legal' | 'banned';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'mythic' | 'special' | 'bonus';
export type Finish = 'nonfoil' | 'foil' | 'etched';

export interface CardFace {
  name: string;
  manaCost: string; // e.g. "{2}{W}{U}"
  typeLine: string;
  oracleText: string;
  colors: Color[];
  power?: string;
  toughness?: string;
  loyalty?: string;
  defense?: string;
}

/** Every real, deck-legal layout the catalog keeps (M4a). Tokens, art cards, planes etc. are filtered out at import. */
export type CardLayout =
  | 'normal' | 'split' | 'flip' | 'transform' | 'modal_dfc' | 'meld' | 'leveler' | 'class' | 'case' | 'saga'
  | 'adventure' | 'prepare' | 'mutate' | 'prototype' | 'battle' | 'host' | 'augment';

/** Why a card can (or would) lead a deck. Derived by our own rules from catalog fields (M4a). */
export type CommanderReason = 'legendary_creature' | 'legendary_vehicle' | 'text' | 'creature_off_battlefield' | 'background';
export type PairingKind =
  | 'partner' | 'partner_with' | 'friends_forever' | 'partner_group' | 'choose_background' | 'background'
  | 'doctors_companion' | 'doctor';

export interface CardIdentity {
  id: string;
  name: string;
  faces: CardFace[];
  layout: CardLayout;
  /** Color identity bitmask; 0 = colorless. */
  identityMask: number;
  manaValue: number;
  types: string[];
  subtypes: string[];
  keywords: string[];
  legalities: Record<'commander', LegalityStatus>;
  /** Can lead a deck on its own (single-commander discovery uses only these). */
  commanderEligible: boolean;
  /** Catalog only: qualifies only as a second commander (Backgrounds). */
  pairOnly?: boolean;
  commanderReason?: CommanderReason | null;
  /** Qualifies by card type but isn't legal in Commander. */
  commanderBlocked?: 'banned' | 'not_legal' | null;
  pairings?: PairingKind[];
  /** Why the card can be a commander, when not a legendary creature. */
  eligibilityNote?: string;
  /** Partner-style pairings are out of prototype scope and disclosed. */
  pairingNote?: string;
  /** On the Commander Game Changers list. null = the source didn't say (unknown, never "no"). */
  gameChanger: boolean | null;
  printingIds: string[];
  /** Catalog only: rarities across printings (the rarity filter uses it without loading printings). */
  rarities?: Rarity[];
  printingCount?: number;
  /** Catalog only: linked card image per face (D-M2-08); null when the source has none. */
  images?: (string | null)[];
  /** Catalog only: set codes and finishes across paper printings, for the printing filters. */
  sets?: string[];
  finishes?: Finish[];
}

export interface Printing {
  id: string;
  cardId: string;
  setCode: string;
  setName: string;
  collectorNumber: string;
  rarity: Rarity;
  finishes: Finish[];
  releasedAt?: string;
  imageUrl?: string | null;
}

/* ---------- Data source and provenance (M2 P2, M4a) ---------- */

export interface SourceRef { provider: string; role: 'primary' | 'secondary'; attribution: string | null; termsUrl: string | null }
export interface DataSourceInfo {
  mode: 'catalog' | 'sample';
  /** ISO timestamp of the primary source's snapshot; null for sample data. */
  asOf: string | null;
  buildId: string | null;
  stale: boolean;
  sources: SourceRef[];
  counts: { cards: number; commanders: number; printings: number };
  /** Data this build deliberately doesn't have; the UI shows these as unknown, never as zero. */
  unknownByDesign: string[];
}

/* ---------- Commander profiles: Commander Evaluation Framework v0.3 (D-M6-24..29, D-M7-01..09) ---------- */

export type Level = 'Low' | 'Medium' | 'High';
export const LEVELS: readonly Level[] = ['Low', 'Medium', 'High'];

/** A rated field: level, the reason in words, and confidence assigned by rule. */
export interface Rated { level: Level; reason: string; confidence: Level; count?: number }

export interface ProfileStrategy {
  name: string;
  /** One of the 13 searchable playstyles, or null (shown on the profile, not searchable yet; D-M6-03). */
  tag: PlaystyleTag | null;
  /** curated = rated by a person; suggested = found in the commander's text, not yet confirmed. */
  source: 'curated' | 'suggested';
  dependence: Rated | null;
  support: Rated | null;
}

export interface CommanderProfile {
  cardId: string;
  method: string;
  /** curated = reviewed by a person (Tier 1); computed = rule-based fields only (Tier 0). */
  tier: 'curated' | 'computed';
  /** The card changed since it was reviewed. */
  stale: boolean;
  isSample: boolean;
  reviewedAt?: string | null;
  checkedBy?: string | null;
  /** level null = the rule needs a person's judgment for this commander. */
  resilience: { level: Level | null; reason: string; confidence: Level | null; source: 'curated' | 'computed' };
  strategies: ProfileStrategy[];
  /** "Good-stuff / no specific strategy" (D-M6-28), set by curation only (D-M7-07). */
  goodStuff: boolean;
  floor: string | null;
  ceiling: string | null;
}

export const PLAYSTYLES = [
  'tokens', 'aristocrats', 'combat', 'control', 'combo', 'politics', 'lifegain',
  'spellslinger', 'artifacts', 'enchantments', 'reanimator', 'voltron', 'counters',
] as const;
export type PlaystyleTag = (typeof PLAYSTYLES)[number];
export type PlaystyleChoice = PlaystyleTag | 'other';

export const PLAYSTYLE_LABELS: Record<PlaystyleChoice, string> = {
  tokens: 'Tokens', aristocrats: 'Aristocrats', combat: 'Combat', control: 'Control',
  combo: 'Combo', politics: 'Politics', lifegain: 'Lifegain', spellslinger: 'Spellslinger',
  artifacts: 'Artifacts', enchantments: 'Enchantments', reanimator: 'Reanimator',
  voltron: 'Voltron', counters: '+1/+1 Counters', other: 'Other',
};

/* ---------- Search criteria ---------- */

export type ColorState = 'neutral' | 'required' | 'optional';
export type ColorSelection = Record<ColorToken, ColorState>;

export type Strictness = 'hard' | 'soft';
export type PreferenceLevel = 'any' | 'low' | 'medium' | 'high';
export interface PreferenceSetting { level: PreferenceLevel; strictness: Strictness }
export type PreferenceKey = 'consistency' | 'resilience' | 'dependence' | 'complexity' | 'explosive';
/** Preferences with no v0.3 source yet: shown, marked "not available yet", never matched (D-M7-04). */
export const UNAVAILABLE_PREFERENCES: readonly PreferenceKey[] = ['consistency', 'complexity', 'explosive'];

export interface CommanderCriteria {
  colors: ColorSelection;
  primary: PlaystyleChoice | null;
  secondary: PlaystyleTag | null;
  otherText: string;
  preferences: Record<PreferenceKey, PreferenceSetting>;
}

export interface CardFilters {
  name: string;
  /** Card color (mana cost). Same three-state rules as commander colors. */
  cardColors: ColorSelection;
  /** Color identity. Same three-state rules as commander colors. */
  identity: ColorSelection;
  typeLine: string;
  oracleText: string;
  /** Every listed keyword must be present (owner decision, 13 Dec 2026). */
  keywords: string[];
  mvMin: string;
  mvMax: string;
  powMin: string;
  powMax: string;
  touMin: string;
  touMax: string;
  commanderLegal: 'any' | 'legal' | 'not_legal';
  gameChanger: 'any' | 'yes' | 'no';
  rarity: Rarity | 'any';
  /** Set code ('' = any): matches if any paper printing is in that set (M4b item 4). */
  set: string;
  finish: Finish | 'any';
  ownership: 'any' | 'owned' | 'not_owned';
}

export interface SetInfo { code: string; name: string; releasedAt: string; cardCount: number }

export type SortKey = 'relevance' | 'name' | 'manaValue' | 'resilience' | 'dependence';
export type GroupKey = 'none' | 'type' | 'color' | 'manaValue';

export interface Page<T> { items: T[]; total: number; nextCursor: string | null }

export interface CommanderResultItem {
  card: CardIdentity;
  profile: CommanderProfile | null;
  relevance: number;
}

export interface CommanderSearchResult {
  matches: CommanderResultItem[];
  /** Commanders without a profile when a playstyle filter applies (D-22). */
  notEvaluated: CommanderResultItem[];
  /** Hard preference filters could not confirm these (unknown ≠ 0). */
  unknownForPreferences: number;
  notices: string[];
}

export type RandomResult =
  | { kind: 'ok'; cardId: string; poolSize: number; suggestedPlaystyle: PlaystyleTag | null }
  | { kind: 'empty'; reason: string };

/* ---------- Ownership ---------- */

export type DeckStatus = 'Planning' | 'Building' | 'Built';
export interface Deck { id: string; name: string; status: DeckStatus }
export interface InventoryLot { id: string; printingId: string; finish: Finish; quantity: number }
export interface Allocation { id: string; lotId: string; deckId: string; quantity: number }
export interface PlannedDemand { deckId: string; cardId: string; quantity: number }

export interface PrintingOwnership {
  printingId: string;
  owned: number;
  allocated: number;
  available: number;
  lots: { lotId: string; finish: Finish; quantity: number }[];
  allocations: { deck: Deck; quantity: number }[];
}
export type CardOwnership =
  | { kind: 'unknown' }
  | {
      kind: 'known';
      owned: number;
      allocated: number;
      available: number;
      byPrinting: PrintingOwnership[];
      plannedDemand: { deck: Deck; quantity: number }[];
    };

/* ---------- Rules, rulings, interactions (SAMPLE in M1) ---------- */

export interface Rule { version: string; number: string; title: string; text: string; isSample: true }
/** A card ruling. Sample data: paraphrased placeholders. Real catalog: official rulings via Scryfall (D-M4b-03). */
export interface Ruling { cardId: string; date: string; text: string; ruleRefs: string[]; isSample: boolean; source?: 'wotc' | 'scryfall' }

/** Wizards' official Comprehensive Rules page. We link to it rather than copy it (D-M4b-04, Fan Content Policy). */
export const OFFICIAL_RULES_URL = 'https://magic.wizards.com/en/rules';
export type InteractionCategory = 'infinite' | 'game-ending' | 'value engine' | 'lock' | 'unique synergy';
export interface Interaction {
  id: string;
  name: string;
  category: InteractionCategory;
  componentIds: string[];
  prerequisites: string[];
  steps: string[];
  outcome: string;
  verification: 'sample' | 'unverified';
  source: string;
}

/* ---------- Errors ---------- */

export class PortError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}
