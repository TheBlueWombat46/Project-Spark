import type { Level } from '../data/contracts';

/** Low / Medium / High as a three-step bar with the word (profile and compare). */
export function LevelBadge({ level }: { level: Level }) {
  const n = level === 'Low' ? 1 : level === 'Medium' ? 2 : 3;
  return (
    <span className={`level level-${level.toLowerCase()}`} role="img" aria-label={level}>
      {[1, 2, 3].map((i) => <span key={i} className={i <= n ? 'on' : ''} aria-hidden="true" />)}
      <span className="meter-num" aria-hidden="true">{level}</span>
    </span>
  );
}
