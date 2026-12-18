/**
 * SAMPLE FIXTURE — commander profiles for the sample cards, copied from the M6 benchmark ratings
 * (framework v0.3, rated 17 Dec 2026). Written by services/catalog/profiles/convert_benchmark.py; do not edit.
 * Sample cards outside the benchmark have no profile ("Not yet evaluated").
 */
import type { CommanderProfile } from '../shared/data/contracts';

export const SAMPLE_PROFILES: readonly CommanderProfile[] = [
  {
    "cardId": "atraxa",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "Low",
      "reason": "No protection; flying and lifelink aren't protection",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Counters",
        "tag": "counters",
        "dependence": {
          "level": "Low",
          "reason": "Counters decks have many other proliferate and counter cards",
          "confidence": "Medium"
        },
        "support": {
          "level": "High",
          "reason": "Four colors of counter support",
          "confidence": "Medium"
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "A 4/4 flyer with deathtouch, lifelink and vigilance.",
    "ceiling": "Proliferates every end step, growing counters, planeswalkers and poison."
  },
  {
    "cardId": "brago",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "Low",
      "reason": "No protection; flying is evasion; toughness 4",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Blink",
        "tag": null,
        "dependence": {
          "level": "Low",
          "reason": "Many other blink effects and good ETB creatures in Azorius",
          "confidence": "Medium"
        },
        "support": {
          "level": "High",
          "reason": "Azorius has the most blink effects",
          "confidence": "Medium"
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "A 2/4 flyer that blinks your permanents when it connects.",
    "ceiling": "Every combat resets every enter-the-battlefield effect, mana rock and lock piece."
  },
  {
    "cardId": "chulane",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "Medium",
      "reason": "One type: it can return itself to hand",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Creature value (ETB)",
        "tag": null,
        "dependence": {
          "level": "Low",
          "reason": "Bant creature value decks work without it",
          "confidence": "Medium"
        },
        "support": {
          "level": "Medium",
          "reason": "A good Bant creature pool, but creature value isn't a top-tier strategy on its own (D-M6-26)",
          "confidence": "Medium"
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "Draws a card and drops a land for each creature spell.",
    "ceiling": "Chains cheap creatures and rebuys enter-the-battlefield creatures for a card each time."
  },
  {
    "cardId": "edgar",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "High",
      "reason": "Eminence works from the command zone",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Vampires",
        "tag": "tokens",
        "dependence": {
          "level": "Low",
          "reason": "Hundreds of Mardu Vampires, lords and anthems",
          "confidence": "Medium"
        },
        "support": {
          "level": "High",
          "reason": "About 400 Vampires in Mardu",
          "confidence": "High",
          "count": 403
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "Makes a 1/1 Vampire for every Vampire spell even if never cast.",
    "ceiling": "Cast and attacking, it adds a +1/+1 counter to every Vampire each combat."
  },
  {
    "cardId": "ghave",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "Medium",
      "reason": "One type: enters as a 5/5",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Counters and tokens",
        "tag": "counters",
        "dependence": {
          "level": "Medium",
          "reason": "The counters-and-tokens deck works without it; Ghave is its converter and combo piece",
          "confidence": "Medium"
        },
        "support": {
          "level": "High",
          "reason": "Abzan is the deepest counters and tokens shard",
          "confidence": "Medium"
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "A 5/5 that turns its counters into Saprolings.",
    "ceiling": "With a sacrifice outlet or counter doubler, infinite tokens or counters."
  },
  {
    "cardId": "kenrith",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "Medium",
      "reason": "One type: toughness 5",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Five-color value and politics",
        "tag": "politics",
        "dependence": {
          "level": "Low",
          "reason": "The deck is good cards in five colors; Kenrith is a flexible mana sink",
          "confidence": "Medium"
        },
        "support": {
          "level": "High",
          "reason": "Five colors",
          "confidence": "Medium"
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "A 5/5 for 5 with five mana-sink abilities.",
    "ceiling": "Uses its abilities to reanimate, draw, pump and haste the team as needed."
  },
  {
    "cardId": "kozilek-gd",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": "owner",
    "resilience": {
      "level": "High",
      "reason": "Two types: toughness 12 and it counters spells, including removal, by discarding",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Colorless big mana",
        "tag": null,
        "dependence": {
          "level": "Medium",
          "reason": "A ramp deck finds other payoffs; Kozilek is its biggest one",
          "confidence": "Medium"
        },
        "support": {
          "level": "Medium",
          "reason": "Colorless ramp and Eldrazi are a narrow pool",
          "confidence": "Medium"
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "Refills your hand to seven when cast.",
    "ceiling": "A 12/12 menace that counters each spell it can match by discarding."
  },
  {
    "cardId": "krenko",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "Low",
      "reason": "No protection; 3/3",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Goblins",
        "tag": "tokens",
        "dependence": {
          "level": "Low",
          "reason": "A deep Goblin pool, lords and damage engines work without it; it supplies the explosive turn",
          "confidence": "Medium"
        },
        "support": {
          "level": "High",
          "reason": "Anchor; hundreds of Goblins in red",
          "confidence": "High",
          "count": 388
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "Without haste it makes its first tokens a turn after landing: one Goblin, then two.",
    "ceiling": "With lords and haste, one activation doubles a wide Goblin board in a single turn."
  },
  {
    "cardId": "lathril",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "Low",
      "reason": "No protection; menace is evasion",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Elves",
        "tag": "tokens",
        "dependence": {
          "level": "Low",
          "reason": "Elf decks are self-sufficient in Golgari",
          "confidence": "Medium"
        },
        "support": {
          "level": "High",
          "reason": "Hundreds of Elves in green and black",
          "confidence": "High",
          "count": 505
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "Makes Elf tokens when it connects.",
    "ceiling": "Tapping ten Elves drains each opponent for 10."
  },
  {
    "cardId": "meren",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "Low",
      "reason": "No protection; 3/4",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Aristocrats and recursion",
        "tag": "aristocrats",
        "dependence": {
          "level": "Medium",
          "reason": "Sacrifice and recursion cards function alone; Meren is the deck's repeating recursion engine",
          "confidence": "Medium"
        },
        "support": {
          "level": "High",
          "reason": "Golgari is the deepest sacrifice and graveyard pair",
          "confidence": "High",
          "count": 621
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "Returns a creature card to hand each end step once creatures have died.",
    "ceiling": "Returns a creature to the battlefield every turn, reusing enter and death effects."
  },
  {
    "cardId": "muldrotha",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "Medium",
      "reason": "One type: toughness 6",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Graveyard self-mill",
        "tag": "reanimator",
        "dependence": {
          "level": "Medium",
          "reason": "Sultai has other recursion, but Muldrotha is the main repeating engine",
          "confidence": "Medium"
        },
        "support": {
          "level": "High",
          "reason": "Sultai is the deepest graveyard shard",
          "confidence": "Medium"
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "A 6/6 that lets you replay a land and a permanent of each type from the graveyard each turn.",
    "ceiling": "Replays a permanent of each type every turn, turning the graveyard into a second hand."
  },
  {
    "cardId": "najeela",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "Low",
      "reason": "No protection; 3/2",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Warriors",
        "tag": "combat",
        "dependence": {
          "level": "Medium",
          "reason": "Warrior typal works as aggro without it, but the token engine and extra combats are Najeela's",
          "confidence": "Medium"
        },
        "support": {
          "level": "Medium",
          "reason": "Many Warriors across five colors, few Warrior payoffs",
          "confidence": "High",
          "count": 1287
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "Each attacking Warrior makes a tapped, attacking Warrior token.",
    "ceiling": "With five colors of mana, extra combats every turn, and infinite combats with untap effects."
  },
  {
    "cardId": "talrand",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "Low",
      "reason": "No protection; 2/2",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Spellslinger",
        "tag": "spellslinger",
        "dependence": {
          "level": "Medium",
          "reason": "Mono-blue spells are useful alone, but Talrand is the deck's main way to turn them into a board",
          "confidence": "Medium"
        },
        "support": {
          "level": "Medium",
          "reason": "Plenty of instants and sorceries in blue; few other payoffs in mono-blue",
          "confidence": "Medium"
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "A 2/2 that makes a 2/2 flyer for each instant or sorcery.",
    "ceiling": "Cheap cantrips and copies turn into a flock of Drakes in one turn."
  },
  {
    "cardId": "tatyova",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "Low",
      "reason": "No protection; 3/3",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Lands",
        "tag": null,
        "dependence": {
          "level": "Low",
          "reason": "Anchor",
          "confidence": "Medium"
        },
        "support": {
          "level": "High",
          "reason": "Simic ramp and landfall are deep",
          "confidence": "High",
          "count": 452
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "Draws a card and gains 1 life for each land.",
    "ceiling": "Extra land drops become a stream of cards."
  },
  {
    "cardId": "teysa-k",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "Low",
      "reason": "No protection; 2/4",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Aristocrats",
        "tag": "aristocrats",
        "dependence": {
          "level": "Low",
          "reason": "Death-trigger cards work without it; Teysa doubles them",
          "confidence": "Medium"
        },
        "support": {
          "level": "High",
          "reason": "Orzhov sacrifice and drain cards are plentiful",
          "confidence": "High",
          "count": 594
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "Gives creature tokens vigilance and lifelink.",
    "ceiling": "Doubles every death trigger, so each sacrifice drains twice."
  },
  {
    "cardId": "thrasios",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "Low",
      "reason": "No protection on either",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Four-color value",
        "tag": null,
        "dependence": {
          "level": "Low",
          "reason": "Both are card-advantage add-ons to a deck of good cards",
          "confidence": "Medium"
        },
        "support": {
          "level": "High",
          "reason": "Four colors give the widest card pool",
          "confidence": "Medium"
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "Two cheap creatures: a mana sink that draws, and combat card draw.",
    "ceiling": "Turns spare mana into cards every turn and draws up to three after combat."
  },
  {
    "cardId": "yuriko",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": "owner",
    "resilience": {
      "level": "Medium",
      "reason": "One type: commander ninjutsu puts it into play from the command zone without casting, so no tax and no counterspells",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Ninjas",
        "tag": "combat",
        "dependence": {
          "level": "Medium",
          "reason": "Ninja decks need evasive attackers and work without it, but Yuriko is their card and damage engine",
          "confidence": "Medium"
        },
        "support": {
          "level": "Medium",
          "reason": "About 60 Ninjas in Dimir; the rest of the deck is evasive creatures and high-cost cards",
          "confidence": "High",
          "count": 63
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "Swaps in for any unblocked attacker for 2 mana.",
    "ceiling": "Each Ninja hit draws a card and drains each opponent by that card's mana value."
  },
  {
    "cardId": "zur",
    "method": "v0.3",
    "tier": "curated",
    "stale": false,
    "isSample": true,
    "reviewedAt": "2026-12-17",
    "checkedBy": null,
    "resilience": {
      "level": "Low",
      "reason": "No protection; flying is evasion",
      "confidence": "High",
      "source": "curated"
    },
    "strategies": [
      {
        "name": "Enchantments",
        "tag": "enchantments",
        "dependence": {
          "level": "Medium",
          "reason": "The enchantments work alone; Zur is the tutor that makes the deck consistent",
          "confidence": "Medium"
        },
        "support": {
          "level": "Medium",
          "reason": "Esper enchantments are solid but shallower than Selesnya's (D-M6-26)",
          "confidence": "Medium"
        },
        "source": "curated"
      }
    ],
    "goodStuff": false,
    "floor": "A 1/4 flyer that fetches an enchantment of mana value 3 or less each attack.",
    "ceiling": "Fetches a lock or protection piece every turn."
  }
];
