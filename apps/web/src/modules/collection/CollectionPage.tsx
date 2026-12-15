import { useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Loading, PageHeader } from '../../shared/components/ui';
import { usePorts } from '../../shared/data/DataContext';
import { emptyFilters } from '../../shared/domain/cardSearch';
import { matchRows, nameIndex, parseImport, type MatchResult, type ParseResult } from '../../shared/domain/collectionImport';
import { isBackup, useCollection, type CollectionBackup, type LocalLot } from '../../shared/state/collection';

const FORMAT_LABEL: Record<ParseResult['format'], string> = {
  moxfield: 'Moxfield export', archidekt: 'Archidekt export', csv: 'CSV file', list: 'card list',
};
const QUALITY_LABEL = { exact: 'exact printing', set: 'right set, other number', name: 'name only (newest printing used)' } as const;
const PAGE = 100;

function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Collection on the real catalog (M4b item 6, D-M4b-02, D-M4b-06). Kept in this browser only.
 * Import shows every match and every miss before anything is saved.
 */
export function CollectionPage() {
  const ports = usePorts();
  const location = useLocation();
  const col = useCollection();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ parsed: ParseResult; match: MatchResult; source: string } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const fileRef = useRef<HTMLInputElement>(null);
  const restoreRef = useRef<HTMLInputElement>(null);

  const copies = useMemo(() => col.lots.reduce((n, l) => n + l.quantity, 0), [col.lots]);
  const distinct = useMemo(() => new Set(col.lots.map((l) => l.cardId)).size, [col.lots]);

  const check = async (raw: string, source: string) => {
    setBusy(true); setMsg(null); setPreview(null);
    try {
      const parsed = parseImport(raw);
      const all = (await ports.catalog.searchCards(emptyFilters())).items;
      const cache = new Map<string, Promise<Awaited<ReturnType<typeof ports.catalog.getCard>>['printings']>>();
      const printingsOf = (id: string) => {
        if (!cache.has(id)) cache.set(id, ports.catalog.getCard(id).then((x) => x.printings));
        return cache.get(id)!;
      };
      const match = await matchRows(parsed.rows, nameIndex(all), printingsOf);
      setPreview({ parsed, match, source });
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'The import couldn’t be checked.');
    } finally { setBusy(false); }
  };

  const save = (mode: 'replace' | 'add') => {
    if (!preview) return;
    const lots: LocalLot[] = preview.match.matched.map((m) => ({
      id: `${m.printing.id}:${m.row.finish}`, printingId: m.printing.id, cardId: m.card.id, name: m.card.name,
      setCode: m.printing.setCode, collectorNumber: m.printing.collectorNumber, finish: m.row.finish, quantity: m.row.quantity,
    }));
    const label = `${FORMAT_LABEL[preview.parsed.format]}${preview.source ? ` (${preview.source})` : ''}`;
    (mode === 'replace' ? col.replace : col.add)(lots, label);
    setMsg(`${mode === 'replace' ? 'Saved' : 'Added'} ${lots.reduce((n, l) => n + l.quantity, 0).toLocaleString()} copies.`);
    setPreview(null); setText('');
  };

  const onFile = async (f: File | undefined) => { if (f) await check(await f.text(), f.name); };
  const onRestore = async (f: File | undefined) => {
    if (!f) return;
    try {
      const data: unknown = JSON.parse(await f.text());
      if (!isBackup(data)) throw new Error('bad');
      col.restore(data);
      setMsg(`Restored ${data.lots.length.toLocaleString()} entries from ${f.name}.`);
    } catch { setMsg('That file isn’t an MTG Companion collection backup.'); }
  };
  const backup = () => {
    const b: CollectionBackup = { format: 'mtgc-collection/1', exportedAt: new Date().toISOString(), source: col.source, lots: col.lots };
    download(JSON.stringify(b, null, 1), `mtg-companion-collection-${b.exportedAt.slice(0, 10)}.json`);
  };

  if (ports.mode === 'sample') {
    return (
      <div className="page">
        <PageHeader title="Collection" subtitle="Manage what you own" />
        <p className="msg msg-info">The collection works with the real card catalog. Switch data in Profile → Prototype tools.</p>
      </div>
    );
  }

  const m = preview?.match;
  const q = m ? { exact: 0, set: 0, name: 0, ...Object.fromEntries((['exact', 'set', 'name'] as const).map((k) => [k, m.matched.filter((x) => x.quality === k).length])) } : null;

  return (
    <div className="page">
      <PageHeader title="Collection" subtitle="Saved in this browser only. Nothing leaves your device." />

      <section aria-labelledby="col-h" className="tile">
        <h2 id="col-h">Your collection</h2>
        {col.importedAt === null ? (
          <p className="muted">Nothing imported yet, so ownership shows as unknown on cards. Import your collection below.</p>
        ) : (
          <>
            <p><strong>{distinct.toLocaleString()}</strong> cards, <strong>{copies.toLocaleString()}</strong> copies · last change {new Date(col.importedAt).toLocaleDateString()} from {col.source}</p>
            <p className="muted small">Clearing your browser data erases it. Keep a backup file.</p>
            <div className="btn-row">
              <button className="btn btn-secondary" onClick={backup}>Download backup</button>
              {!confirmClear
                ? <button className="btn btn-secondary" onClick={() => setConfirmClear(true)}>Clear collection</button>
                : <>
                    <button className="btn btn-danger" onClick={() => { col.clear(); setConfirmClear(false); setMsg('Collection cleared.'); }}>Yes, clear {copies.toLocaleString()} copies</button>
                    <button className="btn btn-secondary" onClick={() => setConfirmClear(false)}>Keep it</button>
                  </>}
            </div>
          </>
        )}
        {msg && <p className="msg msg-info" role="status">{msg}</p>}
      </section>

      <section aria-labelledby="imp-h" className="tile">
        <h2 id="imp-h">Import</h2>
        <p className="muted small">Moxfield or Archidekt CSV exports, a CSV with name, set, number, quantity and foil columns, or a pasted list like “2 Sol Ring (C21) 263 *F*”.</p>
        <div className="btn-row">
          <button className="btn" onClick={() => fileRef.current?.click()} disabled={busy}>Choose a file</button>
          <button className="btn btn-secondary" onClick={() => restoreRef.current?.click()}>Restore a backup</button>
        </div>
        <input ref={fileRef} type="file" accept=".csv,.txt,text/csv,text/plain" hidden onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} aria-label="Collection file" />
        <input ref={restoreRef} type="file" accept=".json,application/json" hidden onChange={(e) => { void onRestore(e.target.files?.[0]); e.target.value = ''; }} aria-label="Backup file" />
        <label className="field"><span>Or paste it here</span>
          <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder={'1 Atraxa, Praetors\' Voice\n2 Sol Ring (C21) 263'} />
        </label>
        <button className="btn btn-secondary" disabled={busy || !text.trim()} onClick={() => void check(text, '')}>Check pasted list</button>
        {busy && <Loading label="Matching cards to the catalog…" />}

        {preview && m && q && (
          <div className="import-preview" aria-live="polite">
            <h3>Check before saving</h3>
            <p>Read as a <strong>{FORMAT_LABEL[preview.parsed.format]}</strong>: {m.matched.length.toLocaleString()} rows matched, {m.unmatched.length.toLocaleString()} not found{preview.parsed.problems.length ? `, ${preview.parsed.problems.length} unreadable` : ''}.</p>
            <ul className="small">
              <li>{q.exact.toLocaleString()} {QUALITY_LABEL.exact}</li>
              <li>{q.set.toLocaleString()} {QUALITY_LABEL.set}</li>
              <li>{q.name.toLocaleString()} {QUALITY_LABEL.name}</li>
              {m.matched.some((x) => x.finishAdjusted) && <li>{m.matched.filter((x) => x.finishAdjusted).length} with a finish that printing doesn’t have, saved as its usual finish</li>}
            </ul>
            {(m.unmatched.length > 0 || preview.parsed.problems.length > 0) && (
              <details open={m.unmatched.length + preview.parsed.problems.length <= 10}>
                <summary>Rows that won’t be saved ({(m.unmatched.length + preview.parsed.problems.length).toLocaleString()})</summary>
                <ul className="small unmatched">
                  {preview.parsed.problems.slice(0, 100).map((p) => <li key={`p${p.line}`}>Line {p.line}: “{p.text}” — {p.reason}</li>)}
                  {m.unmatched.slice(0, 100).map((u) => <li key={`u${u.row.line}`}>Line {u.row.line}: {u.row.quantity} × {u.row.name} — {u.reason}</li>)}
                </ul>
              </details>
            )}
            <div className="btn-row">
              <button className="btn" disabled={m.matched.length === 0} onClick={() => save(col.importedAt === null ? 'replace' : 'add')}>
                {col.importedAt === null ? 'Save as my collection' : 'Add to my collection'}
              </button>
              {col.importedAt !== null && <button className="btn btn-secondary" disabled={m.matched.length === 0} onClick={() => save('replace')}>Replace my collection</button>}
              <button className="btn btn-secondary" onClick={() => setPreview(null)}>Cancel</button>
            </div>
          </div>
        )}
      </section>

      {col.lots.length > 0 && (
        <section aria-labelledby="list-h">
          <h2 id="list-h" className="group-h">Cards <span className="muted">({col.lots.length.toLocaleString()} entries)</span></h2>
          <ul className="result-list">
            {col.lots.slice(0, shown).map((l) => (
              <li key={l.id} className="result-row">
                <Link to={`/explorer/card/${l.cardId}`} state={{ from: location.pathname, contextual: true }}>{l.name}</Link>
                <span className="block muted small">{l.quantity} × {l.setCode} #{l.collectorNumber}{l.finish !== 'nonfoil' ? ` · ${l.finish}` : ''}</span>
              </li>
            ))}
          </ul>
          {shown < col.lots.length && <button className="btn btn-secondary" onClick={() => setShown(shown + PAGE * 2)}>Show more</button>}
        </section>
      )}
    </div>
  );
}
