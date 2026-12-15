import { describe, expect, it } from 'vitest';
import type { CardIdentity, Printing } from '../data/contracts';
import { matchRows, nameIndex, parseCsv, parseImport } from './collectionImport';

describe('collection import: reading files (D-M4b-06)', () => {
  it('reads quoted CSV fields with commas, quotes and line breaks', () => {
    expect(parseCsv('a,"b, c","say ""hi"""\n"x\ny",2,3\n')).toEqual([['a', 'b, c', 'say "hi"'], ['x\ny', '2', '3']]);
  });

  it('reads a Moxfield export', () => {
    const csv = '"Count","Tradelist Count","Name","Edition","Condition","Language","Foil","Tags","Last Modified","Collector Number","Alter","Proxy","Purchase Price"\n'
      + '"2","0","Sol Ring","c21","Near Mint","English","","","2025-01-01","263","False","False",""\n'
      + '"1","0","Atraxa, Praetors\' Voice","2xm","Near Mint","English","foil","","2025-01-01","190","False","False",""\n';
    const r = parseImport(csv);
    expect(r.format).toBe('moxfield');
    expect(r.rows).toEqual([
      { line: 2, quantity: 2, name: 'Sol Ring', set: 'C21', number: '263', finish: 'nonfoil' },
      { line: 3, quantity: 1, name: "Atraxa, Praetors' Voice", set: '2XM', number: '190', finish: 'foil' },
    ]);
  });

  it('reads an Archidekt export and ignores full set names', () => {
    const csv = 'Quantity,Name,Finish,Condition,Date Added,Language,Purchase Price,Tags,Edition Name,Edition Code,Multiverse Id,Scryfall ID,MTGO ID,Collector Number\n'
      + '3,Lightning Bolt,Etched,NM,2025-01-01,EN,,,Commander Legends,cmr,,abc,,187\n';
    const r = parseImport(csv);
    expect(r.format).toBe('archidekt');
    expect(r.rows[0]).toMatchObject({ quantity: 3, name: 'Lightning Bolt', set: 'CMR', number: '187', finish: 'etched' });
  });

  it('reads pasted lists and reports lines it cannot read', () => {
    const r = parseImport('Deck\n2 Sol Ring (C21) 263 *F*\n1x Atraxa, Praetors\' Voice\n// comment\nSol Ring\n');
    expect(r.format).toBe('list');
    expect(r.rows).toEqual([
      { line: 2, quantity: 2, name: 'Sol Ring', set: 'C21', number: '263', finish: 'foil' },
      { line: 3, quantity: 1, name: "Atraxa, Praetors' Voice", set: null, number: null, finish: 'nonfoil' },
    ]);
    expect(r.problems).toEqual([{ line: 5, text: 'Sol Ring', reason: expect.stringContaining('quantity') }]);
  });

  it('rejects rows with no name or a bad quantity', () => {
    const r = parseImport('name,quantity\n,2\nSol Ring,zero\n');
    expect(r.rows).toEqual([]);
    expect(r.problems.map((p) => p.line)).toEqual([2, 3]);
  });
});

describe('collection import: matching printings', () => {
  const card = (id: string, name: string, faces: string[] = [name]): CardIdentity => ({
    id, name, faces: faces.map((n) => ({ name: n, manaCost: '', typeLine: '', oracleText: '', colors: [] })), layout: 'normal',
    identityMask: 0, manaValue: 0, types: [], subtypes: [], keywords: [], legalities: { commander: 'legal' },
    commanderEligible: false, gameChanger: false, printingIds: [],
  });
  const pr = (id: string, cardId: string, setCode: string, collectorNumber: string, finishes: Printing['finishes'] = ['nonfoil', 'foil']): Printing =>
    ({ id, cardId, setCode, setName: setCode, collectorNumber, rarity: 'common', finishes });
  const cards = [card('c1', 'Sol Ring'), card('c2', 'Fire // Ice', ['Fire', 'Ice'])];
  const prints: Record<string, Printing[]> = {
    c1: [pr('p-new', 'c1', 'NEW', '1'), pr('p-c21', 'c1', 'C21', '263'), pr('p-c21b', 'c1', 'C21', '264', ['etched'])],
    c2: [pr('p-fi', 'c2', 'MH2', '290')],
  };
  const of = async (id: string) => prints[id] ?? [];
  const row = (name: string, set: string | null = null, number: string | null = null, finish: Printing['finishes'][number] = 'nonfoil') =>
    ({ line: 1, quantity: 1, name, set, number, finish });

  it('prefers set + number, then set, then the newest printing, and says which', async () => {
    const r = await matchRows([row('Sol Ring', 'C21', '263'), row('Sol Ring', 'C21', '999'), row('sol ring')], nameIndex(cards), of);
    expect(r.matched.map((m) => [m.printing.id, m.quality])).toEqual([['p-c21', 'exact'], ['p-c21', 'set'], ['p-new', 'name']]);
  });

  it('matches split and double-faced cards by either face', async () => {
    const r = await matchRows([row('Fire'), row('Fire // Ice')], nameIndex(cards), of);
    expect(r.matched.map((m) => m.card.id)).toEqual(['c2', 'c2']);
  });

  it('reports a finish the printing does not have, and cards not in the catalog', async () => {
    const r = await matchRows([row('Sol Ring', 'C21', '264', 'foil'), row('Not A Card')], nameIndex(cards), of);
    expect(r.matched[0]).toMatchObject({ finishAdjusted: true, row: { finish: 'etched' } });
    expect(r.unmatched.map((u) => u.row.name)).toEqual(['Not A Card']);
  });
});
