"""Canonical, provider-independent catalog records (M2 P1, M4a).

Adapters turn provider files into these records. Nothing outside `adapters/` may
read a provider's field names. Rules in `rules.py` work only on these types.
"""
from __future__ import annotations

from dataclasses import dataclass, field

# Layouts that are real, deck-legal game cards. Anything else (art cards, tokens,
# emblems, planes, schemes, vanguards, front cards) is filtered out by adapters.
GAME_LAYOUTS = frozenset({
    'normal', 'split', 'flip', 'transform', 'modal_dfc', 'meld', 'leveler', 'class', 'case',
    'saga', 'adventure', 'prepare', 'mutate', 'prototype', 'battle', 'host', 'augment',
})

LEGALITY = frozenset({'legal', 'not_legal', 'banned', 'restricted'})
RARITIES = ('common', 'uncommon', 'rare', 'mythic', 'special', 'bonus')
FINISHES = ('nonfoil', 'foil', 'etched')


@dataclass(frozen=True)
class Face:
    name: str
    mana_cost: str
    type_line: str
    oracle_text: str
    colors: str            # e.g. 'WU'; '' = colorless; canonical WUBRG order
    power: str | None = None
    toughness: str | None = None
    loyalty: str | None = None
    defense: str | None = None


@dataclass
class CardRecord:
    """One oracle card (all printings share it)."""
    source_ref: str                    # provider's stable oracle identifier
    name: str
    layout: str
    faces: list[Face]
    mana_value: float
    identity: str                      # canonical WUBRG order, '' = colorless
    colors: str                        # card colors (union of faces when the provider gives none)
    keywords: list[str]
    commander_legality: str            # legal | not_legal | banned | restricted
    game_changer: bool | None          # None = source did not say (unknown, never False)
    is_meld_result: bool = False
    image_ref: list[str | None] = field(default_factory=list)  # per face; path fragment
    # Filled by the build: internal id and derived commander facts.
    card_id: str = ''


@dataclass
class PrintingRecord:
    source_ref: str                    # provider's printing identifier
    card_source_ref: str               # provider's oracle identifier
    set_code: str
    set_name: str
    collector_number: str
    rarity: str
    released_at: str
    finishes: list[str]
    image_ref: str | None
    printing_id: str = ''
    card_id: str = ''


WUBRG = 'WUBRG'


def canon_colors(colors) -> str:
    s = set(colors or [])
    return ''.join(c for c in WUBRG if c in s)
