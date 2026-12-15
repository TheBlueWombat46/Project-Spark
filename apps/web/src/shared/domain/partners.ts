import type { CardIdentity } from '../data/contracts';

/**
 * Partner-style pairings (owner, 15 Dec 2026), the counterpart of Background search:
 *  - Partner: any other commander with plain Partner;
 *  - Partner with <name>: only the card it names;
 *  - Friends forever ("Partner—Friends forever" or older "Friends forever"): any other Friends forever commander;
 *  - group partners ("Partner—Survivors", "Partner—Character select"…): only the same group;
 *  - Doctor's companion ↔ a Time Lord Doctor.
 * "Choose a Background" has its own page (backgrounds.ts).
 */
export type PartnerRule =
  | { kind: 'partner' }
  | { kind: 'partner_with'; name: string }
  | { kind: 'friends_forever' }
  | { kind: 'group'; group: string }
  | { kind: 'doctors_companion' }
  | { kind: 'doctor' };

export function partnerRule(c: CardIdentity): PartnerRule | null {
  const p = c.pairings ?? [];
  const text = c.faces[0]?.oracleText ?? '';
  if (p.includes('partner_with')) {
    const m = /^Partner with ([^\n(]+?)\s*(?:\(|$)/m.exec(text);
    if (m) return { kind: 'partner_with', name: m[1]!.trim() };
  }
  if (p.includes('friends_forever')) return { kind: 'friends_forever' };
  if (p.includes('partner_group')) {
    const m = /^Partner—([^\n(]+?)\s*(?:\(|$)/m.exec(text);
    if (m) return { kind: 'group', group: m[1]!.trim() };
  }
  if (p.includes('partner')) return { kind: 'partner' };
  if (p.includes('doctors_companion')) return { kind: 'doctors_companion' };
  if (p.includes('doctor')) return { kind: 'doctor' };
  return null;
}

const same = (a: PartnerRule | null, b: PartnerRule) => JSON.stringify(a) === JSON.stringify(b);

/** Commanders that can pair with `c`, from a pool of cards that can lead a deck. */
export function partnerCandidates(c: CardIdentity, pool: CardIdentity[]): CardIdentity[] {
  const rule = partnerRule(c);
  if (!rule) return [];
  return pool.filter((o) => {
    if (o.id === c.id) return false;
    const r = partnerRule(o);
    switch (rule.kind) {
      case 'partner_with': return o.name === rule.name || o.faces[0]?.name === rule.name;
      case 'group': return r?.kind === 'group' && r.group.toLowerCase() === rule.group.toLowerCase();
      case 'doctors_companion': return r?.kind === 'doctor';
      case 'doctor': return r?.kind === 'doctors_companion';
      default: return same(r, rule);
    }
  });
}

export function partnerLabels(rule: PartnerRule): { button: string; title: (name: string) => string; explain: string } {
  switch (rule.kind) {
    case 'partner': return { button: 'Find a partner', title: (n) => `Partners for ${n}`, explain: 'Partner lets two commanders with Partner lead a deck together.' };
    case 'partner_with': return { button: `Find ${rule.name}`, title: (n) => `${n}'s partner`, explain: `“Partner with” pairs only with the card it names: ${rule.name}.` };
    case 'friends_forever': return { button: 'Find a friend', title: (n) => `Friends forever for ${n}`, explain: 'Friends forever pairs with any other commander that has Friends forever.' };
    case 'group': return { button: `Find a ${rule.group} partner`, title: (n) => `${rule.group} partners for ${n}`, explain: `“Partner—${rule.group}” pairs only with another ${rule.group} commander.` };
    case 'doctors_companion': return { button: 'Find a Doctor', title: (n) => `Doctors for ${n}`, explain: 'A Doctor’s companion leads a deck together with a Time Lord Doctor.' };
    case 'doctor': return { button: 'Find a companion', title: (n) => `Companions for ${n}`, explain: 'A Time Lord Doctor can lead a deck together with a commander that has Doctor’s companion.' };
  }
}
