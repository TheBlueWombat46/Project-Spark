"""Commander eligibility and type parsing on canonical records (provider-neutral).

Eligibility (Comprehensive Rules 903.3 as of the Edge of Eternities update, 2025):
  * a legendary creature card (the front face decides for multi-face cards);
  * a legendary Vehicle or Spacecraft with a printed power/toughness on the front face;
  * a card whose own text says it "can be your commander";
  * a card that is a creature everywhere except the battlefield (Grist, the Hunger Tide).
A legendary Background can only be a second commander, next to a "Choose a Background"
commander, so it is marked pair-only and stays out of single-commander discovery.
A meld result is never a card in a deck, so it is never a commander.
Only cards whose Commander legality is "legal" are offered as commanders.
"""
from __future__ import annotations

import re
from dataclasses import dataclass

from .model import CardRecord

SUPERTYPES = {'Legendary', 'Basic', 'Snow', 'World', 'Ongoing', 'Host', 'Elite'}


@dataclass(frozen=True)
class CommanderFacts:
    role: str | None           # 'commander' | 'pair_only' | None
    reason: str | None         # legendary_creature | legendary_vehicle | text | creature_off_battlefield | background
    blocked_by: str | None     # 'banned' | 'not_legal' when the card would qualify but isn't legal
    pairings: tuple[str, ...]  # partner, partner_with, friends_forever, partner_group, choose_background, doctors_companion, doctor, background


def split_type_line(type_line: str) -> tuple[list[str], list[str], list[str]]:
    """'Legendary Artifact Creature — Phyrexian Artificer' -> (supertypes, types, subtypes)."""
    left, _, right = type_line.partition('—')
    words = left.split()
    sup = [w for w in words if w in SUPERTYPES]
    types = [w for w in words if w not in SUPERTYPES]
    subs = right.split() if right.strip() else []
    return sup, types, subs


def card_types(card: CardRecord) -> tuple[list[str], list[str], list[str]]:
    """Union across faces, first-seen order (split cards have two type lines)."""
    sup: list[str] = []
    types: list[str] = []
    subs: list[str] = []
    for f in card.faces:
        s, t, u = split_type_line(f.type_line)
        for src, dst in ((s, sup), (t, types), (u, subs)):
            for x in src:
                if x not in dst:
                    dst.append(x)
    return sup, types, subs


_OFF_BATTLEFIELD_CREATURE = re.compile(r"isn't on the battlefield, it's a [^.]*\bcreature\b", re.I)
_PAIRINGS = [
    ('partner_with', re.compile(r'^Partner with ', re.M)),
    ('friends_forever', re.compile(r'^(Partner—)?Friends forever\b', re.M)),
    ('choose_background', re.compile(r'^Choose a Background\b', re.M)),
    ('doctors_companion', re.compile(r"^Doctor's companion\b", re.M)),
    ('partner_group', re.compile(r'^Partner—(?!Friends forever)', re.M)),  # e.g. "Partner—Survivors": pairs within the group
    ('partner', re.compile(r'^Partner(?! with)(?!—)\b', re.M)),
]


def _own_text_says_commander(card: CardRecord) -> bool:
    text = card.faces[0].oracle_text
    names = [card.name, *(f.name for f in card.faces), 'This card', 'this card']
    for n in names:
        if re.search(r'(?:^|\n|\. |— )' + re.escape(n) + r' can be your commander', text, re.I):
            # "Spell commander (This card can be your commander…)" is an Un-set mechanic;
            # legality filters those out, the text rule stays literal.
            return True
    return False


def commander_facts(card: CardRecord) -> CommanderFacts:
    front = card.faces[0]
    sup, types, subs = split_type_line(front.type_line)
    legendary = 'Legendary' in sup
    pairings = tuple(k for k, rx in _PAIRINGS if rx.search(front.oracle_text))
    if legendary and 'Background' in subs:
        pairings = (*pairings, 'background')
    if 'Time' in subs and 'Lord' in subs and 'Doctor' in subs:
        pairings = (*pairings, 'doctor')  # a Time Lord Doctor may pair with a "Doctor's companion"

    reason: str | None = None
    role: str | None = None
    if card.is_meld_result:
        reason = None
    elif legendary and 'Creature' in types:
        reason = 'legendary_creature'
    elif legendary and ('Vehicle' in subs or 'Spacecraft' in subs) and front.power is not None:
        reason = 'legendary_vehicle'
    elif _own_text_says_commander(card):
        reason = 'text'
    elif _OFF_BATTLEFIELD_CREATURE.search(front.oracle_text):
        reason = 'creature_off_battlefield'
    elif legendary and 'Background' in subs:
        reason = 'background'

    blocked = None
    if reason:
        if card.commander_legality == 'legal':
            role = 'pair_only' if reason == 'background' else 'commander'
        else:
            blocked = 'banned' if card.commander_legality == 'banned' else 'not_legal'
    return CommanderFacts(role=role, reason=reason, blocked_by=blocked, pairings=pairings)
