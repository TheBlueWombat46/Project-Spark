/**
 * SAMPLE FIXTURE — a small collection with three read-only sample decks.
 * Exercises F16/F17 display cases: 0, 1 and 3 owned; mixed available + allocated;
 * fully allocated; and Planning demand that never reserves copies.
 */
import type { CollectionData } from '../shared/domain/ownership';

export const SAMPLE_COLLECTION: CollectionData = {
  decks: [
    { id: 'deck-a', name: 'Sample deck A (Edgar Markov)', status: 'Built' },
    { id: 'deck-b', name: 'Sample deck B (Atraxa)', status: 'Building' },
    { id: 'deck-c', name: 'Sample deck C (Talrand)', status: 'Planning' },
  ],
  lots: [
    { id: 'lot-sol-1', printingId: 'sol-ring-p1', finish: 'nonfoil', quantity: 2 },
    { id: 'lot-sol-2', printingId: 'sol-ring-p2', finish: 'nonfoil', quantity: 1 },
    { id: 'lot-signet', printingId: 'arcane-signet-p1', finish: 'nonfoil', quantity: 1 },
    { id: 'lot-atraxa', printingId: 'atraxa-p2', finish: 'foil', quantity: 1 },
    { id: 'lot-edgar', printingId: 'edgar-p1', finish: 'nonfoil', quantity: 1 },
    { id: 'lot-krenko', printingId: 'krenko-p1', finish: 'nonfoil', quantity: 1 },
    { id: 'lot-bolt', printingId: 'bolt-p1', finish: 'nonfoil', quantity: 3 },
    { id: 'lot-cultivate', printingId: 'cultivate-p1', finish: 'nonfoil', quantity: 2 },
  ],
  allocations: [
    { id: 'al-1', lotId: 'lot-sol-1', deckId: 'deck-a', quantity: 1 },
    { id: 'al-2', lotId: 'lot-sol-1', deckId: 'deck-b', quantity: 1 },
    { id: 'al-3', lotId: 'lot-signet', deckId: 'deck-a', quantity: 1 },
    { id: 'al-4', lotId: 'lot-edgar', deckId: 'deck-a', quantity: 1 },
    { id: 'al-5', lotId: 'lot-atraxa', deckId: 'deck-b', quantity: 1 },
    { id: 'al-6', lotId: 'lot-cultivate', deckId: 'deck-b', quantity: 1 },
  ],
  plannedDemand: [
    { deckId: 'deck-c', cardId: 'sol-ring', quantity: 1 },
    { deckId: 'deck-c', cardId: 'rhystic', quantity: 1 },
    { deckId: 'deck-c', cardId: 'counterspell', quantity: 1 },
  ],
};
