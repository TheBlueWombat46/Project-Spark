import { useEffect, useState } from 'react';
import type { DataSourceInfo } from './contracts';
import { usePorts } from './DataContext';

/** Source and freshness for provenance notes (M2 P2). null while loading or if the catalog failed. */
export function useSourceInfo(): DataSourceInfo | null {
  const { catalog } = usePorts();
  const [info, setInfo] = useState<DataSourceInfo | null>(null);
  useEffect(() => {
    let alive = true;
    catalog.source().then((s) => alive && setInfo(s), () => alive && setInfo(null));
    return () => { alive = false; };
  }, [catalog]);
  return info;
}

export function formatAsOf(iso: string | null): string {
  if (!iso) return 'unknown date';
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** "Card data: Scryfall · as of 13 Dec 2026" with attribution, or the sample-data note. */
export function SourceNote({ sample, className = 'muted small' }: { sample: string; className?: string }) {
  const { mode } = usePorts();
  const info = useSourceInfo();
  if (mode === 'sample') return <p className={className}>{sample}</p>;
  if (!info) return null;
  const primary = info.sources.find((s) => s.role === 'primary');
  return (
    <p className={className}>
      Card data: {primary?.provider ?? 'catalog'} · as of {formatAsOf(info.asOf)}
      {info.stale && <strong className="stale"> · may be out of date</strong>}
      {primary?.attribution && <span className="block">{primary.attribution}</span>}
    </p>
  );
}
