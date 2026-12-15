import { describe, expect, it } from 'vitest';
import type { CardIdentity, PairingKind } from '../data/contracts';
import { partnerCandidates, partnerLabels, partnerRule } from './partners';

const cmd = (name: string, pairings: PairingKind[], text = ''): CardIdentity => ({
  id: name, name, faces: [{ name, manaCost: '', typeLine: 'Legendary Creature', oracleText: text, colors: [] }],
  layout: 'normal', identityMask: 0, manaValue: 0, types: [], subtypes: [], keywords: [], legalities: { commander: 'legal' },
  commanderEligible: true, gameChanger: false, printingIds: [], pairings,
});

const tymna = cmd('Tymna', ['partner'], 'Partner (You can have two commanders if both have partner.)\nLifelink');
const thrasios = cmd('Thrasios', ['partner'], 'Partner (You can have two commanders if both have partner.)');
const pir = cmd('Pir, Imaginative Rascal', ['partner_with'], 'Partner with Toothy, Imaginary Friend (When this creature enters…)');
const toothy = cmd('Toothy, Imaginary Friend', ['partner_with'], 'Partner with Pir, Imaginative Rascal (When this creature enters…)');
const sophina = cmd('Sophina', ['friends_forever'], 'Partner—Friends forever (You can have two commanders if both have this ability.)');
const old = cmd('Cecily', ['friends_forever'], 'Friends forever (You can have two commanders if both have friends forever.)');
const ellie = cmd('Ellie', ['partner_group'], 'Partner—Survivors (You can have two commanders if both have this ability.)');
const joel = cmd('Joel', ['partner_group'], 'Partner—Survivors (You can have two commanders if both have this ability.)');
const leo = cmd('Leonardo', ['partner_group'], 'Partner—Character select (You can have two commanders…)');
const rose = cmd('Rose Tyler', ['doctors_companion'], "Doctor's companion (You can have two commanders if the other is the Doctor.)");
const doctor = cmd('The Tenth Doctor', ['doctor'], 'Allons-y!');
const loner = cmd('Atraxa', []);
const pool = [tymna, thrasios, pir, toothy, sophina, old, ellie, joel, leo, rose, doctor, loner];
const names = (c: CardIdentity) => partnerCandidates(c, pool).map((x) => x.name);

describe('partner-style pairings', () => {
  it('Partner pairs with every other plain Partner, never itself', () => expect(names(tymna)).toEqual(['Thrasios']));
  it('Partner with pairs only with the named card, commas included', () => {
    expect(partnerRule(pir)).toEqual({ kind: 'partner_with', name: 'Toothy, Imaginary Friend' });
    expect(names(pir)).toEqual(['Toothy, Imaginary Friend']);
  });
  it('Friends forever matches both wordings', () => expect(names(sophina)).toEqual(['Cecily']));
  it('group partners pair only within their group', () => {
    expect(names(ellie)).toEqual(['Joel']);
    expect(names(leo)).toEqual([]);
  });
  it('a Doctor’s companion pairs with a Doctor and back', () => {
    expect(names(rose)).toEqual(['The Tenth Doctor']);
    expect(names(doctor)).toEqual(['Rose Tyler']);
  });
  it('commanders without a partner ability have no rule', () => {
    expect(partnerRule(loner)).toBeNull();
    expect(names(loner)).toEqual([]);
  });
  it('labels name what the player is looking for', () => {
    expect(partnerLabels(partnerRule(pir)!).button).toBe('Find Toothy, Imaginary Friend');
    expect(partnerLabels(partnerRule(rose)!).button).toBe('Find a Doctor');
    expect(partnerLabels(partnerRule(ellie)!).button).toBe('Find a Survivors partner');
  });
});
