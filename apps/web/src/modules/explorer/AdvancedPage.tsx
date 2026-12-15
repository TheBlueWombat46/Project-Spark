import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { BackButton, PageHeader } from '../../shared/components/ui';
import { ColorSelector } from '../../shared/components/ColorSelector';
import type { CardFilters, SetInfo } from '../../shared/data/contracts';
import { activeCount, emptyFilters, filterConflicts, totalActive, type FilterCategory } from '../../shared/domain/cardSearch';
import { useWorkspace } from '../../shared/state/workspace';
import { usePorts } from '../../shared/data/DataContext';
import { filtersToParams } from './criteriaUrl';


/** Advanced search (F06): collapsed categories keep values, show active counts, clear/reset, explicit Search. */
export function AdvancedPage() {
  const navigate = useNavigate();
  const f = useWorkspace((s) => s.advancedDraft);
  const setF = useWorkspace((s) => s.setAdvancedDraft);
  const set = <K extends keyof CardFilters>(k: K, v: CardFilters[K]) => setF({ ...f, [k]: v });
  const total = useMemo(() => totalActive(f), [f]);
  const conflicts = filterConflicts(f);
  const { mode } = usePorts();

  const search = () => navigate(`/explorer/results?${filtersToParams(f)}`, { state: { from: '/explorer/advanced' } });

  return (
    <div className="page has-footer">
      <PageHeader title="Advanced search" subtitle="Open a category to add filters. Values stay when you close it." back={<BackButton fallback="/explorer" />} />
      <form onSubmit={(e) => { e.preventDefault(); if (!conflicts.length) search(); }}>
        <Category id="identity" title="Identity" f={f}>
          <label className="field"><span>Name contains</span>
            <input value={f.name} onChange={(e) => set('name', e.target.value)} /></label>
          <h3 className="sub-h">Card color</h3>
          <p className="muted small">The colors in the mana cost.</p>
          <ColorSelector label="Card color" value={f.cardColors} onChange={(v) => set('cardColors', v)} compact />
          <h3 className="sub-h">Color identity</h3>
          <p className="muted small">Mana symbols anywhere on the card, as used for Commander decks.</p>
          <ColorSelector label="Color identity" value={f.identity} onChange={(v) => set('identity', v)} compact />
          <label className="field"><span>Type line contains</span>
            <input value={f.typeLine} onChange={(e) => set('typeLine', e.target.value)} placeholder="e.g. Elf, Legendary, Instant" /></label>
        </Category>

        <Category id="abilities" title="Abilities" f={f}>
          {/* Keywords first (owner, 14 Dec 2026): testers typed "lifelink" into rules text; keywords also come first on a creature's text box. */}
          <KeywordPicker value={f.keywords} onChange={(v) => set('keywords', v)} />
          <label className="field"><span>Rules text contains</span>
            <input value={f.oracleText} onChange={(e) => set('oracleText', e.target.value)} placeholder="e.g. draw a card" /></label>
        </Category>

        <Category id="characteristics" title="Characteristics" f={f}>
          <div className="range">
            <label className="field"><span>Mana value from</span>
              <input inputMode="numeric" value={f.mvMin} onChange={(e) => set('mvMin', e.target.value.replace(/\D/g, ''))} /></label>
            <label className="field"><span>to</span>
              <input inputMode="numeric" value={f.mvMax} onChange={(e) => set('mvMax', e.target.value.replace(/\D/g, ''))} /></label>
          </div>
          <div className="range">
            <label className="field"><span>Power from</span>
              <input inputMode="numeric" value={f.powMin} onChange={(e) => set('powMin', e.target.value.replace(/\D/g, ''))} /></label>
            <label className="field"><span>to</span>
              <input inputMode="numeric" value={f.powMax} onChange={(e) => set('powMax', e.target.value.replace(/\D/g, ''))} /></label>
          </div>
          <div className="range">
            <label className="field"><span>Toughness from</span>
              <input inputMode="numeric" value={f.touMin} onChange={(e) => set('touMin', e.target.value.replace(/\D/g, ''))} /></label>
            <label className="field"><span>to</span>
              <input inputMode="numeric" value={f.touMax} onChange={(e) => set('touMax', e.target.value.replace(/\D/g, ''))} /></label>
          </div>
        </Category>

        <Category id="legality" title="Legality" f={f}>
          <label className="field"><span>Commander format</span>
            <select value={f.commanderLegal} onChange={(e) => set('commanderLegal', e.target.value as CardFilters['commanderLegal'])}>
              <option value="any">Any</option><option value="legal">Legal</option><option value="not_legal">Not legal</option>
            </select></label>
          <label className="field"><span>Game Changer</span>
            <select value={f.gameChanger} onChange={(e) => set('gameChanger', e.target.value as CardFilters['gameChanger'])}>
              <option value="any">Any</option><option value="yes">Yes</option><option value="no">No</option>
            </select></label>
          <p className="muted small">{mode === 'sample'
            ? 'Game Changer flags are sample data until the official list is connected.'
            : 'From the official Game Changers list, via Scryfall. Cards whose status is unknown match neither Yes nor No.'}</p>
        </Category>

        <Category id="printing" title="Printing" f={f}>
          <label className="field"><span>Rarity</span>
            <select value={f.rarity} onChange={(e) => set('rarity', e.target.value as CardFilters['rarity'])}>
              <option value="any">Any</option><option value="common">Common</option><option value="uncommon">Uncommon</option>
              <option value="rare">Rare</option><option value="mythic">Mythic</option>
              {mode === 'catalog' && <><option value="special">Special</option><option value="bonus">Bonus</option></>}
            </select></label>
          <SetPicker value={f.set} onChange={(v) => set('set', v)} />
          <label className="field"><span>Finish</span>
            <select value={f.finish} onChange={(e) => set('finish', e.target.value as CardFilters['finish'])}>
              <option value="any">Any</option><option value="nonfoil">Nonfoil</option><option value="foil">Foil</option><option value="etched">Etched foil</option>
            </select></label>
          <p className="muted small">A card matches if any of its paper printings does.</p>
        </Category>

        <details className="category">
          <summary><span>Price</span> <span className="tag tag-unavailable">Not available yet</span></summary>
          <p className="muted">Price filters need an approved price source (M2). Until then, prices are unknown — not zero.</p>
        </details>

        <Category id="ownership" title="Ownership" f={f}>
          <label className="field"><span>In my collection</span>
            <select value={f.ownership} onChange={(e) => set('ownership', e.target.value as CardFilters['ownership'])}>
              <option value="any">Any</option><option value="owned">Owned</option><option value="not_owned">Not owned</option>
            </select></label>
          <p className="muted small">{mode === 'sample' ? 'Uses the sample collection.' : 'Uses the collection you imported in Collection. Before you import, ownership is unknown and these filters match nothing.'}</p>
        </Category>

        <div className="footer-bar">
          <button type="button" className="btn btn-secondary" onClick={() => setF(emptyFilters())} disabled={total === 0}>
            Clear all
          </button>
          <button type="submit" className="btn" disabled={conflicts.length > 0}>
            {conflicts.length ? 'Fix colors to search' : `Search${total ? ` · ${total} filter${total > 1 ? 's' : ''}` : ''}`}
          </button>
        </div>
      </form>
    </div>
  );
}

function Category({ id, title, f, children }: { id: FilterCategory; title: string; f: CardFilters; children: ReactNode }) {
  const n = activeCount(f, id);
  const [open, setOpen] = useState(id === 'identity' || n > 0);
  return (
    <details className="category" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        <span>{title}</span>
        {n > 0 && <span className="count">{n}<span className="sr-only"> active</span></span>}
      </summary>
      <div className="category-body">{children}</div>
    </details>
  );
}

/** Multi-keyword picker: choose from the dropdown, chosen ones move to an "Included" list with remove buttons. All must be present. */
function SetPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { catalog } = usePorts();
  const [sets, setSets] = useState<SetInfo[]>([]);
  useEffect(() => {
    let alive = true;
    catalog.sets().then((x) => alive && setSets(x), () => alive && setSets([]));
    return () => { alive = false; };
  }, [catalog]);
  return (
    <label className="field"><span>Set</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Any set</option>
        {value && !sets.some((x) => x.code === value) && <option value={value}>{value}</option>}
        {sets.map((x) => (
          <option key={x.code} value={x.code}>{x.name} ({x.code}){x.releasedAt ? ` · ${x.releasedAt.slice(0, 4)}` : ''}</option>
        ))}
      </select>
    </label>
  );
}

function KeywordPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { catalog } = usePorts();
  const [all, setAll] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    catalog.keywords().then((k) => alive && setAll(k), () => alive && setAll([]));
    return () => { alive = false; };
  }, [catalog]);
  const remaining = all.filter((k) => !value.includes(k));
  return (
    <div className="field">
      <label htmlFor="kw-select"><span>Keywords</span></label>
      <select
        id="kw-select"
        value=""
        onChange={(e) => { if (e.target.value) onChange([...value, e.target.value]); }}
        disabled={remaining.length === 0}
      >
        <option value="">{remaining.length ? 'Add a keyword…' : 'All keywords added'}</option>
        {remaining.map((k) => <option key={k}>{k}</option>)}
      </select>
      {value.length > 0 && (
        <div className="included">
          <span className="muted small">Included — cards must have all of these:</span>
          <ul className="chips" aria-label="Included keywords">
            {value.map((k) => (
              <li key={k} className="chip on">
                {k}
                <button type="button" className="chip-x" aria-label={`Remove ${k}`} onClick={() => onChange(value.filter((x) => x !== k))}>
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
