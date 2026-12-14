import { createContext, useContext, type ReactNode } from 'react';
import { useDevSettings } from '../state/devSettings';
import { createCatalogPorts } from './catalogAdapter';
import { fixturePorts } from './fixtureAdapter';
import type { DataPorts } from './ports';
import { PortError } from './contracts';

/**
 * Data mode is chosen once at startup: `?data=sample` or `?data=catalog` in the page
 * address (before the #) wins, otherwise Prototype tools → Data. Default: real catalog.
 */
export function chooseMode(search: string = window.location.search): 'catalog' | 'sample' {
  const q = new URLSearchParams(search).get('data');
  if (q === 'sample' || q === 'catalog') return q;
  return useDevSettings.getState().dataMode;
}

/** Prototype tools' failure switches also apply to the real catalog, so error states stay testable. Latency is sample-only. */
function failureSwitches(p: DataPorts): DataPorts {
  const wrap = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).map(([k, fn]) => [k,
    typeof fn !== 'function' ? fn : async (...a: unknown[]) => {
      const s = useDevSettings.getState();
      if (s.failAllRequests || s.failNextRequest) {
        if (s.failNextRequest) s.set({ failNextRequest: false });
        throw new PortError('SIMULATED_FAILURE', 'The catalog didn’t respond. Your input is kept — try again.');
      }
      return (fn as (...x: unknown[]) => unknown)(...a);
    }])) as T;
  // Autocomplete, keywords and source info stay quiet, like a local index would.
  const { autocomplete, keywords, source, ...rest } = p.catalog;
  const { countCommanders, suggestRelaxations, ...cmd } = p.commanders;
  return {
    ...p,
    catalog: { ...wrap(rest), autocomplete, keywords, source },
    commanders: { ...wrap(cmd), countCommanders, suggestRelaxations },
    player: wrap(p.player), rules: wrap(p.rules),
  };
}

export const defaultPorts: DataPorts = chooseMode() === 'sample' ? fixturePorts : failureSwitches(createCatalogPorts());

const DataContext = createContext<DataPorts>(defaultPorts);

export function DataProvider({ ports = defaultPorts, children }: { ports?: DataPorts; children: ReactNode }) {
  return <DataContext.Provider value={ports}>{children}</DataContext.Provider>;
}

export const usePorts = () => useContext(DataContext);
