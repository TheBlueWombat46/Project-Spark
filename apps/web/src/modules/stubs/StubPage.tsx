import { useState } from 'react';
import { PageHeader, Unavailable } from '../../shared/components/ui';
import { MODULES, type ModuleKey } from '../../shared/state/workspace';

const COMING: Record<string, string> = {
  anvil: 'Build new decks and upgrade existing ones. Decks will move through Planning, Building and Built.',
  training: 'Test complete, valid deck lists with probability tools and guided goldfishing.',
  collection: 'Track the cards you own and which decks they are assigned to.',
  battlegrounds: 'Track life totals and record real games.',
  rules: 'Read the comprehensive rules and open rules referenced from card rulings.',
};

/** D-08: unavailable modules stay in the menu with an honest "Not available yet" page. */
export function StubPage({ module }: { module: ModuleKey }) {
  const m = MODULES.find((x) => x.key === module)!;
  const [note, setNote] = useState('');
  return (
    <div className="page">
      <PageHeader title={m.label} subtitle={m.subtitle} />
      <Unavailable title={`${m.label} isn’t built yet`}>
        <p>{COMING[module]}</p>
        <p className="muted">Switch modules with the menu; Explorer keeps your place while you’re here.</p>
      </Unavailable>
      <label className="field">
        <span>Scratch note (not saved)</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Type anything to test switching" />
      </label>
    </div>
  );
}
