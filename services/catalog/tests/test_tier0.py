"""M7 phase 7.2: removal resilience by rule (D-M6-22/29) and suggested strategies from audited patterns."""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from mtgc_catalog import tier0 as T  # noqa: E402

CREATURE = ['Creature']
TYPES = {'Goblin', 'Elf', 'Vampire', 'Warrior', 'Drake', 'Hippo', 'Human', 'Griffin', 'Ninja'}


def face(name, text, power='2', tough='2', type_line='Legendary Creature — Human'):
    return [name, '{2}', type_line, text, '', power, tough, None, None]


@pytest.mark.parametrize('text,tough,types,level', [
    ('{T}: Create X 1/1 red Goblin creature tokens, where X is the number of Goblins you control.', '3', CREATURE, 'Low'),
    ('Flying', '4', CREATURE, 'Low'),  # evasion isn't protection
    ('Spells your opponents cast cost {1} more to cast.', '3', CREATURE, 'Medium'),
    ('Reach, vigilance, trample\nWard {2} (Whenever Test becomes the target of a spell or ability an opponent controls, '
     'counter it unless that player pays {2}.)', '2', CREATURE, 'Medium'),  # reminder text isn't a second type
    ('Trample', '6', CREATURE, 'Medium'),
    ('Test enters with five +1/+1 counters on it.', '0', CREATURE, 'Medium'),
    ('{1}{U}: Return Test to its owner\'s hand.', '4', CREATURE, 'Medium'),
    ('Commander ninjutsu {U}{B}', '3', CREATURE, 'Medium'),
    ('Hexproof\nIndestructible', '3', CREATURE, 'High'),  # each keyword is a type (owner, 18 Dec)
    ('Flying, hexproof', '3', CREATURE, 'Medium'),
    ('Other tapped legendary creatures you control have indestructible.', '3', CREATURE, 'Low'),
    ('Legendary creatures you control have hexproof.', '3', CREATURE, 'Medium'),
    ('Ward {2}', '10', CREATURE, 'High'),
    ('Eminence — Whenever you cast a Vampire spell, from the command zone or the battlefield, create a token.', '4', CREATURE, 'High'),
    ('{7}: Test gains indestructible until end of turn.', '4', CREATURE, None),  # costly protection: a person decides
    ('Whenever you cast a spell, put a +1/+1 counter on Test.', '2', CREATURE, None),  # self-buff: a person decides
    ('Creatures you control get +1/+0.', '2', CREATURE, 'Low'),  # power only: no toughness question
    ('Test gets +X/+X.', '*', CREATURE, None),
    ('+1: Draw a card.\n−3: Scry 2.', None, ['Planeswalker'], 'Low'),
    ('+1: Create a 1/1 Soldier creature token.', None, ['Planeswalker'], None),
])
def test_removal_resilience_rule(text, tough, types, level):
    assert T.resilience([face('Test', text, tough=tough)], types)['level'] == level


def names(text, type_line='Legendary Creature — Human'):
    return [s['name'] for s in T.suggested_strategies([face('Test, Hero', text, type_line=type_line)], TYPES, [])]


@pytest.mark.parametrize('text,expected', [
    ('{T}: Create X 1/1 red Goblin creature tokens, where X is the number of Goblins you control.', ['Goblin typal', 'Tokens']),
    ('{T}, Tap ten untapped Elves you control: Each opponent loses 10 life.', ['Elf typal']),
    ('Other Griffin creatures get +1/+1.', ['Griffin typal']),
    ('Whenever you cast an instant or sorcery spell, create a 2/2 blue Drake creature token with flying.', ['Tokens']),
    ('When Test enters, create a 0/0 colorless Construct artifact creature token.', []),  # a one-off
    ('{G}{U}: Target opponent creates a 1/1 green Hippo creature token.', []),  # tokens for an opponent
    ('Spells you cast cost {1} less for each non-Human creature card in your graveyard.', []),
    ('Legendary creatures you control get +X/+X.', ['Legends']),
    ('If the sacrificed creature was legendary, amass 2.', []),
    ('Whenever another creature you control dies, each opponent loses 1 life.', ['Aristocrats']),
    ('Landfall — Whenever a land you control enters, draw a card.', ['Lands']),
    ('At the beginning of combat, exile target creature you control, then return it to the battlefield.', ['Blink']),
    ('Persist. Exile target creature, then return it to the battlefield.', []),
])
def test_suggested_strategies(text, expected):
    assert names(text) == expected


def test_creature_types_leave_out_artifact_and_enchantment_subtypes():
    cards = [{'commanderLegality': 'legal', 'types': ['Creature'], 'subtypes': ['Goblin', 'Treasure']},
             {'commanderLegality': 'legal', 'types': ['Artifact'], 'subtypes': ['Treasure']},
             {'commanderLegality': 'legal', 'types': ['Kindred', 'Enchantment'], 'subtypes': ['Goblin']},
             {'commanderLegality': 'not_legal', 'types': ['Creature'], 'subtypes': ['The']}]
    assert T.creature_types(cards) == {'Goblin'}
