// @vitest-environment node
/**
 * M4a: the real-catalog adapter against the committed mini catalog
 * (contracts/test-vectors/catalog-mini, built from real Scryfall/MTGJSON records).
 * Expectations come from the hand-written commander-eligibility vectors shared with the Python build.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { emptyFilters } from '../domain/cardSearch';
import { defaultCriteria } from '../domain/commanderSearch';
import { emptySelection, maskFromColors } from '../domain/colors';
import type { CardIdentity, Color } from './contracts';
import { createCatalogPorts, readJson } from './catalogAdapter';

const ROOT = resolve(__dirname, '../../../../../contracts/test-vectors');
const MINI = resolve(ROOT, 'catalog-mini');
const VECTORS = JSON.parse(readFileSync(resolve(ROOT, 'commander-eligibility.json'), 'utf8')) as {
  excluded: { name: string }[];
  cards: { name: string; layout: string; identity: string; role: string | null; reason: string | null; blocked: string | null; pairings: string[]; faces?: number; gameChanger?: boolean }[];
};

const diskFetch = (calls: string[] = [], { plain = false } = {}) => (async (url: RequestInfo | URL) => {
  const path = String(url).replace('mini:/', '');
  calls.push(path);
  try {
    const buf = readFileSync(resolve(MINI, path));
    // plain = a host that already decompressed .gz (Content-Encoding: gzip)
    return new Response(plain && path.endsWith('.gz') ? (await import('node:zlib')).gunzipSync(buf) : buf);
  } catch {
    return new Response('not found', { status: 404 });
  }
}) as typeof fetch;

const ports = (opts: Parameters<typeof createCatalogPorts>[0] = {}) =>
  createCatalogPorts({ baseUrl: 'mini:/', fetchImpl: diskFetch(), now: () => Date.parse('2026-12-14T12:00:00Z'), ...opts });

const byName = async () => {
  const d = await ports().load();
  return new Map(d.cards.map((c) => [c.name, c]));
};

const mask = (s: string) => maskFromColors([...s] as Color[]);

describe('catalog adapter: unusual layouts and commander rules', () => {
  it.each(VECTORS.cards)('$name', async (v) => {
    const c = (await byName()).get(v.name) as CardIdentity;
    expect(c, `${v.name} is in the catalog`).toBeDefined();
    expect(c.layout).toBe(v.layout);
    expect(c.identityMask).toBe(mask(v.identity));
    expect(c.commanderEligible).toBe(v.role === 'commander');
    expect(c.pairOnly).toBe(v.role === 'pair_only');
    expect(c.commanderReason ?? null).toBe(v.reason);
    expect(c.commanderBlocked ?? null).toBe(v.blocked);
    expect(c.pairings).toEqual(v.pairings);
    if (v.faces) expect(c.faces).toHaveLength(v.faces);
    if (v.gameChanger !== undefined) expect(c.gameChanger).toBe(v.gameChanger);
  });

  it('keeps tokens, art cards and digital-only cards out', async () => {
    const names = await byName();
    for (const x of VECTORS.excluded) expect(names.has(x.name)).toBe(false);
  });

  it('uses internal IDs, never provider IDs', async () => {
    const d = await ports().load();
    for (const c of d.cards) expect(c.id).toMatch(/^c[a-z2-7]{16}$/);
  });
});

describe('catalog adapter: commander discovery', () => {
  it('offers every eligible commander, and only those', async () => {
    const p = ports();
    const r = await p.commanders.searchCommanders(defaultCriteria());
    const names = r.matches.map((m) => m.card.name).sort();
    const expected = VECTORS.cards.filter((v) => v.role === 'commander').map((v) => v.name).sort();
    expect(names).toEqual(expected);
    expect(names).not.toContain('Candlekeep Sage');          // Background: second commander only
    expect(names).not.toContain('Nadu, Winged Wisdom');      // banned
    expect(names).not.toContain('Brisela, Voice of Nightmares'); // meld result
  });

  it('applies the approved color rules to real identities', async () => {
    const p = ports();
    const colors = { ...emptySelection(), W: 'required' as const, B: 'required' as const, R: 'optional' as const };
    const r = await p.commanders.searchCommanders({ ...defaultCriteria(), colors });
    expect(r.matches.map((m) => m.card.name).sort()).toEqual(['Abigale, Poet Laureate // Heroic Stanza', 'Alesha, Who Smiles at Death', 'Tymna the Weaver']);
    const colorless = await p.commanders.searchCommanders({ ...defaultCriteria(), colors: { ...emptySelection(), C: 'required' } });
    expect(colorless.matches.map((m) => m.card.name).sort()).toEqual(['Kozilek, the Great Distortion']);
  });

  it('loads profiles: reviewed for the benchmark commanders, automatic for the rest (M7)', async () => {
    const p = ports();
    const by = await byName();
    const reviewed = await p.commanders.getProfile(by.get("K'rrik, Son of Yawgmoth")!.id);
    expect(reviewed).toMatchObject({ tier: 'curated', isSample: false, stale: false, resilience: { level: 'Low', source: 'curated' } });
    expect(reviewed!.strategies[0]!.dependence).toMatchObject({ level: 'Medium', confidence: 'Medium' });
    const auto = await p.commanders.getProfile(by.get('Shorikai, Genesis Engine')!.id);
    expect(auto).toMatchObject({ tier: 'computed', floor: null, ceiling: null, goodStuff: false });
    expect(auto!.strategies.every((s) => s.source === 'suggested' && s.dependence === null)).toBe(true);
    expect(await p.commanders.getProfile(by.get('Sol Ring')!.id)).toBeNull();
  });

  it('a primary playstyle matches tagged strategies; unknown commanders stay "not yet evaluated"', async () => {
    const p = ports();
    const r = await p.commanders.searchCommanders({ ...defaultCriteria(), primary: 'tokens' });
    expect(r.matches.length).toBeGreaterThan(0);
    for (const m of r.matches) expect(m.profile!.strategies.some((s) => s.tag === 'tokens')).toBe(true);
    for (const m of r.notEvaluated) expect(m.profile?.tier ?? 'computed').toBe('computed');
    expect(r.matches.length + r.notEvaluated.length).toBeLessThan(VECTORS.cards.filter((v) => v.role === 'commander').length);
  });

  it('hides commanders when a required preference is unknown, and says so', async () => {
    const p = ports();
    const c = defaultCriteria();
    c.preferences.dependence = { level: 'high', strictness: 'hard' };
    const r = await p.commanders.searchCommanders(c);
    expect(r.matches).toHaveLength(0);
    expect(r.unknownForPreferences).toBeGreaterThan(0);
    const relax = await p.commanders.suggestRelaxations(c);
    expect(relax[0]?.label).toMatch(/preference instead of a requirement/);
  });

  it('offers Backgrounds only through getBackgrounds, never as commanders (D-M4a-03)', async () => {
    const p = ports();
    expect((await p.commanders.getBackgrounds()).map((c) => c.name)).toEqual(['Candlekeep Sage']);
  });

  it('finds partners on real cards', async () => {
    const p = ports();
    const by = await byName();
    const pool = await p.commanders.getCommanders();
    const { partnerCandidates } = await import('../domain/partners');
    expect(partnerCandidates(by.get('Tymna the Weaver')!, pool).map((c) => c.name)).toEqual(['Sakashima of a Thousand Faces']);
    expect(partnerCandidates(by.get('Rose Tyler')!, pool).map((c) => c.name)).toEqual(['The Tenth Doctor']);
    expect(partnerCandidates(by.get('Pir, Imaginative Rascal')!, pool)).toEqual([]); // Toothy isn't in the mini catalog
  });

  it('Chaos draws from eligible commanders only', async () => {
    const p = ports();
    const r = await p.commanders.randomCommander(defaultCriteria(), 7);
    expect(r.kind).toBe('ok');
    if (r.kind === 'ok') {
      const c = (await p.catalog.getCard(r.cardId)).card;
      expect(c.commanderEligible).toBe(true);
    }
  });
});

describe('catalog adapter: card search on real cards', () => {
  const search = async (f: Partial<ReturnType<typeof emptyFilters>>) =>
    (await ports().catalog.searchCards({ ...emptyFilters(), ...f })).items.map((c) => c.name);

  it('finds a face of a multi-face card by name', async () => {
    expect(await search({ name: 'insectile' })).toEqual(['Delver of Secrets // Insectile Aberration']);
    expect(await search({ name: 'stomp' })).toEqual(['Bonecrusher Giant // Stomp']);
  });

  it('matches split-card identity and every-keyword rules', async () => {
    const identity = { ...emptySelection(), U: 'required' as const, R: 'required' as const };
    expect(await search({ identity })).toContain('Fire // Ice');
    const both = await search({ keywords: ['Partner', 'Menace'] });
    expect(both).toEqual(['Sophina, Spearsage Deserter']);
  });

  it('treats Game Changer as yes / no, and rarity across printings', async () => {
    expect(await search({ gameChanger: 'yes' })).toEqual(['Rhystic Study']);
    expect(await search({ gameChanger: 'no' })).toContain('Sol Ring');
    const mythics = await search({ rarity: 'mythic' });
    expect(mythics).toContain("Atraxa, Praetors' Voice");
    expect(mythics).not.toContain('Lightning Bolt');
  });

  it('reads power and toughness from the front face only', async () => {
    expect(await search({ powMin: '9' })).toEqual(expect.arrayContaining(['Kozilek, the Great Distortion', 'Brisela, Voice of Nightmares']));
    // Bushi Tenderfoot is 1/1; only its flipped side, Kenzo, is 3/4.
    const three = await search({ powMin: '3' });
    expect(three).not.toContain('Bushi Tenderfoot // Kenzo the Hardhearted');
    expect(three).toContain('Bonecrusher Giant // Stomp');
  });

  it('filters by set and finish across paper printings (M4b item 4)', async () => {
    const p = ports();
    const bolt = (await byName()).get('Lightning Bolt')!;
    const code = bolt.sets![0]!;
    expect(await search({ set: code })).toContain('Lightning Bolt');
    expect(await search({ set: code.toLowerCase() })).toContain('Lightning Bolt');   // case doesn't matter
    expect(await search({ set: 'NOTASET' })).toEqual([]);
    const etched = await search({ finish: 'etched' });
    const by = await byName();
    expect(etched.length).toBeGreaterThan(0);
    expect(etched.every((n) => by.get(n)!.finishes!.includes('etched'))).toBe(true);
    const sets = await p.catalog.sets();
    expect(sets.some((x) => x.code === code)).toBe(true);
    expect(sets.map((x) => x.releasedAt)).toEqual([...sets.map((x) => x.releasedAt)].sort().reverse());
  });

  it('uses the imported collection for ownership; never imported means unknown (D-M4b-02)', async () => {
    const { useCollection } = await import('../state/collection');
    const p = ports();
    const by = await byName();
    const atraxa = by.get("Atraxa, Praetors' Voice")!;
    const printing = (await p.catalog.getCard(atraxa.id)).printings[0]!;
    useCollection.setState({ importedAt: '2026-12-15T00:00:00Z', source: 'test', lots: [
      { id: `${printing.id}:foil`, printingId: printing.id, cardId: atraxa.id, name: atraxa.name, setCode: printing.setCode, collectorNumber: printing.collectorNumber, finish: 'foil', quantity: 2 },
    ] });
    const o = await p.player.getOwnership(atraxa.id);
    expect(o).toMatchObject({ kind: 'known', owned: 2, allocated: 0, available: 2 });
    expect(await search({ ownership: 'owned' })).toEqual(["Atraxa, Praetors' Voice"]);
    expect(await search({ ownership: 'not_owned' })).not.toContain("Atraxa, Praetors' Voice");
    expect((await p.player.getOwnership(by.get('Sol Ring')!.id))).toMatchObject({ kind: 'known', owned: 0 });
    useCollection.getState().clear();
    expect(await p.player.getOwnership(atraxa.id)).toEqual({ kind: 'unknown' });
  });

  it('reports ownership as unknown, so ownership filters match nothing', async () => {
    expect(await search({ ownership: 'owned' })).toEqual([]);
    expect(await search({ ownership: 'not_owned' })).toEqual([]);
    const p = ports();
    expect(await p.player.getOwnership('anything')).toEqual({ kind: 'unknown' });
  });

  it('offers only combat and protection keywords in the picker (D-M4a-11)', async () => {
    const kws = await ports().catalog.keywords();
    expect(kws).toEqual(expect.arrayContaining(['Flying', 'Lifelink', 'Menace']));
    for (const k of ['Partner', 'Investigate', 'Landfall', 'Prototype']) expect(kws).not.toContain(k);
  });

  it('autocompletes over the catalog', async () => {
    const r = await ports().catalog.autocomplete('atra');
    expect(r[0]?.name).toBe("Atraxa, Praetors' Voice");
  });
});

describe('catalog adapter: card detail, provenance and loading', () => {
  it('loads printings lazily from one shard, newest first, with linked images', async () => {
    const calls: string[] = [];
    const p = ports({ fetchImpl: diskFetch(calls) });
    const d = await p.load();
    const atraxa = d.cards.find((c) => c.name === "Atraxa, Praetors' Voice")!;
    expect(calls.filter((c) => c.startsWith('printings/'))).toHaveLength(0);
    const { printings } = await p.catalog.getCard(atraxa.id);
    expect(calls.filter((c) => c.startsWith('printings/'))).toHaveLength(1);
    expect(printings.length).toBe(atraxa.printingCount);
    const dates = printings.map((x) => x.releasedAt!);
    expect([...dates].sort().reverse()).toEqual(dates);
    expect(printings.every((x) => x.id.startsWith('p'))).toBe(true);
    expect(atraxa.images?.[0]).toMatch(/^https:\/\/cards\.scryfall\.io\/normal\//);
  });

  it('gives double-faced cards one image per face, split cards one image', async () => {
    const names = await byName();
    expect(names.get('Nissa, Vastwood Seer // Nissa, Sage Animist')!.images).toHaveLength(2);
    expect(names.get('Fire // Ice')!.images).toHaveLength(1);
  });

  it('reports source, freshness and what is unknown by design', async () => {
    const s = await ports().catalog.source();
    expect(s.mode).toBe('catalog');
    expect(s.asOf).toMatch(/^2026-12-13/);
    expect(s.sources.map((x) => x.provider)).toEqual(['Scryfall', 'MTGJSON']);
    expect(s.stale).toBe(false);
    expect(s.unknownByDesign).toEqual(expect.arrayContaining(['popularity', 'prices', 'combos']));
    const later = await ports({ now: () => Date.parse('2026-12-20T00:00:00Z') }).catalog.source();
    expect(later.stale).toBe(true);
  });

  it('reads .gz files whether or not the host already decompressed them', async () => {
    const plain = createCatalogPorts({ baseUrl: 'mini:/', fetchImpl: diskFetch([], { plain: true }) });
    expect((await plain.load()).cards.length).toBe(VECTORS.cards.length);
    expect(await readJson(new Response(gzipSync(Buffer.from('{"a":1}'))))).toEqual({ a: 1 });
  });

  it('fails clearly when the catalog is missing, and recovers on retry', async () => {
    let n = 0;
    const flaky = (async (url: RequestInfo | URL) => (n++ === 0 ? new Response('', { status: 404 }) : diskFetch()(url))) as typeof fetch;
    const p = createCatalogPorts({ baseUrl: 'mini:/', fetchImpl: flaky });
    await expect(p.catalog.searchCards(emptyFilters())).rejects.toThrow(/hasn’t been built/);
    expect((await p.catalog.searchCards(emptyFilters())).total).toBe(VECTORS.cards.length);
    await expect(p.catalog.getCard('cnotarealid000000')).rejects.toThrow(/isn’t in the catalog/);
  });

  it('returns no combos rather than inventing them', async () => {
    const p = ports();
    const id = (await p.load()).cards[0]!.id;
    expect(await p.catalog.getInteractions(id)).toEqual([]);
  });

  it('loads official rulings per card, oldest first, from one shard (D-M4b-03)', async () => {
    const calls: string[] = [];
    const p = ports({ fetchImpl: diskFetch(calls) });
    const atraxa = (await p.load()).cards.find((c) => c.name === "Atraxa, Praetors' Voice")!;
    const r = await p.rules.getRulings(atraxa.id);
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((x) => !x.isSample && (x.source === 'wotc' || x.source === 'scryfall'))).toBe(true);
    expect(r.map((x) => x.date)).toEqual([...r.map((x) => x.date)].sort());
    expect(calls.filter((c) => c.startsWith('rulings/'))).toHaveLength(1);
    const s = await p.catalog.source();
    expect(s.unknownByDesign).not.toContain('rulings');
  });

  it('finds the rule numbers a ruling cites', async () => {
    const { ruleRefsIn } = await import('./catalogAdapter');
    expect(ruleRefsIn('See rule 702.19c, and rules 613 for layers.')).toEqual(['702.19c', '613']);
    expect(ruleRefsIn('It deals 3 damage.')).toEqual([]);
  });
});
