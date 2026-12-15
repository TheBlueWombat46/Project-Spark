import { useSourceInfo } from '../../shared/data/useSource';
import { OFFICIAL_RULES_URL } from '../../shared/data/contracts';
import * as Dialog from '@radix-ui/react-dialog';
import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ErrorState, Loading, SampleTag } from '../../shared/components/ui';
import type { CardOwnership, Interaction, Printing, PrintingOwnership, Rule, Ruling } from '../../shared/data/contracts';
import { usePorts } from '../../shared/data/DataContext';
import { useAsync } from '../../shared/hooks/useAsync';
import { useWorkspace } from '../../shared/state/workspace';

/* ---------- Combos and interactions (F14) ---------- */

export function CombosSection({ cardId }: { cardId: string }) {
  const { catalog, mode } = usePorts();
  const location = useLocation();
  const s = useAsync<{ items: Interaction[]; names: Record<string, string> }>(async () => {
    const items = await catalog.getInteractions(cardId);
    const ids = [...new Set(items.flatMap((i) => i.componentIds))];
    const cards = ids.length ? await catalog.getCardsByIds(ids) : [];
    return { items, names: Object.fromEntries(cards.map((c) => [c.id, c.name])) };
  }, [cardId]);
  if (s.status === 'loading') return <Loading />;
  if (s.status === 'error') return <ErrorState error={s.error} onRetry={s.retry} />;
  if (s.data.items.length === 0) {
    return mode === 'sample'
      ? <p className="muted">No interactions in the sample data for this card.</p>
      : <p className="muted"><span className="tag tag-unavailable">Not available yet</span> Combo records need an approved source or our own verified analytics. Unknown — not “no combos”.</p>;
  }
  return (
    <>
      <p className="muted small">Sample interactions for layout testing. Real combo data needs an approved source.</p>
      <ul className="combo-list">
        {s.data.items.map((i) => (
          <li key={i.id} className="combo">
            <div className="combo-head">
              <strong>{i.name}</strong>
              <span className="tag tag-estimated">{i.category}</span>
              {i.verification === 'unverified'
                ? <span className="tag tag-unverified">Unverified — not established</span>
                : <SampleTag />}
            </div>
            <p className="small">
              Cards:{' '}
              {i.componentIds.map((id, n) => (
                <span key={id}>{n > 0 && ' + '}
                  {id === cardId ? s.data.names[id] : <Link to={`/explorer/card/${id}`} state={{ from: location.pathname + location.search }}>{s.data.names[id]}</Link>}
                </span>
              ))}
            </p>
            <p className="small"><span className="muted">Needs:</span> {i.prerequisites.join('; ')}</p>
            <ol className="small">{i.steps.map((st) => <li key={st}>{st}</li>)}</ol>
            <p className="small"><span className="muted">Result:</span> {i.outcome} · <span className="muted">Source: {i.source}</span></p>
          </li>
        ))}
      </ul>
      <button className="btn btn-secondary" disabled aria-describedby="pkg-note">Add as a package in The Anvil</button>
      <p id="pkg-note" className="muted small">Available when The Anvil is built.</p>
    </>
  );
}

/* ---------- Printings and collection (F16, F17) ---------- */

function Bubbles({ p, mode }: { p: PrintingOwnership; mode: 'availability' | 'total' }) {
  if (p.owned === 0) return <span className="sr-only">Not owned</span>;
  if (mode === 'total') {
    return <span className="bubble bubble-avail" aria-label={`${p.owned} owned`}>{p.owned === 1 ? '✓' : p.owned}</span>;
  }
  return (
    <span className="bubbles">
      {p.available > 0 && (
        <span className="bubble bubble-avail" aria-label={`${p.available} available`} title={`${p.available} available`}>
          {p.available === 1 ? '✓' : p.available}<span className="bubble-word" aria-hidden="true">avail.</span>
        </span>
      )}
      {p.allocated > 0 && (
        <span className="bubble bubble-alloc" aria-label={`${p.allocated} in decks`} title={`${p.allocated} in decks`}>
          {p.allocated}<span className="bubble-word" aria-hidden="true">in decks</span>
        </span>
      )}
    </span>
  );
}

export function PrintingsSection({ printings, ownership }: { printings: Printing[]; ownership: CardOwnership }) {
  const mode = useWorkspace((s) => s.ownershipDisplay);
  const { mode: dataMode } = usePorts();
  const [open, setOpen] = useState<Printing | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const byId = ownership.kind === 'known' ? new Map(ownership.byPrinting.map((p) => [p.printingId, p])) : null;
  return (
    <>
      {ownership.kind === 'unknown'
        ? <p className="msg msg-info">{dataMode === 'catalog'
          ? <>You haven’t imported your collection, so ownership is unknown — not the same as owning none. <Link to="/collection">Import it in Collection</Link></>
          : 'Collection status is unknown — that isn’t the same as owning none.'}</p>
        : (
          <p className="small">
            Owned {ownership.owned} · <span className="avail">{ownership.available} available</span> · <span className="alloc">{ownership.allocated} in decks</span>
            {ownership.plannedDemand.map((d) => (
              <span key={d.deck.id} className="block muted">Wanted by {d.deck.name} ({d.deck.status}) — not reserved</span>
            ))}
          </p>
        )}
      <p className="muted small">
        {dataMode === 'sample'
          ? <>Showing {mode === 'availability' ? 'available and in-deck copies' : 'total owned'} · change in Profile → Settings. Printings are sample placeholders.</>
          : <>{printings.length} paper printing{printings.length === 1 ? '' : 's'}, newest first.</>}
      </p>
      <ul className="printings">
        {printings.map((p) => {
          const o = byId?.get(p.id);
          return (
            <li key={p.id}>
              <button className="printing-row" onClick={(e) => { opener.current = e.currentTarget; setOpen(p); }} aria-haspopup="dialog">
                <span className="pr-set">{p.setName} <span className="muted">· {p.setCode} #{p.collectorNumber}</span></span>
                <span className="pr-meta muted">{p.rarity} · {p.finishes.join(', ')}{p.releasedAt ? ` · ${p.releasedAt.slice(0, 4)}` : ''}</span>
                <span className="pr-own">{o ? <Bubbles p={o} mode={mode} /> : ownership.kind === 'unknown' ? <span className="muted">Unknown</span> : null}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <CollectionSheet printing={open} ownership={open && byId ? byId.get(open.id) ?? null : null} unknown={ownership.kind === 'unknown'} onClose={() => setOpen(null)} returnFocus={opener} />
    </>
  );
}

/** Contextual Collection detail (F17). Read-only: no allocation changes in M1. */
function CollectionSheet({ printing, ownership, unknown, onClose, returnFocus }: {
  printing: Printing | null; ownership: PrintingOwnership | null; unknown: boolean; onClose: () => void;
  returnFocus: React.RefObject<HTMLElement | null>;
}) {
  return (
    <Dialog.Root open={printing !== null} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="sheet" aria-describedby="coll-note"
          onCloseAutoFocus={(e) => { e.preventDefault(); returnFocus.current?.focus(); }}>
          {printing && (
            <>
              <Dialog.Title>{printing.setName} · #{printing.collectorNumber}</Dialog.Title>
              <p id="coll-note" className="tag tag-unavailable" style={{ alignSelf: 'flex-start' }}>Collection preview — the Collection module isn’t built yet</p>
              {unknown ? <p>Collection status is unknown.</p> : !ownership || ownership.owned === 0 ? <p>You don’t own this printing.</p> : (
                <>
                  <h3>Copies</h3>
                  <ul className="plain-list">
                    {ownership.lots.map((l) => <li key={l.lotId}><span>{l.finish}</span><span>{l.quantity}</span></li>)}
                  </ul>
                  <h3>Assigned to decks</h3>
                  {ownership.allocations.length === 0 ? <p className="muted">None — all copies are available.</p> : (
                    <ul className="plain-list">
                      {ownership.allocations.map((a) => (
                        <li key={a.deck.id}><span>{a.deck.name} <span className={`tag status-${a.deck.status}`}>{a.deck.status}</span></span><span className="alloc">{a.quantity}</span></li>
                      ))}
                    </ul>
                  )}
                  <p><span className="avail">{ownership.available} available</span> of {ownership.owned} owned.</p>
                  <p className="muted small">Only Building and Built decks hold copies. Assigning copies happens in The Anvil (not built yet).</p>
                </>
              )}
              <Dialog.Close asChild><button className="btn sheet-close">Close</button></Dialog.Close>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* ---------- Rulings and rule popups (F18) ---------- */

export function RulingsSection({ cardId }: { cardId: string }) {
  const { rules, mode } = usePorts();
  const info = useSourceInfo();
  const s = useAsync<Ruling[]>(() => rules.getRulings(cardId), [cardId]);
  const [ruleNo, setRuleNo] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  if (s.status === 'loading') return <Loading />;
  if (s.status === 'error') return <ErrorState error={s.error} onRetry={s.retry} />;
  if (s.data.length === 0) {
    if (mode === 'sample') return <p className="muted">No rulings in the sample data for this card.</p>;
    return info && info.unknownByDesign.includes('rulings')
      ? <p className="muted"><span className="tag tag-unavailable">Not available yet</span> Official rulings aren’t imported in this build.</p>
      : <p className="muted">There are no official rulings for this card.</p>;
  }
  const sample = s.data.some((r) => r.isSample);
  return (
    <>
      <p className="muted small">{sample ? 'Sample rulings, paraphrased for testing — not official rulings.' : 'Official rulings, via Scryfall. Newest last.'}</p>
      <ul className="rulings">
        {s.data.map((r, i) => (
          <li key={`${r.date}-${i}`}>
            <p>{r.text}</p>
            <p className="small muted">
              {r.date}
              {r.source === 'scryfall' && ' · Note from Scryfall'}
              {sample && r.ruleRefs.length === 0 && ' · No linked rule'}
              {r.ruleRefs.map((n) => (
                <button key={n} className="rule-chip" onClick={(e) => { opener.current = e.currentTarget; setRuleNo(n); }} aria-haspopup="dialog">Rule {n}</button>
              ))}
            </p>
          </li>
        ))}
      </ul>
      <RulePopup number={ruleNo} onClose={() => setRuleNo(null)} returnFocus={opener} />
    </>
  );
}

function RulePopup({ number, onClose, returnFocus }: {
  number: string | null; onClose: () => void; returnFocus: React.RefObject<HTMLElement | null>;
}) {
  const leaving = useRef(false);
  const { rules } = usePorts();
  const navigate = useNavigate();
  const location = useLocation();
  const s = useAsync<Rule | null>(() => (number ? rules.getRule(number) : Promise.resolve(null)), [number]);
  return (
    <Dialog.Root open={number !== null} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="sheet" aria-describedby="rule-text"
          onCloseAutoFocus={(e) => { e.preventDefault(); if (!leaving.current) returnFocus.current?.focus(); leaving.current = false; }}>
          <Dialog.Title>Rule {number}{s.status === 'success' && s.data ? ` — ${s.data.title}` : ''}</Dialog.Title>
          {s.status === 'loading' && <Loading />}
          {s.status === 'error' && <ErrorState error={s.error} onRetry={s.retry} />}
          {s.status === 'success' && (s.data ? (
            <>
              <p id="rule-text">{s.data.text}</p>
              <p className="muted small">Version {s.data.version} <SampleTag /> Paraphrased excerpt, not the official wording.</p>
              <button className="btn btn-secondary" onClick={() => {
                leaving.current = true;
                onClose();
                // Contextual launch (D-15): Rules opens at this rule without replacing your own place in Rules.
                navigate(`/rules?r=${encodeURIComponent(number!)}`, { state: { from: location.pathname + location.search, contextual: true } });
              }}>Open in Rules</button>
            </>
          ) : (
            <p id="rule-text">
              Rule {number} is in Wizards of the Coast’s official Comprehensive Rules. We link to them rather than copy them.{' '}
              <a href={OFFICIAL_RULES_URL} target="_blank" rel="noopener noreferrer">Open the official rules<span className="sr-only"> (opens in a new tab)</span></a>
            </p>
          ))}
          <Dialog.Close asChild><button className="btn sheet-close">Close</button></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

