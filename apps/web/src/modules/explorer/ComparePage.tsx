import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { BackButton, ErrorState, IdentityPips, Loading, PageHeader, SampleTag } from '../../shared/components/ui';
import type { CommanderProfile, Level, ProfileStrategy, Rated } from '../../shared/data/contracts';
import { LevelBadge } from '../../shared/components/LevelBadge';
import { usePorts } from '../../shared/data/DataContext';
import { useDevSettings } from '../../shared/state/devSettings';
import { useAsync } from '../../shared/hooks/useAsync';
import type { ShortlistRow } from '../../shared/domain/exportShortlist';
import { useWorkspace } from '../../shared/state/workspace';
import { ExportButtons, loadRows } from './compareData';

const levelCell = (v: { level: Level | null; reason: string } | null | undefined) =>
  v?.level ? <><LevelBadge level={v.level} /><span className="block muted small">{v.reason}</span></> : <span className="metric-unknown">Not yet evaluated</span>;

/** Rows per commander (D-M7-03): v0.3 fields in place of the sample 1–5 ratings. */
const ROWS: { label: string; cell: (p: CommanderProfile | null) => React.ReactNode }[] = [
  { label: 'Removal resilience', cell: (p) => levelCell(p?.resilience) },
  { label: 'Commander dependence', cell: (p) => perStrategy(p, (st) => st.dependence) },
  { label: 'Strategy support', cell: (p) => perStrategy(p, (st) => st.support) },
  { label: 'Floor', cell: (p) => p?.floor ?? <span className="metric-unknown">Not yet evaluated</span> },
  { label: 'Ceiling', cell: (p) => p?.ceiling ?? <span className="metric-unknown">Not yet evaluated</span> },
];

function perStrategy(p: CommanderProfile | null, pick: (st: ProfileStrategy) => Rated | null) {
  const rated = (p?.strategies ?? []).filter((st) => pick(st));
  if (!rated.length) return <span className="metric-unknown">Not yet evaluated</span>;
  return rated.map((st) => (
    <span key={st.name} className="block compare-level"><LevelBadge level={pick(st)!.level} /> <span className="muted small">for {st.name}</span></span>
  ));
}

function strategiesCell(p: CommanderProfile | null, dev: boolean) {
  if (!p) return <span className="metric-unknown">Not yet evaluated</span>;
  if (p.goodStuff) return 'Good-stuff (no specific strategy)';
  if (!p.strategies.length) return <span className="metric-unknown">Not yet evaluated</span>;
  return <>{p.strategies.map((st) => st.name).join(', ')}{dev && p.tier === 'computed' && <span className="block muted small">Suggested from its text</span>}</>;
}

/**
 * Compare screen (F15, D-M4a-18): everything about the compare list lives here — which 2–3 to show
 * side by side, removing one, Clear all with undo, and export. The floating button opens it.
 */
export function ComparePage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const ports = usePorts();
  const picked = useWorkspace((st) => st.shortlist);
  const toggle = useWorkspace((st) => st.toggleShortlist);
  const setList = useWorkspace((st) => st.setShortlist);
  const [cleared, setCleared] = useState<string[] | null>(null);
  // Which picks are shown side by side: the address says, else the first three.
  const fromUrl = (params.get('ids') ?? '').split(',').filter((id) => picked.includes(id));
  const shown = (params.has('ids') ? fromUrl : picked).slice(0, 3);
  const setShown = (ids: string[]) => setParams(ids.length ? { ids: ids.join(',') } : {}, { replace: true, state: location.state });
  const all = useAsync<ShortlistRow[]>(() => loadRows(ports, picked), [picked.join(',')]);
  const here = location.pathname + location.search;
  const dev = useDevSettings((d) => d.devNotes);
  const subtitle = dev ? (ports.mode === 'sample' ? 'Sample cards carry real benchmark ratings.' : 'Most commanders have only rule-based fields so far.') : undefined;

  const clearAll = () => { setCleared(picked); setList([]); setParams({}, { replace: true, state: location.state }); };
  const undo = () => { if (cleared) setList(cleared); setCleared(null); };
  const remove = (id: string) => { setCleared(null); toggle(id); if (params.has('ids')) setShown(shown.filter((x) => x !== id)); };

  const rows = all.status === 'success' ? all.data : [];
  const shownRows = shown.flatMap((id) => rows.filter((r) => r.card.id === id));

  return (
    <div className="page">
      <PageHeader title="Compare commanders" subtitle={subtitle} back={<BackButton fallback="/explorer" />} />
      {cleared && (
        <p className="msg msg-info undo-bar" role="status">
          Cleared {cleared.length} commander{cleared.length === 1 ? '' : 's'}.{' '}
          <button className="link-btn" onClick={undo}>Undo</button>
        </p>
      )}
      {all.status === 'loading' && <Loading />}
      {all.status === 'error' && <ErrorState error={all.error} onRetry={all.retry} />}
      {all.status === 'success' && rows.length === 0 && !cleared && (
        <p>Nothing to compare yet. Open a commander and tap the <span aria-hidden="true">☐</span> compare button next to its card.{' '}
          <Link to="/explorer/commanders">Find commanders</Link></p>
      )}
      {rows.length > 0 && (
        <section aria-labelledby="picks-h" className="picks">
          <div className="picks-head">
            <h2 id="picks-h" className="group-h">Your picks <span className="muted">({rows.length})</span></h2>
            <button className="btn btn-secondary" onClick={clearAll}>Clear all</button>
          </div>
          <p className="muted small">Saved on this device. Show up to 3 side by side.</p>
          <ul className="shortlist">
            {rows.map(({ card }) => {
              const on = shown.includes(card.id);
              const full = !on && shown.length >= 3;
              return (
                <li key={card.id}>
                  <label className="check">
                    <input type="checkbox" checked={on} disabled={full}
                      onChange={() => setShown(on ? shown.filter((x) => x !== card.id) : [...shown, card.id])} />
                    <span>Show <Link to={`/explorer/card/${card.id}`} state={{ from: here }}>{card.name}</Link> <IdentityPips mask={card.identityMask} /></span>
                  </label>
                  <button className="icon-btn" aria-label={`Remove ${card.name} from compare`} onClick={() => remove(card.id)}><span aria-hidden="true">×</span></button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {rows.length > 0 && (shownRows.length < 2 ? (
        <p className="msg msg-info">{rows.length < 2 ? 'Pick one more commander to compare side by side.' : 'Tick at least two to show them side by side.'}</p>
      ) : (
        <>
          <div className="scroll">
            <table className="compare" style={{ ['--cols' as string]: shownRows.length }}>
              <thead>
                <tr>
                  <th scope="col"><span className="sr-only">Measure</span></th>
                  {shownRows.map(({ card }) => (
                    <th key={card.id} scope="col">
                      <Link to={`/explorer/card/${card.id}`} state={{ from: here }}>{card.name}</Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Color identity</th>
                  {shownRows.map(({ card }) => <td key={card.id}><IdentityPips mask={card.identityMask} /></td>)}
                </tr>
                <tr>
                  <th scope="row">Mana value</th>
                  {shownRows.map(({ card }) => <td key={card.id}>{card.manaValue}</td>)}
                </tr>
                <tr>
                  <th scope="row">Strategies</th>
                  {shownRows.map(({ card, profile }) => <td key={card.id}>{strategiesCell(profile, dev)}</td>)}
                </tr>
                {ROWS.map((r) => (
                  <tr key={r.label}>
                    <th scope="row">{r.label}</th>
                    {shownRows.map(({ card, profile }) => <td key={card.id}>{r.cell(profile)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(dev || ports.mode === 'sample') && (
            <p className="small muted">{ports.mode === 'sample' && <SampleTag />}{dev && ' Ratings are judgments from card text, not win rates. “Not yet evaluated” is not a low score.'}</p>
          )}
          <div className="btn-row">
            <button className="btn btn-secondary" disabled aria-describedby="anvil-note">Build with The Anvil</button>
          </div>
          <p id="anvil-note" className="muted small">Available when The Anvil is built. It will carry over the commander and your preferences without adding cards.</p>
        </>
      ))}
      {rows.length > 0 && (
        <section aria-labelledby="export-h">
          <h2 id="export-h" className="group-h">Export your picks</h2>
          <ExportButtons rows={rows} />
        </section>
      )}
    </div>
  );
}
