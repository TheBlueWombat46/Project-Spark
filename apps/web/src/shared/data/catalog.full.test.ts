// @vitest-environment node
/**
 * Full-catalog checks (M4a acceptance: complete catalog, practical performance).
 * Runs only when public/catalog holds a full build; skipped otherwise (e.g. CI without provider files).
 * Budgets are for this machine class and double as a regression alarm, not a device benchmark.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { emptyFilters } from '../domain/cardSearch';
import { defaultCriteria } from '../domain/commanderSearch';
import { emptySelection } from '../domain/colors';
import { createCatalogPorts } from './catalogAdapter';

const DIR = resolve(__dirname, '../../../public/catalog');
const manifest = existsSync(resolve(DIR, 'manifest.json')) ? JSON.parse(readFileSync(resolve(DIR, 'manifest.json'), 'utf8')) : null;
const full = manifest?.scope === 'full';

const ports = () => createCatalogPorts({
  baseUrl: 'disk:/',
  fetchImpl: (async (u: RequestInfo | URL) => new Response(readFileSync(resolve(DIR, String(u).replace('disk:/', ''))))) as typeof fetch,
});

const time = async <T,>(fn: () => Promise<T>) => { const t = performance.now(); const r = await fn(); return { r, ms: performance.now() - t }; };

describe.skipIf(!full)('full catalog', () => {
  const p = ports();
  const timings: Record<string, number> = {};

  it('loads and indexes the complete catalog', async () => {
    const { r, ms } = await time(() => p.load());
    timings.load = ms;
    expect(r.cards.length).toBe(manifest.counts.cards);
    expect(r.commanders.length).toBe(manifest.counts.commanders);
    expect(r.cards.length).toBeGreaterThan(30000);
    expect(r.commanders.length).toBeGreaterThan(3500);
    expect(ms).toBeLessThan(4000);
  });

  it('searches quickly enough for phones (first and warm runs)', async () => {
    const cases: [string, Parameters<typeof p.catalog.searchCards>[0]][] = [
      ['everything', emptyFilters()],
      ['text: draw a card', { ...emptyFilters(), oracleText: 'draw a card' }],
      ['identity: Golgari only', { ...emptyFilters(), identity: { ...emptySelection(), B: 'required', G: 'required' } }],
      ['keywords: flying + lifelink', { ...emptyFilters(), keywords: ['Flying', 'Lifelink'] }],
      ['type: legendary + mv ≤ 3', { ...emptyFilters(), typeLine: 'legendary', mvMax: '3' }],
    ];
    for (const [label, f] of cases) {
      const cold = await time(() => p.catalog.searchCards(f));
      const warm = await time(() => p.catalog.searchCards(f));
      timings[`cards: ${label}`] = Math.round(cold.ms);
      timings[`cards: ${label} (warm)`] = Math.round(warm.ms);
      expect(warm.ms).toBeLessThan(250);
    }
    const all = await time(() => p.commanders.searchCommanders(defaultCriteria()));
    timings['commanders: any colors'] = Math.round(all.ms);
    expect(all.r.matches.length).toBe(manifest.counts.commanders);
    const ac = await time(() => p.catalog.autocomplete('ur'));
    timings['autocomplete: "ur"'] = Math.round(ac.ms);
    expect(ac.ms).toBeLessThan(250);
    console.log('M4a catalog timings (ms):', JSON.stringify(timings, null, 1));
  });

  it('finds partners across the full catalog', async () => {
    const d = await p.load();
    const by = new Map(d.cards.map((c) => [c.name, c]));
    const pool = d.commanders.map((c) => c.card);
    const { partnerCandidates } = await import('../domain/partners');
    expect(partnerCandidates(by.get('Pir, Imaginative Rascal')!, pool).map((c) => c.name)).toEqual(['Toothy, Imaginary Friend']);
    expect(partnerCandidates(by.get('Tymna the Weaver')!, pool).length).toBeGreaterThan(50);
    expect(partnerCandidates(by.get('Tymna the Weaver')!, pool).map((c) => c.name)).toContain('Thrasios, Triton Hero');
  });

  it('finds well-known commanders across unusual layouts', async () => {
    const d = await p.load();
    const names = new Set(d.commanders.map((c) => c.card.name));
    for (const n of ["Atraxa, Praetors' Voice", 'Esika, God of the Tree // The Prismatic Bridge', 'Grist, the Hunger Tide',
      'Parhelion II', 'Kellan, the Fae-Blooded // Birthright Boon', 'Bruna, the Fading Light']) expect(names.has(n), n).toBe(true);
    for (const n of ['Brisela, Voice of Nightmares', 'Candlekeep Sage', 'Nadu, Winged Wisdom']) expect(names.has(n), n).toBe(false);
  });
});
