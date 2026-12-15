"""Scryfall bulk-data adapter (primary source, D-M2-02).

All Scryfall field names stay in this file. Input files are Scryfall's JSONL bulk
exports ("Oracle Cards" and "Default Cards"), read as a stream.
"""
from __future__ import annotations

import gzip
import io
import json
import re
from collections.abc import Iterator

from ..model import GAME_LAYOUTS, CardRecord, Face, PrintingRecord, canon_colors

PROVIDER = 'scryfall'
IMAGE_PREFIX = 'https://cards.scryfall.io/normal/'
REQUIRED = ('oracle_id', 'name', 'layout', 'legalities', 'color_identity')


class AdapterError(ValueError):
    pass


def open_records(path: str) -> Iterator[dict]:
    """Stream records from .jsonl/.jsonl.gz (one object per line) or a .json array (small test files)."""
    raw = open(path, 'rb')
    head = raw.read(2)
    raw.seek(0)
    fh = io.TextIOWrapper(gzip.GzipFile(fileobj=raw) if head == b'\x1f\x8b' else raw, encoding='utf-8')
    first = fh.read(1)
    while first and first.isspace():
        first = fh.read(1)
    if first == '[':
        for rec in json.loads(first + fh.read()):
            yield rec
        return
    line_no = 0
    buf = first + fh.readline()
    while buf:
        line_no += 1
        s = buf.strip().rstrip(',')
        if s:
            try:
                yield json.loads(s)
            except json.JSONDecodeError as e:
                raise AdapterError(f'{path}: line {line_no} is not valid JSON ({e.msg})') from None
        buf = fh.readline()


def _image(obj: dict) -> str | None:
    url = (obj.get('image_uris') or {}).get('normal')
    if not url or not url.startswith(IMAGE_PREFIX):
        return None
    return url[len(IMAGE_PREFIX):]


_SYMBOL = re.compile(r'\{([^}]+)\}')


def _colors_of_cost(cost: str) -> str:
    out = set()
    for m in _SYMBOL.finditer(cost or ''):
        out.update(ch for ch in m.group(1).split('/') if ch in 'WUBRG')
    return canon_colors(out)


def _face(obj: dict, fallback_colors: str | None = None) -> Face:
    colors = obj.get('colors')
    return Face(
        name=obj['name'],
        mana_cost=obj.get('mana_cost') or '',
        type_line=obj.get('type_line') or '',
        oracle_text=obj.get('oracle_text') or '',
        colors=canon_colors(colors) if colors is not None else (fallback_colors if fallback_colors is not None else _colors_of_cost(obj.get('mana_cost') or '')),
        power=obj.get('power'),
        toughness=obj.get('toughness'),
        loyalty=obj.get('loyalty'),
        defense=obj.get('defense'),
    )


def is_game_card(rec: dict) -> bool:
    return rec.get('layout') in GAME_LAYOUTS


def to_card(rec: dict) -> CardRecord:
    missing = [k for k in REQUIRED if k not in rec]
    if missing:
        raise AdapterError(f"Scryfall record {rec.get('id', '?')} is missing {', '.join(missing)}")
    layout = rec['layout']
    faces_raw = rec.get('card_faces') or []
    if faces_raw and layout != 'meld':
        faces = [_face(f) for f in faces_raw]
        images = [_image(f) for f in faces_raw] if any('image_uris' in f for f in faces_raw) else [_image(rec)]
    else:
        faces = [_face(rec)]
        images = [_image(rec)]
    colors = canon_colors(rec['colors']) if rec.get('colors') is not None else canon_colors(''.join(f.colors for f in faces))
    meld_result = any(p.get('component') == 'meld_result' and p.get('name') == rec['name'] for p in rec.get('all_parts') or [])
    gc = rec.get('game_changer')
    return CardRecord(
        source_ref=rec['oracle_id'],
        name=rec['name'],
        layout=layout,
        faces=faces,
        mana_value=float(rec.get('cmc') or 0),
        identity=canon_colors(rec['color_identity']),
        colors=colors,
        keywords=sorted(set(rec.get('keywords') or [])),
        commander_legality=rec['legalities'].get('commander', 'not_legal'),
        game_changer=gc if isinstance(gc, bool) else None,
        is_meld_result=meld_result,
        image_ref=images,
    )


def is_paper_printing(rec: dict) -> bool:
    return 'paper' in (rec.get('games') or []) and not rec.get('digital') and not rec.get('oversized')


def to_printing(rec: dict) -> PrintingRecord:
    oracle = rec.get('oracle_id') or ((rec.get('card_faces') or [{}])[0].get('oracle_id'))
    if not oracle or 'id' not in rec:
        raise AdapterError(f"Scryfall printing {rec.get('id', '?')} has no oracle_id")
    faces = rec.get('card_faces') or []
    img = _image(rec) or (next((_image(f) for f in faces if _image(f)), None))
    return PrintingRecord(
        source_ref=rec['id'],
        card_source_ref=oracle,
        set_code=(rec.get('set') or '').upper(),
        set_name=rec.get('set_name') or '',
        collector_number=rec.get('collector_number') or '',
        rarity=rec.get('rarity') or 'common',
        released_at=rec.get('released_at') or '',
        finishes=[f for f in rec.get('finishes') or [] if f in ('nonfoil', 'foil', 'etched')],
        image_ref=img,
    )


def to_ruling(rec: dict) -> tuple[str, str, str, str]:
    """(oracle ref, published date, source 'wotc' | 'scryfall', text) from a Scryfall rulings record."""
    for k in ('oracle_id', 'published_at', 'source', 'comment'):
        if k not in rec:
            raise AdapterError(f'Scryfall ruling is missing {k}')
    return rec['oracle_id'], rec['published_at'], rec['source'], rec['comment']
