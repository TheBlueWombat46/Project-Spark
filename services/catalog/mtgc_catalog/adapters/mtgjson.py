"""MTGJSON AtomicCards adapter (secondary cross-reference, D-M2-02; MIT licence).

Streamed with ijson: loading AtomicCards whole needs about 930 MB (M2 measurement).
Yields one normalized cross-reference row per Scryfall oracle ID. All MTGJSON field
names stay in this file.
"""
from __future__ import annotations

import gzip
from collections.abc import Iterator
from dataclasses import dataclass

import ijson

from ..model import canon_colors

PROVIDER = 'mtgjson'


@dataclass(frozen=True)
class CrossRef:
    oracle_ref: str            # Scryfall oracle ID as MTGJSON records it
    name: str
    identity: str
    mana_value: float
    commander_legality: str
    game_changer: bool


def _open(path: str):
    raw = open(path, 'rb')
    head = raw.read(2)
    raw.seek(0)
    return gzip.GzipFile(fileobj=raw) if head == b'\x1f\x8b' else raw


def read_meta(path: str) -> dict:
    """The "meta" object comes first in MTGJSON files, so this stops early."""
    with _open(path) as fh:
        return next(ijson.items(fh, 'meta'), {})


def crossrefs(path: str) -> Iterator[CrossRef]:
    with _open(path) as fh:
        for _name, faces in ijson.kvitems(fh, 'data'):
            seen = set()
            for f in faces:
                oracle = (f.get('identifiers') or {}).get('scryfallOracleId')
                if not oracle or oracle in seen:
                    continue
                seen.add(oracle)
                yield CrossRef(
                    oracle_ref=oracle,
                    name=f.get('name') or _name,
                    identity=canon_colors(f.get('colorIdentity') or []),
                    mana_value=float(f.get('manaValue') or 0),
                    commander_legality=(f.get('legalities') or {}).get('commander', 'not_legal').lower().replace('not legal', 'not_legal'),
                    game_changer=bool(f.get('isGameChanger')),
                )
