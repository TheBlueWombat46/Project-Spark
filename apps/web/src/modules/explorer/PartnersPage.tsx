import { Link, useLocation, useParams } from 'react-router-dom';
import { BackButton, ErrorState, IdentityPips, Loading, PageHeader } from '../../shared/components/ui';
import type { CardIdentity } from '../../shared/data/contracts';
import { usePorts } from '../../shared/data/DataContext';
import { groupByAddedColors } from '../../shared/domain/backgrounds';
import { identityLabel } from '../../shared/domain/colors';
import { partnerCandidates, partnerLabels, partnerRule } from '../../shared/domain/partners';
import { useAsync } from '../../shared/hooks/useAsync';

/** Partner-style pairings (owner, 15 Dec 2026): same layout as Find a Background. */
export function PartnersPage() {
  const { id = '' } = useParams();
  const { catalog, commanders } = usePorts();
  const location = useLocation();
  const here = location.pathname + location.search;
  const s = useAsync<{ commander: CardIdentity; candidates: CardIdentity[] }>(async () => {
    const [{ card }, pool] = await Promise.all([catalog.getCard(id), commanders.getCommanders()]);
    return { commander: card, candidates: partnerCandidates(card, pool) };
  }, [id]);
  const rule = s.status === 'success' ? partnerRule(s.data.commander) : null;
  const labels = rule ? partnerLabels(rule) : null;

  return (
    <div className="page">
      <PageHeader
        title={s.status === 'success' && labels ? labels.title(s.data.commander.name) : 'Partners'}
        subtitle={s.status === 'success' && labels ? `${s.data.candidates.length} ${s.data.candidates.length === 1 ? 'commander' : 'commanders'} can pair with it` : undefined}
        back={<BackButton fallback={`/explorer/card/${id}`} />}
      />
      {s.status === 'loading' && <Loading />}
      {s.status === 'error' && <ErrorState error={s.error} onRetry={s.retry} />}
      {s.status === 'success' && !labels && (
        <p className="msg msg-info">{s.data.commander.name} has no partner ability, so it leads a deck alone.</p>
      )}
      {s.status === 'success' && labels && (
        <>
          <p className="muted">
            {labels.explain} Your deck’s colors become both commanders’ colors together, so the groups below show what each adds
            to {identityLabel(s.data.commander.identityMask).toLowerCase()}.
          </p>
          {s.data.candidates.length === 0 && (
            <p className="msg msg-info">
              {rule?.kind === 'partner_with' ? `${rule.name} isn’t in this card data, or isn’t legal in Commander.` : 'No matching commanders in this card data.'}
            </p>
          )}
          {groupByAddedColors(s.data.commander, s.data.candidates).map((g) => (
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
