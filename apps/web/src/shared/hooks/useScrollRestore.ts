import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useWorkspace } from '../state/workspace';

/**
 * Restores scroll by anchor item + offset, not raw pixels, so it survives unmounted screens,
 * layout changes between image/text views and late-loading content (risk R3).
 * Items opt in with a `data-anchor` attribute.
 */
export function useScrollRestore(ready: boolean) {
  const { pathname, search } = useLocation();
  const url = pathname + search;
  const saveScroll = useWorkspace((s) => s.saveScroll);
  const restored = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (!ready || restored.current === url) return;
    restored.current = url;
    const anchor = useWorkspace.getState().scroll[url];
    if (!anchor) { window.scrollTo(0, 0); return; }
    const el = document.querySelector<HTMLElement>(`[data-anchor="${CSS.escape(anchor.id)}"]`);
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - anchor.offset);
  }, [ready, url]);

  useEffect(() => {
    if (!ready) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const items = document.querySelectorAll<HTMLElement>('[data-anchor]');
        for (const el of items) {
          const top = el.getBoundingClientRect().top;
          if (top + el.offsetHeight > 80) {
            saveScroll(url, { id: el.dataset.anchor!, offset: top });
            return;
          }
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); };
  }, [ready, url, saveScroll]);
}
