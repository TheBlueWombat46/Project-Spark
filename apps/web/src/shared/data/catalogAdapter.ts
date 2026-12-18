/**
 * Real-catalog adapter (M4a). Reads the static snapshot built by services/catalog
 * (`catalog/manifest.json`, `cards.json.gz`, `printings/NN.json.gz`) and answers the
 * same ports as the fixture adapter, so the UI doesn't change. M4b swaps this for
 * an HTTP adapter against our API; the snapshot format is ours, not a provider's.
 *
 * Unknown stays unknown: no combos, popularity or prices exist in this build, and the ports
 * return null / [] for them, never 0. Commander profiles (M7) come from `profiles.json.gz`.
 */
import { SAMPLE_COLLECTION } from '../../fixtures/collection';
import { SAMPLE_RULES } from '../../fixtures/rules';
import { autocomplete, filterCards, haystack } from '../domain/cardSearch';
import { cardOwnership } from '../domain/ownership';
import { useCollection } from '../state/collection';
import { maskFromColors } from '../domain/colors';
import { pickerKeywords } from '../domain/keywords';
import { countCommanders, randomCommander, searchCommanders, suggestRelaxations, type Candidate } from '../domain/commanderSearch';
import {
  PortError,
  type CardFace, type CardIdentity, type CardLayout, type Color, type CommanderReason, type DataSourceInfo,
  type CommanderProfile, type Finish, type PairingKind, type Printing, type Rarity, type Ruling,
} from './contracts';
import type { DataPorts } from './ports';

export const IMAGE_BASE = 'https://cards.scryfall.io/normal/';
const FORMAT = 'mtgc-catalog/1';

/* ---------- Snapshot format (written by services/catalog/mtgc_catalog/build.py) ---------- */

type FaceRow = [string, string, string, string, string, string | null, string | null, string | null, string | null];
export interface CardsFile { format: string; columns: string[]; faceColumns: string[]; rows: unknown[][] }
export interface PrintingsFile { format: string; columns: string[]; cards: Record<string, unknown[][]> }
export interface RulingsFile { format: string; columns: string[]; cards: Record<string, [string, 'wotc' | 'scryfall', string][]> }
/** Commander profiles (framework v0.3), keyed by card ID; written by services/catalog/mtgc_catalog/profiles.py. */
export interface ProfilesFile { format: string; method: string; profiles: Record<string, Omit<CommanderProfile, 'cardId' | 'isSample'>> }
const PROFILE_FORMAT = 'mtgc-profiles/1';

export interface Manifest {
  format: string; buildId: string; scope: 'full' | 'test'; asOf: string | null; builtAt: string; staleAfterHours: number;
  sources: { key: string; provider: string; role: 'primary' | 'secondary'; attribution: string | null; termsUrl: string | null }[];
  counts: { cards: number; commanders: number; pairOnly?: number; printings: number };
  keywords: [string, number][];
  sets?: [string, string, string, number][];
  files: {
    cards: { path: string; sha256: string }; printings: { pattern: string; shards: number };
    rulings?: { pattern: string; shards: number }; profiles?: { path: string };
  };
  unknownByDesign: string[];
}

const toColors = (s: string): Color[] => [...s] as Color[];

/** Decode one card row. Exported for tests. */
export function decodeCard(file: Pick<CardsFile, 'columns'>, row: unknown[]): { card: CardIdentity; shard: number } {
  const r = Object.fromEntries(file.columns.map((c, i) => [c, row[i]])) as Record<string, unknown>;
  const faces = (r.faces as FaceRow[]).map((f): CardFace => ({
    name: f[0], manaCost: f[1], typeLine: f[2], oracleText: f[3], colors: toColors(f[4]),
    ...(f[5] !== null && { power: f[5] }), ...(f[6] !== null && { toughness: f[6] }),
    ...(f[7] !== null && { loyalty: f[7] }), ...(f[8] !== null && { defense: f[8] }),
  }));
  const role = r.commanderRole as 'commander' | 'pair_only' | null;
  const gc = r.gameChanger as number | null;
  const card: CardIdentity = {
    id: r.id as string,
    name: r.name as string,
    faces,
    layout: r.layout as CardLayout,
    identityMask: maskFromColors(toColors(r.identity as string)),
    manaValue: r.manaValue as number,
    types: r.types as string[],
    subtypes: r.subtypes as string[],
    keywords: r.keywords as string[],
    legalities: { commander: (r.commanderLegality === 'restricted' ? 'banned' : r.commanderLegality) as CardIdentity['legalities']['commander'] },
    commanderEligible: role === 'commander',
    pairOnly: role === 'pair_only',
    commanderReason: r.commanderReason as CommanderReason | null,
    commanderBlocked: r.commanderBlocked as 'banned' | 'not_legal' | null,
    pairings: r.pairings as PairingKind[],
    gameChanger: gc === null ? null : gc === 1,
    printingIds: [],
    rarities: r.rarities as Rarity[],
    printingCount: r.printingCount as number,
    images: (r.images as (string | null)[]).map((p) => (p ? IMAGE_BASE + p : null)),
    ...(r.sets !== undefined && { sets: r.sets as string[] }),
    ...(r.finishes !== undefined && { finishes: [...(r.finishes as string)].map((x) => FINISH[x]!).filter(Boolean) }),
  };
  return { card, shard: r.printingShard as number };
}

const FINISH: Record<string, Finish> = { n: 'nonfoil', f: 'foil', e: 'etched' };

export function decodePrintings(file: PrintingsFile, cardId: string): Printing[] {
  const col = (n: string) => file.columns.indexOf(n);
  return (file.cards[cardId] ?? []).map((p) => ({
    id: p[col('id')] as string,
    cardId,
    setCode: p[col('set')] as string,
    setName: p[col('setName')] as string,
    collectorNumber: p[col('collectorNumber')] as string,
    rarity: p[col('rarity')] as Rarity,
    finishes: [...(p[col('finishes')] as string)].map((f) => FINISH[f]!).filter(Boolean),
    releasedAt: p[col('releasedAt')] as string,
    imageUrl: p[col('image')] ? IMAGE_BASE + (p[col('image')] as string) : null,
  }));
}

/** Rule numbers a ruling cites ("see rule 702.19c"), for links to the official rules. */
export function ruleRefsIn(text: string): string[] {
  return [...new Set([...text.matchAll(/\brules? (\d{3}(?:\.\d+[a-z]?)?)/gi)].map((m) => m[1]!))];
}

export function decodeRulings(file: RulingsFile, cardId: string): Ruling[] {
  return (file.cards[cardId] ?? []).map(([date, source, text]) => ({ cardId, date, source, text, ruleRefs: ruleRefsIn(text), isSample: false }));
}

/* ---------- Loading ---------- */

/** Reads a .json.gz file whether or not the host already decompressed it (Content-Encoding: gzip). */
export async function readJson<T>(res: Response): Promise<T> {
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) {
    if (typeof DecompressionStream === 'undefined') throw new PortError('UNSUPPORTED', 'This browser can’t open the card catalog. Please update it.');
    const stream = new Response(buf).body!.pipeThrough(new DecompressionStream('gzip'));
    return JSON.parse(await new Response(stream).text()) as T;
  }
  return JSON.parse(new TextDecoder().decode(buf)) as T;
}

export interface CatalogData {
  manifest: Manifest;
  cards: CardIdentity[];
  byId: Map<string, CardIdentity>;
  shardOf: Map<string, number>;
  commanders: Candidate[];
  profiles: Map<string, CommanderProfile>;
}

export function decodeProfiles(file: ProfilesFile | null): Map<string, CommanderProfile> {
  const out = new Map<string, CommanderProfile>();
  if (!file || file.format !== PROFILE_FORMAT) return out;
  for (const [cardId, p] of Object.entries(file.profiles)) out.set(cardId, { ...p, cardId, isSample: false });
  return out;
}

export function indexCatalog(manifest: Manifest, file: CardsFile, profilesFile: ProfilesFile | null = null): CatalogData {
  if (file.format !== FORMAT || manifest.format !== FORMAT) throw new PortError('FORMAT', 'The card catalog is in a format this version doesn’t understand.');
  const cards: CardIdentity[] = [];
  const byId = new Map<string, CardIdentity>();
  const shardOf = new Map<string, number>();
  for (const row of file.rows) {
    const { card, shard } = decodeCard(file, row);
    cards.push(card);
    byId.set(card.id, card);
    shardOf.set(card.id, shard);
  }
  // Single-commander discovery: only cards that can lead a deck alone (pair-only Backgrounds stay out).
  const profiles = decodeProfiles(profilesFile);
  const commanders = cards.filter((c) => c.commanderEligible).map((card) => ({ card, profile: profiles.get(card.id) ?? null }));
  return { manifest, cards, byId, shardOf, commanders, profiles };
}

/** Precompute normalized search text in small slices while the page is idle, so the first search on a phone isn't slow. */
function warmSearchIndex(cards: CardIdentity[]) {
  let i = 0;
  const step = () => {
    const end = Math.min(i + 1500, cards.length);
    for (; i < end; i++) haystack(cards[i]!);
    if (i < cards.length) setTimeout(step, 0);
  };
  setTimeout(step, 0);
}

export interface CatalogAdapterOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

export function createCatalogPorts(opts: CatalogAdapterOptions = {}): DataPorts & { load(): Promise<CatalogData> } {
  const base = opts.baseUrl ?? new URL('catalog/', document.baseURI).toString();
  const f = opts.fetchImpl ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
  const now = opts.now ?? Date.now;
  let loading: Promise<CatalogData> | null = null;
  const shards = new Map<number, Promise<PrintingsFile>>();
  const rulingShards = new Map<number, Promise<RulingsFile>>();

  const get = async (path: string) => {
    let res: Response;
    try {
      res = await f(base + path);
    } catch {
      throw new PortError('NETWORK', 'The card catalog couldn’t be reached. Check your connection and try again.');
    }
    if (!res.ok) throw new PortError('MISSING', res.status === 404 ? 'The card catalog hasn’t been built for this preview.' : `The card catalog couldn’t be loaded (${res.status}).`);
    return res;
  };

  const load = () => {
    loading ??= (async () => {
      const manifest = await readJson<Manifest>(await get('manifest.json'));
      const profilesPath = manifest.files.profiles?.path;
      const [file, profiles] = await Promise.all([
        get(manifest.files.cards.path).then((r) => readJson<CardsFile>(r)),
        // Profiles are optional: an older catalog, or a failed fetch, leaves every commander "Not yet evaluated".
        profilesPath ? get(profilesPath).then((r) => readJson<ProfilesFile>(r)).catch(() => null) : Promise.resolve(null),
      ]);
      const data = indexCatalog(manifest, file, profiles);
      warmSearchIndex(data.cards);
      return data;
    })().catch((e) => { loading = null; throw e; });
    return loading;
  };

  const printingsOf = async (data: CatalogData, id: string) => {
    const shard = data.shardOf.get(id);
    if (shard === undefined) return [];
    let p = shards.get(shard);
    if (!p) {
      const path = data.manifest.files.printings.pattern.replace('{shard}', String(shard).padStart(2, '0'));
      p = get(path).then((r) => readJson<PrintingsFile>(r));
      p.catch(() => shards.delete(shard));
      shards.set(shard, p);
    }
    return decodePrintings(await p, id);
  };

  const card = (data: CatalogData, id: string) => {
    const c = data.byId.get(id);
    if (!c) throw new PortError('NOT_FOUND', 'This card isn’t in the catalog.');
    return c;
  };

  const source = async (): Promise<DataSourceInfo> => {
    const { manifest: m } = await load();
    const asOf = m.asOf;
    const age = asOf ? (now() - Date.parse(asOf)) / 3.6e6 : Infinity;
    return {
      mode: 'catalog', asOf, buildId: m.buildId, stale: age > m.staleAfterHours,
      sources: [...m.sources].sort((a, b) => (a.role === b.role ? 0 : a.role === 'primary' ? -1 : 1)).map((s) => ({ provider: s.provider, role: s.role, attribution: s.attribution, termsUrl: s.termsUrl }))
        .filter((s, i, a) => a.findIndex((x) => x.provider === s.provider) === i),
      counts: { cards: m.counts.cards, commanders: m.counts.commanders, printings: m.counts.printings },
      unknownByDesign: m.unknownByDesign,
    };
  };

  return {
    mode: 'catalog',
    load,
    catalog: {
      source,
      keywords: async () => pickerKeywords((await load()).manifest.keywords.map(([k]) => k)),
      sets: async () => ((await load()).manifest.sets ?? []).map(([code, name, releasedAt, cardCount]) => ({ code, name, releasedAt, cardCount })),
      autocomplete: async (q) => autocomplete((await load()).cards, q),
      searchCards: async (filters) => {
        const d = await load();
        // Ownership comes from the collection kept in this browser (D-M4b-02); never imported = unknown.
        const col = useCollection.getState();
        const owned = new Set(col.lots.map((l) => l.cardId));
        const items = filterCards(d.cards, [], filters, (id) => (col.importedAt === null ? 'unknown' : owned.has(id) ? 'owned' : 'not_owned'));
        return { items, total: items.length, nextCursor: null };
      },
      getCard: async (id) => {
        const d = await load();
        const c = card(d, id);
        return { card: c, printings: await printingsOf(d, id) };
      },
      getCardsByIds: async (ids) => {
        const d = await load();
        return ids.flatMap((id) => (d.byId.has(id) ? [d.byId.get(id)!] : []));
      },
      getInteractions: async () => [],
    },
    commanders: {
      searchCommanders: async (c) => searchCommanders((await load()).commanders, c),
      countCommanders: async (c) => countCommanders((await load()).commanders, c),
      suggestRelaxations: async (c) => suggestRelaxations((await load()).commanders, c),
      randomCommander: async (c, seed) => randomCommander((await load()).commanders, c, seed),
      getProfile: async (id) => (await load()).profiles.get(id) ?? null,
      getBackgrounds: async () => (await load()).cards.filter((c) => c.pairOnly),
      getCommanders: async () => (await load()).commanders.map((x) => x.card),
    },
    player: {
      getOwnership: async (id) => {
        const col = useCollection.getState();
        if (col.importedAt === null) return { kind: 'unknown' };
        const d = await load();
        const card = d.byId.get(id);
        if (!card) return { kind: 'unknown' };
        const lots = col.lots.filter((l) => l.cardId === id).map(({ id: lotId, printingId, finish, quantity }) => ({ id: lotId, printingId, finish, quantity }));
        // Decks and allocations arrive with The Anvil; until then nothing is allocated.
        return cardOwnership(card, await printingsOf(d, id), { lots, allocations: [], decks: [], plannedDemand: [] });
      },
      getDecks: async () => SAMPLE_COLLECTION.decks.map((d) => ({ ...d })),
    },
    rules: {
      getRulings: async (id) => {
        const d = await load();
        const files = d.manifest.files.rulings;
        const shard = d.shardOf.get(id);
        if (!files || shard === undefined) return [];
        let p = rulingShards.get(shard);
        if (!p) {
          p = get(files.pattern.replace('{shard}', String(shard).padStart(2, '0'))).then((r) => readJson<RulingsFile>(r));
          p.catch(() => rulingShards.delete(shard));
          rulingShards.set(shard, p);
        }
        return decodeRulings(await p, id);
      },
      getRule: async (n) => SAMPLE_RULES.find((r) => r.number === n) ?? null,
      listRules: async () => [...SAMPLE_RULES],
    },
  };
}
