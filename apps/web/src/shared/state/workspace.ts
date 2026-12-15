import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CardFilters, CommanderCriteria, GroupKey, SortKey } from '../data/contracts';
import { emptyFilters } from '../domain/cardSearch';
import { defaultCriteria } from '../domain/commanderSearch';

/**
 * Workspace registry (Architecture v0.2 §01 "State and navigation").
 * - Each module remembers its last route, so the menu resumes where you left off (F03).
 * - Search criteria live in the URL; drafts here let forms survive leaving and refresh.
 * - Scroll anchors are keyed by full URL so menu switches and back both restore position.
 * - Contextual launches never write a module's lastPath (D-15).
 * Persisted to localStorage under a schema version; a version bump discards old state safely.
 */

export type ModuleKey = 'home' | 'anvil' | 'training' | 'explorer' | 'collection' | 'battlegrounds' | 'rules';

export interface ScrollAnchor { id: string; offset: number }

export interface ResultsView {
  mode: 'image' | 'text';
  sort: SortKey;
  group: GroupKey;
  highlights: boolean;
}

interface WorkspaceState {
  lastPath: Partial<Record<ModuleKey, string>>;
  scroll: Record<string, ScrollAnchor>;
  advancedDraft: CardFilters;
  commanderDraft: CommanderCriteria;
  basicQuery: string;
  view: ResultsView;
  favorites: string[];
  favoriteDecks: string[];
  shortlist: string[];
  ownershipDisplay: 'availability' | 'total';
  recent: string[];
  setLastPath: (m: ModuleKey, path: string) => void;
  saveScroll: (url: string, a: ScrollAnchor) => void;
  setAdvancedDraft: (f: CardFilters) => void;
  setCommanderDraft: (c: CommanderCriteria) => void;
  setBasicQuery: (q: string) => void;
  setView: (v: Partial<ResultsView>) => void;
  toggleFavorite: (cardId: string) => void;
  toggleFavoriteDeck: (deckId: string) => void;
  toggleShortlist: (cardId: string) => void;
  /** Replace the whole compare list: Clear all ([]) and its undo (the previous list). */
  setShortlist: (ids: string[]) => void;
  setOwnershipDisplay: (d: 'availability' | 'total') => void;
  pushRecent: (cardId: string) => void;
  reset: () => void;
}

const initial = () => ({
  lastPath: {},
  scroll: {},
  advancedDraft: emptyFilters(),
  commanderDraft: defaultCriteria(),
  basicQuery: '',
  view: { mode: 'image', sort: 'relevance', group: 'none', highlights: false } as ResultsView,
  favorites: [] as string[],
  favoriteDecks: [] as string[],
  shortlist: [] as string[],
  ownershipDisplay: 'availability' as 'availability' | 'total',
  recent: [] as string[],
});

export const useWorkspace = create<WorkspaceState>()(
  persist(
    (set) => ({
      ...initial(),
      setLastPath: (m, path) => set((s) => ({ lastPath: { ...s.lastPath, [m]: path } })),
      saveScroll: (url, a) =>
        set((s) => {
          const scroll = { ...s.scroll, [url]: a };
          const keys = Object.keys(scroll);
          if (keys.length > 50) delete scroll[keys[0]!];
          return { scroll };
        }),
      setAdvancedDraft: (advancedDraft) => set({ advancedDraft }),
      setCommanderDraft: (commanderDraft) => set({ commanderDraft }),
      setBasicQuery: (basicQuery) => set({ basicQuery }),
      setView: (v) => set((s) => ({ view: { ...s.view, ...v } })),
      toggleFavorite: (id) =>
        set((s) => ({ favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [id, ...s.favorites] })),
      toggleFavoriteDeck: (id) =>
        set((s) => ({ favoriteDecks: s.favoriteDecks.includes(id) ? s.favoriteDecks.filter((f) => f !== id) : [...s.favoriteDecks, id] })),
      toggleShortlist: (id) =>
        set((s) => ({ shortlist: s.shortlist.includes(id) ? s.shortlist.filter((f) => f !== id) : [...s.shortlist, id] })),
      setShortlist: (shortlist) => set({ shortlist }),
      setOwnershipDisplay: (ownershipDisplay) => set({ ownershipDisplay }),
      pushRecent: (id) => set((s) => ({ recent: [id, ...s.recent.filter((r) => r !== id)].slice(0, 8) })),
      reset: () => set(initial()),
    }),
    // v2: card color/identity filters became three-state selections; older drafts are discarded safely.
    { name: 'mtgc.workspace', version: 2, migrate: () => initial() as unknown as WorkspaceState },
  ),
);

export const MODULES: { key: ModuleKey; label: string; subtitle: string; path: string; available: boolean; preview?: boolean }[] = [
  { key: 'home', label: 'Home', subtitle: 'Recent and favorites', path: '/', available: true },
  { key: 'anvil', label: 'The Anvil', subtitle: 'Build and upgrade decks', path: '/anvil', available: false },
  { key: 'training', label: 'Training Grounds', subtitle: 'Test and analyze decks', path: '/training', available: false },
  { key: 'explorer', label: 'Explorer', subtitle: 'Discover cards and commanders', path: '/explorer', available: true },
  { key: 'collection', label: 'Collection', subtitle: 'Import what you own', path: '/collection', available: true, preview: true },
  { key: 'battlegrounds', label: 'Battlegrounds', subtitle: 'Play and track games', path: '/battlegrounds', available: false },
  { key: 'rules', label: 'Rules', subtitle: 'Comprehensive rules reference', path: '/rules', available: true, preview: true },
];

export function moduleOfPath(pathname: string): ModuleKey {
  const seg = pathname.split('/')[1] ?? '';
  const m = MODULES.find((x) => x.path === `/${seg}`);
  return m?.key ?? 'home';
}
