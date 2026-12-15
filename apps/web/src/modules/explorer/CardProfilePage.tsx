import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  BackButton, CardFrame, ErrorState, IdentityPips, Loading, ManaCost, SampleTag,
} from '../../shared/components/ui';
import { CombosSection, PrintingsSection, RulingsSection } from './ProfileSections';
import {
  PLAYSTYLE_LABELS,
  type CardIdentity, type CardLayout, type CardOwnership, type PairingKind, type CommanderProfile, type Metric, type PlaystyleTag, type Printing,
} from '../../shared/data/contracts';
import { usePorts } from '../../shared/data/DataContext';
import { SourceNote } from '../../shared/data/useSource';
import { partnerLabels, partnerRule } from '../../shared/domain/partners';
import { identityLabel } from '../../shared/domain/colors';
import { newSeed } from '../../shared/domain/sampler';
import { useAsync } from '../../shared/hooks/useAsync';
import { useDevSettings } from '../../shared/state/devSettings';
import { useWorkspace } from '../../shared/state/workspace';
import { paramsToCommander } from './criteriaUrl';

interface Loaded {
  card: CardIdentity;
  printings: Printing[];
  profile: CommanderProfile | null;
  ownership: CardOwnership;
}

/** Card profile (F12, F13) with owned-any-printing and favorite at the top. */
export function CardProfilePage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const ports = usePorts();
  const pushRecent = useWorkspace((s) => s.pushRecent);
  const isChaos = params.get('chaos') === '1';

  const s = useAsync<Loaded>(async () => {
    const [{ card, printings }, ownership] = await Promise.all([ports.catalog.getCard(id), ports.player.getOwnership(id)]);
    const profile = card.commanderEligible ? await ports.commanders.getProfile(id) : null;
    return { card, printings, profile, ownership };
  }, [id]);

  useEffect(() => { if (s.status === 'success') pushRecent(id); }, [s.status, id, pushRecent]);
  useEffect(() => { window.scrollTo(0, 0); }, [id]);

  const fallback = isChaos ? '/explorer/commanders' : '/explorer';

  return (
    <div className="page profile">
      <div className="profile-top">
        <BackButton fallback={fallback} />
        {s.status === 'success' && (
          <>
            <h1 className="profile-name">{s.data.card.name}</h1>
          </>
        )}
      </div>

      {isChaos && <ChaosBar />}

      {s.status === 'loading' && <Loading label="Loading card…" />}
      {s.status === 'error' && <ErrorState error={s.error} onRetry={s.retry} />}
      {s.status === 'success' && <ProfileBody data={s.data} />}
    </div>
  );
}

function ChaosBar() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { commanders } = usePorts();
  const seedSetting = useDevSettings((s) => s.chaosSeed);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const suggest = params.get('suggest') as PlaystyleTag | null;
  const reroll = async () => {
    setBusy(true); setErr(null);
    try {
      // Reroll keeps every constraint; only the random draw changes (F10, A03).
      const seed = seedSetting !== null ? seedSetting + Math.floor(Math.random() * 1e6) : newSeed();
      const r = await commanders.randomCommander(paramsToCommander(params), seed);
      if (r.kind === 'empty') { setErr(r.reason); return; }
      const p = new URLSearchParams(params);
      p.set('pool', String(r.poolSize));
      if (p.has('suggest')) { if (r.suggestedPlaystyle) p.set('suggest', r.suggestedPlaystyle); else p.delete('suggest'); }
      navigate(`/explorer/card/${r.cardId}?${p}`, { replace: true, state: location.state });
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="chaos-bar" role="region" aria-label="Chaos selection">
      <div>
        <strong>Chaos pick</strong>
        <span className="muted small"> · 1 of {params.get('pool') ?? '?'} eligible commanders</span>
        {suggest && <p className="small">Suggested playstyle: <strong>{PLAYSTYLE_LABELS[suggest]}</strong> <SampleTag /></p>}
      </div>
      <div className="chaos-actions">
        <button className="btn btn-chaos" onClick={reroll} disabled={busy}>{busy ? 'Rolling…' : 'Reroll'}</button>
        <button className="btn btn-secondary" onClick={() => navigate('/explorer/commanders')}>Back to filters</button>
      </div>
      {err && <p className="msg msg-error" role="alert">{err}</p>}
    </div>
  );
}

/** Opens the Printings section and brings it into view: the marker's details live there. */
function showPrintings() {
  const el = document.getElementById('printings') as HTMLDetailsElement | null;
  if (!el) return;
  el.open = true;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** Collection marker (owner, 14 Dec 2026): green circle = in your collection; details under Printings. */
function CollectionMarker({ o }: { o: CardOwnership }) {
  const [cls, visible, label] =
    o.kind === 'unknown' ? ['owned-unknown', '?', 'Collection status unknown']
    : o.owned === 0 ? ['owned-none', '', 'Not in your collection']
    : ['owned-yes', o.owned > 1 ? String(o.owned) : '✓', `In your collection: ${o.owned} ${o.owned === 1 ? 'copy' : 'copies'}`];
  return (
    <button className={`rail-btn owned-marker ${cls}`} onClick={showPrintings} aria-label={`${label}. Show printings`} title={label}>
      <span aria-hidden="true">{visible}</span>
    </button>
  );
}

/** Compare toggle (owner, 14 Dec 2026; was "Shortlist"): a circle with an empty box that grows into "Comparing". Commanders only. */
function CompareButton({ cardId, name }: { cardId: string; name: string }) {
  const on = useWorkspace((s) => s.shortlist.includes(cardId));
  const toggle = useWorkspace((s) => s.toggleShortlist);
  return (
    <button className={`rail-btn compare-btn ${on ? 'on' : ''}`} aria-pressed={on}
      aria-label={on ? `Remove ${name} from compare` : `Add ${name} to compare`} onClick={() => toggle(cardId)}>
      <span aria-hidden="true" className="rail-icon">{on ? '☑' : '☐'}</span>
      {on && <span className="rail-word" aria-hidden="true">Comparing</span>}
    </button>
  );
}

function FavoriteButton({ cardId, name }: { cardId: string; name: string }) {
  const fav = useWorkspace((s) => s.favorites.includes(cardId));
  const toggle = useWorkspace((s) => s.toggleFavorite);
  return (
    <button className={`rail-btn fav ${fav ? 'on' : ''}`} aria-pressed={fav} aria-label={fav ? `Remove ${name} from favorites` : `Add ${name} to favorites`} onClick={() => toggle(cardId)}>
      <span aria-hidden="true" className="rail-icon">{fav ? '♥' : '♡'}</span>
    </button>
  );
}

const LAYOUT_LABEL: Partial<Record<CardLayout, string>> = {
  split: 'Split card', flip: 'Flip card', transform: 'Double-faced (transforms)', modal_dfc: 'Modal double-faced',
  meld: 'Meld card', adventure: 'Adventure', prepare: 'Prepare', mutate: 'Mutate', leveler: 'Level up', class: 'Class',
  case: 'Case', saga: 'Saga', prototype: 'Prototype', battle: 'Battle',
};
const DOUBLE_FACED: CardLayout[] = ['transform', 'modal_dfc', 'battle'];

const PAIRING_LABEL: Record<PairingKind, string> = {
  partner: 'Partner', partner_with: 'Partner with a named card', friends_forever: 'Friends forever',
  partner_group: 'Partner within its group', choose_background: 'Choose a Background', background: 'Background',
  doctors_companion: 'Doctor’s companion', doctor: 'Pairs with a Doctor’s companion',
};

function commanderLine(card: CardIdentity): string {
  const legal = card.legalities.commander === 'legal' ? 'Legal' : card.legalities.commander === 'banned' ? 'Banned' : 'Not legal';
  if (card.commanderEligible) {
    const why = card.commanderReason === 'legendary_vehicle' ? ' (legendary Vehicle or Spacecraft with power and toughness)'
      : card.commanderReason === 'text' ? ' (its text allows it)'
      : card.commanderReason === 'creature_off_battlefield' ? ' (it’s a creature outside the battlefield)' : '';
    return `${legal} · Can be your commander${why}`;
  }
  if (card.pairOnly) return `${legal} · Only as a second commander, next to a “Choose a Background” commander`;
  if (card.commanderBlocked === 'banned') return `${legal} · Would qualify as a commander, but it’s banned in Commander`;
  if (card.commanderBlocked === 'not_legal') return `${legal} · Would qualify as a commander, but it isn’t legal in Commander`;
  return `${legal} · Can’t be your commander`;
}

function ProfileBody({ data }: { data: Loaded }) {
  const { card, profile } = data;
  const { mode } = usePorts();
  const [faceIndex, setFaceIndex] = useState(0);
  const multi = card.faces.length > 1;
  const flippable = multi && DOUBLE_FACED.includes(card.layout);
  const pairings = card.pairings ?? [];
  const loc = useLocation();
  const here = loc.pathname + loc.search;
  const partner = partnerRule(card);
  return (
    <>
      <div className="profile-media">
        <div className="profile-image">
          <CardFrame card={card} faceIndex={faceIndex} />
          {flippable && (
            <button className="btn btn-secondary" onClick={() => setFaceIndex((f) => (f + 1) % card.faces.length)}>
              Show {faceIndex === 0 ? 'back' : 'front'} face
            </button>
          )}
        </div>
        <div className="card-rail" role="group" aria-label="Card actions">
          <FavoriteButton cardId={card.id} name={card.name} />
          {card.commanderEligible && <CompareButton cardId={card.id} name={card.name} />}
          <CollectionMarker o={data.ownership} />
        </div>
      </div>

      <Section title="Card information" defaultOpen>
        {card.faces.map((f, i) => (
          <div key={f.name} className="face-info">
            {multi && <h3>{flippable ? `${i === 0 ? 'Front' : 'Back'}: ` : ''}{f.name}</h3>}
            <p><ManaCost cost={f.manaCost} /> <span className="muted">{f.typeLine}</span></p>
            <p className="oracle">{f.oracleText}</p>
            {f.power !== undefined && <p>Power/toughness: {f.power}/{f.toughness}</p>}
            {f.loyalty !== undefined && <p>Loyalty: {f.loyalty}</p>}
            {f.defense !== undefined && <p>Defense: {f.defense}</p>}
          </div>
        ))}
        <dl className="facts">
          <dt>Mana value</dt><dd>{card.manaValue}</dd>
          <dt>Color identity</dt><dd><IdentityPips mask={card.identityMask} /> {identityLabel(card.identityMask)}</dd>
          <dt>Commander</dt><dd>{mode === 'sample' ? `${card.legalities.commander === 'legal' ? 'Legal' : 'Not legal'}${card.commanderEligible ? ' · Can be your commander' : ' · Can’t be your commander'}` : commanderLine(card)}</dd>
          <dt>Game Changer</dt><dd>{card.gameChanger === null ? 'Unknown' : card.gameChanger ? 'Yes' : 'No'} {mode === 'sample' && <SampleTag />}</dd>
          {LAYOUT_LABEL[card.layout] && <><dt>Layout</dt><dd>{LAYOUT_LABEL[card.layout]}</dd></>}
        </dl>
        {card.eligibilityNote && <p className="msg msg-info">{card.eligibilityNote}</p>}
        {card.pairingNote && <p className="msg msg-info">{card.pairingNote}</p>}
        {pairings.length > 0 && (
          <p className="msg msg-info">
            Can pair with a second commander: {pairings.map((k) => PAIRING_LABEL[k]).join(', ')}. Commander discovery looks at one commander at a time for now.
            {pairings.includes('choose_background') && (
              <> <Link className="btn btn-secondary bg-link" to={`/explorer/backgrounds/${card.id}`} state={{ from: here }}>Find a Background</Link></>
            )}
            {partner && (
              <> <Link className="btn btn-secondary bg-link" to={`/explorer/partners/${card.id}`} state={{ from: here }}>{partnerLabels(partner).button}</Link></>
            )}
          </p>
        )}
        <SourceNote sample="Card text is sample data entered by hand and not verified." />
      </Section>

      {card.commanderEligible && (
        <Section title="Commander Specs" badge={profile ? <SampleTag /> : undefined} defaultOpen>
          {profile ? <CommanderSpecs p={profile} /> : (
            <p><strong>Not yet evaluated.</strong> This commander has no profile yet, so its strengths and ratings are unknown.</p>
          )}
        </Section>
      )}

      <Section title="Combos and interactions">
        <CombosSection cardId={card.id} />
      </Section>
      <Section title="Printings and collection" id="printings">
        <PrintingsSection printings={data.printings} ownership={data.ownership} />
      </Section>
      <Section title="Rulings">
        <RulingsSection cardId={card.id} />
      </Section>
    </>
  );
}

function Section({ title, children, defaultOpen = false, badge, id }: { title: string; children: React.ReactNode; defaultOpen?: boolean; badge?: React.ReactNode; id?: string }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <details className="category" id={id} open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary><span>{title}</span>{badge}</summary>
      <div className="category-body">{children}</div>
    </details>
  );
}

function CommanderSpecs({ p }: { p: CommanderProfile }) {
  return (
    <div className="specs">
      <p className="muted small">Sample profile · rubric {p.rubricVersion} · {p.evaluatedAt}. {p.limitations}</p>
      <h3>Playstyles</h3>
      <ul className="chips">
        {p.playstyles.map((s) => (
          <li key={s.tag} className="chip on">{PLAYSTYLE_LABELS[s.tag]} <span className="muted">{'●'.repeat(s.strength)}</span></li>
        ))}
      </ul>
      <div className="two-col">
        <div><h3>Strengths</h3><ul>{p.strengths.map((x) => <li key={x}>{x}</li>)}</ul></div>
        <div><h3>Weaknesses</h3><ul>{p.weaknesses.map((x) => <li key={x}>{x}</li>)}</ul></div>
      </div>
      <h3>Ratings</h3>
      <ul className="metrics">
        {p.metrics.map((m) => <MetricRow key={m.key} m={m} />)}
      </ul>
      <p className="muted small">Ratings are estimates, not win rates. Bracket describes a typical build, not the card alone.</p>
    </div>
  );
}

function MetricRow({ m }: { m: Metric }) {
  const [open, setOpen] = useState(false);
  const kind = m.kind === 'estimated' ? 'Estimate' : m.kind === 'observed' ? 'Observed' : 'Verified';
  return (
    <li className="metric">
      <button className="metric-head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="metric-label">{m.label}</span>
        {m.value === null ? (
          <span className="metric-unknown">Unknown</span>
        ) : (
          <span className="meter" role="img" aria-label={`${m.value} out of 5`}>
            {[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= m.value! ? 'on' : ''} />)}
            <span className="meter-num">{m.value}/5</span>
          </span>
        )}
        <span className={`tag tag-${m.kind}`}>{kind}</span>
        {m.value !== null && <SampleTag />}
      </button>
      {open && (
        <div className="metric-detail">
          <p>{m.rationale}</p>
          <p className="muted small">Confidence: {m.confidence ?? 'unknown'} · Evidence: {m.evidence.length ? m.evidence.join('; ') : 'none'}</p>
        </div>
      )}
    </li>
  );
}
