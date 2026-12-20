import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BackButton, PageHeader } from '../../shared/components/ui';
import { ColorSelector } from '../../shared/components/ColorSelector';
import {
  PLAYSTYLES, PLAYSTYLE_LABELS,
  type CommanderCriteria, type PlaystyleChoice, type PlaystyleTag,
} from '../../shared/data/contracts';
import { usePorts } from '../../shared/data/DataContext';
import { checkSelection } from '../../shared/domain/colors';
import { defaultCriteria } from '../../shared/domain/commanderSearch';
import { newSeed } from '../../shared/domain/sampler';
import { useDevSettings } from '../../shared/state/devSettings';
import { useWorkspace } from '../../shared/state/workspace';
import { commanderToParams } from './criteriaUrl';


/**
 * Find Commanders (F07–F10): three-state colors (neutral = excluded, D-21; all neutral = any, D-30),
 * one primary playstyle that filters (D-22) plus an optional secondary that refines order,
 * a live match count, and Chaos. Profile specs are sort options on the results (owner, 20 Dec 2026),
 * not preferences with a Require box.
 */
export function CommanderPage() {
  const navigate = useNavigate();
  const { commanders, mode } = usePorts();
  const c = useWorkspace((s) => s.commanderDraft);
  const setC = useWorkspace((s) => s.setCommanderDraft);
  const seedSetting = useDevSettings((s) => s.chaosSeed);
  const devNotes = useDevSettings((s) => s.devNotes);
  const [count, setCount] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [suggestPlaystyle, setSuggestPlaystyle] = useState(false);
  const [chaosError, setChaosError] = useState<string | null>(null);
  const [chaosBusy, setChaosBusy] = useState(false);
  const check = checkSelection(c.colors);

  useEffect(() => {
    let alive = true;
    if (!check.valid) { setCount(null); return; }
    commanders.countCommanders(c).then((n) => alive && setCount(n));
    return () => { alive = false; };
  }, [c, check.valid, commanders]);

  // Preferences moved to the results' sort (20 Dec 2026): clear any left in a saved draft, since they can't be seen here.
  useEffect(() => {
    if (Object.values(c.preferences).some((p) => p.level !== 'any')) setC({ ...c, preferences: defaultCriteria().preferences });
  }, [c, setC]);

  const update = (patch: Partial<CommanderCriteria>) => setC({ ...c, ...patch });

  const setPrimary = (v: string) => {
    const primary = (v || null) as PlaystyleChoice | null;
    let secondary = c.secondary;
    if (!primary) secondary = null;
    else if (primary === secondary) {
      secondary = null;
      setNotice(`Secondary playstyle cleared because ${PLAYSTYLE_LABELS[primary]} is now your primary.`);
    }
    update({ primary, secondary });
  };

  const find = () => navigate(`/explorer/results?${commanderToParams(c)}`, { state: { from: '/explorer/commanders' } });

  const chaos = async () => {
    setChaosError(null);
    setChaosBusy(true);
    const seed = seedSetting ?? newSeed();
    try {
      const r = await commanders.randomCommander(c, seed);
      if (r.kind === 'empty') { setChaosError(r.reason); return; }
      const p = commanderToParams(c);
      p.set('chaos', '1');
      p.set('pool', String(r.poolSize));
      if (suggestPlaystyle && r.suggestedPlaystyle) p.set('suggest', r.suggestedPlaystyle);
      navigate(`/explorer/card/${r.cardId}?${p}`, { state: { from: '/explorer/commanders' } });
    } catch (e) {
      setChaosError((e as Error).message);
    } finally {
      setChaosBusy(false);
    }
  };

  const secondaryOptions = PLAYSTYLES.filter((t) => t !== c.primary);

  return (
    <div className="page has-footer">
      <PageHeader title="Find Commanders" subtitle="Pick colors and a playstyle. Everything is optional." back={<BackButton fallback="/explorer" />} />

      <section className="panel" aria-labelledby="colors-h">
        <h2 id="colors-h">Colors</h2>
        <p className="muted small">Tap once for required, twice for optional, three times to exclude again.</p>
        <ColorSelector label="Colors" value={c.colors} onChange={(colors) => update({ colors })} />
      </section>

      <section className="panel" aria-labelledby="ps-h">
        <h2 id="ps-h">Playstyle</h2>
        <div className="two-col">
          <label className="field"><span>Primary</span>
            <select value={c.primary ?? ''} onChange={(e) => setPrimary(e.target.value)}>
              <option value="">No preference</option>
              {PLAYSTYLES.map((t) => <option key={t} value={t}>{PLAYSTYLE_LABELS[t]}</option>)}
              <option value="other">Other…</option>
            </select>
          </label>
          <label className="field"><span>Secondary (optional)</span>
            <select
              value={c.secondary ?? ''}
              disabled={!c.primary}
              aria-describedby={!c.primary ? 'sec-hint' : undefined}
              onChange={(e) => update({ secondary: (e.target.value || null) as PlaystyleTag | null })}
            >
              <option value="">None</option>
              {secondaryOptions.map((t) => <option key={t} value={t}>{PLAYSTYLE_LABELS[t]}</option>)}
            </select>
          </label>
        </div>
        {!c.primary && <p id="sec-hint" className="muted small">Choose a primary playstyle to add a secondary one.</p>}
        {c.primary === 'other' && (
          <label className="field"><span>Describe the playstyle (optional)</span>
            <input value={c.otherText} onChange={(e) => update({ otherText: e.target.value })} placeholder="e.g. group hug" />
            <span className="muted small">Saved with your search but not used for matching yet.</span>
          </label>
        )}
        {notice && <p className="msg msg-info" role="status">{notice}</p>}
        <p className="muted small">Primary filters the results. Secondary only changes the order.</p>
        {mode === 'catalog' && devNotes && (
          <p className="msg msg-info">Most commanders have only suggested strategies so far. A commander whose playstyles aren’t known yet is listed under “Not yet evaluated” instead of being left out.</p>
        )}
      </section>

      <section className="panel chaos" aria-labelledby="chaos-h">
        <h2 id="chaos-h">Chaos</h2>
        <p className="muted small">Picks one commander at random that fits your colors and primary playstyle. Secondary is ignored. Single commanders only — partner pairings aren’t included yet.</p>
        <label className="check small">
          <input type="checkbox" checked={suggestPlaystyle} onChange={(e) => setSuggestPlaystyle(e.target.checked)} />
          Also suggest a playstyle
        </label>
        <button type="button" className="btn btn-chaos" onClick={chaos} disabled={!check.valid || chaosBusy}>
          {chaosBusy ? 'Rolling…' : 'Chaos — pick one for me'}
        </button>
        {chaosError && <p className="msg msg-error" role="alert">{chaosError}</p>}
      </section>

      <div className="footer-bar">
        <button type="button" className="btn btn-secondary" onClick={() => setC(defaultCriteria())}>Clear all</button>
        <button type="button" className="btn" onClick={find} disabled={!check.valid}>
          {check.valid ? (count === null ? 'Find commanders' : `Show ${count} commander${count === 1 ? '' : 's'}`) : 'Fix colors to search'}
        </button>
      </div>
    </div>
  );
}
