/**
 * SAMPLE FIXTURE — rule excerpts and rulings are PARAPHRASED for interface testing.
 * They are not the official Comprehensive Rules wording or official rulings. Rule numbers are
 * included to exercise links and may not match the current rules. Real text needs an approved source (M2).
 */
import type { Interaction, Rule, Ruling } from '../shared/data/contracts';

const V = 'sample-2026-12';

export const SAMPLE_RULES: readonly Rule[] = [
  { version: V, number: '603.2', title: 'Triggered abilities', isSample: true,
    text: 'Paraphrase: when an event matches a triggered ability’s condition, the ability triggers. It is put on the stack the next time a player would receive priority.' },
  { version: V, number: '702.2', title: 'Deathtouch', isSample: true,
    text: 'Paraphrase: any nonzero damage dealt to a creature by a source with deathtouch is enough to destroy it.' },
  { version: V, number: '702.9', title: 'Flying', isSample: true,
    text: 'Paraphrase: a creature with flying can’t be blocked except by creatures with flying or reach.' },
  { version: V, number: '702.19', title: 'Trample', isSample: true,
    text: 'Paraphrase: an attacking creature with trample may assign damage beyond lethal damage to its blockers to the player or planeswalker it is attacking.' },
  { version: V, number: '702.124', title: 'Partner', isSample: true,
    text: 'Paraphrase: you may designate two legendary cards as your commanders if both have partner.' },
  { version: V, number: '903.3', title: 'Choosing a commander', isSample: true,
    text: 'Paraphrase: each Commander deck has a legendary creature card designated as its commander, unless a card says it can be your commander.' },
  { version: V, number: '903.4', title: 'Color identity', isSample: true,
    text: 'Paraphrase: a card’s color identity is its colors plus the colors of any mana symbols in its cost or rules text. Cards in a deck must fit within the commander’s color identity.' },
  { version: V, number: '903.8', title: 'Commander tax', isSample: true,
    text: 'Paraphrase: casting your commander from the command zone costs an additional {2} for each previous time you cast it from there this game.' },
];

export const SAMPLE_RULINGS: readonly Ruling[] = [
  { cardId: 'najeela', date: '2026-12-13', ruleRefs: ['903.4'], isSample: true,
    text: 'Najeela is a red card, but its activated ability includes all five mana symbols, so its color identity is all five colors.' },
  { cardId: 'najeela', date: '2026-12-13', ruleRefs: ['603.2'], isSample: true,
    text: 'The ability triggers for each attacking Warrior, including an opponent’s. That Warrior’s controller gets the token.' },
  { cardId: 'kenrith', date: '2026-12-13', ruleRefs: ['903.4'], isSample: true,
    text: 'Kenrith’s activated abilities give it a five-color identity even though its mana cost is white.' },
  { cardId: 'sheoldred', date: '2026-12-13', ruleRefs: ['603.2', '702.2'], isSample: true,
    text: 'Each card drawn triggers the matching ability separately. Deathtouch applies to combat and noncombat damage.' },
  { cardId: 'teysa-k', date: '2026-12-13', ruleRefs: ['603.2'], isSample: true,
    text: 'Teysa doubles death-caused triggers of permanents you control, including a dying creature’s own “when this dies” ability.' },
  { cardId: 'thrasios', date: '2026-12-13', ruleRefs: ['702.124', '903.3'], isSample: true,
    text: 'You may have two commanders only if both have partner. The prototype shows partner commanders as singles.' },
  { cardId: 'valki', date: '2026-12-13', ruleRefs: [], isSample: true,
    text: 'Only the front face is considered when checking whether Valki can be your commander. Its color identity includes the back face.' },
  { cardId: 'atraxa', date: '2026-12-13', ruleRefs: ['702.2', '702.9'], isSample: true,
    text: 'Atraxa’s keywords work together: it can block fliers and any damage it deals destroys a creature.' },
  { cardId: 'gishath', date: '2026-12-13', ruleRefs: ['702.19'], isSample: true,
    text: 'Gishath’s trigger counts all combat damage it deals to the player, including trample damage.' },
  { cardId: 'karn-golem', date: '2026-12-13', ruleRefs: ['903.4'], isSample: true,
    text: 'Karn has no colored mana symbols, so its color identity is colorless. Its deck may only contain colorless cards.' },
];

export const SAMPLE_INTERACTIONS: readonly Interaction[] = [
  { id: 'int-teysa-ghave', name: 'Teysa Karlov + Ghave, Guru of Spores', category: 'value engine',
    componentIds: ['teysa-k', 'ghave'], prerequisites: ['Both on the battlefield', 'Creatures to sacrifice'],
    steps: ['Pay {1} and sacrifice a creature with Ghave.', 'Any death triggers of your permanents trigger twice with Teysa.'],
    outcome: 'More value from each sacrifice.', verification: 'sample', source: 'Sample fixture' },
  { id: 'int-talrand-niv', name: 'Talrand + Niv-Mizzet, Parun', category: 'value engine',
    componentIds: ['talrand', 'niv-parun'], prerequisites: ['Both on the battlefield'],
    steps: ['Cast an instant or sorcery.', 'Talrand makes a Drake; Niv-Mizzet draws you a card.', 'Each draw lets Niv-Mizzet deal 1 damage.'],
    outcome: 'A Drake, a card and 1 damage per spell.', verification: 'sample', source: 'Sample fixture' },
  { id: 'int-sheoldred-kenrith', name: 'Sheoldred + Kenrith', category: 'unique synergy',
    componentIds: ['sheoldred', 'kenrith'], prerequisites: ['Both on the battlefield', '{3}{U} available'],
    steps: ['Activate Kenrith’s draw ability targeting an opponent.', 'Sheoldred makes them lose 2 life.'],
    outcome: 'Repeatable life loss for opponents.', verification: 'unverified', source: 'Sample fixture — unverified' },
];
