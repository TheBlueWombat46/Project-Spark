"""Catalog build: the M2 eight-step ingestion job, producing the canonical store and the web catalog.

    python3 -I -m mtgc_catalog.build --sources DIR --out apps/web/public/catalog [--db catalog.sqlite]

DIR holds the provider files and `sources.lock.json` (written by `mtgc_catalog.fetch`).
Steps: 1 check  2 checksum  3 stage  4 validate  5 normalize  6 diff (0.5% hold)
       7 reconcile with the secondary source  8 atomic publish.
Exit codes: 0 published, 2 input rejected, 3 held for review (nothing published).
"""
from __future__ import annotations

import argparse
import datetime as dt
import gzip
import hashlib
import json
import os
import shutil
import sys
import tempfile
from collections import Counter, defaultdict
from dataclasses import asdict
from pathlib import Path

from . import profiles as P
from . import rules
from .adapters import mtgjson, scryfall
from .ids import IdMap
from .model import RARITIES, CardRecord, PrintingRecord
from .store import Store

FORMAT = 'mtgc-catalog/1'
SHARDS = 64
HOLD_RATIO = 0.005  # D-M2-07 (approved 15 Dec 2026): a normal day removes no cards (measured 14 Dec)
POLICY_PATH = Path(__file__).resolve().parent.parent / 'field_policy.json'

CARD_COLUMNS = ['id', 'name', 'layout', 'faces', 'manaValue', 'identity', 'colors', 'types', 'subtypes', 'keywords',
                'commanderLegality', 'gameChanger', 'commanderRole', 'commanderReason', 'commanderBlocked', 'pairings',
                'rarities', 'printingCount', 'printingShard', 'images', 'sets', 'finishes']
FACE_COLUMNS = ['name', 'manaCost', 'typeLine', 'oracleText', 'colors', 'power', 'toughness', 'loyalty', 'defense']
PRINTING_COLUMNS = ['id', 'set', 'setName', 'collectorNumber', 'rarity', 'releasedAt', 'finishes', 'image']
RULING_COLUMNS = ['date', 'source', 'text']  # D-M4b-03: shown, not exported, never paid
# Commander profile fields (M7, framework v0.3; D-M7-01..03). Ours, derived by published rules or curated by people.
PROFILE_FIELDS = ['tier', 'stale', 'resilience', 'strategies', 'goodStuff', 'floor', 'ceiling', 'reviewedAt', 'checkedBy']


class Rejected(Exception):
    pass


class Held(Exception):
    pass


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, 'rb') as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def _dumps(obj) -> bytes:
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':'), sort_keys=False).encode()


def _gz(data: bytes) -> bytes:
    return gzip.compress(data, compresslevel=9, mtime=0)


def check_policy(policy: dict):
    """Fail closed: every shipped field needs a policy entry that allows display."""
    fields = policy['fields']
    shipped = (CARD_COLUMNS + [f'printing.{c}' for c in PRINTING_COLUMNS] + [f'ruling.{c}' for c in RULING_COLUMNS]
               + [f'profile.{c}' for c in PROFILE_FIELDS])
    bad = [f for f in shipped if not fields.get(f, {}).get('display')]
    if bad:
        raise Rejected(f'Field policy does not allow display of: {", ".join(bad)}')
    for f in shipped:
        src = fields[f]['source']
        if src != 'companion' and fields[f].get('paid'):
            raise Rejected(f'Field {f} from {src} is marked usable in paid features; external data never is (P7).')


def load_lock(src: Path) -> dict[str, dict]:
    lock_path = src / 'sources.lock.json'
    if not lock_path.exists():
        raise Rejected(f'{lock_path} not found. Run mtgc_catalog.fetch first (or "fetch lock" for files you already have).')
    lock = json.loads(lock_path.read_text())
    return {f['role']: f for f in lock['files']}


def card_canonical(c: CardRecord, facts: rules.CommanderFacts, types, rarities: set[str], n_print: int) -> dict:
    sup, typ, sub = types
    return {
        'name': c.name, 'layout': c.layout, 'faces': [asdict(f) for f in c.faces], 'manaValue': c.mana_value,
        'identity': c.identity, 'colors': c.colors, 'supertypes': sup, 'types': typ, 'subtypes': sub,
        'keywords': c.keywords, 'commanderLegality': c.commander_legality, 'gameChanger': c.game_changer,
        'commander': {'role': facts.role, 'reason': facts.reason, 'blocked': facts.blocked_by, 'pairings': list(facts.pairings)},
        'rarities': sorted(rarities, key=RARITIES.index), 'printingCount': n_print, 'images': c.image_ref,
    }


# Columns that change without the card changing (image cache tokens, storage slot) are left out of the comparison.
VOLATILE_COLUMNS = {'images', 'printingShard'}


def published_index(columns: list[str], rows: list[list]) -> dict[str, tuple[str, str, object, object]]:
    """id -> (row hash, name, gameChanger, commanderLegality) from a published cards file."""
    keep = [i for i, c in enumerate(columns) if c not in VOLATILE_COLUMNS]
    ix = {c: i for i, c in enumerate(columns)}
    out = {}
    for r in rows:
        h = hashlib.sha256(json.dumps([r[i] for i in keep], ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()
        out[r[ix['id']]] = (h, r[ix['name']], bool(r[ix['gameChanger']]), r[ix['commanderLegality']])
    return out


def read_previous(prev_dir: Path) -> dict[str, tuple[str, str, object, object]]:
    """The last published catalog (e.g. downloaded from the live site), for the diff when there is no store."""
    for name in ('cards.json.gz', 'cards.json'):
        f = prev_dir / name
        if f.exists():
            raw = gzip.decompress(f.read_bytes()) if name.endswith('.gz') else f.read_bytes()
            d = json.loads(raw)
            return published_index(d['columns'], d['rows'])
    raise ValueError(f'no cards.json(.gz) in {prev_dir}')


def build(src: Path, out: Path, db_path: Path | None, scope: str, min_cards: int, accept_hold: bool, report_dir: Path | None,
          now: str | None = None, compress: bool = True, previous: Path | None = None,
          profiles_path: Path | None = P.CURATED_PATH) -> dict:
    if not now and os.environ.get('SOURCE_DATE_EPOCH'):  # reproducible builds: fixed build time
        now = dt.datetime.fromtimestamp(int(os.environ['SOURCE_DATE_EPOCH']), dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    now = now or dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    policy = json.loads(POLICY_PATH.read_text())

    # 1. Check
    check_policy(policy)
    lock = load_lock(src)
    for role in ('scryfall-oracle', 'scryfall-default'):
        if role not in lock:
            raise Rejected(f'sources.lock.json has no {role} file')

    # 2. Checksum
    inputs = {}
    for role, entry in lock.items():
        path = src / entry['file']
        if not path.exists():
            raise Rejected(f'{entry["file"]} is listed in the lock but missing')
        digest = sha256_file(path)
        if digest != entry['sha256']:
            raise Rejected(f'{entry["file"]}: checksum {digest[:12]}… does not match the lock ({entry["sha256"][:12]}…)')
        inputs[role] = {**entry, 'path': path}

    # 3–5. Stage, validate, normalize (streamed)
    printings_by_ref: dict[str, list[PrintingRecord]] = defaultdict(list)
    seen_printing: set[str] = set()
    n_default = 0
    for rec in scryfall.open_records(str(inputs['scryfall-default']['path'])):
        n_default += 1
        if not scryfall.is_game_card(rec) or not scryfall.is_paper_printing(rec):
            continue
        p = scryfall.to_printing(rec)
        if p.source_ref in seen_printing:
            raise Rejected(f'Duplicate printing {p.source_ref}')
        seen_printing.add(p.source_ref)
        printings_by_ref[p.card_source_ref].append(p)

    cards: list[CardRecord] = []
    excluded = Counter()
    seen_oracle: set[str] = set()
    n_oracle = 0
    for rec in scryfall.open_records(str(inputs['scryfall-oracle']['path'])):
        n_oracle += 1
        if not scryfall.is_game_card(rec):
            excluded['nonGameLayout'] += 1
            continue
        c = scryfall.to_card(rec)
        if c.source_ref in seen_oracle:
            raise Rejected(f'Duplicate oracle record {c.source_ref} ({c.name})')
        seen_oracle.add(c.source_ref)
        if not printings_by_ref.get(c.source_ref):
            excluded['noPaperPrinting'] += 1
            continue
        cards.append(c)
    if len(cards) < min_cards:
        raise Rejected(f'Only {len(cards)} cards after filtering; expected at least {min_cards}. The file may be truncated.')

    store = Store(db_path) if db_path else None
    idmap = IdMap(store.id_rows() if store else None)
    card_rows, canon_cards, shards = [], [], defaultdict(dict)
    canon_printings = []
    kw = Counter()
    counts = Counter()
    set_info: dict[str, list] = {}
    for c in sorted(cards, key=lambda x: (x.name, x.source_ref)):
        c.card_id = idmap.card(scryfall.PROVIDER, c.source_ref)
        facts = rules.commander_facts(c)
        types = rules.card_types(c)
        prints = sorted(printings_by_ref[c.source_ref], key=lambda p: (p.released_at, p.set_code, p.collector_number), reverse=True)
        rarities = {p.rarity for p in prints if p.rarity in RARITIES}
        shard = int(hashlib.sha1(c.card_id.encode()).hexdigest()[:8], 16) % SHARDS
        canonical = card_canonical(c, facts, types, rarities, len(prints))
        canon_cards.append({'id': c.card_id, 'name': c.name, 'canonical': canonical,
                            'hash': hashlib.sha256(_dumps(canonical)).hexdigest()})
        kw.update(c.keywords)
        counts['cards'] += 1
        if facts.role == 'commander':
            counts['commanders'] += 1
        elif facts.role == 'pair_only':
            counts['pairOnly'] += 1
        card_rows.append([
            c.card_id, c.name, c.layout,
            [[f.name, f.mana_cost, f.type_line, f.oracle_text, f.colors, f.power, f.toughness, f.loyalty, f.defense] for f in c.faces],
            c.mana_value if c.mana_value % 1 else int(c.mana_value), c.identity, c.colors, types[1], types[2], c.keywords,
            c.commander_legality, None if c.game_changer is None else int(c.game_changer),
            facts.role, facts.reason, facts.blocked_by, list(facts.pairings),
            sorted(rarities, key=RARITIES.index), len(prints), shard, c.image_ref,
            list(dict.fromkeys(p.set_code for p in prints)),                           # newest first (M4b item 4)
            ''.join(f[0] for f in ('nonfoil', 'foil', 'etched') if any(f in p.finishes for p in prints)),
        ])
        for p in prints:
            set_info.setdefault(p.set_code, [p.set_name, p.released_at, set()])[2].add(c.card_id)
            if p.released_at < set_info[p.set_code][1]:
                set_info[p.set_code][1] = p.released_at
        rows = []
        for p in prints:
            p.printing_id = idmap.printing(scryfall.PROVIDER, p.source_ref)
            p.card_id = c.card_id
            fin = ''.join(f[0] for f in p.finishes)
            rows.append([p.printing_id, p.set_code, p.set_name, p.collector_number, p.rarity, p.released_at, fin, p.image_ref])
            canon_printings.append({'id': p.printing_id, 'cardId': c.card_id, 'canonical': dict(zip(PRINTING_COLUMNS, rows[-1]))})
        shards[shard][c.card_id] = rows
        counts['printings'] += len(prints)

    # Rulings (optional input, M4b item 3): grouped per card, in the card's printing shard number.
    rulings_by_shard: dict[int, dict[str, list]] = defaultdict(dict)
    n_rulings = 0
    if 'scryfall-rulings' in inputs:
        where = {c.source_ref: c.card_id for c in cards}
        shard_of = {row[0]: row[CARD_COLUMNS.index('printingShard')] for row in card_rows}
        per_card: dict[str, list] = defaultdict(list)
        for rec in scryfall.open_records(str(inputs['scryfall-rulings']['path'])):
            ref, date, source, text = scryfall.to_ruling(rec)
            cid = where.get(ref)
            if cid:
                per_card[cid].append([date, source, text])
        for cid, rows in per_card.items():
            rows.sort(key=lambda r: (r[0], r[2]))
            rulings_by_shard[shard_of[cid]][cid] = rows
            n_rulings += len(rows)
        counts['rulings'] = n_rulings

    # Commander profiles (M7): curated v0.3 profiles, checked against today's card text.
    try:
        curated = P.load_curated(profiles_path) if profiles_path else []
        ix = {c: i for i, c in enumerate(CARD_COLUMNS)}
        card_view = {r[0]: {'name': r[1], 'faces': r[ix['faces']], 'types': r[ix['types']], 'subtypes': r[ix['subtypes']],
                            'gameChanger': r[ix['gameChanger']],
                            'commanderLegality': r[ix['commanderLegality']], 'commanderRole': r[ix['commanderRole']]}
                     for r in card_rows}
        profiles, profile_report = P.merge(curated, card_view)
    except P.ProfileError as e:
        raise Rejected(f'Commander profiles: {e}') from None

    # 6. Diff against the last published build (0.5% disappearance hold)
    diff = {'added': 0, 'changed': 0, 'removed': 0, 'previous': 0}
    if store:
        prev = store.card_hashes()
        diff['previous'] = len(prev)
        now_ids = {c['id']: c['hash'] for c in canon_cards}
        diff['added'] = sum(1 for k in now_ids if k not in prev)
        diff['removed'] = sum(1 for k in prev if k not in now_ids)
        diff['changed'] = sum(1 for k, h in now_ids.items() if k in prev and prev[k] != h)
        # Reported, never held: official Game Changer and legality updates are expected (D-M2-07).
        changed_ids = [k for k, h in now_ids.items() if k in prev and prev[k] != h]
        old = store.canonical_of(changed_ids)
        new = {c['id']: c['canonical'] for c in canon_cards}
        for key, field in (('gameChangerChanged', 'gameChanger'), ('legalityChanged', 'commanderLegality')):
            diff[key] = sorted(new[k]['name'] for k in changed_ids if k in old and old[k].get(field) != new[k][field])
        if prev and diff['removed'] / len(prev) > HOLD_RATIO and not accept_hold:
            raise Held(f'{diff["removed"]} of {len(prev)} cards ({diff["removed"] / len(prev):.1%}) would disappear; '
                       f'the limit is {HOLD_RATIO:.1%}. Review, then rerun with --accept-hold.')
    elif previous:  # no store (e.g. GitHub Actions): compare with the published catalog we were given
        prev_ix = read_previous(previous)
        now_ix = published_index(CARD_COLUMNS, card_rows)
        diff['previous'] = len(prev_ix)
        diff['added'] = sum(1 for k in now_ix if k not in prev_ix)
        diff['removed'] = sum(1 for k in prev_ix if k not in now_ix)
        changed = [k for k, v in now_ix.items() if k in prev_ix and prev_ix[k][0] != v[0]]
        diff['changed'] = len(changed)
        diff['gameChangerChanged'] = sorted(now_ix[k][1] for k in changed if prev_ix[k][2] != now_ix[k][2])
        diff['legalityChanged'] = sorted(now_ix[k][1] for k in changed if prev_ix[k][3] != now_ix[k][3])
        diff['removedNames'] = sorted(prev_ix[k][1] for k in prev_ix if k not in now_ix)[:50]
        if prev_ix and diff['removed'] / len(prev_ix) > HOLD_RATIO and not accept_hold:
            raise Held(f'{diff["removed"]} of {len(prev_ix)} cards ({diff["removed"] / len(prev_ix):.1%}) would disappear; '
                       f'the limit is {HOLD_RATIO:.1%}. Review, then rerun with --accept-hold.')

    # 7. Reconcile with MTGJSON (cross-reference only; Scryfall wins on conflict)
    recon = {'used': False}
    issues = []
    if 'mtgjson-atomic' in inputs:
        by_ref = {c.source_ref: c for c in cards}
        matched_refs: set[str] = set()
        secondary_refs: set[str] = set()
        for x in mtgjson.crossrefs(str(inputs['mtgjson-atomic']['path'])):
            secondary_refs.add(x.oracle_ref)
            c = by_ref.get(x.oracle_ref)
            if not c or x.oracle_ref in matched_refs:  # MTGJSON lists some cards under two names
                continue
            matched_refs.add(x.oracle_ref)
            for field, a, b in (('identity', c.identity, x.identity), ('manaValue', c.mana_value, x.mana_value),
                                ('commanderLegality', c.commander_legality, x.commander_legality),
                                ('gameChanger', bool(c.game_changer), x.game_changer)):
                if a != b:
                    issues.append({'cardId': c.card_id, 'name': c.name, 'field': field, 'primary': a, 'secondary': b})
        matched = len(matched_refs)
        recon = {'used': True, 'matched': matched, 'onlyPrimary': len(cards) - matched, 'onlySecondary': len(secondary_refs - matched_refs),
                 'conflicts': len(issues), 'conflictsByField': dict(Counter(i['field'] for i in issues))}

    # 8. Publish atomically: write everything to a temp dir, then swap it in.
    oracle_entry = inputs['scryfall-oracle']
    combined = hashlib.sha256(''.join(sorted(e['sha256'] for e in inputs.values())).encode()).hexdigest()[:8]
    as_of = (oracle_entry.get('upstreamVersion') or now)[:10]
    build_id = f'cat-{as_of.replace("-", "")}-{combined}'
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix='.catalog-', dir=out.parent))
    tmp.chmod(0o755)  # mkdtemp makes it private; the catalog is served to browsers
    try:
        enc = _gz if compress else (lambda b: b)  # plain JSON for hosts that won't serve .gz (they compress in transit)
        ext = '.json.gz' if compress else '.json'
        cards_raw = _dumps({'format': FORMAT, 'columns': CARD_COLUMNS, 'faceColumns': FACE_COLUMNS, 'rows': card_rows})
        cards_blob = enc(cards_raw)
        (tmp / f'cards{ext}').write_bytes(cards_blob)
        (tmp / 'printings').mkdir(mode=0o755)
        shard_hashes, shard_content = {}, {}
        for i in range(SHARDS):
            raw = _dumps({'format': FORMAT, 'columns': PRINTING_COLUMNS, 'cards': dict(sorted(shards.get(i, {}).items()))})
            blob = enc(raw)
            shard_content[f'{i:02d}'] = hashlib.sha256(raw).hexdigest()
            (tmp / 'printings' / f'{i:02d}{ext}').write_bytes(blob)
            shard_hashes[f'{i:02d}'] = hashlib.sha256(blob).hexdigest()
        rulings_files = None
        if 'scryfall-rulings' in inputs:
            (tmp / 'rulings').mkdir(mode=0o755)
            r_hash, r_content = {}, {}
            for i in range(SHARDS):
                raw = _dumps({'format': FORMAT, 'columns': RULING_COLUMNS, 'cards': dict(sorted(rulings_by_shard.get(i, {}).items()))})
                blob = enc(raw)
                (tmp / 'rulings' / f'{i:02d}{ext}').write_bytes(blob)
                r_hash[f'{i:02d}'] = hashlib.sha256(blob).hexdigest()
                r_content[f'{i:02d}'] = hashlib.sha256(raw).hexdigest()
            rulings_files = {'pattern': 'rulings/{shard}' + ext, 'shards': SHARDS, 'sha256': r_hash, 'contentSha256': r_content}
        profiles_raw = _dumps({'format': P.PROFILE_FORMAT, 'method': P.METHOD, 'profiles': dict(sorted(profiles.items()))})
        profiles_blob = enc(profiles_raw)
        (tmp / f'profiles{ext}').write_bytes(profiles_blob)
        src_meta = []
        for role, e in sorted(inputs.items()):
            prov = 'scryfall' if role.startswith('scryfall') else 'mtgjson'
            sp = policy['sources'][prov]
            src_meta.append({'key': role, 'provider': sp['provider'], 'role': 'primary' if prov == 'scryfall' else 'secondary',
                             'file': e['file'], 'url': e.get('url'), 'upstreamVersion': e.get('upstreamVersion'),
                             'sha256': e['sha256'], 'termsUrl': sp['termsUrl'], 'attribution': sp['attribution'],
                             'precedence': 1 if prov == 'scryfall' else 2,
                             'records': {'scryfall-oracle': n_oracle, 'scryfall-default': n_default, 'scryfall-rulings': n_rulings}.get(role, recon.get('matched', 0))})
        manifest = {
            'format': FORMAT, 'buildId': build_id, 'scope': scope, 'asOf': oracle_entry.get('upstreamVersion'), 'builtAt': now,
            'staleAfterHours': 72, 'sources': src_meta,
            'counts': {**counts, 'excluded': dict(excluded), 'inputRecords': {'oracle': n_oracle, 'default': n_default}},
            'diff': diff, 'reconciliation': recon,
            'fieldPolicy': {'reviewedOn': policy['reviewedOn'], 'reviewBy': policy['reviewBy'],
                            'fields': {k: {kk: v[kk] for kk in ('source', 'display', 'export', 'paid')} for k, v in policy['fields'].items()}},
            'keywords': sorted(kw.items()),
            # [code, name, first release date, cards with a paper printing in it], newest first, for the set filter.
            'sets': sorted(([code, v[0], v[1], len(v[2])] for code, v in set_info.items()), key=lambda r: (r[2], r[0]), reverse=True),
            # sha256 = the file as written; contentSha256 = the JSON inside (stable across zlib versions)
            'files': {'cards': {'path': f'cards{ext}', 'sha256': hashlib.sha256(cards_blob).hexdigest(), 'bytes': len(cards_blob),
                                'contentSha256': hashlib.sha256(cards_raw).hexdigest()},
                      'printings': {'pattern': 'printings/{shard}' + ext, 'shards': SHARDS, 'sha256': shard_hashes, 'contentSha256': shard_content},
                      'profiles': {'path': f'profiles{ext}', 'sha256': hashlib.sha256(profiles_blob).hexdigest(),
                                   'bytes': len(profiles_blob), 'contentSha256': hashlib.sha256(profiles_raw).hexdigest()},
                      **({'rulings': rulings_files} if rulings_files else {})},
            'profiles': {'format': P.PROFILE_FORMAT, 'method': P.METHOD, **profile_report},
            'unknownByDesign': ([] if profiles else ['commanderProfiles']) + ['popularity', 'hiddenGems', 'deckCounts', 'combos', 'prices']
                               + ([] if rulings_files else ['rulings']),
        }
        (tmp / 'manifest.json').write_text(json.dumps(manifest, indent=1, ensure_ascii=False))
        if store and store.has_build(build_id):  # same input files as a published build: a no-op for the store
            manifest['retired'] = 0
            store.close()
        elif store:  # the store commits first, in one transaction; the bundle swap follows
            manifest['retired'] = store.publish(build_id, now, src_meta, canon_cards, canon_printings, idmap.rows(), issues,
                                                {'counts': counts, 'diff': diff})
            store.close()
        if out.exists():
            old = out.with_name(out.name + '.old')
            shutil.rmtree(old, ignore_errors=True)
            os.replace(out, old)
            os.replace(tmp, out)
            shutil.rmtree(old, ignore_errors=True)
        else:
            os.replace(tmp, out)
    except BaseException:
        shutil.rmtree(tmp, ignore_errors=True)
        raise

    if report_dir:
        report_dir.mkdir(parents=True, exist_ok=True)
        (report_dir / f'{build_id}-reconciliation.json').write_text(json.dumps({'summary': recon, 'issues': issues}, indent=1, ensure_ascii=False))
    return manifest


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--sources', required=True, type=Path)
    ap.add_argument('--out', required=True, type=Path)
    ap.add_argument('--db', type=Path)
    ap.add_argument('--report-dir', type=Path)
    ap.add_argument('--scope', choices=['full', 'test'], default='full')
    ap.add_argument('--min-cards', type=int, default=None)
    ap.add_argument('--accept-hold', action='store_true')
    ap.add_argument('--previous', type=Path, help='last published catalog folder, compared when there is no --db')
    ap.add_argument('--plain', action='store_true', help='write uncompressed .json (for hosts that do not serve .gz files)')
    a = ap.parse_args(argv)
    min_cards = a.min_cards if a.min_cards is not None else (25000 if a.scope == 'full' else 1)
    try:
        m = build(a.sources, a.out, a.db, a.scope, min_cards, a.accept_hold, a.report_dir, compress=not a.plain, previous=a.previous)
    except (Rejected, scryfall.AdapterError) as e:  # profile errors arrive as Rejected
        print(f'REJECTED: {e}', file=sys.stderr)
        return 2
    except Held as e:
        print(f'HELD: {e}', file=sys.stderr)
        return 3
    c = m['counts']
    print(f"published {m['buildId']}: {c['cards']} cards, {c['commanders']} commanders (+{c.get('pairOnly', 0)} pair-only), "
          f"{c['printings']} printings; cards file {m['files']['cards']['bytes'] / 1e6:.1f} MB; "
          f"reconciliation {m['reconciliation']}")
    return 0


if __name__ == '__main__':
    sys.exit(main())
