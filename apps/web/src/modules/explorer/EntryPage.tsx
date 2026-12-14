import { useEffect, useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { usePorts } from '../../shared/data/DataContext';
import type { CardIdentity } from '../../shared/data/contracts';
import { IdentityPips, PageHeader } from '../../shared/components/ui';
import { useWorkspace } from '../../shared/state/workspace';
import { emptyFilters } from '../../shared/domain/cardSearch';
import { filtersToParams } from './criteriaUrl';
import { CardListTile } from '../home/HomePage';

/** Explorer entry (F04): basic search, Advanced, Find Commanders. No account or prompt required. */
export function EntryPage() {
  const navigate = useNavigate();
  const { catalog } = usePorts();
  const query = useWorkspace((s) => s.basicQuery);
  const setQuery = useWorkspace((s) => s.setBasicQuery);
  const favorites = useWorkspace((s) => s.favorites);
  const [suggestions, setSuggestions] = useState<CardIdentity[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();

  useEffect(() => {
    let alive = true;
    catalog.autocomplete(query).then((s) => alive && setSuggestions(s));
    return () => { alive = false; };
  }, [query, catalog]);

  const runSearch = () => {
    if (!query.trim()) return;
    const p = filtersToParams({ ...emptyFilters(), name: query });
    navigate(`/explorer/results?${p}`, { state: { from: '/explorer' } });
  };
  const openCard = (c: CardIdentity) => navigate(`/explorer/card/${c.id}`, { state: { from: '/explorer' } });
  const showList = open && suggestions.length > 0;

  return (
    <div className="page">
      <PageHeader title="Explorer" subtitle="Find any card, or discover your next commander." />

      <form className="search-box" role="search" onSubmit={(e) => { e.preventDefault(); if (showList && active >= 0) openCard(suggestions[active]!); else runSearch(); }}>
        <label htmlFor="basic-search" className="sr-only">Search cards by name</label>
        <input
          id="basic-search"
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          placeholder="Search cards by name"
          autoComplete="off"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, suggestions.length - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
            if (e.key === 'Escape') setOpen(false);
          }}
        />
        <button type="submit" className="btn">Search</button>
        {showList && (
          <ul id={listId} role="listbox" className="suggestions" aria-label="Suggestions">
            {suggestions.map((c, i) => (
              <li
                key={c.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                className={i === active ? 'active' : ''}
                onMouseDown={(e) => { e.preventDefault(); openCard(c); }}
              >
                <span>{c.name}</span> <IdentityPips mask={c.identityMask} />
              </li>
            ))}
          </ul>
        )}
      </form>

      <CardListTile title="Favorite cards" ids={favorites} empty="Tap the heart on any card to keep it here." />

      <div className="entry-actions">
        <Link className="big-link" to="/explorer/advanced">
          <strong>Advanced search</strong>
          <span>Filter by colors, type, text, mana value and more.</span>
        </Link>
        <Link className="big-link primary" to="/explorer/commanders">
          <strong>Find Commanders</strong>
          <span>Choose colors and a playstyle, or let Chaos pick one.</span>
        </Link>
      </div>
    </div>
  );
}
