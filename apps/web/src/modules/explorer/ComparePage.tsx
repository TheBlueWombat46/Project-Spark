import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { BackButton, ErrorState, IdentityPips, Loading, PageHeader, SampleTag } from '../../shared/components/ui';
import { PLAYSTYLE_LABELS, type MetricKey } from '../../shared/data/contracts';
import { usePorts } from '../../shared/data/DataContext';
import { useAsync } from '../../shared/hooks/useAsync';
import type { ShortlistRow } from '../../shared/domain/exportShortlist';
import { ExportButtons, loadRows } from './ShortlistSheet';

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

/** Side-by-side commander comparison (F15): same metric rows for everyone; missing values and confidence visible. */
export function ComparePage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const ports = usePorts();
  const ids = (params.get('ids') ?? '').split(',').filter(Boolean).slice(0, 3);
  const s = useAsync<ShortlistRow[]>(() => loadRows(ports, ids), [ids.join(',')]);
  const here = location.pathname + location.search;

  return (
    <div className="page">
      <PageHeader title="Compare commanders" subtitle={ports.mode === 'sample' ? 'Same measures for each. Ratings are sample placeholders.' : 'Same measures for each. Ratings aren’t available yet, so they show as Unknown.'} back={<BackButton fallback="/explorer" />} />
      {s.status === 'loading' && <Loading />}
      {s.status === 'error' && <ErrorState error={s.error} onRetry={s.retry} />}
      {s.status === 'success' && (s.data.length < 2 ? (
        <p>Add at least two commanders to compare first: tap the compare button next to a commander’s card.</p>
      ) : (
        <>
          <div className="scroll">
            <table className="compare" style={{ ['--cols' as string]: s.data.length }}>
              <thead>
                <tr>
                  <th scope="col"><span className="sr-only">Measure</span></th>
                  {s.data.map(({ card }) => (
                    <th key={card.id} scope="col">
                      <Link to={`/explorer/card/${card.id}`} state={{ from: here }}>{card.name}</Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Color identity</th>
                  {s.data.map(({ card }) => <td key={card.id}><IdentityPips mask={card.identityMask} /></td>)}
                </tr>
                <tr>
                  <th scope="row">Mana value</th>
                  {s.data.map(({ card }) => <td key={card.id}>{card.manaValue}</td>)}
                </tr>
                <tr>
                  <th scope="row">Playstyles</th>
                  {s.data.map(({ card, profile }) => (
                    <td key={card.id}>{profile ? profile.playstyles.map((p) => PLAYSTYLE_LABELS[p.tag]).join(', ') : <span className="metric-unknown">Not yet evaluated</span>}</td>
                  ))}
                </tr>
                {ROWS.map((r) => (
                  <tr key={r.key}>
                    <th scope="row">{r.label}</th>
                    {s.data.map(({ card, profile }) => {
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
          <ExportButtons rows={s.data} />
        </>
      ))}
    </div>
  );
}
