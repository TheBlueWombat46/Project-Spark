"""M6 benchmark: pull card data for the benchmark commanders (research only)."""
import gzip, json, random, re, sys
sys.path.insert(0, '../m6-audit')
from patterns import STRATEGIES
CAT = '/home/claude/mtg-companion/apps/web/public/catalog'
d = json.load(gzip.open(f'{CAT}/cards.json.gz')); ix = {k: i for i, k in enumerate(d['columns'])}
m = json.load(open(f'{CAT}/manifest.json'))
setdate = {s[0]: s[2] for s in m['sets']}
rows = {r[ix['name']]: r for r in d['rows']}
BENCH = ["Krenko, Mob Boss","Talrand, Sky Summoner","Urza, Lord High Artificer","Light-Paws, Emperor's Voice","K'rrik, Son of Yawgmoth",
 "Wilson, Refined Grizzly","Raised by Giants","Kozilek, the Great Distortion","Meren of Clan Nel Toth","Lathril, Blade of the Elves","Sythis, Harvest's Hand",
 "Teysa Karlov","Tatyova, Benthic Druid","Brago, King Eternal","Grand Arbiter Augustin IV","Kinnan, Bonder Prodigy","Yuriko, the Tiger's Shadow",
 "Prosper, Tome-Bound","Wyleth, Soul of Steel","Thrasios, Triton Hero","Tymna the Weaver","Edgar Markov","Isshin, Two Heavens as One","Ghave, Guru of Spores",
 "Zur the Enchanter","Chulane, Teller of Tales","Muldrotha, the Gravetide","Lord Windgrace","Phelddagrif","Atraxa, Praetors' Voice","Kenrith, the Returned King",
 "Najeela, the Blade-Blossom","Zada, Hedron Grinder","Jodah, the Unifier"]
# three recent commanders: first printed in a set released 2025-01-01..2026-12-16, chosen at random (seed fixed)
recent = [r for r in d['rows'] if r[ix['commanderRole']] == 'commander' and r[ix['commanderLegality']] == 'legal'
          and r[ix['sets']] and '2025-01-01' <= (setdate.get(r[ix['sets']][-1]) or '') <= '2026-12-16'
          and '//' not in r[ix['name']]]
random.seed(20261217)
pick = random.sample(sorted(recent, key=lambda r: r[ix['name']]), 3)
print('recent pool', len(recent), 'picked', [p[ix['name']] for p in pick])
out = []
for r in [rows[n] for n in BENCH] + pick:
    faces = r[ix['faces']]
    text = '\n'.join((f[3] or '') for f in faces); tl = ' '.join((f[2] or '') for f in faces)
    card = {'name': r[ix['name']], 'faces': faces, 'identity': r[ix['identity']] or ''}
    out.append({'name': r[ix['name']], 'identity': r[ix['identity']] or 'C', 'mv': r[ix['manaValue']], 'type': tl,
                'pt': [f[5:7] for f in faces][0] if len(faces[0]) > 6 else None, 'keywords': r[ix['keywords']],
                'text': text, 'gc': bool(r[ix['gameChanger']]), 'first': r[ix['sets']][-1], 'firstDate': setdate.get(r[ix['sets']][-1]),
                'printings': len(r[ix['sets']]), 'recent': r in pick,
                'patterns': [k for k, f in STRATEGIES.items() if f(card)]})
json.dump(out, open('commanders.json', 'w'), indent=1, ensure_ascii=False)
for c in out:
    print(f"\n## {c['name']} [{c['identity']}] mv{c['mv']} {c['type']} P/T {c['pt']} kw={c['keywords']} gc={c['gc']} first={c['first']} {c['firstDate']} prints={c['printings']}\n   patterns={c['patterns']}\n   {c['text'].replace(chr(10),' / ')[:600]}")
