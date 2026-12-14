import * as Dialog from '@radix-ui/react-dialog';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorState, IdentityPips, Loading } from '../../shared/components/ui';
import { usePorts } from '../../shared/data/DataContext';
import { toCsv, toJson, type ShortlistRow } from '../../shared/domain/exportShortlist';
import { useAsync } from '../../shared/hooks/useAsync';
import { useWorkspace } from '../../shared/state/workspace';

export async function loadRows(ports: ReturnType<typeof usePorts>, ids: string[]): Promise<ShortlistRow[]> {
  const cards = ids.length ? await ports.catalog.getCardsByIds(ids) : [];
  const profiles = await Promise.all(cards.map((c) => ports.commanders.getProfile(c.id)));
  return cards.map((card, i) => ({ card, profile: profiles[i] ?? null }));
}

/** Save/export: download where the browser allows it, and always offer Copy as a fallback. */
export function ExportButtons({ rows }: { rows: ShortlistRow[] }) {
  const [msg, setMsg] = useState<string | null>(null);
  const download = (text: string, name: string, type: string) => {
    try {
      const url = URL.createObjectURL(new Blob([text], { type }));
      const a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMsg(`Downloading ${name}. If nothing happens, use Copy instead.`);
    } catch { setMsg('Download isn’t available here. Use Copy instead.'); }
  };
  const copy = async (text: string, what: string) => {
    try { await navigator.clipboard.writeText(text); setMsg(`${what} copied.`); }
    catch { setMsg('Copy didn’t work in this browser.'); }
  };
  const disabled = rows.length === 0;
  return (
    <div className="export">
      <div className="btn-row">
        <button className="btn btn-secondary" disabled={disabled} onClick={() => download(toCsv(rows), 'commanders-to-compare.csv', 'text/csv')}>Download CSV</button>
        <button className="btn btn-secondary" disabled={disabled} onClick={() => download(toJson(rows), 'commanders-to-compare.json', 'application/json')}>Download JSON</button>
        <button className="btn btn-secondary" disabled={disabled} onClick={() => copy(toCsv(rows), 'CSV')}>Copy CSV</button>
      </div>
      {msg && <p className="small muted" role="status">{msg}</p>}
    </div>
  );
}

export function ShortlistSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="sheet" aria-describedby="sl-desc">
          <Dialog.Title>Compare</Dialog.Title>
          <p id="sl-desc" className="muted small">Saved on this device. Choose 2 or 3 commanders to compare side by side.</p>
          {open && <ShortlistBody onClose={onClose} />}
          <Dialog.Close asChild><button className="btn btn-secondary sheet-close">Close</button></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ShortlistBody({ onClose }: { onClose: () => void }) {
  const ports = usePorts();
  const navigate = useNavigate();
  const ids = useWorkspace((s) => s.shortlist);
  const toggle = useWorkspace((s) => s.toggleShortlist);
  const [picked, setPicked] = useState<string[]>(() => ids.slice(0, 3));
  const s = useAsync<ShortlistRow[]>(() => loadRows(ports, ids), [ids.join(',')]);
  if (s.status === 'loading') return <Loading />;
  if (s.status === 'error') return <ErrorState error={s.error} onRetry={s.retry} />;
  if (s.data.length === 0) {
    return <p>Nothing to compare yet. Open a commander and tap the <span aria-hidden="true">☐</span> compare button next to its card.</p>;
  }
  const pickedValid = picked.filter((p) => ids.includes(p));
  return (
    <>
      <ul className="shortlist">
        {s.data.map(({ card }) => {
          const on = pickedValid.includes(card.id);
          const full = !on && pickedValid.length >= 3;
          return (
            <li key={card.id}>
              <label className="check">
                <input type="checkbox" checked={on} disabled={full}
                  onChange={() => setPicked(on ? pickedValid.filter((x) => x !== card.id) : [...pickedValid, card.id])} />
                <span><Link to={`/explorer/card/${card.id}`} onClick={onClose}>{card.name}</Link> <IdentityPips mask={card.identityMask} /></span>
              </label>
              <button className="icon-btn" aria-label={`Remove ${card.name} from compare`} onClick={() => toggle(card.id)}><span aria-hidden="true">×</span></button>
            </li>
          );
        })}
      </ul>
      <button className="btn" disabled={pickedValid.length < 2}
        onClick={() => { onClose(); navigate(`/explorer/compare?ids=${pickedValid.join(',')}`); }}>
        {pickedValid.length < 2 ? 'Pick 2 or 3 to compare' : `Compare ${pickedValid.length}`}
      </button>
      <ExportButtons rows={s.data} />
    </>
  );
}
