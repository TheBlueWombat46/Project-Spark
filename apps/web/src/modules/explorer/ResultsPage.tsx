import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BackButton, CardFrame, Empty, ErrorState, IdentityPips, Loading, ManaCost, PageHeader,
} from '../../shared/components/ui';
import { type CardIdentity, type CommanderProfile, type GroupKey, type SortKey } from '../../shared/data/contracts';
import { usePorts } from '../../shared/data/DataContext';
import type { Relaxation } from '../../shared/domain/commanderSearch';
import { dependenceOf, groupItems, primaryType, sortItems } from '../../shared/domain/sortGroup';
import { LevelBadge } from '../../shared/components/LevelBadge';
import { useDevSettings } from '../../shared/state/devSettings';
import { useAsync } from '../../shared/hooks/useAsync';
import { useScrollRestore } from '../../shared/hooks/useScrollRestore';
import { useWorkspace } from '../../shared/state/workspace';
import { commanderToParams, paramsToCommander, paramsToFilters } from './criteriaUrl';

interface Item { card: CardIdentity; profile?: CommanderProfile | null; relevance?: number }

/** Results render in pages so 30,000+ matches stay fast on phones. Counts survive a trip to a card and back. */
const PAGE = 60;
const renderedCounts = new Map<string, number>();
interface Loaded { items: Item[]; notEvaluated: Item[]; notices: string[]; relaxations: Relaxation[] }

/** Shared results (F05, F11) for card and commander searches. */
export function ResultsPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const ports = usePorts();
  const type = params.get('type') === 'commanders' ? 'commanders' : 'cards';
  const formPath = type === 'commanders' ? '/explorer/commanders' : params.toString().match(/^type=cards&name=[^&]*$/) ? '/explorer' : '/explorer/advanced';
  const view = useWorkspace((s) => s.view);
  const setView = useWorkspace((s) => s.setView);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);

  const key = params.toString();
  const [limit, setLimitState] = useState(() => renderedCounts.get(key) ?? PAGE);
  const [limitKey, setLimitKey] = useState(key);
  if (limitKey !== key) { setLimitKey(key); setLimitState(renderedCounts.get(key) ?? PAGE); }
  const setLimit = (n: number) => { renderedCounts.set(key, n); setLimitState(n); };

  // The URL is the source of truth: keep the form drafts in step so "Edit search" shows these criteria (M1a known issue 1).
  useEffect(() => {
    const ws = useWorkspace.getState();
    if (type === 'commanders') ws.setCommanderDraft(paramsToCommander(params));
    else if (formPath === '/explorer/advanced') ws.setAdvancedDraft(paramsToFilters(params));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const s = useAsync<Loaded>(async () => {
    if (type === 'commanders') {
      const c = paramsToCommander(params);
      const r = await ports.commanders.searchCommanders(c);
      const total = r.matches.length + r.notEvaluated.length;
      const relaxations = total === 0 ? await ports.commanders.suggestRelaxations(c) : [];
      return { items: r.matches, notEvaluated: r.notEvaluated, notices: r.notices, relaxations };
    }
    const r = await ports.catalog.searchCards(paramsToFilters(params));
    return { items: r.items.map((card) => ({ card })), notEvaluated: [], notices: [], relaxations: [] };
  }, [key, type]);

  const devNotes = useDevSettings((d) => d.devNotes);
  const commanderOnly = view.sort === 'relevance' || view.sort === 'resilience' || view.sort === 'dependence';
  const sortKey: SortKey = type === 'cards' && commanderOnly ? 'name' : view.sort;
  const primaryTag = type === 'commanders' ? paramsToCommander(params).primary : null;
  const primary = primaryTag && primaryTag !== 'other' ? primaryTag : null;
  const groups = useMemo(
    () => (s.status === 'success' ? groupItems(sortItems(s.data.items, sortKey, primary), view.group) : []),
    [s.status, s.data, sortKey, view.group, primary],
  );
  const total = s.status === 'success' ? s.data.items.length + s.data.notEvaluated.length : 0;

  // Spend the render budget across groups in order, then on "Not yet evaluated".
  const shownGroups: { label: string; items: Item[]; total: number }[] = [];
  let budget = limit;
  for (const g of groups) {
    const items = g.items.slice(0, Math.max(0, budget));
    budget -= items.length;
    if (items.length) shownGroups.push({ ...g, items, total: g.items.length });
  }
  const notEvaluatedSorted = useMemo(
    () => (s.status === 'success' ? sortItems(s.data.notEvaluated, 'name') : []),
    [s.status, s.data],
  );
  const shownNotEvaluated = notEvaluatedSorted.slice(0, Math.max(0, budget));
  const shownCount = shownGroups.reduce((n, g) => n + g.items.length, 0) + shownNotEvaluated.length;
  const more = Math.min(PAGE * 2, total - shownCount);
  const sentinel = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || more <= 0 || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) setLimit(limit + PAGE * 2); }, { rootMargin: '600px' });
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [more, limit, key]);

  useScrollRestore(s.status === 'success');

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 900);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const here = location.pathname + location.search;
  const cardLink = (id: string) => ({ to: `/explorer/card/${id}`, state: { from: here } });

  const renderItems = (items: Item[]) =>
    view.mode === 'image' ? (
      <ul className="result-grid">
        {items.map((it) => (
          <li key={it.card.id} data-anchor={it.card.id}>
            <Link {...cardLink(it.card.id)} className="result-card" aria-label={`${it.card.name}${it.profile === null && type === 'commanders' ? ', not yet evaluated' : ''}`}>
              <CardFrame card={it.card} compact highlight={view.highlights} />
            </Link>
          </li>
        ))}
      </ul>
    ) : (
      <ul className="result-list">
        {items.map((it) => (
          <li key={it.card.id} data-anchor={it.card.id}>
            <Link {...cardLink(it.card.id)} className={`result-row ${view.highlights ? `hl hl-${primaryType(it.card)}` : ''}`}>
              <span className="rr-name">{it.card.name}</span>
              <ManaCost cost={it.card.faces[0]!.manaCost} />
              <span className="rr-type">{it.card.faces[0]!.typeLine}</span>
              <IdentityPips mask={it.card.identityMask} />
              {it.profile && it.profile.strategies.length > 0 && (
                <span className="rr-tags">{it.profile.strategies.slice(0, 2).map((st) => st.name).join(' · ')}{devNotes && it.profile.tier === 'computed' ? ' (suggested)' : ''}</span>
              )}
              {(sortKey === 'resilience' || sortKey === 'dependence') && (() => {
                const lv = sortKey === 'resilience' ? it.profile?.resilience.level : dependenceOf(it.profile, primary);
                return <span className="rr-spec">{lv ? <LevelBadge level={lv} /> : <span className="muted small">Not yet evaluated</span>}</span>;
              })()}
            </Link>
          </li>
        ))}
      </ul>
    );

  return (
    <div className="page">
      <PageHeader
        title={type === 'commanders' ? 'Commanders' : 'Cards'}
        subtitle={s.status === 'success' ? `${total.toLocaleString()} result${total === 1 ? '' : 's'}` : undefined}
        back={<BackButton fallback={formPath} label="Back to search options" />}
        actions={
          <button className="icon-btn" aria-label="View settings" onClick={() => setSettingsOpen(true)}>
            <span aria-hidden="true">⚙</span>
          </button>
        }
      />

      {s.status === 'loading' && <Loading label={ports.mode === 'sample' ? 'Searching sample data…' : 'Searching the card catalog…'} />}
      {s.status === 'error' && <ErrorState error={s.error} onRetry={s.retry} />}
      {s.status === 'success' && (
        <>
          {s.data.notices.map((n) => <p key={n} className="msg msg-info">{n}</p>)}
          {total === 0 ? (
            <Empty title="No matches">
              {s.data.relaxations.length > 0 ? (
                <>
                  <p>Try one of these changes:</p>
                  <ul className="relax-list">
                    {s.data.relaxations.slice(0, 4).map((r) => (
                      <li key={r.label}>
                        <button className="btn btn-secondary" onClick={() => {
                          useWorkspace.getState().setCommanderDraft(r.criteria);
                          navigate(`/explorer/results?${commanderToParams(r.criteria)}`, { replace: true, state: location.state });
                        }}>
                          <span>{r.label}</span> <span className="muted">{r.count} match{r.count === 1 ? '' : 'es'}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p>Change your filters and search again.</p>
              )}
              <Link className="btn" to={formPath}>Edit search</Link>
            </Empty>
          ) : (
            <>
              {shownGroups.map((g) => (
                <section key={g.label || 'all'} aria-label={g.label || 'Results'}>
                  {g.label && <h2 className="group-h">{g.label} <span className="muted">({g.total})</span></h2>}
                  {renderItems(g.items)}
                </section>
              ))}
              {shownNotEvaluated.length > 0 && (
                <section aria-labelledby="ne-h" className="not-evaluated">
                  <h2 id="ne-h" className="group-h">Not yet evaluated <span className="muted">({s.data.notEvaluated.length})</span></h2>
                  <p className="muted small">These commanders fit your colors but have no playstyle profile yet, so we can’t tell whether they match.</p>
                  {renderItems(shownNotEvaluated)}
                </section>
              )}
              {more > 0 && (
                <div className="load-more" ref={sentinel}>
                  <span className="muted small">Showing {shownCount.toLocaleString()} of {total.toLocaleString()}</span>
                  <button className="btn btn-secondary" onClick={() => setLimit(limit + PAGE * 2)}>Show {more} more</button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {showTop && (
        <button className="to-top" aria-label="Back to top" onClick={() => { window.scrollTo({ top: 0, behavior: 'smooth' }); document.getElementById('main')?.focus(); }}>
          <span aria-hidden="true">↑</span>
        </button>
      )}

      <Dialog.Root open={settingsOpen} onOpenChange={setSettingsOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content className="sheet" aria-describedby={undefined}>
            <Dialog.Title>View settings</Dialog.Title>
            <fieldset className="field"><legend>Show as</legend>
              <div className="segmented">
                {(['image', 'text'] as const).map((m) => (
                  <button key={m} className={view.mode === m ? 'on' : ''} aria-pressed={view.mode === m} onClick={() => setView({ mode: m })}>
                    {m === 'image' ? 'Card images' : 'Text list'}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="field"><span>Sort by</span>
              <select value={sortKey} onChange={(e) => setView({ sort: e.target.value as SortKey })}>
                {type === 'commanders' && <option value="relevance">Best match</option>}
                <option value="name">Name</option>
                <option value="manaValue">Mana value</option>
                {type === 'commanders' && <>
                  <option value="resilience">Removal resilience (high first)</option>
                  <option value="dependence">Commander dependence (low first)</option>
                  <option disabled>Consistency (not available yet)</option>
                  <option disabled>Explosive potential (not available yet)</option>
                  <option disabled>Piloting complexity (not available yet)</option>
                </>}
              </select>
            </label>
            {type === 'commanders' && (sortKey === 'resilience' || sortKey === 'dependence') && (
              <p className="muted small">Commanders without this rating are listed last.{sortKey === 'dependence' && !primary ? ' With no primary playstyle, each commander’s lowest dependence is used.' : ''}</p>
            )}
            <label className="field"><span>Group by</span>
              <select value={view.group} onChange={(e) => setView({ group: e.target.value as GroupKey })}>
                <option value="none">No grouping</option>
                <option value="type">Card type</option>
                <option value="color">Color identity</option>
                <option value="manaValue">Mana value</option>
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={view.highlights} onChange={(e) => setView({ highlights: e.target.checked })} />
              Highlight card types
            </label>
            <p className="muted small">Price, popularity and hidden-gem sorting arrive when approved data exists.</p>
            <Dialog.Close asChild><button className="btn sheet-close">Done</button></Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
