import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  BackButton, CardFrame, ErrorState, IdentityPips, Loading, ManaCost, SampleTag,
} from '../../shared/components/ui';
import { CombosSection, PrintingsSection, RulingsSection } from './ProfileSections';
import {
  PLAYSTYLE_LABELS,
  type CardIdentity, type CardLayout, type CardOwnership, type PairingKind, type CommanderProfile, type PlaystyleTag, type Printing,
  type Rated,
} from '../../shared/data/contracts';
import { LevelBadge } from '../../shared/components/LevelBadge';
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
        <Section title="Commander Specs" badge={profile?.isSample ? <SampleTag /> : undefined} defaultOpen>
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

const DATE = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const fmtDate = (d: string) => DATE.format(new Date(`${d}T00:00:00Z`));

/**
 * Commander Specs under framework v0.3 (D-M7-03): floor and ceiling, removal resilience, strategies.
 * How each value was decided (rule, reviewed, suggested), confidence and explanations show only with
 * development notes on (owner, 20 Dec 2026); testers see the values and their reasons.
 */
function CommanderSpecs({ p }: { p: CommanderProfile }) {
  const dev = useDevSettings((d) => d.devNotes);
  const curated = p.tier === 'curated';
  return (
    <div className="specs">
      {dev && (
        <p className="muted small dev-note">
          {curated
            ? <>Reviewed profile · {p.reviewedAt ? fmtDate(p.reviewedAt) : 'date unknown'}{p.checkedBy === 'owner' ? ' · spot-checked' : ''} · method {p.method}</>
            : <>Automatic profile: only what a published rule can decide from the card’s text. A person hasn’t reviewed it yet.</>}
        </p>
      )}
      {p.stale && <p className="msg msg-warn" role="note">This card changed after its review, so this profile may be out of date.</p>}
      {(p.floor || p.ceiling) && (
        <dl className="floor-ceiling">
          {p.floor && <><dt>Floor</dt><dd>{p.floor}</dd></>}
          {p.ceiling && <><dt>Ceiling</dt><dd>{p.ceiling}</dd></>}
        </dl>
      )}
      <ul className="metrics">
        <LevelRow label="Removal resilience" value={p.resilience.level ? p.resilience as Rated : null} dev={dev}
          kind={p.resilience.source === 'curated' ? 'reviewed' : 'rule'}
          unknown={`The rule can’t settle this one: ${p.resilience.reason.replace(/^Needs a person: /, '')}. A reviewer will rate it.`} />
      </ul>
      <h2 className="specs-h">Strategies</h2>
      {p.goodStuff && <p><strong>Good-stuff.</strong> Doesn’t reward a specific strategy; it fits a deck of strong cards in its colors.</p>}
      {p.strategies.length === 0 && !p.goodStuff && (
        <p>
          <span className="metric-unknown">Not yet evaluated</span>
          {dev && <span className="muted small dev-note"> No strategy was found in its text by the patterns we trust, and no one has reviewed it yet.</span>}
        </p>
      )}
      {p.strategies.map((st) => (
        <div key={st.name} className="strategy">
          <p className="strategy-head">
            <strong>{st.name}</strong>
            {st.tag && PLAYSTYLE_LABELS[st.tag] !== st.name && <span className="muted small">Playstyle: {PLAYSTYLE_LABELS[st.tag]}</span>}
            {dev && st.source === 'suggested' && <span className="tag tag-estimated">Suggested</span>}
          </p>
          {st.source === 'suggested' ? (
            dev && <p className="muted small dev-note">Found in the commander’s text. Dependence and support are not yet evaluated.</p>
          ) : (
            <ul className="metrics">
              <LevelRow label="Commander dependence" value={st.dependence} kind="reviewed" dev={dev} unknown="Not yet evaluated" />
              <LevelRow label="Strategy support" value={st.support} kind="reviewed" dev={dev} unknown="Not yet evaluated" />
            </ul>
          )}
        </div>
      ))}
      {dev && (
        <p className="muted small dev-note">
          Low, Medium or High are judgments from the card’s text and the strength of its colors, not win rates or popularity.
          Dependence: how much the plan runs through the commander. Support: how deep its colors are for the plan.
        </p>
      )}
    </div>
  );
}

const KIND_LABEL = { rule: 'Rule', reviewed: 'Reviewed' } as const;

function LevelRow({ label, value, kind, unknown, dev }: { label: string; value: Rated | null; kind: 'rule' | 'reviewed'; unknown: string; dev: boolean }) {
  const [open, setOpen] = useState(false);
  const head = (
    <>
      <span className="metric-label">{label}</span>
      {value ? <LevelBadge level={value.level} /> : <span className="metric-unknown">{dev ? 'Needs review' : 'Not yet evaluated'}</span>}
      {dev && <span className={`tag ${kind === 'rule' ? 'tag-verified' : 'tag-estimated'}`}>{KIND_LABEL[kind]}</span>}
    </>
  );
  return (
    <li className="metric">
      {dev ? <button className="metric-head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{head}</button>
        : <div className="metric-head">{head}</div>}
      {(value || dev) && <p className="metric-reason">{value ? value.reason : unknown}</p>}
      {dev && open && (
        <div className="metric-detail">
          <p className="muted small">
            {value ? <>Confidence: {value.confidence}. </> : null}
            {kind === 'rule' ? 'Decided by the removal-resilience rule from the card’s text.' : 'Rated by a reviewer from the card’s text.'}
            {value?.count !== undefined && <> Catalog count: {value.count.toLocaleString('en-US')} cards in these colors.</>}
          </p>
        </div>
      )}
    </li>
  );
}
