import type {
  CardFilters, DataSourceInfo, CardIdentity, CardOwnership, CommanderCriteria, CommanderProfile,
  CommanderSearchResult, Deck, Interaction, Page, Printing, RandomResult, Rule, Ruling, SetInfo,
} from './contracts';
import type { Relaxation } from '../domain/commanderSearch';

/** UI code depends only on these ports. M1: FixtureAdapter. M4a: CatalogAdapter (static snapshot). M4b: HttpAdapter. */

export interface CatalogPort {
  /** Where the data comes from and how fresh it is. */
  source(): Promise<DataSourceInfo>;
  /** Keyword vocabulary for the advanced search picker. */
  keywords(): Promise<string[]>;
  /** Sets with paper printings, newest first, for the set filter. */
  sets(): Promise<SetInfo[]>;
  autocomplete(q: string): Promise<CardIdentity[]>;
  searchCards(filters: CardFilters): Promise<Page<CardIdentity>>;
  getCard(id: string): Promise<{ card: CardIdentity; printings: Printing[] }>;
  getCardsByIds(ids: string[]): Promise<CardIdentity[]>;
  getInteractions(cardId: string): Promise<Interaction[]>;
}

export interface CommanderPort {
  searchCommanders(c: CommanderCriteria): Promise<CommanderSearchResult>;
  countCommanders(c: CommanderCriteria): Promise<number>;
  suggestRelaxations(c: CommanderCriteria): Promise<Relaxation[]>;
  randomCommander(c: CommanderCriteria, seed: number): Promise<RandomResult>;
  getProfile(cardId: string): Promise<CommanderProfile | null>;
  /** Backgrounds: second-commander-only cards for "Choose a Background" commanders (D-M4a-03). */
  getBackgrounds(): Promise<CardIdentity[]>;
  /** Every card that can lead a deck alone, for partner-style pairings. */
  getCommanders(): Promise<CardIdentity[]>;
}

export interface PlayerPort {
  getOwnership(cardId: string): Promise<CardOwnership>;
  /** Read-only sample decks; lifecycle changes are out of M1 scope. */
  getDecks(): Promise<Deck[]>;
}

export interface RulesPort {
  getRulings(cardId: string): Promise<Ruling[]>;
  getRule(number: string): Promise<Rule | null>;
  listRules(): Promise<Rule[]>;
}

export interface DataPorts {
  /** Known synchronously so copy can say "sample" or not without waiting. */
  mode: 'catalog' | 'sample';
  catalog: CatalogPort; commanders: CommanderPort; player: PlayerPort; rules: RulesPort;
}
