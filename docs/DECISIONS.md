# Decision log

Owner-approved decisions, with date and rationale. The open decisions and their defaults are tracked in the M0 review doc. Any open decision that M1a implemented as a default is marked **(default)**.

| ID | Decision | Outcome | Approved | Notes |
| --- | --- | --- | --- | --- |
| D-01 | Spec vs initial mockups | The v0.2 spec governs header, comparison and collection display | 2026-12-13 | Spec v0.2 change control |
| D-02 | Color states | Neutral → Required → Optional → Neutral; no red state | 2026-12-13 | Optional ranking weight still provisional |
| D-03 | Playstyle selection | One primary plus an optional secondary; no multi-select | 2026-12-13 | |
| D-05 | Card images | Placeholder card frames; M1 focuses on interface use | 2026-12-13 | Real images after M2 |
| D-08 | Unavailable modules | Shown in the menu with a "Not available yet" label | 2026-12-13 | |
| D-09 | Desktop layout | As close to mobile as possible; centered column, max width 760 px | 2026-12-13 | |
| D-10 | Shortlist and comparison | Approved | 2026-12-13 | Built in M1b |
| D-11 | Global search | Omitted | 2026-12-13 | |
| D-16 | M1 scope | Split into M1a and M1b | 2026-12-13 | |
| D-17 | Physical allocation | Explicit, only in Building/Built; no double allocation; transfers deferred | 2026-12-13 | Not implemented in M1 |
| D-18 | Ownership indicators | Green available, amber allocated, with labels | 2026-12-13 | Bubbles in M1b |
| D-21 | Neutral color | Means excluded; identity must stay within required + optional | 2026-12-13 | |
| D-22 | Primary playstyle | Filters results; unprofiled commanders shown as "Not yet evaluated" | 2026-12-13 | Group display is a default to confirm |
| D-30 | All colors neutral | Means "Any colors", labeled under the selector | 2026-12-13 | |
| D-31 | Home favorites | Home shows favorite decks (sample decks starred in the tile) and recently viewed cards; favorite cards move to the Explorer screen under search | 2026-12-13 | Owner test feedback |
| D-32 | Advanced search colors | Two separate three-state filters, Card color and Color identity, using the same rules as Find Commanders (neutral = excluded, all neutral = any) | 2026-12-13 | Owner test feedback |
| D-33 | Keywords | Multi-select dropdown; chosen keywords move to an "Included" list with remove buttons; all must be present | 2026-12-13 | Has/May per keyword logged for M3 testing |
| D-34 | Toughness | Toughness range added under power | 2026-12-13 | |
| D-35 | Game Changer | Legality filter Yes/No/Any and a line on the card page; flags are sample until the official list is approved as a data source (M2) | 2026-12-13 | |
| D-04 | Favorites scope | Card-level favorites | 2026-12-13 | Superseded placement by D-31 |
| D-24 | Ownership display | Profile → Settings: "Available and in decks" (default) or "Total owned" | (default) | |
| D-06 | Chaos constraints | Required colors present, identity within allowed colors, primary applied; secondary and preferences ignored and disclosed | (default) | |
| D-07 | Reroll placement | Profile header bar, only when reached via Chaos, plus "Back to filters" | (default) | |
| D-12 | Preference controls | Segmented levels with a "Require" checkbox (hard filter); budget and hidden gems shown unavailable | (default) | Placeholder for M3 |
| D-13 | "Highlights for card types" | Colored border plus a type tag, toggled in view settings | (default) | Owner to confirm intent |
| D-14 | Home content | Real recently viewed + favorites; news shown unavailable | (default) | |
| D-15 | Contextual launches | Never overwrite a module's saved place | (default) | No contextual launches exist until M1b |
| D-19 | Profile dropdown | Guest label, Notifications (empty), Shortlist and Settings (M1b), Prototype tools, Reset | (default) | |
| D-20 | Fixture facts | Entered by hand, labeled unverified | (default) | Snapshot import needs approval |
| D-23 | Primary = Other | No playstyle filter; description saved and labeled "not used for matching yet" | (default) | |

## M2 — owner decisions (2026-12-13)

| ID | Decision |
| --- | --- |
| D-M2-01 | Free with ads now; Patreon for donations; deck builder and AI assistant monetized as added services with tokens (periodic free allowance, subscription tiers, individual purchases). Guardrails: card data never behind tokens; tokens meter our compute only. Legal review or Wizards guidance before tokens go on sale. |
| D-M2-02 | Scryfall primary, MTGJSON secondary and fallback |
| D-M2-03 | Build first-party deck analytics (opt-in user decks; MTGJSON precon lists as seed) instead of EDHREC |
| D-M2-04 | Build first-party combo candidates from analytics, verified before display, instead of Commander Spellbook |
| D-M2-05 | Network access allowed and confirmed |

## M2 — still pending (proposed 2026-12-13)

| ID | Decision | Recommendation |
| --- | --- | --- |
| D-M2-01 | Commercial model given the Wizards Fan Content Policy and Scryfall no-paywall terms | Stay free (ads/sponsorship/donations allowed) until Wizards permission and legal review |
| D-M2-02 | Catalog sources | Scryfall bulk primary, MTGJSON secondary, both behind adapters |
| D-M2-03 | Popularity source | Request EDHREC permission; defer global hidden gems; plan first-party opt-in data |
| D-M2-04 | Combo data | Confirm Commander Spellbook data-use terms in writing before launch |
| D-M2-05 | Network access for measurements | Allow api.scryfall.com, data.scryfall.io, mtgjson.com in the workspace |
| D-M2-06 | Raw snapshot retention | Last 14 daily + 1 per month |
| D-M2-07 | Disappearance hold limit | Start at 2%; tune from measured change rates |
| P1–P7 | Changes to Architecture, Roadmap and Vision | **Approved 2026-12-13** — see docs/specs/M2-approved-amendments.md |

## M2 — additional decisions (2026-12-13)

| ID | Decision |
| --- | --- |
| P1–P7 | Approved; recorded in docs/specs/M2-approved-amendments.md |
| D-M2-08 | Card images are linked via Scryfall URLs resolved by our API; ask Scryfall before re-hosting |
| D-M2-09 | Moxfield/Archidekt: user-initiated import (paste or export file) only; bulk data only via written partnership |

## M4a — roadmap change (owner, 2026-12-13)

| ID | Decision |
| --- | --- |
| R-M4a | New sequence M2 → M4a → owner review → M3 → M4b. Usability testing uses the real catalog. See docs/specs/M4a-roadmap-adjustment.md |

## M4a — built, awaiting owner approval (2026-12-13)

Each row is already implemented so it can be reviewed. "Alternative" is what changes if you decline.

| ID | Decision (as built) | Why | Alternative |
| --- | --- | --- | --- |
| D-M4a-01 | **Static catalog snapshot, searched in the browser.** The import job writes a versioned, checksummed snapshot (4.3 MB compressed for the card list, plus 64 printing files loaded on demand). The app searches it locally behind the existing data ports. The API and PostgreSQL move to M4b. | M3 sessions run from a shared preview link with no server to host or keep running. Search measured 11–40 ms after the first query on desktop. Swapping in an API later changes only the adapter. | Build the API and database now (+10–15 h, and the hosting has to stay up during M3). |
| D-M4a-02 | **Catalog scope:** every card with a deck-legal layout and at least one paper printing (34,317 cards). Excluded: art cards, tokens, emblems, planes, schemes and vanguards (4,283), plus digital-only cards with no paper printing (812). Printings are paper-only, with oversized cards excluded (103,730). | Commander is a paper format, and digital-only cards would clutter search. | Include digital-only cards with a label. |
| D-M4a-03 | **Commander rules:** legendary creature (front face decides), legendary Vehicle or Spacecraft with printed power/toughness (2025 rules change), "can be your commander" text, and creature-outside-the-battlefield (Grist). Backgrounds are second-commander only and stay out of single-commander discovery. Banned and not-legal cards are kept, marked "would qualify but…". Meld results are never commanders. Pairings are detected and explained, but discovery still looks at one commander at a time. Result: 3,733 commanders plus 29 Backgrounds, matching Scryfall's own `is:commander` list exactly (checked on 13 Dec). | Our own rules on canonical fields, with no provider logic in the app. | List Backgrounds in discovery with a "needs a partner" label. |
| D-M4a-04 | **Internal IDs** are minted deterministically from the first source's identifier (`c…`/`p…`, 17 characters). After that, the stored external-ID map is the authority. | Rebuilding from the same documented files reproduces the same IDs, and switching providers later doesn't change our IDs. | Random IDs that exist only in the database (not reproducible without it). |
| D-M4a-05 | **Card images on by default**, linked from Scryfall's image servers (D-M2-08) and shown whole and unaltered. A labeled placeholder appears if an image can't load. There's a switch in Prototype tools. | Players recognize cards by their art, which matters for M3. | Keep the approved placeholders (D-05) through M3. |
| D-M4a-06 | **The real catalog is the default data mode.** M1 sample data stays available in Prototype tools (or `?data=sample`) for comparison and the M1 tests. In real-catalog mode, the collection is "unknown", rulings and combos show "Not available yet", and the Rules reader stays sample. | Requirement 10: no invented data. | Hide the sample mode entirely. |
| D-M4a-07 | **Playstyle and preferences with no profiles:** they behave as approved (D-22). With a primary playstyle chosen, every color match appears under "Not yet evaluated", and the commander form explains why. A required preference hides everything and suggests a fix. | Unknown ≠ zero, and no invented ratings. | For M3: test the playstyle step on sample data as a separate task, or hide playstyle until profiles exist. **Recommended:** keep it as is and add one sample-data task. |
| D-M4a-08 | **Results load in pages:** 60 at first, then 120 more on scroll or with a "Show N more" button. The number shown is kept when you return from a card. | 34,000 rendered results freeze a phone. | Virtualized scrolling (more complex; harder for screen readers). |
| D-M4a-09 | ~~The keyword list has 916 entries~~. **Superseded by D-M4a-11.** | | |
| D-M4a-10 | **On phones under 600 px, the card name sits on its own line** below the back, owned, shortlist and favorite buttons. | Real names like "Esika, God of the Tree // The Prismatic Bridge" broke into one word per line. | Shrink the type instead. |

## M4a — permissions still unresolved

| Item | Status |
| --- | --- |
| Scryfall: shipping a derived catalog snapshot to browsers as static files (instead of serving it through our API) | **Owner, 13 Dec:** no contact with Scryfall before proof of concept. Their terms are self-service (no permission step), and we comply: free, no paywall, value added, images shown whole. The one gray area is their rule against simply republishing data; a public catalog file could be read that way. To remove it, the shipped catalog could come from MTGJSON (MIT licence allows redistribution) — proposed as D-M4a-12. |
| Scryfall images on the preview host | Linking is allowed by D-M2-08. Not visually verified here because this workspace's network blocks cards.scryfall.io; the tests check the links and the fallback. |
| Rulings (Wizards rulings via Scryfall) | Not imported. A field-policy entry needs to be decided (display yes, export?). |
| Comprehensive Rules text | Still sample. Wizards publishes the rules; check its terms before importing. |
| Card text and names | Shown under the Wizards Fan Content Policy (free app), with attribution in the app. |
| MTGJSON | MIT licence; used only to cross-check. No MTGJSON field reaches the app. |

## M4a — owner decisions (13 Dec 2026, later)

| ID | Decision |
| --- | --- |
| D-M4a-11 | **The Advanced search keyword picker offers only combat and protection keywords:** Deathtouch, Defender, Double strike, First strike, Flying, Haste, Hexproof, Indestructible, Lifelink, Menace, Protection, Reach, Shroud, Trample, Vigilance, Ward. Provider lists mix in ability words, triggered mechanics and even card names. A second category (e.g. Affinity, Alliance, Buyback) only if M3 testing asks for it. The list lives in `apps/web/src/shared/domain/keywords.ts`. |
| D-M4a-13 | **No outreach to Scryfall before proof of concept.** |

## M4a — proposed

| ID | Proposal | Status |
| --- | --- | --- |
| D-M4a-12 | Ship the catalog from MTGJSON (MIT) instead of Scryfall. Scryfall stays as a build-time cross-check (never shipped) and as the source of linked card images. This reverses the "Scryfall primary" part of D-M2-02 for the shipped data. | **Deferred by owner, 13 Dec 2026.** Stay on Scryfall. Switch if Scryfall restricts access or raises a concern, or before a wide public launch if the risk looks real. The adapters already support it (estimate 3–5 h). |

## Owner decisions (14 Dec 2026)

| ID | Decision |
| --- | --- |
| D-M4a-14 | **"Shortlist" is renamed "Compare"** throughout: the card-page button, the Profile menu ("Compare (3)"), its sheet, empty states and export file names. Reason: players weren't expected to recognize what a shortlist is for. |
| D-M4a-15 | **The card page's actions sit in a column to the right of the card image** (owner sketch): heart (favorite), then a compare circle with an empty box that grows into "☑ Comparing" when picked, then the collection marker. The card name gets the full header width. On phones under 480 px, "Comparing" shows under the box inside a taller button, because there's no room beside the card. |
| D-M4a-16 | **Compare stays commanders-only.** Comparing other card types needs its own design and testing; revisit later. |
| D-M4a-17 | **The collection marker becomes a circle under the compare button**, keeping its meaning: green = in your collection (with the copy count when more than one), grey = not owned, dashed "?" = unknown. Tapping it opens Printings and collection, where the details are. |

## M2 — change-rate measurement (14 Dec 2026)

Scryfall Oracle Cards, 13 Dec vs 14 Dec 2026 (both published 22:02 UTC), game cards only. Data: `services/ingest-spike/measurements/change-rate-2026-12-14.json`.

| Measure | Value |
| --- | --- |
| Cards | 35,129 → 35,131 |
| Added | 2 (0.006%) |
| Removed | 0 |
| Changed | 27 (0.08%): 14 Game Changer flags (list grew from 53 to 59), 13 rules-text updates, 2 Commander legality changes, 1 type line |

| ID | Recommendation | Status |
| --- | --- | --- |
| D-M2-07 | **Hold limit: 0.5% of cards disappearing** (about 175 cards), down from the provisional 2%. A normal day removes none, so 0.5% still allows a real cleanup while catching a truncated or broken file sooner. Re-check after a week of daily measurements (automated in M4b). Changes to Game Changer flags or Commander legality are reported in the build summary, not held, because official list updates are expected. | **Approved 15 Dec 2026 and built.** Builds now also report Game Changer and legality changes. |

## Owner decisions (14 Dec 2026, evening) — planned for M4b, not built

| ID | Decision |
| --- | --- |
| D-M4a-18 | **Move the compare entry out of the Profile menu** into a floating button in the bottom-right corner, shown only when commanders are picked, with their count. The compare screen gains **Clear all**, and takes over choosing which ones to show and exporting. Details in docs/specs/M4a-roadmap-adjustment.md. |

## Owner notes from testing (14 Dec 2026)

| ID | Decision |
| --- | --- |
| D-M4a-19 | **Keywords come before rules text in Advanced search → Abilities.** Testers typed keywords like "lifelink" into the rules-text box. Keywords also come first on a creature's text box. Built 14 Dec. |
| D-M4a-20 | **Design-stage note:** the colors in the color selector may not stand out enough. No change now (placeholder visuals). Revisit contrast and the required/optional states when the visual design is done. |

## Owner review of D-M4a-01 to 10 (15 Dec 2026)

| ID | Owner decision |
| --- | --- |
| D-M4a-01 | **Approved.** Static catalog searched in the browser for now; API and database in M4b. |
| D-M4a-02 | **Approved.** Paper cards only. Owner note: digital-only cards can be revisited later; Wizards has said it will stop making new ones. |
| D-M4a-03 | **Approved with an addition.** Backgrounds stay out of commander discovery: they aren't commanders themselves but enhancements for a "Choose a Background" commander. **New requirement (planned, not built):** when a commander has "Choose a Background", let the player search Backgrounds for it, within the pair's combined color identity. |
| D-M4a-04 | **Approved.** |
| D-M4a-05 | **Approved.** |
| D-M4a-06 | **Approved.** |
| D-M4a-07 | **Approved as built (option A), 15 Dec 2026.** Playstyle and preferences stay visible on the real catalog, with real commanders shown as "Not yet evaluated". The controls stay in the product so development keeps them in mind; testers are told they aren't finished. **Open item:** decide how playstyles will be evaluated for commanders (options so far: our own rules on card text, first-party deck analytics, or both). Not hidden (option B) and not text-tagged yet (option C). |
| D-M4a-08 | **Approved.** |
| D-M4a-09 | Superseded by D-M4a-11. |
| D-M4a-10 | **Approved**, since superseded in practice by D-M4a-15: with the buttons moved beside the image, the name fits beside the back arrow. |

## M3 closed (15 Dec 2026)

Owner accepted the revised flows (14 Dec); every issue is logged (I-01 to I-04 in the M3 results sheet). Report: docs/milestones/M3-report.md.

## M4b plan decisions (owner, 15 Dec 2026)

| ID | Decision |
| --- | --- |
| D-M4b-01 | **The API and database move to phase 2**, built when a feature needs a server (accounts, sync between devices, cloud deck saving, the AI assistant, or the catalog getting too heavy for phones). Amends P4, P5 and the M4b part of D-M4a-01. |
| D-M4b-02 | **Until accounts exist, the collection lives in the player's browser**, with an "Export collection" backup file. Nothing leaves the device. |
| D-M4b-03 | **Rulings:** shown (with date and "Rulings via Scryfall"); not exported; never in paid features. |
| D-M4b-04 | **Comprehensive Rules:** check Wizards' terms first; if copying isn't clearly allowed, show our rule index and link each rule to the official document. |
| D-M4b-05 | **Daily catalog refresh at 5:30 PM Chicago (23:30 UTC)**, after Scryfall's daily update. |
| D-M4b-06 | **Collection import:** Moxfield, Archidekt and plain CSV together. |

Plan: "MTG Companion — M4b plan" (Claude Docs). Phase 1 started 15 Dec 2026.

## M4b phase 1 progress

| Item | Status |
| --- | --- |
| 1 Floating compare button + Clear all (D-M4a-18) | **Built 15 Dec 2026.** The Profile menu entry and its sheet are gone. The compare screen holds the picks (show up to 3, remove, Clear all with undo) and export. The shown picks are kept in the address, so a comparison can be shared or bookmarked. |
| 2 Background search (D-M4a-03) | **Built 15 Dec 2026.** A "Choose a Background" commander's page has a Find a Background button. It lists all Backgrounds, grouped by the colors each adds ("adds no colors" first), with the deck's combined colors shown on each. Backgrounds still never appear in commander discovery. |
| 2b Partner search (owner, 15 Dec 2026) | **Built 15 Dec 2026.** Every partner-style commander's page gets a button for its kind: Find a partner (Partner), Find <named card> (Partner with), Find a friend (Friends forever), Find a <group> partner (e.g. Survivors, Character select), Find a Doctor / Find a companion. Same layout as Find a Background: grouped by colors added, with the deck's combined colors. Rules in `apps/web/src/shared/domain/partners.ts`. |
| 3 Official rulings (D-M4b-03) | **Built 15 Dec 2026.** 80,941 rulings from Scryfall's rulings file, grouped per card in 64 files and loaded when a card is opened. Shown oldest first with their dates; Scryfall's own notes are marked. Not exported, never in paid features. |
| 5 Comprehensive Rules (D-M4b-04) | **Built 15 Dec 2026: link, don't copy.** Wizards' Fan Content Policy says fan content "does not include the verbatim copying and reposting of Wizards' IP" (checked 15 Dec 2026). The Rules page and rule popups link to Wizards' official rules page (magic.wizards.com/en/rules); our few paraphrased notes stay, labeled as ours. |
| 4 Set and finish filters | **Built 15 Dec 2026.** Advanced search → Printing has Set (707 sets, newest first) and Finish (nonfoil, foil, etched). A card matches if any of its paper printings does. Adds 0.3 MB to the compressed card list. |
| 6 Collection on the real catalog (D-M4b-02, D-M4b-06) | **Built 15 Dec 2026.** Collection page (Preview): import a Moxfield or Archidekt CSV export, a plain CSV, or a pasted list. Before saving it shows matches by quality (exact printing / right set / name only), finish adjustments, and every row it couldn't read or match. Save, add or replace; download a backup file and restore it; clear with confirmation. Stored in this browser only (`mtgc.collection.v1`). Ownership is unknown until the first import; afterwards the green marker, Printings and the owned/not-owned filters use it. |
| 7 Daily catalog refresh | **Built 15 Dec 2026.** The Test site workflow also runs daily at 23:30 UTC (5:30 PM Chicago in winter, 6:30 PM in summer). With no database on GitHub's runners, each run downloads the live site's card list and compares against it (`build --previous`); image cache tokens and storage slots don't count as changes. More than 0.5% of cards disappearing stops the run and the live site keeps yesterday's catalog; a hand run with “Accept the hold” publishes anyway. The run page summary lists added/changed/removed counts plus Game Changer and legality updates. GitHub turns off schedules after 60 days without commits. |
| 8 Owner re-test | **15 Dec 2026: approved to continue.** Collection page layout and flow to be redesigned later (deferred, see report). |

Phase 1 closed 15 Dec 2026. Report: docs/milestones/M4b-phase1-report.md. Paused for owner review.

## M5 gap review and M6 Commander Intelligence plan (proposed 15 Dec 2026)

Owner assignment 15 Dec 2026: brief M5 gap review, then initialize M6 (Commander Intelligence design). Document: "MTG Companion — M5 gap review and M6 Commander Intelligence plan" (Claude Docs, https://claude.ai/artifact/PM7K7yyL5FmDpd3Z1jxkN3). It holds the M5 gap analysis, M6 design plan, Commander Intelligence Framework v0.1, the updated roadmap proposal and decisions **D-M6-01 to D-M6-14**, all awaiting owner approval. Nothing is implemented. Paused at the review gate.

## M6 Commander Intelligence research and methodology validation (16 Dec 2026)

Owner assignment 16 Dec 2026: critically assess the five-commander exercise (Tatyova, Krenko, Zada, Brago, Phelddagrif) and propose a practical methodology. Document: "MTG Companion — M6 Commander Intelligence research and methodology validation" (Claude Docs, https://claude.ai/artifact/98ZZHvG9bXgAMqwr51iWFi). It holds the five-commander report, comparative findings, a methodology gap analysis, Commander Evaluation Framework v0.2, recommendations on D-M6-01 to 14 and new proposals **D-M6-15 to D-M6-19**, and the recommended next step (two-person repeatability trial). Nothing is approved or implemented. Paused for owner review.

### Owner decisions from the first repeatability trial (17 Dec 2026)

- **D-M6-20 (approved 17 Dec 2026): a commander's generic effect is not "directly enabled" strategy support.** Grand Arbiter Augustin IV is classified as an Azorius discount (generic) commander that is itself a stax piece; stax is a strategy players build *because of* that, i.e. "meaningfully improved", not "directly enabled". Strategy levels become: Directly enabled (text rewards that strategy's cards specifically) / Meaningfully improved / Generic value (helps any deck in its colors) / Compatible only.
- **D-M6-21 (approved 17 Dec 2026): we evaluate commanders, not decks.** Floor and ceiling describe the commander's own impact. Deck-level judgement is replaced by a per-strategy **strategy support** rating (how well its colors support that strategy overall) next to **commander dependence** for that strategy. Published decklists become optional evidence, not the basis of a rating.
- **D-M6-22 (approved 17 Dec 2026): removal resilience measures how much outside interaction affects the commander.** Low: no protection (no protective keywords, no toughness that survives common interaction). Medium: at least one type of protection, or something that prevents easy interaction. High: multiple types of protection, or an ability like eminence that keeps working. Eminence is treated as rare, not as the reference point for High.
- **D-M6-23 (approved 17 Dec 2026): drop "strategy level"; keep commander dependence.** The two overlapped. A separate "strategy assistance" metric may be added later if evidence shows it's needed. Strategy support (how well the colors support the strategy) stays.
- **D-M6-24 (approved 17 Dec 2026): Commander Evaluation Framework v0.3 adopted** as written (https://claude.ai/artifact/5H9XQfvMBMdXG6sWyoeMAF), including the proposed toughness threshold of 5 for removal resilience. Rated fields: removal resilience (per commander, by rule), commander dependence and strategy support (per strategy). Floor/ceiling are commander-level sentences; confidence is assigned by rule. To be re-evaluated as more evidence accumulates (benchmark, catalog counts, first-party data). Implementation (M7) still requires separate approval.

## M6 phase 6.1 data audit (17 Dec 2026)

Report: "M6 data audit (phase 6.1)" (Claude Docs, https://claude.ai/artifact/SGuT78p6UL2mqRrigxrqFc); scripts in research/m6-audit. Held-out recall 55/72 (76%). Reliable: typal and legends by type line, lands, aristocrats. Usable after fixes: tokens, blink. Weak: Zada-style targeted spells. Unreliable: stax, group hug. Recommendation (not yet approved): strategy support stays a human rating, with catalog counts shown only as evidence for strategies with reliable patterns; the supported-strategies list can be suggested from rules text and confirmed by a person.
- **D-M6-25 (approved 17 Dec 2026): strategy support stays a human rating for now.** Catalog counts may be shown beside it as evidence, only for strategies with reliable patterns; a commander's supported-strategies list may be suggested from its rules text and confirmed by a person. Viability of count-based support is to be re-assessed once a deck database exists.

## M6 benchmark under framework v0.3 (17 Dec 2026)

Report: "M6 benchmark: 35 commanders under framework v0.3" (Claude Docs, https://claude.ai/artifact/TkFSMqzQ7rQL88jB1Xn2sA); data and ratings in research/m6-benchmark. 35 commanders (original 30-entry list + Zada and Jodah + three random 2026 commanders). Removal resilience spread 21/10/4 (Low/Medium/High) and commander dependence 16/13/5; strategy support bunched at High (23 of 34) and partly overlaps dependence. Awaiting owner decisions on: tightening strategy-support anchors; narrowing dependence to the commander's own text; a "no specific strategy" label; four removal-resilience edge cases (self-buffed toughness, commander ninjutsu, mana-costed protection, planeswalker commanders). Owner spot-check of six commanders pending.

### Owner decisions on the benchmark findings (17 Dec 2026)

- **D-M6-26 (approved): strategy support anchors tightened.** High now means among the deepest strategies in Commander; solid but not top-tier support is Medium.
- **D-M6-27 (approved): commander dependence narrowed** to how much of the strategy's plan runs through the commander's own text; card-pool depth belongs to strategy support.
- **D-M6-28 (approved for now): commanders whose text rewards no strategy get a "Good-stuff / no specific strategy" label.** Detail to grow with development and user feedback.
- **D-M6-29 (approved): removal-resilience edge cases.** (a) Toughness the commander gives itself counts. (b) Commander ninjutsu counts as a protection type (avoids commander tax and counterspells). (c) Protection that costs extra mana counts in proportion to its requirement; an expensive one (e.g. 7 mana) adds little and does not raise a level on its own. (d) Planeswalker commanders start Low (they're attacked in four-player games) and rise only for self-protection such as token creation or built-in removal usable early.
- Owner guidance: these features don't need to be perfect now; they will change with development and user feedback.
- **Owner spot-check of the M6 benchmark (17 Dec 2026): all six edge cases agreed** (Kozilek, Yuriko, Light-Paws, Isshin, Captain Marvel, McCoy); no comments or changes.

## M7 plan — owner decisions (17 Dec 2026)

Plan doc: https://claude.ai/artifact/QQB9UN7czGMHnVG1U34FB8 — all six approved by the owner as recommended.

- **D-M7-01 (approved):** profiles reach the app through a static pipeline: a versioned profiles file in the repo, merged at catalog build, read like the catalog. No backend.
- **D-M7-02 (approved):** two-tier coverage. Tier 0 for every commander: facts, removal resilience by rule ("computed"), suggested strategies or "Good-stuff" ("suggested"). Tier 1 curated batches add dependence, support, floor and ceiling.
- **D-M7-03 (approved):** v0.3 fields replace the sample 1–5 ratings on the profile, search and compare screens, within the approved layouts. Playstyle selector keeps the 13 tags.
- **D-M7-04 (approved):** consistency, complexity and explosive preferences stay visible, marked "not available yet".
- **D-M7-05 (approved):** after the first 35, the owner picks each ~50-commander batch (preconstructed decks, recent sets, player requests). Never popularity.
- **D-M7-06 (approved):** start M7 phases 7.1–7.6, then a review gate before further batches.

Still open: Krenko and Zada re-runs (around 23 Dec).

## M7 phases 7.1–7.2 (17 Dec 2026)

- **7.1 done:** curated profiles file (`services/catalog/profiles/curated.json`, empty until 7.5), validation (build stops on errors), staleness by card-text fingerprint, `profiles.json.gz` in the catalog, run-summary lines.
- **7.2 done:** Tier 0 for every commander (`mtgc_catalog/tier0.py`).
  - Removal resilience by the D-M6-22/29 rule. Matches 31 of 32 benchmark ratings it settles (miss: McCoy's self-given toughness from an ETB counter on each creature, now sent to a person); 3 of 35 go to "needs a person". Two fresh random samples of 30 (seeds 20261218, 20261219): 58 of 60 consistent with the rule. Full catalog (13 Dec): 416 of 3,762 commanders need a person (self-buffs, X/* toughness, costly protection, planeswalkers with tokens or removal).
  - Assumptions to confirm: activated protection costing **4+ mana** doesn't count on its own (D-M6-29c); two protective keywords are **one** protection type (as written in v0.3).
  - Suggested strategies only from audited patterns (typal, legends, creature tokens, aristocrats, lands, blink). Fresh samples: about 24 of 25 suggestions right. 1,088 of 3,762 commanders get a suggestion; the rest show none.
  - **Held for owner decision (deviation from D-M7-02 as written):** the "Good-stuff" label is *not* suggested automatically when no pattern matches. In the benchmark, only 2 of the 17 commanders with no match are Good-stuff; the rest reward strategies the audited patterns don't detect (spellslinger, counters, voltron…). Proposed: Good-stuff only from curation.

### Owner decisions on 7.2 (18 Dec 2026)

- **D-M7-07 (approved):** "Good-stuff / no specific strategy" comes from curation only. A commander matching no audited pattern shows no suggested strategies ("not yet evaluated"). Amends D-M7-02.
- **D-M7-08 (approved):** activated protection costing 4 or more mana doesn't count as a protection type on its own; such commanders go to a person.
- **D-M7-09 (approved):** each different protective keyword (hexproof, shroud, ward, indestructible, protection) counts as its own protection type, so two reach High. Amends v0.3 resilience rule.

## M7 phases 7.3–7.5 (18 Dec 2026)

- **7.3 profile screen:** "Commander Specs" now shows framework v0.3 (D-M7-03): reviewed/automatic label, "may be out of date" note, floor and ceiling, removal resilience (level, reason; confidence and source one tap away), and each strategy with dependence and support. Suggested strategies say so and carry no levels; resilience the rule can't settle says "Needs review". The old 1–5 sample metrics and their generated placeholder values are gone.
- **7.4 search and compare:** a playstyle matches a strategy tagged with it (reviewed ranks above suggested). A reviewed profile without the tag is left out; an automatic one goes to "Not yet evaluated". Preferences: removal resilience (at least the level) and commander dependence for the primary playstyle (exactly the level). Consistency, explosive and complexity are shown as "Not available yet" and ignored with a notice if set by an old link (D-M7-04). Compare rows: strategies, removal resilience, dependence, support, floor, ceiling. CSV/JSON export follows.
- **7.5 first curated batch:** the 35 benchmark ratings converted by `services/catalog/profiles/convert_benchmark.py` into 36 curated profiles (Thrasios and Tymna each carry the pair's rating; Wilson carries the Background pairing's). Confidence by rule: resilience High; dependence Medium; support High where a catalog count backs it, else Medium. The six owner-spot-checked commanders are marked checked. The sample fixtures use the same ratings.
- **For owner review with this batch:** the playstyle tag given to each strategy (e.g. Goblins/Elves/Vampires → Tokens, Ninjas/Warriors/Attack triggers → Combat, Graveyard self-mill → Reanimator, Targeted spells → Spellslinger; Lands, Blink, Stax, Legends and others have no tag).

## D-M7-10 — Pause commander rating work (owner, 20 Dec 2026)

Commander ratings stay as they are until a deck database exists: a commander's real performance depends more on the deck than on the commander. No further curated batches (D-M7-05 on hold), and the Krenko/Zada stage re-runs are dropped for now. Tier 0 (rule-based) profiles keep updating with the daily build. The strategy-to-playstyle mapping from the benchmark batch stays as shipped, not separately reviewed. Revisit later in development (deep dive), with the deck database (see D-M6-25).

## Owner re-test notes and changes (20 Dec 2026)

Re-test checklist all passed. Owner changes, approved by the owner and applied:
- **D-M7-11 Development notes:** explanation text and how each value was decided (Rule / Reviewed / Suggested, confidence, reviewed/automatic line, the "Needs review" wording) show only when "Show development notes" is on in Prototype tools. Off by default for testers, who see the values and their reasons, and "Not yet evaluated" where a value is unknown.
- **D-M7-12 Specs are sort options, not preferences:** the "More preferences" block and its Require box are removed from Find Commanders. The results' Sort by now offers Removal resilience (High first) and Commander dependence (Low first; the primary playstyle's strategy, else the commander's lowest), with unknown values last. Consistency, Explosive potential and Piloting complexity are listed as "(not available yet)". The text list shows the sorted spec as a bar. Supersedes the preference UI of D-M7-03/04; old links with preferences still work.
- **D-M7-13 Compare bars:** compare shows the same Low/Medium/High bars as the card profile.

## M6 overview recorded (20 Dec 2026)

Record of everything accomplished and discussed in M6: https://claude.ai/artifact/FDxq6VAtN7kf2bDbZkCxkT

**Note for later (owner, 20 Dec 2026): rebuild the preferences filter** once commander profiles are more established. The "More preferences" block and Require box were removed (D-M7-12); specs are sort options for now. Revisit with a fuller rating set (after the deck database, D-M7-10), including methods for consistency, explosive potential and piloting complexity.

## M7 closed (20 Dec 2026)

Owner re-test passed; M7 closed. Overview: https://claude.ai/artifact/WscbgBSM15U1zabiU6x4F7 · report: docs/milestones/M7-report.md. (The 20 Dec "M6 overview" covers M6 research and links to M7.) Next: M8 release hardening, plan for approval.
