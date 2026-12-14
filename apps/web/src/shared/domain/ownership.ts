import type {
  Allocation, CardIdentity, CardOwnership, Deck, InventoryLot, PlannedDemand, Printing,
} from '../data/contracts';

/**
 * Read-only ownership display (F16/F17). M1 never mutates inventory or allocations.
 * Invariants from Architecture v0.2:
 * - available = owned − active allocations, never negative;
 * - only Building/Built decks hold allocations; Planning demand is never reserved.
 */

export interface CollectionData {
  lots: InventoryLot[];
  allocations: Allocation[];
  decks: Deck[];
  plannedDemand: PlannedDemand[];
}

export function validateCollection(data: CollectionData): string[] {
  const errors: string[] = [];
  const deckById = new Map(data.decks.map((d) => [d.id, d]));
  const lotById = new Map(data.lots.map((l) => [l.id, l]));
  const allocatedPerLot = new Map<string, number>();
  for (const a of data.allocations) {
    const lot = lotById.get(a.lotId);
    const deck = deckById.get(a.deckId);
    if (!lot) errors.push(`Allocation ${a.id} references missing lot ${a.lotId}`);
    if (!deck) errors.push(`Allocation ${a.id} references missing deck ${a.deckId}`);
    else if (deck.status === 'Planning') errors.push(`Allocation ${a.id} is on Planning deck ${deck.name}; Planning decks cannot reserve copies`);
    if (a.quantity <= 0) errors.push(`Allocation ${a.id} has non-positive quantity`);
    allocatedPerLot.set(a.lotId, (allocatedPerLot.get(a.lotId) ?? 0) + a.quantity);
  }
  for (const [lotId, n] of allocatedPerLot) {
    const lot = lotById.get(lotId);
    if (lot && n > lot.quantity) errors.push(`Lot ${lotId} is over-allocated: ${n} allocated of ${lot.quantity} owned`);
  }
  for (const d of data.plannedDemand) {
    const deck = deckById.get(d.deckId);
    if (deck && deck.status !== 'Planning') errors.push(`Planned demand on ${deck.name} must come from a Planning deck`);
  }
  return errors;
}

export function cardOwnership(
  card: CardIdentity,
  printings: Printing[],
  data: CollectionData | null,
): CardOwnership {
  if (!data) return { kind: 'unknown' };
  const deckById = new Map(data.decks.map((d) => [d.id, d]));
  const byPrinting = printings
    .filter((p) => p.cardId === card.id)
    .map((p) => {
      const lots = data.lots.filter((l) => l.printingId === p.id);
      const owned = lots.reduce((n, l) => n + l.quantity, 0);
      const allocs = data.allocations.filter((a) => lots.some((l) => l.id === a.lotId));
      const allocated = allocs.reduce((n, a) => n + a.quantity, 0);
      const byDeck = new Map<string, number>();
      for (const a of allocs) byDeck.set(a.deckId, (byDeck.get(a.deckId) ?? 0) + a.quantity);
      return {
        printingId: p.id, owned, allocated, available: Math.max(0, owned - allocated),
        lots: lots.map((l) => ({ lotId: l.id, finish: l.finish, quantity: l.quantity })),
        allocations: [...byDeck].flatMap(([deckId, quantity]) => {
          const deck = deckById.get(deckId);
          return deck ? [{ deck, quantity }] : [];
        }),
      };
    });
  const owned = byPrinting.reduce((n, p) => n + p.owned, 0);
  const allocated = byPrinting.reduce((n, p) => n + p.allocated, 0);
  const plannedDemand = data.plannedDemand
    .filter((d) => d.cardId === card.id)
    .flatMap((d) => {
      const deck = deckById.get(d.deckId);
      return deck ? [{ deck, quantity: d.quantity }] : [];
    });
  return { kind: 'known', owned, allocated, available: Math.max(0, owned - allocated), byPrinting, plannedDemand };
}
