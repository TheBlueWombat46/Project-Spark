"""M7 phase 7.5: convert the M6 benchmark ratings (research/m6-benchmark/ratings.json) into curated profiles.

    python3 -I services/catalog/profiles/convert_benchmark.py CATALOG_DIR

CATALOG_DIR is a built full catalog (cards.json.gz). Writes services/catalog/profiles/curated.json and the
sample fixture apps/web/src/fixtures/profiles.ts (the same ratings for the sample cards that have them).

Confidence by rule (framework v0.3): resilience from the rule = High; one rater from card text = Medium;
a catalog count backing a support rating = High. Playstyle tags below are the curator's mapping of each
strategy to the 13 searchable playstyles (null = not searchable yet); the owner reviews them with this batch.
"""
import gzip
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / 'services' / 'catalog'))
from mtgc_catalog.profiles import PROFILE_FORMAT, basis_of, validate_curated  # noqa: E402

TAGS = {
    'Goblins': 'tokens', 'Spellslinger': 'spellslinger', 'Artifacts': 'artifacts', 'Auras (voltron)': 'voltron',
    'Voltron': 'voltron', 'Aristocrats and recursion': 'aristocrats', 'Elves': 'tokens', 'Enchantress': 'enchantments',
    'Aristocrats': 'aristocrats', 'Ninjas': 'combat', 'Equipment and Auras (voltron)': 'voltron', 'Vampires': 'tokens',
    'Attack triggers': 'combat', 'Counters and tokens': 'counters', 'Enchantments': 'enchantments',
    'Graveyard self-mill': 'reanimator', 'Group hug': 'politics', 'Counters': 'counters',
    'Five-color value and politics': 'politics', 'Warriors': 'combat', 'Targeted spells': 'spellslinger',
    '+1/+1 counters': 'counters',
}
OWNER_CHECKED = {"Kozilek, the Great Distortion", "Yuriko, the Tiger's Shadow", "Light-Paws, Emperor's Voice",
                 'Isshin, Two Heavens as One', "Captain Marvel, Earth's Protector", 'McCoy, Not a Bricklayer'}
GOOD_STUFF = 'Good-stuff / no specific strategy'
# Sample fixture card IDs (apps/web/src/fixtures/cards.ts) for benchmark commanders.
FIXTURE_IDS = {
    'Kenrith, the Returned King': 'kenrith', 'Talrand, Sky Summoner': 'talrand', 'Krenko, Mob Boss': 'krenko',
    'Najeela, the Blade-Blossom': 'najeela', 'Kozilek, the Great Distortion': 'kozilek-gd', 'Brago, King Eternal': 'brago',
    "Yuriko, the Tiger's Shadow": 'yuriko', 'Teysa Karlov': 'teysa-k', 'Meren of Clan Nel Toth': 'meren',
    'Lathril, Blade of the Elves': 'lathril', 'Tatyova, Benthic Druid': 'tatyova', 'Thrasios, Triton Hero': 'thrasios',
    'Edgar Markov': 'edgar', 'Muldrotha, the Gravetide': 'muldrotha', 'Chulane, Teller of Tales': 'chulane',
    'Zur the Enchanter': 'zur', 'Ghave, Guru of Spores': 'ghave', "Atraxa, Praetors' Voice": 'atraxa',
}


def rated(level, reason, confidence, count=None):
    out = {'level': level, 'reason': reason, 'confidence': confidence}
    if count is not None:
        out['count'] = count
    return out


def profile(r: dict, card_name: str) -> dict:
    strategies = [s for s in r['strategies'] if s['strategy'] != GOOD_STUFF]
    return {
        'name': card_name, 'method': 'v0.3', 'reviewedAt': '2026-12-17', 'reviewer': 'claude',
        'checkedBy': 'owner' if r['name'].split(' + ')[0] in OWNER_CHECKED else None, 'batch': 'benchmark-2026-12',
        'resilience': rated(r['resilience'], r['resilience_why'], 'High'),
        'floor': r['floor'], 'ceiling': r['ceiling'], 'goodStuff': len(strategies) < len(r['strategies']),
        'strategies': [{'name': s['strategy'], 'tag': TAGS.get(s['strategy']),
                        'dependence': rated(s['dependence'], s['dependence_why'], 'Medium'),
                        'support': rated(s['support'], s['support_why'], 'High' if s['count'] else 'Medium', s['count'])}
                       for s in strategies],
    }


def main(catalog_dir: str):
    bench = json.loads((ROOT / 'research' / 'm6-benchmark' / 'ratings.json').read_text())
    d = json.loads(gzip.open(Path(catalog_dir) / 'cards.json.gz').read())
    ix = {c: i for i, c in enumerate(d['columns'])}
    by_name = {r[ix['name']]: r for r in d['rows']}
    curated, fixtures = [], []
    for r in bench:
        for name in r['name'].split(' + '):  # a pair's rating goes on each commander card of the pair
            row = by_name[name]
            if row[ix['commanderRole']] != 'commander':
                continue  # a Background (pair-only) is covered by its partner's profile
            p = profile(r, name)
            entry = {'cardId': row[ix['id']], **p,
                     'basis': basis_of(row[ix['faces']], row[ix['gameChanger']], row[ix['commanderLegality']])}
            validate_curated(entry)
            curated.append(entry)
            if name in FIXTURE_IDS:
                fixtures.append({'cardId': FIXTURE_IDS[name], **p})
    out = ROOT / 'services' / 'catalog' / 'profiles' / 'curated.json'
    doc = json.loads(out.read_text())
    doc['profiles'] = sorted(curated, key=lambda e: e['name'])
    out.write_text(json.dumps(doc, indent=1, ensure_ascii=False) + '\n')

    ts = ['/**', ' * SAMPLE FIXTURE — commander profiles for the sample cards, copied from the M6 benchmark ratings',
          ' * (framework v0.3, rated 17 Dec 2026). Written by services/catalog/profiles/convert_benchmark.py; do not edit.',
          ' * Sample cards outside the benchmark have no profile ("Not yet evaluated").', ' */',
          "import type { CommanderProfile } from '../shared/data/contracts';", '',
          'export const SAMPLE_PROFILES: readonly CommanderProfile[] = ' + json.dumps(
              [{'cardId': f['cardId'], 'method': 'v0.3', 'tier': 'curated', 'stale': False, 'isSample': True,
                'reviewedAt': f['reviewedAt'], 'checkedBy': f['checkedBy'],
                'resilience': {**f['resilience'], 'source': 'curated'},
                'strategies': [{**s, 'source': 'curated'} for s in f['strategies']],
                'goodStuff': f['goodStuff'], 'floor': f['floor'], 'ceiling': f['ceiling']}
               for f in sorted(fixtures, key=lambda f: f['cardId'])], indent=2, ensure_ascii=False) + ';', '']
    (ROOT / 'apps' / 'web' / 'src' / 'fixtures' / 'profiles.ts').write_text('\n'.join(ts))
    print(f'{len(curated)} curated profiles, {len(fixtures)} sample fixtures')


if __name__ == '__main__':
    main(sys.argv[1])
