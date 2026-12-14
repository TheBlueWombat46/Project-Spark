import { usePorts } from '../shared/data/DataContext';
import { formatAsOf, useSourceInfo } from '../shared/data/useSource';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { MODULES, moduleOfPath, useWorkspace, type ModuleKey } from '../shared/state/workspace';
import { useDevSettings } from '../shared/state/devSettings';
import { ShortlistSheet } from '../modules/explorer/ShortlistSheet';

/**
 * Global shell (F02, v0.2 change control): menu top-left, profile top-right, no global search.
 * Records each module's last route so the menu resumes prior workspaces (F03).
 */
export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const setLastPath = useWorkspace((s) => s.setLastPath);
  const current = moduleOfPath(location.pathname);
  const contextual = Boolean((location.state as { contextual?: boolean } | null)?.contextual);

  useEffect(() => {
    if (!contextual) setLastPath(current, location.pathname + location.search);
  }, [current, contextual, location.pathname, location.search, setLastPath]);

  const goToModule = (key: ModuleKey, path: string) => {
    const last = useWorkspace.getState().lastPath[key];
    navigate(key === current || !last ? path : last);
  };

  const currentLabel = MODULES.find((m) => m.key === current)?.label ?? '';
  const { mode } = usePorts();
  const info = useSourceInfo();

  return (
    <div className="app">
      <a className="skip-link" href="#main">Skip to content</a>
      <aside aria-label="Prototype notice">
      <div className="proto-banner" role="note">
        {mode === 'sample'
          ? <><strong>Prototype</strong> · Sample data only. Card text was entered by hand; ratings are generated placeholders, not evaluations.</>
          : <><strong>Prototype</strong> · Real card catalog{info ? ` (${info.counts.cards.toLocaleString()} cards, ${info.sources.find((x) => x.role === 'primary')?.provider ?? ''}, as of ${formatAsOf(info.asOf)})` : ''}. Ratings, popularity, prices, combos and rulings aren’t available yet.</>}
      </div>
      </aside>
      <header className="app-header">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button className="header-btn" aria-label="Open menu">
              <span aria-hidden="true">☰</span> Menu
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content className="menu" align="start" sideOffset={6}>
              {MODULES.map((m) => (
                <DropdownMenu.Item
                  key={m.key}
                  className={`menu-item ${m.key === current ? 'is-current' : ''}`}
                  onSelect={() => goToModule(m.key, m.path)}
                  aria-current={m.key === current ? 'page' : undefined}
                >
                  <span className="menu-label">{m.label}</span>
                  <span className="menu-sub">{m.subtitle}</span>
                  {!m.available && <span className="tag tag-unavailable">Not available yet</span>}
                  {m.preview && <span className="tag tag-sample">Preview</span>}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
        <span className="header-title">{currentLabel}</span>
        <ProfileMenu />
      </header>
      <main id="main" className="app-main" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}

function ProfileMenu() {
  const [dialog, setDialog] = useState<null | 'notifications' | 'tools' | 'reset' | 'settings'>(null);
  const [shortlistOpen, setShortlistOpen] = useState(false);
  const shortlistCount = useWorkspace((s) => s.shortlist.length);
  const { mode } = usePorts();
  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button className="header-btn" aria-label="Open profile menu">
            Profile <span aria-hidden="true">▾</span>
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content className="menu" align="end" sideOffset={6}>
            <DropdownMenu.Label className="menu-heading">Guest{mode === 'sample' ? ' · sample data' : ''}</DropdownMenu.Label>
            <DropdownMenu.Item className="menu-item" onSelect={() => setDialog('notifications')}>
              <span className="menu-label">Notifications</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={() => setShortlistOpen(true)}>
              <span className="menu-label">Compare{shortlistCount ? ` (${shortlistCount})` : ''}</span>
              <span className="menu-sub">{shortlistCount} commander{shortlistCount === 1 ? '' : 's'} picked · compare side by side, export</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={() => setDialog('settings')}>
              <span className="menu-label">Settings</span>
              <span className="menu-sub">Collection display</span>
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="menu-sep" />
            <DropdownMenu.Item className="menu-item" onSelect={() => setDialog('tools')}>
              <span className="menu-label">Prototype tools</span>
              <span className="menu-sub">Data source, images, errors, Chaos seed</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={() => setDialog('reset')}>
              <span className="menu-label">Reset prototype data</span>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <ShortlistSheet open={shortlistOpen} onClose={() => setShortlistOpen(false)} />
      <Dialog.Root open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content className="sheet" aria-describedby={undefined}>
            {dialog === 'notifications' && (
              <>
                <Dialog.Title>Notifications</Dialog.Title>
                <p className="muted">No notifications yet.</p>
              </>
            )}
            {dialog === 'tools' && <PrototypeTools />}
            {dialog === 'settings' && <SettingsPanel />}
            {dialog === 'reset' && <ResetConfirm onDone={() => setDialog(null)} />}
            <Dialog.Close asChild>
              <button className="btn btn-secondary sheet-close">Close</button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function SettingsPanel() {
  const mode = useWorkspace((s) => s.ownershipDisplay);
  const set = useWorkspace((s) => s.setOwnershipDisplay);
  return (
    <>
      <Dialog.Title>Settings</Dialog.Title>
      <fieldset className="field">
        <legend>Collection counts on printings</legend>
        <div className="segmented">
          <button className={mode === 'availability' ? 'on' : ''} aria-pressed={mode === 'availability'} onClick={() => set('availability')}>Available and in decks</button>
          <button className={mode === 'total' ? 'on' : ''} aria-pressed={mode === 'total'} onClick={() => set('total')}>Total owned</button>
        </div>
      </fieldset>
      <p className="muted small">Account settings arrive with accounts. Everything here is saved on this device.</p>
    </>
  );
}

function PrototypeTools() {
  const s = useDevSettings();
  const { mode } = usePorts();
  return (
    <>
      <Dialog.Title>Prototype tools</Dialog.Title>
      <p className="muted">For reviewing loading, error and unknown states. Not part of the product.</p>
      <fieldset className="field">
        <legend>Data</legend>
        <div className="segmented">
          {(['catalog', 'sample'] as const).map((m) => (
            <button key={m} className={s.dataMode === m ? 'on' : ''} aria-pressed={s.dataMode === m} onClick={() => s.set({ dataMode: m })}>
              {m === 'catalog' ? 'Real catalog' : 'M1 sample data'}
            </button>
          ))}
        </div>
        {s.dataMode !== mode && (
          <button className="btn btn-secondary" onClick={() => window.location.reload()}>Reload to switch</button>
        )}
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={s.cardImages} onChange={(e) => s.set({ cardImages: e.target.checked })} />
        Show card images (linked from Scryfall)
      </label>
      <fieldset className="field">
        <legend>Simulated network delay{mode === 'catalog' ? ' (sample data only)' : ''}</legend>
        <div className="segmented">
          {([0, 400, 1500] as const).map((ms) => (
            <button key={ms} className={s.latencyMs === ms ? 'on' : ''} aria-pressed={s.latencyMs === ms} onClick={() => s.set({ latencyMs: ms })}>
              {ms === 0 ? 'None' : `${ms} ms`}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={s.failNextRequest} onChange={(e) => s.set({ failNextRequest: e.target.checked })} />
        Fail the next request
      </label>
      <label className="check">
        <input type="checkbox" checked={s.failAllRequests} onChange={(e) => s.set({ failAllRequests: e.target.checked })} />
        Fail every request
      </label>
      <label className="check">
        <input type="checkbox" checked={s.collectionUnknown} onChange={(e) => s.set({ collectionUnknown: e.target.checked })} />
        Collection status unknown
      </label>
      <label className="field">
        <span>Chaos seed (blank = random)</span>
        <input
          type="number"
          inputMode="numeric"
          value={s.chaosSeed ?? ''}
          onChange={(e) => s.set({ chaosSeed: e.target.value === '' ? null : Number(e.target.value) })}
        />
      </label>
    </>
  );
}

function ResetConfirm({ onDone }: { onDone: () => void }) {
  const reset = useWorkspace((s) => s.reset);
  const navigate = useNavigate();
  return (
    <>
      <Dialog.Title>Reset prototype data?</Dialog.Title>
      <p>This clears favorites, recent cards, saved filters and scroll positions on this device.</p>
      <button className="btn btn-danger" onClick={() => { reset(); onDone(); navigate('/'); }}>Reset</button>
    </>
  );
}
