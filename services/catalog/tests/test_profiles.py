"""M7 phase 7.1: commander profile contract, validation, staleness and the build merge (D-M7-01/02)."""
import copy
import gzip
import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from mtgc_catalog import build as B  # noqa: E402
from mtgc_catalog import profiles as P  # noqa: E402

FIX = ROOT / 'tests' / 'fixtures'
NOW = '2026-12-13T23:59:00Z'
KRRIK = 'cu5356irgobo63byc'


def cards(out):
    d = json.loads(gzip.open(out / 'cards.json.gz').read())
    return {r[0]: dict(zip(d['columns'], r)) for r in d['rows']}


@pytest.fixture(scope='module')
def catalog(tmp_path_factory):
    out = tmp_path_factory.mktemp('base') / 'cat'
    B.build(FIX, out, None, 'test', 1, False, None, now=NOW, profiles_path=None)
    return cards(out)


def krrik(catalog, **over):
    c = catalog[KRRIK]
    p = {'cardId': KRRIK, 'name': "K'rrik, Son of Yawgmoth", 'method': 'v0.3', 'reviewedAt': '2026-12-17',
         'reviewer': 'claude', 'checkedBy': 'owner', 'batch': 'benchmark-2026-12',
         'basis': P.basis_of(c['faces'], c['gameChanger'], c['commanderLegality']),
         'resilience': {'level': 'Low', 'reason': 'No protection; 2/2 lifelink', 'confidence': 'High'},
         'floor': 'Often cast for about 4 mana plus life.', 'ceiling': 'Pays life for every black pip.',
         'strategies': [{'name': 'Mono-black spells (life as mana)', 'tag': None,
                         'dependence': {'level': 'Medium', 'reason': 'K\'rrik turns life into casts', 'confidence': 'Medium'},
                         'support': {'level': 'Medium', 'reason': 'Good spells, not among the deepest', 'confidence': 'Medium'}}]}
    p.update(over)
    return p


def build_with(tmp_path, entries):
    f = tmp_path / 'curated.json'
    f.write_text(json.dumps({'format': P.PROFILE_FORMAT, 'profiles': entries}))
    out = tmp_path / 'cat'
    m = B.build(FIX, out, None, 'test', 1, False, None, now=NOW, profiles_path=f)
    return m, json.loads(gzip.open(out / 'profiles.json.gz').read())


def test_every_commander_gets_a_computed_profile_and_nothing_else_does(tmp_path, catalog):
    m, d = build_with(tmp_path, [])
    commanders = {k for k, c in catalog.items() if c['commanderRole'] in ('commander', 'pair_only')}
    assert set(d['profiles']) == commanders
    assert all(p['tier'] == 'computed' and p['stale'] is False for p in d['profiles'].values())
    assert 'commanderProfiles' not in m['unknownByDesign']
    assert m['files']['profiles']['path'] == 'profiles.json.gz'
    assert m['profiles']['curated'] == 0 and m['profiles']['computed'] == len(commanders)


def test_computed_profiles_rate_only_what_a_rule_settles(tmp_path, catalog):
    _, d = build_with(tmp_path, [])
    for p in d['profiles'].values():
        assert p['floor'] is None and p['ceiling'] is None and p['goodStuff'] is False
        r = p['resilience']
        assert r['source'] == 'computed' and (r['confidence'] == 'High') == (r['level'] is not None)
        assert all(s['source'] == 'suggested' and s['dependence'] is None and s['support'] is None for s in p['strategies'])
    assert d['profiles'][KRRIK]['resilience']['level'] is None  # grows with counters: needs a person


def test_a_curated_profile_ships_with_its_tier_and_without_internal_fields(tmp_path, catalog):
    m, d = build_with(tmp_path, [krrik(catalog)])
    p = d['profiles'][KRRIK]
    assert p['tier'] == 'curated' and p['stale'] is False and p['method'] == 'v0.3'
    assert p['resilience'] == {'level': 'Low', 'reason': 'No protection; 2/2 lifelink', 'confidence': 'High', 'source': 'curated'}
    assert p['strategies'][0]['source'] == 'curated' and p['strategies'][0]['tag'] is None
    assert not {'basis', 'cardId', 'name'} & set(p)
    assert 'commanderProfiles' not in m['unknownByDesign']
    assert m['profiles']['curated'] == 1 and m['profiles']['stale'] == [] and m['profiles']['orphaned'] == []


def test_changed_card_text_marks_the_profile_stale(tmp_path, catalog):
    m, d = build_with(tmp_path, [krrik(catalog, basis='sha256:0000000000000000')])
    assert d['profiles'][KRRIK]['stale'] is True
    assert m['profiles']['stale'] == ["K'rrik, Son of Yawgmoth"]


def test_basis_covers_text_stats_game_changer_and_legality(catalog):
    c = catalog[KRRIK]
    base = P.basis_of(c['faces'], c['gameChanger'], c['commanderLegality'])
    faces = copy.deepcopy(c['faces'])
    faces[0][3] += ' Errata.'
    assert P.basis_of(faces, c['gameChanger'], c['commanderLegality']) != base
    faces = copy.deepcopy(c['faces'])
    faces[0][6] = '9'
    assert P.basis_of(faces, c['gameChanger'], c['commanderLegality']) != base
    assert P.basis_of(c['faces'], not c['gameChanger'], c['commanderLegality']) != base
    assert P.basis_of(c['faces'], c['gameChanger'], 'banned') != base


def test_a_removed_card_is_reported_not_fatal(tmp_path, catalog):
    m, d = build_with(tmp_path, [krrik(catalog, cardId='cnotacard0000000', name='Gone Commander')])
    assert 'cnotacard0000000' not in d['profiles'] and m['profiles']['orphaned'] == ['Gone Commander']


@pytest.mark.parametrize('change,message', [
    ({'name': 'Krenko, Mob Boss'}, 'in the catalog'),
    ({'cardId': 'cdmdotud7rnnatdep', 'name': 'Lightning Bolt'}, 'not list it as a commander'),
    ({'method': 'v0.2'}, 'method'),
    ({'resilience': {'level': 'Very high', 'reason': 'x', 'confidence': 'High'}}, 'level must be'),
    ({'resilience': {'level': 'Low', 'reason': ' ', 'confidence': 'High'}}, 'reason is required'),
    ({'resilience': {'level': 'Low', 'reason': 'x', 'confidence': 'Medium'}}, 'High by rule'),
    ({'floor': ''}, 'floor sentence'),
    ({'strategies': []}, 'at least one strategy'),
    ({'strategies': [{'name': 'Goblins', 'tag': 'goblins', 'dependence': {}, 'support': {}}]}, 'playstyle tags'),
])
def test_invalid_profiles_stop_the_build(tmp_path, catalog, change, message):
    with pytest.raises(B.Rejected, match=message):
        build_with(tmp_path, [krrik(catalog, **change)])


def test_good_stuff_needs_no_strategy_and_counts_only_on_support(tmp_path, catalog):
    _, d = build_with(tmp_path, [krrik(catalog, strategies=[], goodStuff=True)])
    assert d['profiles'][KRRIK]['goodStuff'] is True
    bad = krrik(catalog)
    bad['strategies'][0]['dependence']['count'] = 3
    with pytest.raises(B.Rejected, match='count is only allowed on support'):
        build_with(tmp_path, [bad])


def test_duplicates_are_rejected(tmp_path, catalog):
    with pytest.raises(B.Rejected, match='listed twice'):
        build_with(tmp_path, [krrik(catalog), krrik(catalog)])


def test_the_repo_curated_file_is_valid():
    P.load_curated()  # raises on any problem
