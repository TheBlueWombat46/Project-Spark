"""M6 benchmark ratings under Commander Evaluation Framework v0.3 (approved 17 Dec 2026). Rater: Claude, 17 Dec 2026.
Removal resilience follows the D-M6-22 rule; dependence and support are judgments from card text, with catalog counts
(type line, changelings excluded) as evidence where patterns are reliable (D-M6-25). Confidence is assigned by rule."""
R = []
def c(name, res, res_why, floor, ceiling, strategies, recent=False):
    R.append(dict(name=name, resilience=res, resilience_why=res_why, floor=floor, ceiling=ceiling, strategies=strategies, recent=recent))
def s(name, dep, dep_why, sup, sup_why, count=None):
    return dict(strategy=name, dependence=dep, dependence_why=dep_why, support=sup, support_why=sup_why, count=count)

c("Krenko, Mob Boss","Low","No protection; 3/3",
  "Without haste it makes its first tokens a turn after landing: one Goblin, then two.",
  "With lords and haste, one activation doubles a wide Goblin board in a single turn.",
  [s("Goblins","Low","A deep Goblin pool, lords and damage engines work without it; it supplies the explosive turn","High","Anchor; hundreds of Goblins in red",388)])
c("Talrand, Sky Summoner","Low","No protection; 2/2",
  "A 2/2 that makes a 2/2 flyer for each instant or sorcery.",
  "Cheap cantrips and copies turn into a flock of Drakes in one turn.",
  [s("Spellslinger","Medium","Mono-blue spells are useful alone, but Talrand is the deck's main way to turn them into a board","Medium","Plenty of instants and sorceries in blue; few other payoffs in mono-blue")])
c("Urza, Lord High Artificer","Low","No protection; 1/4",
  "Makes a Construct and turns every artifact into blue mana.",
  "Floods the board with artifact mana and casts free cards with its {5} ability every turn.",
  [s("Artifacts","Low","Artifact decks run well without it; it adds mana and a free-card outlet","High","Deep pool of colorless and blue artifact support")])
c("Light-Paws, Emperor's Voice","Low","No protection; 2/2 (Auras can protect it, but that's the deck)",
  "A 2/2 for 2 that fetches a cheaper Aura onto itself each time you cast one.",
  "Each Aura cast assembles a protected, huge threat by chaining Aura tutors.",
  [s("Auras (voltron)","High","The plan is Light-Paws herself wearing the Auras; without it the Auras need another body and lose the tutoring","Medium","White has a solid Aura package but few protection-granting Auras")])
c("K'rrik, Son of Yawgmoth","Low","No protection; 2/2 lifelink",
  "Often cast for about 4 mana plus life; grows with each black spell.",
  "Paying life for every black pip lets you cast most of a hand in one turn and recoup it with lifelink.",
  [s("Mono-black spells (life as mana)","Medium","Black spells work alone; K'rrik is the main way to turn life into extra casts","Medium","Mono-black has good spells, but a life-as-mana strategy is not among the deepest (anchors tightened, D-M6-26)")])
c("Wilson, Refined Grizzly + Raised by Giants","High","Two types: ward {2} and, with the Background, toughness 10",
  "Wilson alone is a 2/2 ward trampler for 2; with the Background, a 10/10.",
  "A 10/10 reach, vigilance, trample commander with ward, threatening lethal commander damage in three hits.",
  [s("Voltron","High","The commander pair is the plan","Medium","Green voltron has evasion and pump but limited protection")])
c("Kozilek, the Great Distortion","High","Two types: toughness 12 and it counters spells, including removal, by discarding",
  "Refills your hand to seven when cast.",
  "A 12/12 menace that counters each spell it can match by discarding.",
  [s("Colorless big mana","Medium","A ramp deck finds other payoffs; Kozilek is its biggest one","Medium","Colorless ramp and Eldrazi are a narrow pool")])
c("Meren of Clan Nel Toth","Low","No protection; 3/4",
  "Returns a creature card to hand each end step once creatures have died.",
  "Returns a creature to the battlefield every turn, reusing enter and death effects.",
  [s("Aristocrats and recursion","Medium","Sacrifice and recursion cards function alone; Meren is the deck's repeating recursion engine","High","Golgari is the deepest sacrifice and graveyard pair",621)])
c("Lathril, Blade of the Elves","Low","No protection; menace is evasion",
  "Makes Elf tokens when it connects.",
  "Tapping ten Elves drains each opponent for 10.",
  [s("Elves","Low","Elf decks are self-sufficient in Golgari","High","Hundreds of Elves in green and black",505)])
c("Sythis, Harvest's Hand","Low","No protection; 1/2",
  "A 2-mana engine that draws and gains 1 per enchantment cast.",
  "Draws a card per enchantment, chaining through the whole hand.",
  [s("Enchantress","Low","Many other enchantress draw engines exist in green and white","High","Selesnya has the deepest enchantment support")])
c("Teysa Karlov","Low","No protection; 2/4",
  "Gives creature tokens vigilance and lifelink.",
  "Doubles every death trigger, so each sacrifice drains twice.",
  [s("Aristocrats","Low","Death-trigger cards work without it; Teysa doubles them","High","Orzhov sacrifice and drain cards are plentiful",594)])
c("Tatyova, Benthic Druid","Low","No protection; 3/3",
  "Draws a card and gains 1 life for each land.",
  "Extra land drops become a stream of cards.",
  [s("Lands","Low","Anchor","High","Simic ramp and landfall are deep",452)])
c("Brago, King Eternal","Low","No protection; flying is evasion; toughness 4",
  "A 2/4 flyer that blinks your permanents when it connects.",
  "Every combat resets every enter-the-battlefield effect, mana rock and lock piece.",
  [s("Blink","Low","Many other blink effects and good ETB creatures in Azorius","High","Azorius has the most blink effects")])
c("Grand Arbiter Augustin IV","Medium","One type: taxes opponents' spells, removal included",
  "Saves 1 on each of your white or blue spells and taxes every opponent from the turn it lands.",
  "With cheap spells and free untap effects it nets several mana a turn while slowing the table.",
  [s("Stax","Medium","Other tax pieces exist, but without its discount your own taxes hit you too (owner rated Low in round 2)","High","Azorius is the best stax pair")])
c("Kinnan, Bonder Prodigy","Low","No protection; 2/2",
  "Adds an extra mana each time you tap a nonland permanent for mana.",
  "With an untapping rock such as Basalt Monolith, infinite mana, then creatures off the top with its ability.",
  [s("Mana rocks and dorks","Low","A mana-rock deck functions without it; Kinnan multiplies it and enables the combos","High","Simic dorks plus colorless rocks")])
c("Yuriko, the Tiger's Shadow","Medium","One type: commander ninjutsu puts it into play from the command zone without casting, so no tax and no counterspells",
  "Swaps in for any unblocked attacker for 2 mana.",
  "Each Ninja hit draws a card and drains each opponent by that card's mana value.",
  [s("Ninjas","Medium","Ninja decks need evasive attackers and work without it, but Yuriko is their card and damage engine","Medium","About 60 Ninjas in Dimir; the rest of the deck is evasive creatures and high-cost cards",63)])
c("Prosper, Tome-Bound","Low","No protection; deathtouch only deters attacks",
  "Exiles a card to play each end step and makes Treasure when you play from exile.",
  "Plays several exiled cards a turn, fuelled by its own Treasure.",
  [s("Exile and impulse draw","Medium","Exile-play cards work without it, but Prosper is the main repeating source","Medium","Rakdos has a growing but moderate pool of exile-play payoffs")])
c("Wyleth, Soul of Steel","Low","No protection; trample is evasion",
  "Draws a card per Aura or Equipment when it attacks.",
  "Suited up, it draws a handful per attack while hitting hard.",
  [s("Equipment and Auras (voltron)","High","Wyleth is the body the deck builds around","Medium","Boros equipment is solid; protection is limited")])
c("Thrasios, Triton Hero + Tymna the Weaver","Low","No protection on either",
  "Two cheap creatures: a mana sink that draws, and combat card draw.",
  "Turns spare mana into cards every turn and draws up to three after combat.",
  [s("Four-color value","Low","Both are card-advantage add-ons to a deck of good cards","High","Four colors give the widest card pool")])
c("Edgar Markov","High","Eminence works from the command zone",
  "Makes a 1/1 Vampire for every Vampire spell even if never cast.",
  "Cast and attacking, it adds a +1/+1 counter to every Vampire each combat.",
  [s("Vampires","Low","Hundreds of Mardu Vampires, lords and anthems","High","About 400 Vampires in Mardu",403)])
c("Isshin, Two Heavens as One","Low","No protection; 3/4",
  "No effect on its own: it needs attack triggers to double.",
  "Doubles every attack trigger, so each combat counts twice.",
  [s("Attack triggers","Low","Attack-trigger cards work without it; Isshin doubles them","Medium","A solid Mardu pool, but not among the deepest strategies (D-M6-26)")])
c("Ghave, Guru of Spores","Medium","One type: enters as a 5/5",
  "A 5/5 that turns its counters into Saprolings.",
  "With a sacrifice outlet or counter doubler, infinite tokens or counters.",
  [s("Counters and tokens","Medium","The counters-and-tokens deck works without it; Ghave is its converter and combo piece","High","Abzan is the deepest counters and tokens shard")])
c("Zur the Enchanter","Low","No protection; flying is evasion",
  "A 1/4 flyer that fetches an enchantment of mana value 3 or less each attack.",
  "Fetches a lock or protection piece every turn.",
  [s("Enchantments","Medium","The enchantments work alone; Zur is the tutor that makes the deck consistent","Medium","Esper enchantments are solid but shallower than Selesnya's (D-M6-26)")])
c("Chulane, Teller of Tales","Medium","One type: it can return itself to hand",
  "Draws a card and drops a land for each creature spell.",
  "Chains cheap creatures and rebuys enter-the-battlefield creatures for a card each time.",
  [s("Creature value (ETB)","Low","Bant creature value decks work without it","Medium","A good Bant creature pool, but creature value isn't a top-tier strategy on its own (D-M6-26)")])
c("Muldrotha, the Gravetide","Medium","One type: toughness 6",
  "A 6/6 that lets you replay a land and a permanent of each type from the graveyard each turn.",
  "Replays a permanent of each type every turn, turning the graveyard into a second hand.",
  [s("Graveyard self-mill","Medium","Sultai has other recursion, but Muldrotha is the main repeating engine","High","Sultai is the deepest graveyard shard")])
c("Lord Windgrace","Low","Planeswalker: starts Low (D-M6-29d); no early self-protection, as its removal is the ultimate",
  "Loots, drawing extra when it discards a land.",
  "Returns two lands each turn and can wipe six permanents with its ultimate.",
  [s("Lands","Low","Jund lands decks run on fetch lands and land recursion without it","Medium","Solid land recursion, but shallower than Simic landfall (D-M6-26)",494)])
c("Phelddagrif","Medium","One type: returns itself to hand",
  "A 4/4 for 4 that dodges removal by returning to hand.",
  "An evasive, protected attacker whose gifts steer the table.",
  [s("Group hug","Medium","Anchor","Medium","Bant has gifting cards, but fewer combat-politics tools")])
c("Atraxa, Praetors' Voice","Low","No protection; flying and lifelink aren't protection",
  "A 4/4 flyer with deathtouch, lifelink and vigilance.",
  "Proliferates every end step, growing counters, planeswalkers and poison.",
  [s("Counters","Low","Counters decks have many other proliferate and counter cards","High","Four colors of counter support")])
c("Kenrith, the Returned King","Medium","One type: toughness 5",
  "A 5/5 for 5 with five mana-sink abilities.",
  "Uses its abilities to reanimate, draw, pump and haste the team as needed.",
  [s("Five-color value and politics","Low","The deck is good cards in five colors; Kenrith is a flexible mana sink","High","Five colors")])
c("Najeela, the Blade-Blossom","Low","No protection; 3/2",
  "Each attacking Warrior makes a tapped, attacking Warrior token.",
  "With five colors of mana, extra combats every turn, and infinite combats with untap effects.",
  [s("Warriors","Medium","Warrior typal works as aggro without it, but the token engine and extra combats are Najeela's","Medium","Many Warriors across five colors, few Warrior payoffs",1287)])
c("Zada, Hedron Grinder","Low","No protection; 3/3",
  "With no spells to copy, it's a 3/3 for 4.",
  "A wide board plus a few cantrip pump spells draws a full hand and wins in one combat.",
  [s("Targeted spells","High","Anchor","Medium","Many cheap red spells can target it, but most are weak alone")])
c("Jodah, the Unifier","Medium","One type: toughness 5 (6 with its own buff)",
  "A 6/6 for five that pumps your other legends.",
  "Each legendary spell from hand brings a free cheaper legend, growing the board and the anthem.",
  [s("Legends","Medium","Revised from High after round 2: the plan works on good legends; Jodah supplies the explosion","High","Thousands of legendary cards in five colors; mana is the constraint",4569)])
c("Captain Marvel, Earth's Protector","Low","Its only protection, indestructible via power-up, needs 7 more mana, so it adds little (D-M6-29c)",
  "A 5/4 flash flyer with lifelink.",
  "With 7 more mana, an indestructible 6/5 flying lifelinker.",
  [s("Good-stuff / no specific strategy","—","D-M6-28","—","")], recent=True)
c("Titania, Rugged Rumbler","High","Two types: ward (discard or pay 2) and toughness 5",
  "A 5/5 ward body for 3 plus a discard or 2 mana.",
  "The same: its text offers no growth or engine.",
  [s("Good-stuff / no specific strategy","—","D-M6-28","—","")], recent=True)
c("McCoy, Not a Bricklayer","Medium","One type: toughness 5 after its own trigger puts a counter on it",
  "Puts a +1/+1 counter on each creature and gives countered creatures lifelink.",
  "Each Doctor entering pumps the whole team, which all gains lifelink.",
  [s("+1/+1 counters","Low","Selesnya counters decks work without it","High","Selesnya is deep in counters"),
   s("Doctors","High","Its Doctor clause is the reason to play Doctors","Low","Only 24 Doctors in Selesnya (61 counting changelings)",24)], recent=True)
