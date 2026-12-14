import { COLOR_NAMES, COLOR_TOKENS, type ColorSelection, type ColorState } from '../data/contracts';
import { checkSelection, cycle, emptySelection, summarize } from '../domain/colors';
import { ManaSymbol } from './ui';

const STATE_LABEL: Record<ColorState, string> = { neutral: 'Excluded', required: 'Required', optional: 'Optional' };
const STATE_ICON: Record<ColorState, string> = { neutral: '–', required: '✓', optional: '?' };

/**
 * Three-state color control shared by Find Commanders and Advanced search (D-21, D-30, owner note 13 Dec 2026):
 * tap once = required, twice = optional, three times = excluded again. All neutral = "Any colors".
 */
export function ColorSelector({ label, value, onChange, compact = false }: {
  label: string; value: ColorSelection; onChange: (v: ColorSelection) => void; compact?: boolean;
}) {
  const check = checkSelection(value);
  return (
    <div className={`color-field ${compact ? 'compact' : ''}`}>
      <div className="color-selector" role="group" aria-label={label}>
        {COLOR_TOKENS.map((t) => {
          const st = value[t];
          return (
            <button
              key={t}
              type="button"
              className={`color-toggle st-${st}`}
              aria-label={`${COLOR_NAMES[t]}: ${STATE_LABEL[st]}`}
              onClick={() => onChange(cycle(value, t))}
            >
              <ManaSymbol token={t} size={compact ? 28 : 34} />
              <span className="ct-state"><span aria-hidden="true">{STATE_ICON[st]}</span> {STATE_LABEL[st]}</span>
            </button>
          );
        })}
      </div>
      <p className="within" aria-live="polite"><strong>{summarize(value)}</strong></p>
      {check.conflicts.map((m) => <p key={m} className="msg msg-error" role="alert">{m}</p>)}
      {check.notices.map((m) => <p key={m} className="msg msg-info">{m}</p>)}
      <button type="button" className="link-btn" onClick={() => onChange(emptySelection())}>Reset {label.toLowerCase()}</button>
    </div>
  );
}
