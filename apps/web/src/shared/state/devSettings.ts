import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Prototype tools: let reviewers and tests reach loading, error and unknown states (F20). */
export interface DevSettings {
  latencyMs: 0 | 400 | 1500;
  failNextRequest: boolean;
  failAllRequests: boolean;
  collectionUnknown: boolean;
  chaosSeed: number | null;
  /** M4a: the real catalog is the default; sample data stays available for comparison and tests. Applies on reload. */
  dataMode: 'catalog' | 'sample';
  /** Show linked card images from Scryfall when available (placeholder frames otherwise). */
  cardImages: boolean;
  /** Development notes: how each profile value was decided (rule, reviewed, suggested) and explanations. Off for testers. */
  devNotes: boolean;
  set: (p: Partial<Omit<DevSettings, 'set'>>) => void;
}

export const useDevSettings = create<DevSettings>()(
  persist(
    (set) => ({
      latencyMs: 400,
      failNextRequest: false,
      failAllRequests: false,
      collectionUnknown: false,
      chaosSeed: null,
      dataMode: 'catalog',
      cardImages: true,
      devNotes: false,
      set: (p) => set(p),
    }),
    {
      name: 'mtgc.dev.v1',
      version: 3,
      // v1 had no data mode; v2 had no development notes. Keep the reviewer's other tools.
      migrate: (old, v) => ({ ...(v < 2 ? { dataMode: 'catalog', cardImages: true } : {}), devNotes: false, ...(old as object) }) as DevSettings,
    },
  ),
);
