/**
 * SAMPLE FIXTURE — card facts entered by hand for the interface prototype (D-20 default).
 * Not verified against an authorized source. Do not treat as reference data.
 * Printings are fictional placeholders ("Sample Set") so no set data is implied.
 * Game Changer flags are SAMPLE flags, not the official list (an M2 data source).
 */
import type { CardFace, CardIdentity, Color, Printing, Rarity } from '../shared/data/contracts';
import { maskFromColors } from '../shared/domain/colors';

function colorsOfCost(cost: string): Color[] {
  const out = new Set<Color>();
  for (const m of cost.matchAll(/\{([^}]+)\}/g)) {
    for (const ch of m[1]!.split('/')) if ('WUBRG'.includes(ch)) out.add(ch as Color);
  }
  return [...out];
}

function manaValueOf(cost: string): number {
  let mv = 0;
  for (const m of cost.matchAll(/\{([^}]+)\}/g)) {
    const s = m[1]!;
    if (/^\d+$/.test(s)) mv += Number(s);
    else if (s !== 'X') mv += 1;
  }
  return mv;
}

interface FaceInput { name: string; cost: string; type: string; text: string; pt?: string; loyalty?: string; colors?: Color[] }

function face(f: FaceInput): CardFace {
  const [power, toughness] = f.pt ? f.pt.split('/') : [undefined, undefined];
  return {
    name: f.name, manaCost: f.cost, typeLine: f.type, oracleText: f.text,
    colors: f.colors ?? colorsOfCost(f.cost), power, toughness, loyalty: f.loyalty,
  };
}

interface CardInput extends FaceInput {
  id: string;
  identity: string; // e.g. "WUB"; "" for colorless
  back?: FaceInput;
  keywords?: string[];
  commander?: boolean;
  eligibilityNote?: string;
  pairingNote?: string;
  rarity?: Rarity;
  printings?: number;
  gameChanger?: boolean;
}

const cardsOut: CardIdentity[] = [];
const printingsOut: Printing[] = [];

function add(c: CardInput) {
  const faces = [face(c), ...(c.back ? [face(c.back)] : [])];
  const typeLine = c.type;
  const [left, right] = typeLine.split(' — ');
  const types = (left ?? '').split(' ').filter((t) => !['Legendary', 'Basic', 'Snow'].includes(t));
  const subtypes = right ? right.split(' ') : [];
  const isLegendaryCreature = typeLine.includes('Legendary') && types.includes('Creature');
  const eligible = c.commander ?? isLegendaryCreature;
  const n = c.printings ?? 1;
  const printingIds = Array.from({ length: n }, (_, i) => `${c.id}-p${i + 1}`);
  printingIds.forEach((pid, i) =>
    printingsOut.push({
      id: pid, cardId: c.id, setCode: `SMP${i + 1}`, setName: `Sample Set ${String.fromCharCode(65 + i)}`,
      collectorNumber: String(100 + cardsOut.length), rarity: c.rarity ?? (eligible ? 'mythic' : 'rare'),
      finishes: i === 0 ? ['nonfoil', 'foil'] : ['nonfoil'],
    }),
  );
  cardsOut.push({
    id: c.id,
    name: c.back ? `${c.name} // ${c.back.name}` : c.name,
    faces,
    layout: c.back ? 'modal_dfc' : 'normal',
    identityMask: maskFromColors(c.identity.split('').filter(Boolean) as Color[]),
    manaValue: manaValueOf(c.cost),
    types, subtypes,
    keywords: c.keywords ?? [],
    legalities: { commander: 'legal' },
    commanderEligible: eligible,
    eligibilityNote: c.eligibilityNote,
    pairingNote: c.pairingNote,
    gameChanger: c.gameChanger ?? false,
    printingIds,
  });
}

/* ---------- Commanders: mono-color ---------- */
add({ id: 'giada', name: 'Giada, Font of Hope', cost: '{1}{W}', type: 'Legendary Creature — Angel', pt: '2/2', identity: 'W', keywords: ['Flying', 'Vigilance'],
  text: 'Flying, vigilance\nEach other Angel you control enters the battlefield with an additional +1/+1 counter on it for each Angel you already control.\n{T}: Add {W}. Spend this mana only to cast an Angel spell.' });
add({ id: 'sram', name: 'Sram, Senior Edificer', cost: '{1}{W}', type: 'Legendary Creature — Dwarf Advisor', pt: '2/2', identity: 'W',
  text: 'Whenever you cast an Aura, Equipment, or Vehicle spell, draw a card.' });
add({ id: 'kenrith', name: 'Kenrith, the Returned King', cost: '{4}{W}', type: 'Legendary Creature — Human Noble', pt: '5/5', identity: 'WUBRG', printings: 2,
  text: '{R}: All creatures gain trample and haste until end of turn.\n{1}{G}: Put a +1/+1 counter on target creature.\n{2}{W}: Target player gains 5 life.\n{3}{U}: Target player draws a card.\n{4}{B}: Put target creature card from a graveyard onto the battlefield under its owner’s control. Activate only as a sorcery.' });
add({ id: 'talrand', name: 'Talrand, Sky Summoner', cost: '{2}{U}{U}', type: 'Legendary Creature — Merfolk Wizard', pt: '2/2', identity: 'U',
  text: 'Whenever you cast an instant or sorcery spell, create a 2/2 blue Drake creature token with flying.' });
add({ id: 'teferi-ta', name: 'Teferi, Temporal Archmage', cost: '{4}{U}{U}', type: 'Legendary Planeswalker — Teferi', loyalty: '5', identity: 'U', commander: true,
  eligibilityNote: 'Planeswalker whose text allows it to be your commander.',
  text: '+1: Look at the top two cards of your library. Put one of them into your hand and the other on the bottom of your library.\n−1: Untap up to four target permanents.\n−10: You get an emblem with “You may activate loyalty abilities of planeswalkers you control on any player’s turn any time you could cast an instant.”\nTeferi, Temporal Archmage can be your commander.' });
add({ id: 'ayara', name: 'Ayara, First of Locthwain', cost: '{B}{B}{B}', type: 'Legendary Creature — Elf Noble', pt: '2/3', identity: 'B',
  text: 'Whenever Ayara, First of Locthwain or another black creature enters the battlefield under your control, each opponent loses 1 life and you gain 1 life.\n{T}, Sacrifice another black creature: Draw a card.' });
add({ id: 'sheoldred', name: 'Sheoldred, the Apocalypse', cost: '{2}{B}{B}', type: 'Legendary Creature — Phyrexian Praetor', pt: '4/5', identity: 'B', keywords: ['Deathtouch'], printings: 2,
  text: 'Deathtouch\nWhenever you draw a card, you gain 2 life.\nWhenever an opponent draws a card, they lose 2 life.' });
add({ id: 'krenko', name: 'Krenko, Mob Boss', cost: '{2}{R}{R}', type: 'Legendary Creature — Goblin Warrior', pt: '3/3', identity: 'R',
  text: '{T}: Create X 1/1 red Goblin creature tokens, where X is the number of Goblins you control.' });
add({ id: 'najeela', name: 'Najeela, the Blade-Blossom', cost: '{2}{R}', type: 'Legendary Creature — Human Warrior', pt: '3/2', identity: 'WUBRG',
  text: 'Whenever a Warrior attacks, you may have its controller create a 1/1 white Warrior creature token that’s tapped and attacking.\n{W}{U}{B}{R}{G}: Untap all attacking creatures. They gain trample, lifelink, and haste until end of turn. After this phase, there is an additional combat phase. Activate only during combat.' });
add({ id: 'marwyn', name: 'Marwyn, the Nurturer', cost: '{2}{G}', type: 'Legendary Creature — Elf Druid', pt: '1/1', identity: 'G',
  text: 'Whenever another Elf enters the battlefield under your control, put a +1/+1 counter on Marwyn, the Nurturer.\n{T}: Add an amount of {G} equal to Marwyn’s power.' });
add({ id: 'omnath-mana', name: 'Omnath, Locus of Mana', cost: '{2}{G}', type: 'Legendary Creature — Elemental', pt: '1/1', identity: 'G',
  text: 'Green mana doesn’t empty from your mana pool as steps and phases end.\nOmnath, Locus of Mana gets +1/+1 for each unspent green mana you have.' });

/* ---------- Colorless ---------- */
add({ id: 'karn-golem', name: 'Karn, Silver Golem', cost: '{5}', type: 'Legendary Artifact Creature — Golem', pt: '4/4', identity: '',
  text: 'Whenever Karn, Silver Golem blocks or becomes blocked, it gets −4/+4 until end of turn.\n{1}: Target noncreature artifact becomes an artifact creature with power and toughness each equal to its mana value until end of turn.' });
add({ id: 'kozilek-gd', name: 'Kozilek, the Great Distortion', cost: '{8}{C}{C}', type: 'Legendary Creature — Eldrazi', pt: '12/12', identity: '', keywords: ['Menace'],
  text: 'When you cast this spell, if you have fewer than seven cards in hand, draw cards equal to the difference.\nMenace\nDiscard a card with mana value X: Counter target spell with mana value X.' });

/* ---------- Two colors ---------- */
add({ id: 'brago', name: 'Brago, King Eternal', cost: '{2}{W}{U}', type: 'Legendary Creature — Spirit Noble', pt: '2/4', identity: 'WU', keywords: ['Flying'],
  text: 'Flying\nWhen Brago, King Eternal deals combat damage to a player, exile any number of target nonland permanents you control, then return those cards to the battlefield under their owner’s control.' });
add({ id: 'yuriko', name: 'Yuriko, the Tiger’s Shadow', cost: '{1}{U}{B}', type: 'Legendary Creature — Human Ninja', pt: '1/3', identity: 'UB',
  text: 'Commander ninjutsu {U}{B}\nWhenever a Ninja you control deals combat damage to a player, reveal the top card of your library and put that card into your hand. Each opponent loses life equal to that card’s mana value.' });
add({ id: 'teysa-k', name: 'Teysa Karlov', cost: '{2}{W}{B}', type: 'Legendary Creature — Human Advisor', pt: '2/4', identity: 'WB',
  text: 'If a creature dying causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time.\nCreature tokens you control have vigilance and lifelink.' });
add({ id: 'niv-parun', name: 'Niv-Mizzet, Parun', cost: '{U}{U}{U}{R}{R}{R}', type: 'Legendary Creature — Dragon Wizard', pt: '5/5', identity: 'UR', keywords: ['Flying'],
  text: 'This spell can’t be countered.\nFlying\nWhenever you draw a card, Niv-Mizzet, Parun deals 1 damage to any target.\nWhenever a player casts an instant or sorcery spell, you draw a card.' });
add({ id: 'feather', name: 'Feather, the Redeemed', cost: '{R}{W}{W}', type: 'Legendary Creature — Angel', pt: '3/4', identity: 'RW', keywords: ['Flying'],
  text: 'Flying\nWhenever you cast an instant or sorcery spell that targets a creature you control, exile that card instead of putting it into your graveyard as it resolves. If you do, return it to your hand at the beginning of the next end step.' });
add({ id: 'wulfgar', name: 'Wulfgar of Icewind Dale', cost: '{2}{R}{G}', type: 'Legendary Creature — Human Barbarian', pt: '4/4', identity: 'RG',
  text: 'If an attacking creature you control causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time.' });
add({ id: 'rhys', name: 'Rhys the Redeemed', cost: '{G/W}', type: 'Legendary Creature — Elf Warrior', pt: '1/1', identity: 'GW',
  text: '{2}{G/W}, {T}: Create a 1/1 green and white Elf Warrior creature token.\n{4}{G/W}{G/W}, {T}: For each creature token you control, create a token that’s a copy of that creature.' });
add({ id: 'meren', name: 'Meren of Clan Nel Toth', cost: '{2}{B}{G}', type: 'Legendary Creature — Human Shaman', pt: '3/4', identity: 'BG',
  text: 'Whenever another creature you control dies, you get an experience counter.\nAt the beginning of your end step, choose target creature card in your graveyard. If that card’s mana value is less than or equal to the number of experience counters you have, return it to the battlefield. Otherwise, put it into your hand.' });
add({ id: 'lathril', name: 'Lathril, Blade of the Elves', cost: '{2}{B}{G}', type: 'Legendary Creature — Elf Noble', pt: '2/3', identity: 'BG', keywords: ['Menace'],
  text: 'Menace\nWhenever Lathril, Blade of the Elves deals combat damage to a player, create that many 1/1 green Elf Warrior creature tokens.\n{T}, Tap ten untapped Elves you control: Each opponent loses 10 life and you gain 10 life.' });
add({ id: 'tatyova', name: 'Tatyova, Benthic Druid', cost: '{3}{G}{U}', type: 'Legendary Creature — Merfolk Druid', pt: '5/5', identity: 'UG',
  text: 'Landfall — Whenever a land enters the battlefield under your control, you gain 1 life and draw a card.' });
add({ id: 'thrasios', name: 'Thrasios, Triton Hero', cost: '{G}{U}', type: 'Legendary Creature — Merfolk Wizard', pt: '1/3', identity: 'UG', keywords: ['Partner'],
  pairingNote: 'Has Partner. Pairings are not supported in the prototype, so it appears as a single commander.',
  text: '{4}: Scry 1, then reveal the top card of your library. If it’s a land card, put it onto the battlefield tapped. Otherwise, draw a card.\nPartner (You can have two commanders if both have partner.)' });
add({ id: 'valki', name: 'Valki, God of Lies', cost: '{1}{B}', type: 'Legendary Creature — God', pt: '2/1', identity: 'BR',
  text: 'When Valki enters the battlefield, each opponent reveals their hand. For each opponent, exile a creature card they revealed this way until Valki leaves the battlefield.\n{X}: Choose a creature card exiled with Valki with mana value X. Valki becomes a copy of it.',
  back: { name: 'Tibalt, Cosmic Impostor', cost: '{5}{R}{R}', type: 'Legendary Planeswalker — Tibalt', loyalty: '5',
    text: 'As Tibalt enters the battlefield, you get an emblem with “You may play cards exiled with Tibalt, Cosmic Impostor.”\n+2: Exile the top card of each player’s library.\n−3: Exile target artifact or creature.\n−8: Exile all cards from all graveyards. Add {R}{R}{R}.' } });

/* ---------- Three colors ---------- */
add({ id: 'kaalia', name: 'Kaalia of the Vast', cost: '{1}{R}{W}{B}', type: 'Legendary Creature — Human Cleric', pt: '2/2', identity: 'WBR', keywords: ['Flying'],
  text: 'Flying\nWhenever Kaalia of the Vast attacks an opponent, you may put an Angel, Demon, or Dragon creature card from your hand onto the battlefield tapped and attacking that opponent.' });
add({ id: 'edgar', name: 'Edgar Markov', cost: '{3}{R}{W}{B}', type: 'Legendary Creature — Vampire Knight', pt: '4/4', identity: 'WBR', keywords: ['First strike', 'Haste'], printings: 2,
  text: 'Eminence — Whenever you cast another Vampire spell, if Edgar Markov is in the command zone or on the battlefield, create a 1/1 black Vampire creature token.\nFirst strike, haste\nWhenever Edgar Markov attacks, put a +1/+1 counter on each Vampire you control.' });
add({ id: 'muldrotha', name: 'Muldrotha, the Gravetide', cost: '{3}{B}{G}{U}', type: 'Legendary Creature — Elemental Avatar', pt: '6/6', identity: 'UBG',
  text: 'During each of your turns, you may play a land and cast a permanent spell of each permanent type from your graveyard.' });
add({ id: 'chulane', name: 'Chulane, Teller of Tales', cost: '{2}{G}{W}{U}', type: 'Legendary Creature — Human Druid', pt: '2/4', identity: 'WUG', keywords: ['Vigilance'],
  text: 'Vigilance\nWhenever you cast a creature spell, draw a card, then you may put a land card from your hand onto the battlefield.\n{3}, {T}: Return target creature you control to its owner’s hand.' });
add({ id: 'zur', name: 'Zur the Enchanter', cost: '{1}{W}{U}{B}', type: 'Legendary Creature — Human Wizard', pt: '1/4', identity: 'WUB', keywords: ['Flying'],
  text: 'Flying\nWhenever Zur the Enchanter attacks, you may search your library for an enchantment card with mana value 3 or less, put it onto the battlefield, then shuffle.' });
add({ id: 'kess', name: 'Kess, Dissident Mage', cost: '{1}{U}{B}{R}', type: 'Legendary Creature — Human Wizard', pt: '3/4', identity: 'UBR', keywords: ['Flying'],
  text: 'Flying\nDuring each of your turns, you may cast an instant or sorcery card from your graveyard. If a card cast this way would be put into your graveyard, exile it instead.' });
add({ id: 'prossh', name: 'Prossh, Skyraider of Kher', cost: '{3}{B}{R}{G}', type: 'Legendary Creature — Dragon', pt: '5/5', identity: 'BRG', keywords: ['Flying'],
  text: 'When you cast this spell, create X 0/1 red Kobold creature tokens named Kobolds of Kher Keep, where X is the amount of mana spent to cast it.\nFlying\nSacrifice another creature: Prossh, Skyraider of Kher gets +1/+0 until end of turn.' });
add({ id: 'gishath', name: 'Gishath, Sun’s Avatar', cost: '{5}{R}{G}{W}', type: 'Legendary Creature — Dinosaur Avatar', pt: '7/6', identity: 'WRG', keywords: ['Vigilance', 'Trample', 'Haste'],
  text: 'Vigilance, trample, haste\nWhenever Gishath, Sun’s Avatar deals combat damage to a player, reveal that many cards from the top of your library. Put any number of Dinosaur creature cards from among them onto the battlefield and the rest on the bottom of your library in a random order.' });
add({ id: 'animar', name: 'Animar, Soul of Elements', cost: '{U}{R}{G}', type: 'Legendary Creature — Elemental', pt: '1/1', identity: 'URG',
  text: 'Protection from white and from black\nWhenever you cast a creature spell, put a +1/+1 counter on Animar, Soul of Elements.\nCreature spells you cast cost {1} less to cast for each +1/+1 counter on Animar.' });
add({ id: 'ghave', name: 'Ghave, Guru of Spores', cost: '{2}{W}{B}{G}', type: 'Legendary Creature — Fungus Shaman', pt: '0/0', identity: 'WBG',
  text: 'Ghave, Guru of Spores enters the battlefield with five +1/+1 counters on it.\n{1}, Remove a +1/+1 counter from a creature you control: Create a 1/1 green Saproling creature token.\n{1}, Sacrifice a creature: Put a +1/+1 counter on target creature.' });

/* ---------- Four and five colors ---------- */
add({ id: 'atraxa', name: 'Atraxa, Praetors’ Voice', cost: '{G}{W}{U}{B}', type: 'Legendary Creature — Phyrexian Angel Horror', pt: '4/4', identity: 'WUBG', keywords: ['Flying', 'Vigilance', 'Deathtouch', 'Lifelink'], printings: 3,
  text: 'Flying, vigilance, deathtouch, lifelink\nAt the beginning of your end step, proliferate.' });
add({ id: 'breya', name: 'Breya, Etherium Shaper', cost: '{W}{U}{B}{R}', type: 'Legendary Artifact Creature — Human', pt: '4/4', identity: 'WUBR',
  text: 'When Breya, Etherium Shaper enters the battlefield, create two 1/1 blue Thopter artifact creature tokens with flying.\n{2}, Sacrifice two artifacts: Choose one —\n• Breya deals 3 damage to target player or planeswalker.\n• Target creature gets −4/−4 until end of turn.\n• You gain 5 life.' });
add({ id: 'saskia', name: 'Saskia the Unyielding', cost: '{B}{R}{G}{W}', type: 'Legendary Creature — Human Soldier', pt: '3/4', identity: 'WBRG', keywords: ['Vigilance', 'Haste'],
  text: 'Vigilance, haste\nAs Saskia the Unyielding enters the battlefield, choose a player.\nWhenever a creature you control deals combat damage to a player, it deals that much damage to the chosen player.' });
add({ id: 'ur-dragon', name: 'The Ur-Dragon', cost: '{4}{W}{U}{B}{R}{G}', type: 'Legendary Creature — Dragon Avatar', pt: '10/10', identity: 'WUBRG', keywords: ['Flying'],
  text: 'Eminence — As long as The Ur-Dragon is in the command zone or on the battlefield, other Dragon spells you cast cost {1} less to cast.\nFlying\nWhenever one or more Dragons you control attack, draw that many cards, then you may put a permanent card from your hand onto the battlefield.' });

/* ---------- Not eligible as commander ---------- */
add({ id: 'jace-tms', name: 'Jace, the Mind Sculptor', cost: '{2}{U}{U}', type: 'Legendary Planeswalker — Jace', loyalty: '3', identity: 'U', commander: false,
  text: '+2: Look at the top card of target player’s library. You may put that card on the bottom of that player’s library.\n0: Draw three cards, then put two cards from your hand on top of your library in any order.\n−1: Return target creature to its owner’s hand.\n−12: Exile all cards from target player’s library, then that player shuffles their hand into their library.' });
add({ id: 'llanowar', name: 'Llanowar Elves', cost: '{G}', type: 'Creature — Elf Druid', pt: '1/1', identity: 'G', rarity: 'common', printings: 2,
  text: '{T}: Add {G}.' });
add({ id: 'sol-ring', name: 'Sol Ring', cost: '{1}', type: 'Artifact', identity: '', rarity: 'uncommon', printings: 2,
  text: '{T}: Add {C}{C}.' });
add({ id: 'arcane-signet', name: 'Arcane Signet', cost: '{2}', type: 'Artifact', identity: '', rarity: 'common',
  text: '{T}: Add one mana of any color in your commander’s color identity.' });
add({ id: 'bolt', name: 'Lightning Bolt', cost: '{R}', type: 'Instant', identity: 'R', rarity: 'common',
  text: 'Lightning Bolt deals 3 damage to any target.' });
add({ id: 'counterspell', name: 'Counterspell', cost: '{U}{U}', type: 'Instant', identity: 'U', rarity: 'common',
  text: 'Counter target spell.' });
add({ id: 'stp', name: 'Swords to Plowshares', cost: '{W}', type: 'Instant', identity: 'W', rarity: 'uncommon',
  text: 'Exile target creature. Its controller gains life equal to its power.' });
add({ id: 'cultivate', name: 'Cultivate', cost: '{2}{G}', type: 'Sorcery', identity: 'G', rarity: 'common',
  text: 'Search your library for up to two basic land cards, reveal those cards, put one onto the battlefield tapped and the other into your hand, then shuffle.' });
add({ id: 'rhystic', name: 'Rhystic Study', cost: '{2}{U}', type: 'Enchantment', identity: 'U', rarity: 'common', gameChanger: true,
  text: 'Whenever an opponent casts a spell, you may draw a card unless that player pays {1}.' });
add({ id: 'tithe', name: 'Smothering Tithe', cost: '{3}{W}', type: 'Enchantment', identity: 'W', rarity: 'rare', gameChanger: true,
  text: 'Whenever an opponent draws a card, that player may pay {2}. If the player doesn’t, you create a Treasure token.' });

export const SAMPLE_CARDS: readonly CardIdentity[] = cardsOut;
export const SAMPLE_PRINTINGS: readonly Printing[] = printingsOut;
