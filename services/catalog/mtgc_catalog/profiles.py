"""Commander profiles (M7, D-M7-01/02): framework v0.3 fields, merged into the catalog at build time.

Curated profiles live in `services/catalog/profiles/curated.json`, keyed by internal card ID. Each records a
`basis`: a hash of the card text, Game Changer status and legality at review time. When the catalog's card no
longer matches it, the profile ships with `stale: true` ("may be out of date") until it is re-checked.

Every other commander gets a computed Tier 0 profile (tier0.py): removal resilience by rule, or "needs a person"
where the rule calls for judgment, and strategies suggested from its own text. Computed profiles are rebuilt
from today's text on every run, so they are never stale.
Nothing here invents ratings: every rated value in the output comes from the curated file or a published rule.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

from . import tier0

PROFILE_FORMAT = 'mtgc-profiles/1'
METHOD = 'v0.3'
CURATED_PATH = Path(__file__).resolve().parent.parent / 'profiles' / 'curated.json'

LEVELS = ('Low', 'Medium', 'High')
# The 13 searchable playstyle tags (contracts.ts PLAYSTYLES); strategies outside them show on profiles only (D-M6-03).
PLAYSTYLES = ('tokens', 'aristocrats', 'combat', 'control', 'combo', 'politics', 'lifegain', 'spellslinger',
              'artifacts', 'enchantments', 'reanimator', 'voltron', 'counters')


class ProfileError(ValueError):
    pass


def basis_of(faces: list[list], game_changer, legality) -> str:
    """What a rating depends on: every face's name, cost, type, text and stats, plus GC status and legality.
    `faces` are catalog face rows (FACE_COLUMNS order). Colors are implied by cost and identity, so left out."""
    keep = [[f[0], f[1], f[2], f[3], f[5], f[6], f[7], f[8]] for f in faces]
    raw = json.dumps([keep, bool(game_changer), legality], ensure_ascii=False, separators=(',', ':'))
    return 'sha256:' + hashlib.sha256(raw.encode()).hexdigest()[:16]


def _rated(v, where: str, need_count_ok: bool = False) -> dict:
    if not isinstance(v, dict):
        raise ProfileError(f'{where}: expected an object with level, reason and confidence')
    if v.get('level') not in LEVELS:
        raise ProfileError(f'{where}: level must be one of {", ".join(LEVELS)}')
    if not str(v.get('reason') or '').strip():
        raise ProfileError(f'{where}: a reason is required')
    if v.get('confidence') not in LEVELS:
        raise ProfileError(f'{where}: confidence must be one of {", ".join(LEVELS)}')
    out = {'level': v['level'], 'reason': v['reason'].strip(), 'confidence': v['confidence']}
    if 'count' in v:
        if not need_count_ok or not isinstance(v['count'], int) or v['count'] < 0:
            raise ProfileError(f'{where}: count is only allowed on support, as a whole number')
        out['count'] = v['count']
    return out


def validate_curated(entry: dict) -> dict:
    """One curated profile, checked and normalized. Raises ProfileError naming the problem."""
    name = entry.get('name') or entry.get('cardId') or '?'
    where = f'profile {name}'
    if entry.get('method') != METHOD:
        raise ProfileError(f'{where}: method must be {METHOD!r}')
    for k in ('cardId', 'name', 'reviewedAt', 'reviewer', 'basis'):
        if not str(entry.get(k) or '').strip():
            raise ProfileError(f'{where}: {k} is required')
    res = _rated(entry.get('resilience'), f'{where} resilience')
    if res['confidence'] != 'High':  # by rule (framework v0.3): resilience comes from the rule
        raise ProfileError(f'{where} resilience: confidence is High by rule')
    for k in ('floor', 'ceiling'):
        if not str(entry.get(k) or '').strip():
            raise ProfileError(f'{where}: {k} sentence is required')
    good_stuff = bool(entry.get('goodStuff'))
    strategies = []
    for i, s in enumerate(entry.get('strategies') or []):
        sw = f'{where} strategy {i + 1}'
        if not str(s.get('name') or '').strip():
            raise ProfileError(f'{sw}: name is required')
        tag = s.get('tag')
        if tag is not None and tag not in PLAYSTYLES:
            raise ProfileError(f'{sw}: tag {tag!r} is not one of the 13 playstyle tags (use null)')
        strategies.append({'name': s['name'].strip(), 'tag': tag, 'source': 'curated',
                           'dependence': _rated(s.get('dependence'), f'{sw} dependence'),
                           'support': _rated(s.get('support'), f'{sw} support', need_count_ok=True)})
    if not strategies and not good_stuff:
        raise ProfileError(f'{where}: list at least one strategy, or set goodStuff')
    return {'cardId': entry['cardId'], 'name': entry['name'], 'method': METHOD, 'tier': 'curated',
            'reviewedAt': entry['reviewedAt'], 'reviewer': entry['reviewer'], 'checkedBy': entry.get('checkedBy'),
            'batch': entry.get('batch'), 'basis': entry['basis'],
            'resilience': {**res, 'source': 'curated'}, 'floor': entry['floor'].strip(), 'ceiling': entry['ceiling'].strip(),
            'goodStuff': good_stuff, 'strategies': strategies}


def load_curated(path: Path = CURATED_PATH) -> list[dict]:
    if not path.exists():
        return []
    d = json.loads(path.read_text())
    if d.get('format') != PROFILE_FORMAT:
        raise ProfileError(f'{path.name}: format must be {PROFILE_FORMAT!r}')
    out, seen = [], set()
    for e in d.get('profiles', []):
        p = validate_curated(e)
        if p['cardId'] in seen:
            raise ProfileError(f'profile {p["name"]}: listed twice')
        seen.add(p['cardId'])
        out.append(p)
    return out


def computed(card: dict, creature_types: set[str]) -> dict:
    res = tier0.resilience(card['faces'], card['types'])
    return {'method': METHOD, 'tier': 'computed', 'stale': False,
            'resilience': {'level': res['level'], 'reason': res['reason'], 'confidence': 'High' if res['level'] else None,
                           'source': 'computed'},
            'strategies': [{**s, 'source': 'suggested', 'dependence': None, 'support': None}
                           for s in tier0.suggested_strategies(card['faces'], creature_types, card['subtypes'])],
            'goodStuff': False, 'floor': None, 'ceiling': None}


def merge(curated: list[dict], cards: dict[str, dict]) -> tuple[dict[str, dict], dict]:
    """cards: id -> {'name', 'faces', 'types', 'subtypes', 'gameChanger', 'commanderLegality', 'commanderRole'}
    for the catalog being built.
    Returns (profiles by card ID, report). A profile whose card is gone is left out and reported, never fatal:
    card removals are governed by the catalog's own hold. A name mismatch means a wrong ID and is fatal."""
    profiles, orphaned, stale = {}, [], []
    for p in curated:
        c = cards.get(p['cardId'])
        if c is None:
            orphaned.append(p['name'])
            continue
        if c['name'] != p['name']:
            raise ProfileError(f'profile {p["name"]}: card {p["cardId"]} is {c["name"]!r} in the catalog')
        if c['commanderRole'] not in ('commander', 'pair_only'):
            raise ProfileError(f'profile {p["name"]}: the catalog does not list it as a commander')
        is_stale = basis_of(c['faces'], c['gameChanger'], c['commanderLegality']) != p['basis']
        if is_stale:
            stale.append(p['name'])
        out = {k: v for k, v in p.items() if k not in ('cardId', 'name', 'basis')}
        profiles[p['cardId']] = {**out, 'stale': is_stale}
    n_curated = len(profiles)
    ctypes = tier0.creature_types(list(cards.values()))
    needs_person = with_suggestions = 0
    for cid, c in cards.items():
        if cid in profiles or c['commanderRole'] not in ('commander', 'pair_only'):
            continue
        profiles[cid] = computed(c, ctypes)
        needs_person += profiles[cid]['resilience']['level'] is None
        with_suggestions += bool(profiles[cid]['strategies'])
    report = {'curated': n_curated, 'computed': len(profiles) - n_curated, 'resilienceNeedsPerson': needs_person,
              'withSuggestedStrategies': with_suggestions, 'stale': sorted(stale), 'orphaned': sorted(orphaned)}
    return profiles, report
