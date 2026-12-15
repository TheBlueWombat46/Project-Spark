import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Finish } from '../data/contracts';

/**
 * The player's collection on the real catalog (D-M4b-02): kept in this browser only, until accounts
 * exist. One lot per printing and finish. Clearing browser data erases it, so the Collection page
 * offers a backup file.
 */
export interface LocalLot {
  id: string;            // `${printingId}:${finish}`
  printingId: string;
  cardId: string;
  name: string;
  setCode: string;
  collectorNumber: string;
  finish: Finish;
  quantity: number;
}

export interface CollectionBackup { format: 'mtgc-collection/1'; exportedAt: string; source: string | null; lots: LocalLot[] }

interface CollectionState {
  lots: LocalLot[];
  /** null = never imported: ownership is unknown, not zero. */
  importedAt: string | null;
  source: string | null;
  replace: (lots: LocalLot[], source: string) => void;
  add: (lots: LocalLot[], source: string) => void;
  clear: () => void;
  restore: (b: CollectionBackup) => void;
}

export function mergeLots(base: LocalLot[], more: LocalLot[]): LocalLot[] {
  const by = new Map(base.map((l) => [l.id, { ...l }]));
  for (const l of more) {
    const cur = by.get(l.id);
    if (cur) cur.quantity += l.quantity;
    else by.set(l.id, { ...l });
  }
  return [...by.values()].sort((a, b) => a.name.localeCompare(b.name) || a.setCode.localeCompare(b.setCode));
}

export function isBackup(x: unknown): x is CollectionBackup {
  const b = x as CollectionBackup;
  return !!b && b.format === 'mtgc-collection/1' && Array.isArray(b.lots) &&
    b.lots.every((l) => typeof l.printingId === 'string' && typeof l.cardId === 'string' && Number.isInteger(l.quantity) && l.quantity > 0);
}

const now = () => new Date().toISOString();

export const useCollection = create<CollectionState>()(
  persist(
    (set) => ({
      lots: [],
      importedAt: null,
      source: null,
      replace: (lots, source) => set({ lots: mergeLots([], lots), importedAt: now(), source }),
      add: (lots, source) => set((s) => ({ lots: mergeLots(s.lots, lots), importedAt: now(), source })),
      clear: () => set({ lots: [], importedAt: null, source: null }),
      restore: (b) => set({ lots: mergeLots([], b.lots), importedAt: now(), source: b.source ?? 'backup' }),
    }),
    { name: 'mtgc.collection.v1', version: 1 },
  ),
);
