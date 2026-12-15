import { Link, useLocation, useParams } from 'react-router-dom';
import { BackButton, ErrorState, IdentityPips, Loading, PageHeader } from '../../shared/components/ui';
import type { CardIdentity } from '../../shared/data/contracts';
import { usePorts } from '../../shared/data/DataContext';
import { canChooseBackground, groupBackgrounds } from '../../shared/domain/backgrounds';
import { identityLabel } from '../../shared/domain/colors';
import { useAsync } from '../../shared/hooks/useAsync';

/**
 * "Find a Background" for a commander with "Choose a Background" (D-M4a-03). Backgrounds never
 * appear in commander discovery: they're enhancements, reached only from a commander that can use one.
 */
export function BackgroundsPage() {
  const { id = '' } = useParams();
  const { catalog, commanders } = usePorts();
  const location = useLocation();
  const here = location.pathname + location.search;
  const s = useAsync<{ commander: CardIdentity; backgrounds: CardIdentity[] }>(async () => {
    const [{ card }, backgrounds] = await Promise.all([catalog.getCard(id), commanders.getBackgrounds()]);
    return { commander: card, backgrounds };
  }, [id]);

  return (
    <div className="page">
      <PageHeader
        title={s.status === 'success' ? `Backgrounds for ${s.data.commander.name}` : 'Backgrounds'}
        subtitle={s.status === 'success' ? `${s.data.backgrounds.length} Backgrounds can join this commander` : undefined}
        back={<BackButton fallback={`/explorer/card/${id}`} />}
      />
      {s.status === 'loading' && <Loading />}
      {s.status === 'error' && <ErrorState error={s.error} onRetry={s.retry} />}
      {s.status === 'success' && !canChooseBackground(s.data.commander) && (
        <p className="msg msg-info">{s.data.commander.name} doesn’t have “Choose a Background”, so it can’t take a Background.</p>
      )}
      {s.status === 'success' && canChooseBackground(s.data.commander) && (
        <>
          <p className="muted">
            A Background is a second commander for a “Choose a Background” commander. Your deck’s colors become both cards’ colors
            together, so the groups below show what each Background adds to {identityLabel(s.data.commander.identityMask).toLowerCase()}.
          </p>
          {s.data.backgrounds.length === 0 && <p className="muted">No Backgrounds in this data.</p>}
          {groupBackgrounds(s.data.commander, s.data.backgrounds).map((g) => (
            <section key={g.addedMask} aria-label={g.label}>
              <h2 className="group-h">{g.label} <span className="muted">({g.items.length})</span></h2>
              <ul className="result-list bg-list">
                {g.items.map((b) => (
                  <li key={b.id} className="result-row">
                    <Link to={`/explorer/card/${b.id}`} state={{ from: here, contextual: true }}>{b.name}</Link>{' '}
                    <IdentityPips mask={b.identityMask} />
                    <span className="block muted small">Deck colors with it: {identityLabel(b.identityMask | s.data.commander.identityMask)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
