import { Link, useLocation } from 'react-router-dom';
import { useWorkspace } from '../state/workspace';

/**
 * Floating compare button (D-M4a-18): bottom-right on every screen, only while commanders are
 * picked for comparison, showing how many. Hidden on the compare screen itself.
 */
export function CompareFab() {
  const count = useWorkspace((s) => s.shortlist.length);
  const { pathname, search } = useLocation();
  if (count === 0 || pathname === '/explorer/compare') return null;
  return (
    <Link to="/explorer/compare" state={{ from: pathname + search }} className="compare-fab"
      aria-label={`Compare ${count} commander${count === 1 ? '' : 's'}`}>
      <span aria-hidden="true" className="fab-icon">☑</span>
      <span aria-hidden="true" className="fab-count">{count}</span>
    </Link>
  );
}
