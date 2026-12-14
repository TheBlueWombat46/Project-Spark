import { Link, useLocation } from 'react-router-dom';
import { usePorts } from '../../shared/data/DataContext';
import { useAsync } from '../../shared/hooks/useAsync';
import { ErrorState, IdentityPips, Loading, PageHeader, Unavailable } from '../../shared/components/ui';
import { useWorkspace } from '../../shared/state/workspace';
import type { CardIdentity, Deck } from '../../shared/data/contracts';

export function HomePage() {
  const recent = useWorkspace((s) => s.recent);
  return (
    <div className="page">
      <PageHeader title="Home" subtitle="Pick up where you left off." />
      <div className="home-grid">
        <CardListTile title="Recently viewed" ids={recent} empty="Cards you open in Explorer appear here." />
        <FavoriteDecksTile />
      </div>
      <Link className="big-link" to="/explorer">
        <strong>Explore cards and commanders</strong>
        <span>Search, filter, or let Chaos pick a commander.</span>
      </Link>
      <Unavailable title="News and suggestions">
        <p>Underused mechanics, card ideas for your decks and new set information will appear here once those sources exist.</p>
      </Unavailable>
    </div>
  );
}

/** Favorite decks (owner note 13 Dec 2026). Decks are read-only samples until The Anvil exists. */
function FavoriteDecksTile() {
  const { player } = usePorts();
  const favs = useWorkspace((s) => s.favoriteDecks);
  const toggle = useWorkspace((s) => s.toggleFavoriteDeck);
  const s = useAsync<Deck[]>(() => player.getDecks(), []);
  return (
    <section className="tile" aria-labelledby="h-fav-decks">
      <h2 id="h-fav-decks">Favorite decks</h2>
      <p className="muted small">Sample decks — The Anvil isn’t built yet. Star a deck to pin it to the top.</p>
      {s.status === 'loading' && <Loading />}
      {s.status === 'error' && <ErrorState error={s.error} onRetry={s.retry} />}
      {s.status === 'success' && (
        <ul className="plain-list">
          {[...s.data].sort((a, b) => Number(favs.includes(b.id)) - Number(favs.includes(a.id))).map((d) => {
            const on = favs.includes(d.id);
            return (
              <li key={d.id}>
                <span>
                  {d.name} <span className={`tag status-${d.status}`}>{d.status}</span>
                </span>
                <button className={`icon-btn star ${on ? 'on' : ''}`} aria-pressed={on}
                  aria-label={on ? `Unfavorite ${d.name}` : `Favorite ${d.name}`} onClick={() => toggle(d.id)}>
                  <span aria-hidden="true">{on ? '★' : '☆'}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function CardListTile({ title, ids, empty }: { title: string; ids: string[]; empty: string }) {
  const { catalog } = usePorts();
  const location = useLocation();
  const key = ids.join(',');
  const s = useAsync<CardIdentity[]>(() => (ids.length ? catalog.getCardsByIds(ids) : Promise.resolve([])), [key]);
  return (
    <section className="tile" aria-labelledby={`h-${title.replace(/\W+/g, '-')}`}>
      <h2 id={`h-${title.replace(/\W+/g, '-')}`}>{title}</h2>
      {s.status === 'loading' && <Loading />}
      {s.status === 'error' && <ErrorState error={s.error} onRetry={s.retry} />}
      {s.status === 'success' && (s.data.length === 0 ? <p className="muted">{empty}</p> : (
        <ul className="plain-list">
          {s.data.map((c) => (
            <li key={c.id}>
              <Link to={`/explorer/card/${c.id}`} state={{ from: location.pathname }}>{c.name}</Link> <IdentityPips mask={c.identityMask} />
            </li>
          ))}
        </ul>
      ))}
    </section>
  );
}
