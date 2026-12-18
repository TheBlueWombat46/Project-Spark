"""Tier 0 commander fields (M7 phase 7.2, D-M7-02): computed for every commander from its own card text.

* Removal resilience by the framework v0.3 rule (D-M6-22, amended D-M6-29). Where the rule needs judgment
  (toughness set by X or *, self-buffs, costly protection, planeswalkers with early self-protection) no level is
  given: the profile says "needs a person" rather than guess.
* Suggested strategies from the commander's own text, using only the patterns the M6 data audit found reliable
  or usable after fixes (typal, legends, creature tokens, aristocrats, lands, blink). Stax, group hug and
  targeted-spell patterns were unreliable and are not used. Suggestions carry no levels; a person confirms.
"""
from __future__ import annotations

import re

LEVEL_FOR = {0: 'Low', 1: 'Medium'}
COSTLY_MANA = 4  # activated protection costing this much mana or more doesn't count on its own (D-M6-29c)

KEYWORDS = r'(hexproof|shroud|indestructible|ward|protection from)'
_KW_LINE = re.compile(rf'^(?:[a-z\' ]+(?: \{{[^}}]*\}})?, )*{KEYWORDS}')
_SELF_HAS = re.compile(rf'~ (?:has|gains?) [^.]*?{KEYWORDS}')
_GROUP_HAS = re.compile(rf'(?:creatures|commanders|legendary creatures|permanents) you control (?:have|gain) [^.]*?{KEYWORDS}')
_SELF_PROTECT = re.compile(
    r'return ~ to its owner\'s hand|~ phases out|regenerate ~|commander ninjutsu|exile ~, then return it'
    r'|return target creature you control to its owner\'s hand|~ can\'t be the target')
_PUNISH = re.compile(
    r'spells? (?:your )?opponents? cast[^.]*cost \{|spells? your opponents cast that target[^.]*cost'
    r'|becomes the target of a spell or ability an opponent controls|counter target spell'
    r'|whenever an opponent casts a spell that targets ~')
_EMINENCE = re.compile(r'\beminence\b|from the command zone|in the command zone or on the battlefield')
_ENTERS_COUNTERS = re.compile(r'~ enters with (one|two|three|four|five|six|seven|eight|nine|ten|\d+) \+1/\+1 counters?')
_SELF_BUFF = re.compile(r'~ gets \+\w+/\+[1-9x]|\+1/\+1 counters? on (?:~|each creature you control)'
                        r'|(?:creatures|legendary creatures) you control get \+\w+/\+[1-9x]')
_PW_PROTECT = re.compile(r'create[s]? [^.]*creature token|destroy target|exile target|deals? \d+ damage to (?:any target|target creature)')
_NUM = {w: i for i, w in enumerate('zero one two three four five six seven eight nine ten'.split())}


def _self_text(face: list, card_name: str) -> str:
    t = re.sub(r' ?\([^)]*\)', '', (face[3] or '').lower())  # reminder text explains, it doesn't add abilities
    full = face[0].lower()
    t = t.replace(full, '~')
    short = full.split(',')[0].strip()
    if short and short != full:
        t = re.sub(rf'\b{re.escape(short)}\b', '~', t)
    return t.replace('this creature', '~').replace('this planeswalker', '~')


def _mana_in(cost: str) -> int:
    total = 0
    for sym in re.findall(r'\{([^}]*)\}', cost):
        if sym.isdigit():
            total += int(sym)
        elif sym not in ('t', 'q', 'x', 'e', 's'):
            total += 1
    return total


def _protection_lines(text: str, rx: re.Pattern) -> list[tuple[str, int]]:
    """Lines matching rx, with the mana cost of the activation (0 for static/triggered)."""
    out = []
    for line in text.split('\n'):
        if rx.search(line):
            cost, sep, _ = line.partition(':')
            mana = _mana_in(cost) if sep and '{' in cost and len(cost) < 60 else 0
            out.append((line, mana))
    return out


def resilience(faces: list, type_line_types: list[str]) -> dict:
    """{level, reason, needsPerson} for the commander face (the first face)."""
    face = faces[0]
    t = _self_text(face, face[0])
    found, costly, review = [], [], []

    if _EMINENCE.search(t):
        return {'level': 'High', 'reason': 'Works from the command zone (eminence-like)', 'needsPerson': False}

    # Each different protective keyword is its own protection type (owner, 18 Dec 2026).
    kws = set()
    for ln in t.split('\n'):
        if _KW_LINE.search(ln):
            kws.update(re.findall(KEYWORDS, ln.split('—')[0]))
    for m in _GROUP_HAS.finditer(t):  # "creatures you control have X" covers the commander; "other …" doesn't
        clause = re.split(r'[.\n]', t[:m.start()])[-1]
        if 'other' not in clause:
            kws.add(m.group(1))
    for ln, mana in _protection_lines(t, _SELF_HAS):
        if mana < COSTLY_MANA:
            kws.update(re.findall(KEYWORDS, ln))
        else:
            costly.append(ln)
    found += [{'protection from': 'protection'}.get(k, k) for k in sorted(kws)]

    is_pw = 'Planeswalker' in type_line_types and 'Creature' not in type_line_types
    tough = face[6]
    if not is_pw:
        n = None
        if tough and tough.isdigit():
            n = int(tough)
            m = _ENTERS_COUNTERS.search(t)
            if m:
                w = m.group(1)
                n += int(w) if w.isdigit() else _NUM[w]
        if n is None and tough is not None:
            review.append(f'toughness {tough}')
        elif n is not None and n >= 5:
            found.append(f'toughness {n}')
        elif n is not None and _SELF_BUFF.search(t):
            review.append('it can raise its own toughness')

    sp = _protection_lines(t, _SELF_PROTECT)
    if any(mana < COSTLY_MANA for _, mana in sp):
        found.append('self-protection ability')
    costly += [ln for ln, mana in sp if mana >= COSTLY_MANA]

    if _PUNISH.search(t):
        found.append('taxes or answers interaction')

    if is_pw and not found:
        if _PW_PROTECT.search(t):
            review.append('planeswalker with tokens or removal')
        else:
            return {'level': 'Low', 'reason': 'Planeswalker with no early self-protection', 'needsPerson': False}
    if costly and len(found) < 2:
        review.append('protection that costs a lot of mana')
    if review and len(found) < 2:
        return {'level': None, 'reason': 'Needs a person: ' + '; '.join(dict.fromkeys(review)), 'needsPerson': True}
    level = 'High' if len(found) >= 2 else LEVEL_FOR[len(found)]
    reason = ('No protection' if not found else
              f"{'One type' if len(found) == 1 else f'{len(found)} types'}: {', '.join(found)}")
    return {'level': level, 'reason': reason, 'needsPerson': False}


# Suggested strategies (audited patterns only)
_TOKENS = re.compile(r'\bcreates? [^.]*?creature tokens?\b|\bcreates? [^.]*?\d+/\d+ [^.]*?tokens?\b')
# repeated creature-token making for you: not a one-off when it enters, not tokens handed to opponents
_LEGENDS = re.compile(r'legendary (?:creatures?|permanents?|spells?|nontoken spells?)(?: cards?)? you (?:control|cast)'
                      r'|whenever you cast a legendary|for each legendary|\bhistoric\b|legendary spells? you cast')
_NOT_TOKENS = re.compile(r'when ~ enters|(?:opponent|player|controller) creates|for each opponent')
_ARISTO = re.compile(
    r'whenever (?:~ or )?(?:a|another|one or more) (?:nontoken )?creatures?[^.]*?\bdies?\b|sacrifice (?:a|another|any number of) '
    r'(?:creature|artifact or creature)|whenever you sacrifice')
_LANDS = re.compile(
    r'landfall|whenever a land (?:you control )?enters|whenever one or more lands (?:you control )?enter|play an additional land'
    r'|play (?:two|three) additional lands|additional land on each|lands? cards? from your graveyard (?:to|onto) the battlefield'
    r'|put (?:a|up to (?:one|two|three)|any number of) (?:basic )?land cards?[^.]* onto the battlefield')
_BLINK = re.compile(
    r'exile (?:~|target|another target|up to (?:one|two) (?:other )?target|any number of|one or more)[^.]*?'
    r'(?:\. |, )?(?:then )?return (?:it|that card|them|those cards|the exiled card)[^.]*to the battlefield')
_NOT_BLINK = re.compile(r'\bpersist\b|\bundying\b|when ~ dies')


def _plural(word: str) -> str:
    for a, b in (('elf', 'elves'), ('dwarf', 'dwarves'), ('wolf', 'wolves'), ('werewolf', 'werewolves'), ('mouse', 'mice'),
                 ('fungus', 'fungi'), ('octopus', 'octopuses'), ('ox', 'oxen'), ('child', 'children'), ('cyclops', 'cyclopes')):
        if word == a:
            return b
    if word.endswith('y') and word[-2:-1] not in 'aeiou':
        return word[:-1] + 'ies'
    return word + ('es' if word.endswith(('s', 'x', 'ch', 'sh')) else 's')


def suggested_strategies(faces: list, creature_types: set[str], own_subtypes: list[str]) -> list[dict]:
    t = '\n'.join(_self_text(f, f[0]) for f in faces)
    out = []
    seen_types = []
    for ty in sorted(creature_types, key=len, reverse=True):
        low = ty.lower()
        form = rf'(?:{re.escape(low)}s?|{re.escape(_plural(low))})'
        if re.search(rf'(?<!non-)\b{form}\b (?:you control|spells?|cards?|creature spells?|creature cards?|you cast)'
                     rf'|(?:whenever|for each) (?:a|an|another|other)? ?\b{form}\b|other {form} creatures? (?:you control )?get', t):
            if not any(low in s or s in low for s in seen_types):
                seen_types.append(low)
                out.append({'name': f'{ty} typal', 'tag': None})  # e.g. 'Goblin typal'
    if _LEGENDS.search(t):
        out.append({'name': 'Legends', 'tag': None})
    if any(_TOKENS.search(c) and not _NOT_TOKENS.search(c) for c in re.split(r'\.\s|\n', t)):
        out.append({'name': 'Tokens', 'tag': 'tokens'})
    if _ARISTO.search(t):
        out.append({'name': 'Aristocrats', 'tag': 'aristocrats'})
    if _LANDS.search(t):
        out.append({'name': 'Lands', 'tag': None})
    if _BLINK.search(t) and not _NOT_BLINK.search(t):
        out.append({'name': 'Blink', 'tag': None})
    return out


def creature_types(cards: list[dict]) -> set[str]:
    """Creature types on Commander-legal creatures, less subtypes that also name artifacts, enchantments or lands
    (Aura, Treasure, Equipment…). Kindred cards are left out of that check, since their subtypes are creature types."""
    legal = [c for c in cards if c['commanderLegality'] == 'legal']
    found = {s for c in legal if 'Creature' in (c['types'] or []) for s in (c['subtypes'] or [])}
    other = {s for c in legal if 'Creature' not in (c['types'] or []) and not {'Kindred', 'Tribal'} & set(c['types'] or [])
             and {'Artifact', 'Enchantment', 'Land'} & set(c['types'] or []) for s in (c['subtypes'] or [])}
    types = found - other
    if {'Time', 'Lord'} <= types:  # the only two-word creature type, split by the catalog's type parser
        types = (types - {'Time', 'Lord'}) | {'Time Lord'}
    return types
