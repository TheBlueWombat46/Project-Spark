"""M4a catalog build tests: real-record fixtures, commander rules, IDs, determinism, gates."""
import gzip
import hashlib
import json
import shutil
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from mtgc_catalog import build as B  # noqa: E402
from mtgc_catalog.adapters.scryfall import AdapterError  # noqa: E402

FIX = ROOT / 'tests' / 'fixtures'
VECTORS = json.loads((ROOT.parents[1] / 'contracts' / 'test-vectors' / 'commander-eligibility.json').read_text())
NOW = '2026-12-13T23:59:00Z'


def run(src, out, db=None, **kw):
    return B.build(src, out, db, 'test', 1, kw.get('accept_hold', False), None, now=NOW)


def rows(out):
    d = json.loads(gzip.open(out / 'cards.json.gz').read())
    return [dict(zip(d['columns'], r)) for r in d['rows']]


@pytest.fixture
def built(tmp_path):
    m = run(FIX, tmp_path / 'cat', tmp_path / 'c.sqlite')
    return m, {r['name']: r for r in rows(tmp_path / 'cat')}, tmp_path


def copy_fixtures(tmp_path):
    d = tmp_path / 'src'
    shutil.copytree(FIX, d)
    return d


def relock(d):
    lock = json.loads((d / 'sources.lock.json').read_text())
    for f in lock['files']:
        f['sha256'] = B.sha256_file(d / f['file'])
    (d / 'sources.lock.json').write_text(json.dumps(lock))


@pytest.mark.parametrize('case', VECTORS['cards'], ids=lambda c: c['name'])
def test_commander_rules_and_layouts(built, case):
    _, by_name, _ = built
    r = by_name[case['name']]
    assert r['layout'] == case['layout']
    assert r['identity'] == case['identity']
    assert r['commanderRole'] == case['role']
    assert r['commanderReason'] == case['reason']
    assert r['commanderBlocked'] == case['blocked']
    assert r['pairings'] == case['pairings']
    if 'faces' in case:
        assert len(r['faces']) == case['faces']
    if 'manaValue' in case:
        assert r['manaValue'] == case['manaValue']
    if 'gameChanger' in case:
        assert r['gameChanger'] == int(case['gameChanger'])


def test_excluded_cards_never_reach_the_catalog(built):
    m, by_name, _ = built
    for x in VECTORS['excluded']:
        assert x['name'] not in by_name, x['why']
    assert m['counts']['excluded'] == {'nonGameLayout': 2, 'noPaperPrinting': 1}
    assert m['counts']['cards'] == len(VECTORS['cards'])


def test_multi_face_cards_keep_every_face_and_image(built):
    _, by_name, _ = built
    nissa = by_name['Nissa, Vastwood Seer // Nissa, Sage Animist']
    assert [f[0] for f in nissa['faces']] == ['Nissa, Vastwood Seer', 'Nissa, Sage Animist']
    assert nissa['faces'][1][7] is not None            # back face loyalty
    assert len(nissa['images']) == 2 and all(nissa['images'])
    fire = by_name['Fire // Ice']
    assert len(fire['images']) == 1                    # one image for both halves
    assert fire['types'] == ['Instant']


def test_printings_are_paper_only_and_sharded(built):
    m, by_name, tmp = built
    total = 0
    for r in by_name.values():
        shard = json.loads(gzip.open(tmp / 'cat' / 'printings' / f"{r['printingShard']:02d}.json.gz").read())
        ps = shard['cards'][r['id']]
        assert len(ps) == r['printingCount'] >= 1
        total += len(ps)
        dates = [p[5] for p in ps]
        assert dates == sorted(dates, reverse=True)
    assert total == m['counts']['printings']


def test_ids_are_internal_deterministic_and_stable(tmp_path):
    m1 = run(FIX, tmp_path / 'a', tmp_path / 'x.sqlite')
    m2 = run(FIX, tmp_path / 'b')                          # fresh store: same files give the same IDs
    assert m1['files']['cards']['contentSha256'] == m2['files']['cards']['contentSha256']
    assert m1['files']['printings']['contentSha256'] == m2['files']['printings']['contentSha256']
    ids = [r['id'] for r in rows(tmp_path / 'a')]
    assert all(i.startswith('c') and len(i) == 17 for i in ids)
    assert not any('-' in i for i in ids)                  # no provider UUIDs leak into our IDs
    m3 = run(FIX, tmp_path / 'a', tmp_path / 'x.sqlite')    # rebuild on the same store
    assert m3['diff'] == {'added': 0, 'changed': 0, 'removed': 0, 'previous': len(ids), 'gameChangerChanged': [], 'legalityChanged': []}


def test_disappearance_hold_and_retirement(tmp_path):
    run(FIX, tmp_path / 'cat', tmp_path / 's.sqlite')
    src = copy_fixtures(tmp_path)
    lines = (src / 'oracle_cards.jsonl').read_text().splitlines(keepends=True)
    (src / 'oracle_cards.jsonl').write_text(''.join(lines[3:]))   # 3 of 48 cards vanish (> 2%)
    relock(src)
    before = (tmp_path / 'cat' / 'cards.json.gz').read_bytes()
    with pytest.raises(B.Held):
        run(src, tmp_path / 'cat', tmp_path / 's.sqlite')
    assert (tmp_path / 'cat' / 'cards.json.gz').read_bytes() == before      # nothing published
    m = run(src, tmp_path / 'cat', tmp_path / 's.sqlite', accept_hold=True)
    assert m['retired'] >= 1 and m['diff']['removed'] >= 1


def test_checksum_mismatch_is_rejected(tmp_path):
    src = copy_fixtures(tmp_path)
    with open(src / 'oracle_cards.jsonl', 'a') as fh:
        fh.write('\n')
    with pytest.raises(B.Rejected, match='checksum'):
        run(src, tmp_path / 'cat')


def test_corrupt_or_incomplete_records_are_rejected(tmp_path):
    src = copy_fixtures(tmp_path)
    with open(src / 'oracle_cards.jsonl', 'a') as fh:
        fh.write('{"name": "Broken", "layout": "normal"}\n')
    relock(src)
    with pytest.raises(AdapterError, match='missing'):
        run(src, tmp_path / 'cat')
    (src / 'oracle_cards.jsonl').write_text((FIX / 'oracle_cards.jsonl').read_text() + '{not json\n')
    relock(src)
    with pytest.raises(AdapterError, match='not valid JSON'):
        run(src, tmp_path / 'cat2')


def test_field_policy_fails_closed(monkeypatch):
    policy = json.loads(B.POLICY_PATH.read_text())
    del policy['fields']['images']
    with pytest.raises(B.Rejected, match='images'):
        B.check_policy(policy)
    policy = json.loads(B.POLICY_PATH.read_text())
    policy['fields']['name']['paid'] = True
    with pytest.raises(B.Rejected, match='paid'):
        B.check_policy(policy)


def test_reconciliation_matches_and_logs_conflicts(tmp_path):
    m = run(FIX, tmp_path / 'cat')
    r = m['reconciliation']
    assert r['used'] and r['conflicts'] == 0 and r['matched'] == len(VECTORS['cards'])
    src = copy_fixtures(tmp_path)
    data = json.loads((src / 'AtomicCards.json').read_text())
    data['data']['Lightning Bolt'][0]['colorIdentity'] = ['U']
    (src / 'AtomicCards.json').write_text(json.dumps(data))
    relock(src)
    m2 = run(src, tmp_path / 'cat2')
    assert m2['reconciliation']['conflictsByField'] == {'identity': 1}
    bolt = {r['name']: r for r in rows(tmp_path / 'cat2')}['Lightning Bolt']
    assert bolt['identity'] == 'R'                          # the primary source wins


def test_manifest_records_provenance_and_unknowns(built):
    m, _, _ = built
    assert m['asOf'].startswith('2026-12-13')
    roles = {s['key']: s for s in m['sources']}
    assert roles['scryfall-oracle']['role'] == 'primary' and roles['mtgjson-atomic']['role'] == 'secondary'
    assert all(len(s['sha256']) == 64 for s in m['sources'])
    assert m['profiles']['computed'] + m['profiles']['curated'] == m['counts']['commanders'] + m['counts']['pairOnly']  # M7
    for k in ('popularity', 'prices', 'combos'):
        assert k in m['unknownByDesign']
    assert all(not v['paid'] for k, v in m['fieldPolicy']['fields'].items() if v['source'] != 'companion')


def test_committed_mini_catalog_matches_a_fresh_build(tmp_path):
    """contracts/test-vectors/catalog-mini is what the web adapter tests read. Rebuild it with:
    SOURCE_DATE_EPOCH=1765670340 python3 -m mtgc_catalog.build --sources tests/fixtures --out ../../contracts/test-vectors/catalog-mini --scope test"""
    committed = json.loads((ROOT.parents[1] / 'contracts' / 'test-vectors' / 'catalog-mini' / 'manifest.json').read_text())
    fresh = run(FIX, tmp_path / 'cat')
    content = lambda m: (m['files']['cards']['contentSha256'], m['files']['printings']['contentSha256'])
    assert content(committed) == content(fresh), 'Rebuild contracts/test-vectors/catalog-mini (command in this docstring)'


def test_hold_limit_is_half_a_percent_and_official_updates_are_reported(tmp_path):
    assert B.HOLD_RATIO == 0.005
    run(FIX, tmp_path / 'cat', tmp_path / 's.sqlite')
    src = copy_fixtures(tmp_path)
    lines = (src / 'oracle_cards.jsonl').read_text().splitlines(keepends=True)
    out = []
    for line in lines:
        rec = json.loads(line)
        if rec['name'] == 'Sol Ring':
            rec['game_changer'] = True                    # an official list update
        if rec['name'] == 'Nadu, Winged Wisdom':
            rec['legalities']['commander'] = 'legal'      # an unban
        out.append(json.dumps(rec) + '\n')
    (src / 'oracle_cards.jsonl').write_text(''.join(out))
    relock(src)
    m = run(src, tmp_path / 'cat', tmp_path / 's.sqlite')  # not held: nothing disappeared
    assert m['diff']['gameChangerChanged'] == ['Sol Ring']
    assert m['diff']['legalityChanged'] == ['Nadu, Winged Wisdom']


def test_daily_run_compares_with_the_live_catalog_when_there_is_no_store(tmp_path):
    """M4b item 7: GitHub Actions has no database, so it diffs against the published site's card list."""
    B.build(FIX, tmp_path / 'live', None, 'test', 1, False, None, now=NOW)
    same = B.build(FIX, tmp_path / 'same', None, 'test', 1, False, None, now=NOW, previous=tmp_path / 'live')
    assert {k: same['diff'][k] for k in ('added', 'changed', 'removed')} == {'added': 0, 'changed': 0, 'removed': 0}
    assert same['diff']['previous'] == same['counts']['cards']

    src = copy_fixtures(tmp_path)
    out = []
    for line in (src / 'oracle_cards.jsonl').read_text().splitlines(keepends=True):
        rec = json.loads(line)
        if rec['name'] == 'Sol Ring':
            rec['game_changer'] = True
        if rec['name'] == 'Lightning Bolt':
            continue                                      # one card disappears
        out.append(json.dumps(rec) + '\n')
    (src / 'oracle_cards.jsonl').write_text(''.join(out))
    relock(src)
    with pytest.raises(B.Held):                           # 1 of a few hundred is over 0.5%: the live site stays as it is
        B.build(src, tmp_path / 'next', None, 'test', 1, False, None, now=NOW, previous=tmp_path / 'live')
    m = B.build(src, tmp_path / 'next', None, 'test', 1, True, None, now=NOW, previous=tmp_path / 'live')
    assert m['diff']['removed'] == 1 and m['diff']['removedNames'] == ['Lightning Bolt']
    assert m['diff']['gameChangerChanged'] == ['Sol Ring']


def test_image_tokens_and_storage_slots_are_not_changes():
    cols = ['id', 'name', 'gameChanger', 'commanderLegality', 'images', 'printingShard', 'manaValue']
    a = B.published_index(cols, [['c1', 'X', 0, 'legal', ['a.jpg?1'], 3, 1]])
    b = B.published_index(cols, [['c1', 'X', 0, 'legal', ['a.jpg?2'], 9, 1]])
    c = B.published_index(cols, [['c1', 'X', 0, 'legal', ['a.jpg?1'], 3, 2]])
    assert a == b and a != c


def test_rulings_are_grouped_per_card_and_shipped_by_shard(built):
    m, by_name, tmp = built
    assert 'rulings' not in m['unknownByDesign']
    assert m['counts']['rulings'] > 0
    atraxa = by_name["Atraxa, Praetors' Voice"]
    shard = json.loads(gzip.open(tmp / 'cat' / 'rulings' / f"{atraxa['printingShard']:02d}.json.gz").read())
    rows = shard['cards'][atraxa['id']]
    assert shard['columns'] == ['date', 'source', 'text']
    assert rows and all(r[1] in ('wotc', 'scryfall') for r in rows)
    assert [r[0] for r in rows] == sorted(r[0] for r in rows)
    total = sum(len(v) for i in range(64)
                for v in json.loads(gzip.open(tmp / 'cat' / 'rulings' / f'{i:02d}.json.gz').read())['cards'].values())
    assert total == m['counts']['rulings']


def test_rulings_are_optional(tmp_path):
    src = copy_fixtures(tmp_path)
    lock = json.loads((src / 'sources.lock.json').read_text())
    lock['files'] = [f for f in lock['files'] if f['role'] != 'scryfall-rulings']
    (src / 'sources.lock.json').write_text(json.dumps(lock))
    m = run(src, tmp_path / 'cat')
    assert 'rulings' in m['unknownByDesign'] and 'rulings' not in m['files']


def test_sets_and_finishes_for_the_printing_filters(built):
    m, by_name, tmp = built
    bolt = by_name['Lightning Bolt']
    shard = json.loads(gzip.open(tmp / 'cat' / 'printings' / f"{bolt['printingShard']:02d}.json.gz").read())
    codes = [p[1] for p in shard['cards'][bolt['id']]]
    assert bolt['sets'] == list(dict.fromkeys(codes))            # every paper printing's set, newest first
    assert set(bolt['finishes']) <= set('nfe') and bolt['finishes']
    sets = {s[0]: s for s in m['sets']}
    assert all(code in sets for code in bolt['sets'])
    assert [s[2] for s in m['sets']] == sorted((s[2] for s in m['sets']), reverse=True)
