import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { BackButton, ErrorState, IdentityPips, Loading, PageHeader, SampleTag } from '../../shared/components/ui';
import { PLAYSTYLE_LABELS, type MetricKey } from '../../shared/data/contracts';
import { usePorts } from '../../shared/data/DataContext';
import { useAsync } from '../../shared/hooks/useAsync';
import type { ShortlistRow } from '../../shared/domain/exportShortlist';
import { useWorkspace } from '../../shared/state/workspace';
import { ExportButtons, loadRows } from './compareData';

const ROWS: { key: MetricKey; label: string }[] = [
  { key: 'consistency', label: 'Consistency' },
  { key: 'resilience', label: 'Resilience' },
  { key: 'explosive', label: 'Explosive potential' },
  { key: 'flexibility', label: 'Flexibility' },
  { key: 'dependency', label: 'Commander dependency' },
  { key: 'complexity', label: 'Piloting complexity' },
  { key: 'bracket', label: 'Typical build bracket' },
  { key: 'popularity', label: 'Popularity' },
  { key: 'hiddenGem', label: 'Hidden gem (global)' },
  { key: 'deckCost', label: 'Median deck cost' },
];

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
  const subtitle = ports.mode === 'sample'
    ? 'Same measures for each. Ratings are sample placeholders.'
    : 'Same measures for each. Ratings aren’t available yet, so they show as Unknown.';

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
                  <th scope="row">Playstyles</th>
                  {shownRows.map(({ card, profile }) => (
                    <td key={card.id}>{profile ? profile.playstyles.map((p) => PLAYSTYLE_LABELS[p.tag]).join(', ') : <span className="metric-unknown">Not yet evaluated</span>}</td>
                  ))}
                </tr>
                {ROWS.map((r) => (
                  <tr key={r.key}>
                    <th scope="row">{r.label}</th>
                    {shownRows.map(({ card, profile }) => {
                      const m = profile?.metrics.find((x) => x.key === r.key);
                      return (
                        <td key={card.id}>
                          {!m || m.value === null ? <span className="metric-unknown">Unknown</span> : (
                            <>
                              <strong>{m.value}/5</strong>
                              <span className="block muted small">{m.confidence ?? 'unknown'} confidence</span>
                            </>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {ports.mode === 'sample'
            ? <p className="small muted">Values are generated placeholders <SampleTag />. Ratings are estimates, not win rates.</p>
            : <p className="small muted">Unknown means no evaluation exists yet — it is not a low score.</p>}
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
