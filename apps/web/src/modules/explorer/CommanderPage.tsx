import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BackButton, PageHeader } from '../../shared/components/ui';
import { ColorSelector } from '../../shared/components/ColorSelector';
import {
  PLAYSTYLES, PLAYSTYLE_LABELS,
  type CommanderCriteria, type PlaystyleChoice, type PlaystyleTag,
  type PreferenceKey, type PreferenceLevel,
} from '../../shared/data/contracts';
import { usePorts } from '../../shared/data/DataContext';
import { checkSelection } from '../../shared/domain/colors';
import { defaultCriteria } from '../../shared/domain/commanderSearch';
import { newSeed } from '../../shared/domain/sampler';
import { useDevSettings } from '../../shared/state/devSettings';
import { useWorkspace } from '../../shared/state/workspace';
import { commanderToParams } from './criteriaUrl';


const PREFS: { key: PreferenceKey; label: string; help: string; levels: [PreferenceLevel, string][] }[] = [
  { key: 'resilience', label: 'Removal resilience', help: 'How well the commander holds up against removal.',
    levels: [['any', 'Any'], ['medium', 'Medium+'], ['high', 'High']] },
  { key: 'dependence', label: 'Commander dependence', help: 'How much your primary playstyle’s plan runs through the commander’s own text.',
    levels: [['any', 'Any'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']] },
];
/** Shown but not usable until there is a method for them (D-M7-04). */
const UNAVAILABLE: { label: string; why: string }[] = [
  { label: 'Consistency', why: 'No rating method yet.' },
  { label: 'Explosive potential', why: 'No rating method yet; the profile’s ceiling sentence describes it.' },
  { label: 'Piloting complexity', why: 'No rating method yet.' },
];

/**
 * Find Commanders (F07–F10): three-state colors (neutral = excluded, D-21; all neutral = any, D-30),
 * one primary playstyle that filters (D-22) plus an optional secondary that refines order,
 * expandable preferences, a live match count, and Chaos.
 */
export function CommanderPage() {
  const navigate = useNavigate();
  const { commanders, mode } = usePorts();
  const c = useWorkspace((s) => s.commanderDraft);
  const setC = useWorkspace((s) => s.setCommanderDraft);
  const seedSetting = useDevSettings((s) => s.chaosSeed);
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
        {mode === 'catalog' && (
          <p className="msg msg-info">Most commanders have only suggested strategies so far. A commander whose playstyles aren’t known yet is listed under “Not yet evaluated” instead of being left out.</p>
        )}
      </section>

      <details className="category">
        <summary><span>More preferences</span>
          {Object.values(c.preferences).filter((p) => p.level !== 'any').length > 0 &&
            <span className="count">{Object.values(c.preferences).filter((p) => p.level !== 'any').length}</span>}
        </summary>
        <div className="category-body">
          <p className="muted small">Preferences rank results higher. Turn on “Require” to filter instead; commanders whose value is unknown are then hidden (unknown isn’t zero). Commander dependence needs a primary playstyle.</p>
          {PREFS.map(({ key, label, help, levels }) => {
            const p = c.preferences[key];
            return (
              <fieldset key={key} className="pref-row">
                <legend>{label}</legend>
                <p className="muted small">{help}</p>
                <div className="segmented">
                  {levels.map(([lv, l]) => (
                    <button key={lv} type="button" className={p.level === lv ? 'on' : ''} aria-pressed={p.level === lv}
                      onClick={() => update({ preferences: { ...c.preferences, [key]: { ...p, level: lv } } })}>{l}</button>
                  ))}
                </div>
                <label className="check small">
                  <input type="checkbox" disabled={p.level === 'any'} checked={p.strictness === 'hard'}
                    onChange={(e) => update({ preferences: { ...c.preferences, [key]: { ...p, strictness: e.target.checked ? 'hard' : 'soft' } } })} />
                  Require
                </label>
              </fieldset>
            );
          })}
          {UNAVAILABLE.map(({ label, why }) => (
            <div key={label} className="pref-row disabled">
              <span>{label}</span> <span className="tag tag-unavailable">Not available yet</span>
              <p className="muted small">{why}</p>
            </div>
          ))}
          <div className="pref-row disabled">
            <span>Budget</span> <span className="tag tag-unavailable">Not available yet</span>
            <p className="muted small">Needs an approved price source.</p>
          </div>
          <div className="pref-row disabled">
            <span>Hidden gems</span> <span className="tag tag-unavailable">Not available yet</span>
            <p className="muted small">Needs approved popularity data.</p>
          </div>
          <button type="button" className="link-btn" onClick={() => update({ preferences: defaultCriteria().preferences })}>Reset preferences</button>
        </div>
      </details>

      <section className="panel chaos" aria-labelledby="chaos-h">
        <h2 id="chaos-h">Chaos</h2>
        <p className="muted small">Picks one commander at random that fits your colors and primary playstyle. Secondary and preferences are ignored. Single commanders only — partner pairings aren’t included yet.</p>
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
