import { useEffect, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { BackButton, ErrorState, Loading, PageHeader, SampleTag } from '../../shared/components/ui';
import { OFFICIAL_RULES_URL, type Rule } from '../../shared/data/contracts';
import { usePorts } from '../../shared/data/DataContext';
import { useAsync } from '../../shared/hooks/useAsync';

/**
 * Minimal Rules reader (F18). Opens at ?r=<number>. When launched from a card ruling it is a contextual
 * visit: Back returns to the card, and the menu still restores your own place in Rules (D-15).
 */
export function RulesPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { rules, mode } = usePorts();
  const target = params.get('r');
  const contextual = Boolean((location.state as { contextual?: boolean } | null)?.contextual);
  const s = useAsync<Rule[]>(() => rules.listRules(), []);
  const targetRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (s.status === 'success' && target && targetRef.current) {
      targetRef.current.scrollIntoView({ block: 'center' });
      targetRef.current.focus();
    }
  }, [s.status, target]);

  return (
    <div className="page">
      <PageHeader
        title="Rules"
        subtitle={mode === 'sample'
          ? 'Preview with a few sample excerpts. The full comprehensive rules arrive once an approved source exists.'
          : 'The official rules are published by Wizards of the Coast. Below are a few plain-language notes of our own.'}
        back={contextual ? <BackButton fallback="/explorer" label="Back to card" /> : undefined}
      />
      {mode === 'catalog' && (
        <div className="msg msg-info official-rules">
          <p>The Comprehensive Rules are Wizards of the Coast’s official, complete rules. We link to them rather than copy them.</p>
          <a className="btn" href={OFFICIAL_RULES_URL} target="_blank" rel="noopener noreferrer">Open the official rules<span className="sr-only"> (opens in a new tab)</span></a>
          {target && !(s.status === 'success' && s.data.some((r) => r.number === target)) && (
            <p className="small">Rule {target} isn’t among our notes; look it up in the official rules.</p>
          )}
        </div>
      )}
      <p className="msg msg-info">These notes are paraphrased for testing and are not the official rules text. <SampleTag /></p>
      {s.status === 'loading' && <Loading />}
      {s.status === 'error' && <ErrorState error={s.error} onRetry={s.retry} />}
      {s.status === 'success' && (
        <ol className="rules-list">
          {s.data.map((r) => {
            const on = r.number === target;
            return (
              <li key={r.number}>
                <article
                  id={`rule-${r.number}`}
                  ref={on ? targetRef : undefined}
                  tabIndex={on ? -1 : undefined}
                  className={`rule ${on ? 'is-target' : ''}`}
                  aria-current={on ? 'true' : undefined}
                >
                  <h2>
                    <button className="rule-link" onClick={() => navigate(`/rules?r=${r.number}`, { replace: true, state: location.state })}>
                      {r.number} {r.title}
                    </button>
                  </h2>
                  <p>{r.text}</p>
                  <p className="muted small">Version {r.version}</p>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
