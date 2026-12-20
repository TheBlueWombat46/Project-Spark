import { SAMPLE_CARDS, SAMPLE_PRINTINGS } from '../../fixtures/cards';
import { SAMPLE_COLLECTION } from '../../fixtures/collection';
import { __fixture } from '../data/fixtureAdapter';
import { autocomplete, emptyFilters, filterCards, filterConflicts, activeCount, totalActive } from './cardSearch';
import { toCsv } from './exportShortlist';
import { decodeSelection, identityToColors } from './colors';
import { defaultCriteria, randomCommander, searchCommanders, suggestRelaxations, countCommanders } from './commanderSearch';
import { cardOwnership, validateCollection } from './ownership';
import { mulberry32, pickUniform } from './sampler';
import { dependenceOf, groupItems, sortItems } from './sortGroup';

const cands = __fixture.candidates;
const crit = (patch: Partial<ReturnType<typeof defaultCriteria>>) => ({ ...defaultCriteria(), ...patch });

describe('commander search: colors (T22)', () => {
  it('required W returns only mono-white commanders', () => {
    const r = searchCommanders(cands, crit({ colors: decodeSelection('W!') }));
    expect(r.matches.length).toBeGreaterThan(0);
    for (const m of r.matches) expect(identityToColors(m.card.identityMask)).toEqual(['W']);
  });
  it('identity, not card color, decides: Najeela is a red card with WUBRG identity', () => {
    const red = searchCommanders(cands, crit({ colors: decodeSelection('R!') })).matches.map((m) => m.card.id);
    expect(red).not.toContain('najeela');
    const five = searchCommanders(cands, crit({ colors: decodeSelection('W!U!B!R!G!') })).matches.map((m) => m.card.id);
    expect(five).toEqual(expect.arrayContaining(['najeela', 'kenrith', 'ur-dragon']));
  });
  it('multi-face identity combines both faces (Valki is B+R)', () => {
    const ids = searchCommanders(cands, crit({ colors: decodeSelection('B!R!') })).matches.map((m) => m.card.id);
    expect(ids).toContain('valki');
  });
  it('required colorless returns colorless commanders only', () => {
    const ids = searchCommanders(cands, crit({ colors: decodeSelection('C!') })).matches.map((m) => m.card.id).sort();
    expect(ids).toEqual(['karn-golem', 'kozilek-gd']);
  });
  it('blocks the conflicting colorless + colored requirement', () => {
    const r = searchCommanders(cands, crit({ colors: decodeSelection('W!C!') }));
    expect(r.matches).toHaveLength(0);
    expect(r.notices[0]).toMatch(/Colorless can’t be required/);
  });
  it('never returns ineligible cards (T48)', () => {
    const ids = searchCommanders(cands, defaultCriteria()).matches.map((m) => m.card.id);
    expect(ids).not.toContain('jace-tms');
    expect(ids).not.toContain('llanowar');
    expect(ids).toContain('teferi-ta');
  });
});

describe('commander search: playstyles (T27–T31)', () => {
  it('primary filters, and unprofiled commanders go to "Not yet evaluated"', () => {
    const r = searchCommanders(cands, crit({ primary: 'tokens' }));
    expect(r.matches.map((m) => m.card.id).sort()).toEqual(['edgar', 'krenko', 'lathril']);
    for (const m of r.matches) expect(m.profile!.strategies.some((s) => s.tag === 'tokens')).toBe(true);
    const unprofiled = cands.filter((x) => x.card.commanderEligible && !x.profile).map((x) => x.card.id).sort();
    expect(r.notEvaluated.map((m) => m.card.id).sort()).toEqual(unprofiled);
  });
  it('a reviewed profile without the playstyle is left out; an automatic one is "Not yet evaluated"', () => {
    const krenko = cands.find((x) => x.card.id === 'krenko')!;
    const computed = { ...krenko, profile: { ...krenko.profile!, tier: 'computed' as const, strategies: [] } };
    expect(searchCommanders([krenko], crit({ primary: 'control' })).notEvaluated).toHaveLength(0);
    expect(searchCommanders([computed], crit({ primary: 'control' })).notEvaluated).toHaveLength(1);
  });
  it('secondary changes order only, not membership', () => {
    const a = searchCommanders(cands, crit({ primary: 'tokens' })).matches.map((m) => m.card.id).sort();
    const b = searchCommanders(cands, crit({ primary: 'tokens', secondary: 'aristocrats' })).matches;
    expect(b.map((m) => m.card.id).sort()).toEqual(a);
    const krenko = cands.find((x) => x.card.id === 'krenko')!;
    const both = { ...krenko, card: { ...krenko.card, id: 'both' }, profile: { ...krenko.profile!, strategies: [
      ...krenko.profile!.strategies, { name: 'Sacrifice', tag: 'aristocrats' as const, source: 'curated' as const, dependence: null, support: null }] } };
    const top = sortItems(searchCommanders([krenko, both], crit({ primary: 'tokens', secondary: 'aristocrats' })).matches, 'relevance')[0]!;
    expect(top.card.id).toBe('both');
  });
  it('primary "Other" applies no playstyle filter and says so', () => {
    const r = searchCommanders(cands, crit({ primary: 'other', otherText: 'group hug' }));
    expect(r.matches.length + r.notEvaluated.length).toBe(countCommanders(cands, defaultCriteria()));
    expect(r.notices.join(' ')).toMatch(/not used for matching/);
  });
});

describe('preferences: unknown is never zero (T33)', () => {
  it('hard preference hides unknowns and reports them; soft keeps them', () => {
    const base = defaultCriteria();
    const hard = crit({ preferences: { ...base.preferences, resilience: { level: 'high', strictness: 'hard' } } });
    const r = searchCommanders(cands, hard);
    expect(r.unknownForPreferences).toBeGreaterThan(0);
    expect(r.matches.map((m) => m.card.id).sort()).toEqual(['edgar', 'kozilek-gd']);
    for (const m of r.matches) expect(m.profile!.resilience.level).toBe('High');
    const soft = crit({ preferences: { ...base.preferences, resilience: { level: 'high', strictness: 'soft' } } });
    expect(searchCommanders(cands, soft).matches.length).toBe(searchCommanders(cands, base).matches.length);
  });
  it('commander dependence matches exactly, for the primary playstyle only', () => {
    const base = defaultCriteria();
    const r = searchCommanders(cands, crit({ primary: 'tokens', preferences: { ...base.preferences, dependence: { level: 'low', strictness: 'hard' } } }));
    expect(r.matches.map((m) => m.card.id).sort()).toEqual(['edgar', 'krenko', 'lathril']);
    const none = searchCommanders(cands, crit({ preferences: { ...base.preferences, dependence: { level: 'low', strictness: 'hard' } } }));
    expect(none.matches).toHaveLength(0);
  });
  it('unavailable preferences are ignored and said so (D-M7-04)', () => {
    const base = defaultCriteria();
    const r = searchCommanders(cands, crit({ preferences: { ...base.preferences, consistency: { level: 'high', strictness: 'hard' } } }));
    expect(r.matches.length).toBe(searchCommanders(cands, base).matches.length);
    expect(r.notices.join(' ')).toMatch(/Consistency isn’t available yet/);
  });
});

describe('relaxation (T34)', () => {
  it('suggests changes that produce matches', () => {
    const reviewed = cands.filter((x) => x.profile);
    const c = crit({ colors: decodeSelection('W!U!B!R!G!'), primary: 'aristocrats' });
    expect(countCommanders(reviewed, c)).toBe(0);
    const s = suggestRelaxations(reviewed, c);
    expect(s.length).toBeGreaterThan(0);
    for (const r of s) expect(r.count).toBeGreaterThan(0);
  });
});

describe('Chaos sampler (T36–T38)', () => {
  it('always returns an eligible commander that meets hard constraints (1,000 seeds)', () => {
    const c = crit({ colors: decodeSelection('W!B?'), primary: 'aristocrats' });
    const eligible = new Set(searchCommanders(cands, { ...c, secondary: null }).matches.map((m) => m.card.id));
    expect(eligible.size).toBeGreaterThan(0);
    for (let seed = 0; seed < 1000; seed++) {
      const r = randomCommander(cands, c, seed);
      expect(r.kind).toBe('ok');
      if (r.kind === 'ok') expect(eligible.has(r.cardId)).toBe(true);
    }
  });
  it('is reproducible for a seed', () => {
    const c = defaultCriteria();
    expect(randomCommander(cands, c, 42)).toEqual(randomCommander(cands, c, 42));
  });
  it('covers the whole pool roughly uniformly', () => {
    const pool = ['a', 'b', 'c', 'd'];
    const counts: Record<string, number> = {};
    for (let s = 0; s < 4000; s++) { const p = pickUniform(pool, s); counts[p] = (counts[p] ?? 0) + 1; }
    for (const k of pool) expect(counts[k]).toBeGreaterThan(800);
  });
  it('explains an empty pool', () => {
    const r = randomCommander(cands, crit({ colors: decodeSelection('C!'), primary: 'lifegain' }), 1);
    expect(r.kind).toBe('empty');
  });
  it('mulberry32 is deterministic', () => {
    expect(mulberry32(7)()).toBe(mulberry32(7)());
  });
});

describe('sort and group (T41–T42)', () => {
  it('sorts by removal resilience (High first) and dependence (Low first), unknown last', () => {
    const profiled = cands.filter((x) => x.card.commanderEligible);
    const res = sortItems(profiled, 'resilience').map((x) => x.profile?.resilience.level ?? null);
    const rank = (l: string | null) => (l === 'High' ? 0 : l === 'Medium' ? 1 : l === 'Low' ? 2 : 3);
    expect(res.map(rank)).toEqual([...res.map(rank)].sort((a, b) => a - b));
    expect(res.at(-1)).toBeNull();
    const dep = sortItems(profiled, 'dependence', 'tokens').map((x) => dependenceOf(x.profile, 'tokens'));
    const d = (l: string | null) => (l === 'Low' ? 0 : l === 'Medium' ? 1 : l === 'High' ? 2 : 3);
    expect(dep.map(d)).toEqual([...dep.map(d)].sort((a, b) => a - b));
    expect(dep.slice(0, 3).every((l) => l === 'Low')).toBe(true);
  });
  const items = SAMPLE_CARDS.map((card) => ({ card }));
  it('sorts stably with an ID tie-break', () => {
    const a = sortItems(items, 'manaValue');
    const b = sortItems([...items].reverse(), 'manaValue');
    expect(a.map((x) => x.card.id)).toEqual(b.map((x) => x.card.id));
  });
  it('groups by mana value in numeric order', () => {
    const g = groupItems(sortItems(items, 'name'), 'manaValue').map((x) => x.label);
    const nums = g.map((l) => Number(l.split(' ').pop()));
    expect(nums).toEqual([...nums].sort((x, y) => x - y));
  });
});

describe('ownership (T57–T61)', () => {
  const card = (id: string) => SAMPLE_CARDS.find((c) => c.id === id)!;
  const own = (id: string) => cardOwnership(card(id), [...SAMPLE_PRINTINGS], SAMPLE_COLLECTION);
  it('sample collection satisfies the allocation invariants', () => {
    expect(validateCollection(SAMPLE_COLLECTION)).toEqual([]);
  });
  it('0, 1 and 3 owned', () => {
    expect(own('teysa-k')).toMatchObject({ owned: 0, available: 0 });
    expect(own('krenko')).toMatchObject({ owned: 1, available: 1, allocated: 0 });
    expect(own('bolt')).toMatchObject({ owned: 3, available: 3 });
  });
  it('mixed and fully allocated', () => {
    expect(own('sol-ring')).toMatchObject({ owned: 3, allocated: 2, available: 1 });
    expect(own('arcane-signet')).toMatchObject({ owned: 1, allocated: 1, available: 0 });
  });
  it('Planning demand is shown but never reserves copies', () => {
    const o = own('sol-ring');
    expect(o.kind === 'known' && o.plannedDemand[0]?.deck.status).toBe('Planning');
    expect(o).toMatchObject({ allocated: 2 });
  });
  it('unknown collection is not zero', () => {
    expect(cardOwnership(card('krenko'), [...SAMPLE_PRINTINGS], null)).toEqual({ kind: 'unknown' });
  });
  it('validator rejects over-allocation and Planning allocations (T60)', () => {
    const bad = {
      ...SAMPLE_COLLECTION,
      allocations: [
        ...SAMPLE_COLLECTION.allocations,
        { id: 'x1', lotId: 'lot-signet', deckId: 'deck-b', quantity: 1 },
        { id: 'x2', lotId: 'lot-bolt', deckId: 'deck-c', quantity: 1 },
      ],
    };
    const errs = validateCollection(bad);
    expect(errs.some((e) => e.includes('over-allocated'))).toBe(true);
    expect(errs.some((e) => e.includes('Planning deck'))).toBe(true);
  });
});

describe('card search (T16–T19)', () => {
  const all = [...SAMPLE_CARDS];
  const none = () => 'unknown' as const;
  it('autocomplete ranks prefix matches first and matches back faces', () => {
    expect(autocomplete(all, 'kr')[0]!.id).toBe('krenko');
    expect(autocomplete(all, 'tibalt').map((c) => c.id)).toContain('valki');
  });
  it('partial name match', () => {
    expect(filterCards(all, [...SAMPLE_PRINTINGS], { ...emptyFilters(), name: 'drag' }, none).map((c) => c.id)).toContain('ur-dragon');
  });
  it('counts active filters per category and in total', () => {
    const f = { ...emptyFilters(), name: 'a', typeLine: 'Elf', mvMax: '3' };
    expect(activeCount(f, 'identity')).toBe(2);
    expect(activeCount(f, 'characteristics')).toBe(1);
    expect(totalActive(f)).toBe(3);
    expect(totalActive(emptyFilters())).toBe(0);
  });
  it('mana value range and oracle text', () => {
    const r = filterCards(all, [...SAMPLE_PRINTINGS], { ...emptyFilters(), oracleText: 'draw a card', mvMax: '3' }, none);
    expect(r.every((c) => c.manaValue <= 3)).toBe(true);
    expect(r.map((c) => c.id)).toContain('sram');
  });
});

describe('M1b: advanced filters after owner feedback', () => {
  const all = [...SAMPLE_CARDS];
  const pr = [...SAMPLE_PRINTINGS];
  const none = () => 'unknown' as const;
  const run = (patch: Partial<ReturnType<typeof emptyFilters>>) => filterCards(all, pr, { ...emptyFilters(), ...patch }, none).map((c) => c.id);
  it('card color uses three-state rules: required R excludes multicolor and keeps mono red', () => {
    const ids = run({ cardColors: decodeSelection('R!') });
    expect(ids).toContain('bolt');
    expect(ids).toContain('najeela'); // red card
    expect(ids).not.toContain('kaalia');
  });
  it('color identity is a separate filter: Najeela drops out of mono-red identity', () => {
    const ids = run({ identity: decodeSelection('R!') });
    expect(ids).toContain('bolt');
    expect(ids).not.toContain('najeela');
  });
  it('both filters block on the colorless conflict', () => {
    expect(filterConflicts({ ...emptyFilters(), identity: decodeSelection('W!C!') })).toHaveLength(1);
    expect(run({ identity: decodeSelection('W!C!') })).toEqual([]);
  });
  it('all chosen keywords must be present', () => {
    const ids = run({ keywords: ['Flying', 'Lifelink'] });
    expect(ids).toEqual(['atraxa']);
  });
  it('toughness range', () => {
    const ids = run({ touMin: '5', touMax: '5' });
    expect(ids).toEqual(expect.arrayContaining(['sheoldred', 'kenrith', 'tatyova']));
    expect(ids).not.toContain('krenko');
  });
  it('Game Changer yes/no', () => {
    expect(run({ gameChanger: 'yes' }).sort()).toEqual(['rhystic', 'tithe']);
    expect(run({ gameChanger: 'no' })).not.toContain('rhystic');
  });
  it('active counts treat a color selection as one filter', () => {
    const f = { ...emptyFilters(), cardColors: decodeSelection('R!'), identity: decodeSelection('R?'), keywords: ['Flying'] };
    expect(activeCount(f, 'identity')).toBe(2);
    expect(activeCount(f, 'abilities')).toBe(1);
  });
});

describe('M1b: ownership detail and export', () => {
  it('per-printing lots and deck allocations', () => {
    const card = SAMPLE_CARDS.find((c) => c.id === 'sol-ring')!;
    const o = cardOwnership(card, [...SAMPLE_PRINTINGS], SAMPLE_COLLECTION);
    if (o.kind !== 'known') throw new Error('expected known');
    const p1 = o.byPrinting.find((p) => p.printingId === 'sol-ring-p1')!;
    expect(p1).toMatchObject({ owned: 2, allocated: 2, available: 0 });
    expect(p1.allocations.map((a) => a.deck.status).sort()).toEqual(['Building', 'Built']);
  });
  it('CSV keeps unknown values as "unknown"', () => {
    const rows = __fixture.candidates.filter((c) => ['omnath-mana', 'kozilek-gd'].includes(c.card.id));
    const csv = toCsv(rows);
    expect(csv.split('\n')).toHaveLength(3);
    expect(csv).toContain('unknown');
    expect(csv).toContain('not yet evaluated');
  });
});
