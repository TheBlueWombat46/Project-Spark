import { useState } from 'react';
import { usePorts } from '../../shared/data/DataContext';
import { toCsv, toJson, type ShortlistRow } from '../../shared/domain/exportShortlist';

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
