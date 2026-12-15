import { SAMPLE_CARDS, SAMPLE_PRINTINGS } from '../../fixtures/cards';
import { SAMPLE_COLLECTION } from '../../fixtures/collection';
import { SAMPLE_PROFILES } from '../../fixtures/profiles';
import { SAMPLE_INTERACTIONS, SAMPLE_RULES, SAMPLE_RULINGS } from '../../fixtures/rules';
import { autocomplete, filterCards } from '../domain/cardSearch';
import { countCommanders, randomCommander, searchCommanders, suggestRelaxations, type Candidate } from '../domain/commanderSearch';
import { cardOwnership, validateCollection } from '../domain/ownership';
import { useDevSettings } from '../state/devSettings';
import { PortError, type CardIdentity, type SetInfo } from './contracts';
import { COMBAT_KEYWORDS } from '../domain/keywords';
import type { DataPorts } from './ports';

const collectionErrors = validateCollection(SAMPLE_COLLECTION);
if (collectionErrors.length) {
  throw new Error(`Sample collection violates allocation invariants:\n${collectionErrors.join('\n')}`);
}

const cards = [...SAMPLE_CARDS];
const printings = [...SAMPLE_PRINTINGS];
const profileById = new Map(SAMPLE_PROFILES.map((p) => [p.cardId, p]));
const candidates: Candidate[] = cards.map((card) => ({ card, profile: profileById.get(card.id) ?? null }));

export async function simulate<T>(fn: () => T): Promise<T> {
  const s = useDevSettings.getState();
  if (s.latencyMs) await new Promise((r) => setTimeout(r, s.latencyMs));
  if (s.failAllRequests || s.failNextRequest) {
    if (s.failNextRequest) s.set({ failNextRequest: false });
    throw new PortError('SIMULATED_FAILURE', 'The sample service didn’t respond. Your input is kept — try again.');
  }
  return fn();
}

function ownershipOf(cardId: string) {
  const card = cards.find((c) => c.id === cardId);
  if (!card) throw new PortError('NOT_FOUND', 'Card not found.');
  const unknown = useDevSettings.getState().collectionUnknown;
  return cardOwnership(card, printings, unknown ? null : SAMPLE_COLLECTION);
}


export const fixturePorts: DataPorts = {
  mode: 'sample',
  catalog: {
    source: async () => ({
      mode: 'sample', asOf: null, buildId: null, stale: false, sources: [],
      counts: { cards: cards.length, commanders: cards.filter((c) => c.commanderEligible).length, printings: printings.length },
      unknownByDesign: [],
    }),
    keywords: async () => [...COMBAT_KEYWORDS],
    sets: async () => {
      const by = new Map<string, SetInfo>();
      for (const p of printings) {
        const s = by.get(p.setCode) ?? { code: p.setCode, name: p.setName, releasedAt: '', cardCount: 0 };
        s.cardCount += 1;
        by.set(p.setCode, s);
      }
      return [...by.values()].sort((a, b) => a.name.localeCompare(b.name));
    },
    // Autocomplete stays instant and never fails, like a local index would.
    autocomplete: async (q) => autocomplete(cards, q),
    searchCards: (filters) =>
      simulate(() => {
        const items = filterCards(cards, printings, filters, (id) => {
          const o = ownershipOf(id);
          if (o.kind === 'unknown') return 'unknown';
          return o.owned > 0 ? 'owned' : 'not_owned';
        });
        return { items, total: items.length, nextCursor: null };
      }),
    getCard: (id) =>
      simulate(() => {
        const card = cards.find((c) => c.id === id);
        if (!card) throw new PortError('NOT_FOUND', 'This card isn’t in the sample data.');
        return { card, printings: printings.filter((p) => p.cardId === id) };
      }),
    getCardsByIds: (ids) =>
      simulate(() => ids.flatMap((id) => cards.filter((c) => c.id === id))),
    getInteractions: (id) => simulate(() => SAMPLE_INTERACTIONS.filter((i) => i.componentIds.includes(id))),
  },
  commanders: {
    searchCommanders: (c) => simulate(() => searchCommanders(candidates, c)),
    countCommanders: async (c) => countCommanders(candidates, c),
    suggestRelaxations: async (c) => suggestRelaxations(candidates, c),
    randomCommander: (c, seed) => simulate(() => randomCommander(candidates, c, seed)),
    getProfile: (id) => simulate(() => profileById.get(id) ?? null),
    // The M1 sample data has no Backgrounds.
    getBackgrounds: () => simulate(() => [] as CardIdentity[]),
    getCommanders: () => simulate(() => cards.filter((c) => c.commanderEligible)),
  },
  player: {
    getOwnership: (id) => simulate(() => ownershipOf(id)),
    getDecks: () => simulate(() => SAMPLE_COLLECTION.decks.map((d) => ({ ...d }))),
  },
  rules: {
    getRulings: (id) => simulate(() => SAMPLE_RULINGS.filter((r) => r.cardId === id)),
    getRule: (n) => simulate(() => SAMPLE_RULES.find((r) => r.number === n) ?? null),
    listRules: () => simulate(() => [...SAMPLE_RULES]),
  },
};

/** Exposed for unit tests only. */
export const __fixture = { cards, printings, candidates };
