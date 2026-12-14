import { useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { CardIdentity, Color, ColorToken } from '../data/contracts';
import { COLOR_NAMES } from '../data/contracts';
import { identityToColors } from '../domain/colors';
import { primaryType } from '../domain/sortGroup';
import { useDevSettings } from '../state/devSettings';

/* ---------- Mana symbols ---------- */

export function ManaSymbol({ token, size = 20 }: { token: ColorToken; size?: number }) {
  return (
    <span className={`mana mana-${token}`} style={{ width: size, height: size, fontSize: size * 0.55 }} aria-hidden="true">
      {token}
    </span>
  );
}

export function ManaCost({ cost }: { cost: string }) {
  if (!cost) return null;
  const parts = [...cost.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]!);
  return (
    <span className="mana-cost" role="img" aria-label={`Mana cost ${parts.join(' ')}`}>
      {parts.map((p, i) => (
        <span key={i} className={`mana mana-${'WUBRG'.includes(p) ? p : p.includes('/') ? 'H' : 'N'}`} aria-hidden="true">
          {p.replace('/', '')}
        </span>
      ))}
    </span>
  );
}

export function IdentityPips({ mask }: { mask: number }) {
  const cs = identityToColors(mask);
  const label = cs.length ? cs.map((c) => COLOR_NAMES[c]).join(', ') : 'Colorless';
  return (
    <span className="pips" role="img" aria-label={`Color identity: ${label}`}>
      {(cs.length ? cs : (['C'] as ColorToken[])).map((c) => <ManaSymbol key={c} token={c} size={16} />)}
    </span>
  );
}

/* ---------- Card frame: linked image when the catalog has one (D-M2-08), placeholder otherwise ---------- */

function frameClass(colors: Color[]): string {
  if (colors.length === 0) return 'frame-C';
  if (colors.length > 1) return 'frame-M';
  return `frame-${colors[0]}`;
}

export function CardFrame({ card, faceIndex = 0, compact = false, highlight = false }: {
  card: CardIdentity; faceIndex?: number; compact?: boolean; highlight?: boolean;
}) {
  const face = card.faces[faceIndex] ?? card.faces[0]!;
  const type = primaryType(card);
  const showImages = useDevSettings((s) => s.cardImages);
  const imgs = card.images ?? [];
  // One image covers both halves of split, flip, adventure and prepare cards.
  const src = imgs.length > 1 ? imgs[faceIndex] ?? null : imgs[0] ?? null;
  const [failed, setFailed] = useState<string | null>(null);
  if (showImages && src && failed !== src) {
    return (
      <div className={`card-image ${compact ? 'compact' : ''} ${highlight ? `hl hl-${type}` : ''}`}>
        {/* Shown whole and unaltered, as Scryfall's image guidelines ask. */}
        <img src={src} alt={imgs.length > 1 ? face.name : card.name} loading="lazy" decoding="async"
          referrerPolicy="no-referrer" onError={() => setFailed(src)} width={488} height={680} />
        {highlight && <span className="type-tag">{type}</span>}
      </div>
    );
  }
  return (
    <div className={`card-frame ${frameClass(face.colors)} ${compact ? 'compact' : ''} ${highlight ? `hl hl-${type}` : ''}`}>
      <div className="cf-title">
        <span className="cf-name">{face.name}</span>
        <ManaCost cost={face.manaCost} />
      </div>
      <div className="cf-art" aria-hidden="true"><span>{src && showImages ? 'Image unavailable' : 'Placeholder'}</span></div>
      <div className="cf-type">{face.typeLine}</div>
      {!compact && <div className="cf-text" tabIndex={0} aria-label={`${face.name} rules text`}>{face.oracleText}</div>}
      <div className="cf-foot">
        {highlight && <span className="type-tag">{type}</span>}
        {face.power !== undefined && <span className="cf-pt">{face.power}/{face.toughness}</span>}
        {face.loyalty !== undefined && <span className="cf-pt">Loyalty {face.loyalty}</span>}
      </div>
    </div>
  );
}

/* ---------- State views (F20: distinct loading / empty / unavailable / error) ---------- */

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="state state-loading" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" /> {label}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="state state-error" role="alert">
      <strong>Something went wrong.</strong>
      <p>{error.message}</p>
      <button className="btn" onClick={onRetry}>Try again</button>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="state state-empty">
      <strong>{title}</strong>
      {children}
    </div>
  );
}

export function Unavailable({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="state state-unavailable">
      <span className="tag tag-unavailable">Not available yet</span>
      <strong>{title}</strong>
      {children}
    </div>
  );
}

export function SampleTag() {
  return <span className="tag tag-sample" title="Generated placeholder, not an evaluation">SAMPLE</span>;
}

/* ---------- Back navigation: internal back agrees with browser back ---------- */

export interface NavState { from?: string }

export function BackButton({ fallback, label = 'Back' }: { fallback: string; label?: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as NavState | null)?.from;
  return (
    <button
      className="icon-btn back-btn"
      aria-label={label}
      onClick={() => (from ? navigate(-1) : navigate(fallback))}
    >
      <span aria-hidden="true">←</span>
    </button>
  );
}

export function PageHeader({ title, subtitle, back, actions }: {
  title: string; subtitle?: string; back?: ReactNode; actions?: ReactNode;
}) {
  return (
    <div className="page-header">
      {back}
      <div className="page-titles">
        <h1>{title}</h1>
        {subtitle && <p className="subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}
