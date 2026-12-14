# M4a: catalog and search foundation (review gate)

**Date:** 13 December 2026
**Status:** built and tested. Paused for owner review before M3.
**Sequence change:** docs/specs/M4a-roadmap-adjustment.md
**Decisions to approve:** D-M4a-01 to D-M4a-10 in docs/DECISIONS.md

## What changed for a user

- **Real catalog by default.** Explorer now searches the real catalog: 34,317 cards and 103,730 paper printings, from Scryfall as of 13 Dec 2026. A banner names the source and the date.
- **Every eligible commander.** Commander discovery includes all 3,733 cards that can lead a deck alone. The approved three-state colors, Chaos and relaxations work unchanged.
- **Card pages.** Each card page shows:
  - how the card can or can't be a commander, and why ("legendary Vehicle with power and toughness", "only as a second commander", "would qualify but it's banned");
  - its pairing type (Partner, Background, Doctor's companion…) and layout;
  - real Game Changer status;
  - a "Card data: Scryfall · as of…" line with attribution;
  - paper printings, newest first.
- **Unknown stays unknown.** Commander Specs say "Not yet evaluated". Combos and rulings say "Not available yet". Compare shows "Unknown". Ownership is unknown, never zero.
- **Card images** come from Scryfall's image servers, with a labeled placeholder if one can't load.
- **Large result lists** show 60, then 120 more as you scroll, and remember how far you got when you come back from a card.
- **Prototype tools → Data** switches back to the M1 sample data.

## Acceptance criteria

| Criterion | Result |
| --- | --- |
| Explorer searches the complete imported catalog | Met. 34,317 cards are loaded and searched. |
| Filters behave correctly against real cards | Met. Unit and end-to-end tests run on real records. |
| Commander discovery includes eligible commanders, not curated examples | Met. 3,733 commanders, exactly matching Scryfall's `is:commander` list minus the 29 Backgrounds (second commander only). |
| Search and card-detail navigation stay responsive | Met on desktop. Load takes 0.51 s, the first search 158 ms and later searches 11–40 ms. Phones will be slower; real-device timing is part of M3. |
| Missing intelligence data is distinct from zero or low | Met. "Not yet evaluated" and "Unknown" replace scores, and required preferences say why they hide results. |
| Tests cover unusual layouts and commander eligibility | Met. 48 hand-written cases run in both Python and TypeScript. |
| Ingestion reproducible from documented files | Met. Checksummed lock file; byte-identical rebuilds with identical IDs. |

## Test results (13 Dec 2026)

- **Catalog build:** 59 Python tests pass.
- **Web:** 124 unit tests and 78 end-to-end runs pass (39 tests on desktop and phone sizes). These include the 26 M1 tests, unchanged and pinned to sample data, and 13 new catalog tests.
- **M2 spike:** 8 tests, still passing.
- Lint and type checks are clean.
- The requirement-by-requirement map is in docs/TRACEABILITY.md.

**CI** builds the small catalog from the committed fixtures, because the full build needs provider files. The paging test skips there, and the full-catalog checks skip.

## Full build measurements

| Measure | Value |
| --- | --- |
| Input records | 39,412 Oracle, 120,287 Default Cards |
| Kept / excluded | 34,317 kept. Excluded: 4,283 non-game layouts and 812 digital-only cards. |
| Commanders | 3,733 (+29 pair-only Backgrounds). Of these, 87 transform, 32 modal double-faced, 59 legendary Vehicles/Spacecraft, 32 by text, 1 Grist. |
| Pairings detected | 70 Partner, 56 Partner with, 32 Choose a Background, 32 Background, 27 Doctor's companion, 17 Doctor, 14 group partners, 7 Friends forever |
| MTGJSON cross-check | 34,302 matched, 0 conflicts. 15 cards are only in Scryfall; 1,283 MTGJSON entries are not in our catalog (mostly digital and Un-cards). |
| Build time / memory | 22 s / 440 MB peak (Python, streamed) |
| Snapshot size | Card list 4.3 MB compressed (15.8 MB raw). 64 printing files, about 150 KB each, loaded only when a card is opened. |
| Browser (Node, this machine) | Load and index 0.51 s. First search 158 ms (then pre-warmed in idle time). Searches 11–40 ms; autocomplete 46 ms; all commanders 4 ms. |

## Reproducing this build

| File | Scryfall `updated_at` | SHA-256 |
| --- | --- | --- |
| oracle_cards.jsonl.gz | 2026-12-13T22:02:00Z | 5ebf9375056ec42ff98d3da698bfc44e2746a9282c8b8c958c61d66d6a2aff34 |
| default_cards.jsonl.gz | 2026-12-13T22:07:21Z | 7cca5c712cd315db3c80e13a0db089037ac3e7f83648e633d4e68e4378717017 |
| AtomicCards.json.gz (MTGJSON) | — | 88b6b2a75fd9ff5eb5562a66fd66b5e8c79bf545797fa437f1c5d398b038bf0b |

Build ID: `cat-20261213-1c065f69`. The commands are in services/catalog/README.md.

The provider files are not committed. Scryfall replaces its bulk files daily, so an exact rebuild needs these copies; any later day's files rebuild the same way.

## Shared preview

The preview artifact was built with `--plain`, because the artifact host doesn't serve `.gz` files. That means 31 MB of uncompressed JSON. The host may compress it in transit; if it doesn't, the first load downloads 15.8 MB. Any normal static host (M4b) gets the 4.3 MB compressed files.

## Known issues and limits

1. **Card images could not be checked by eye here.** This workspace blocks cards.scryfall.io, so the screenshots show the placeholder fallback. Tests confirm the image links and the fallback. Please look at the preview on your own device.
2. **Phone performance is unmeasured.** The first load downloads 4.3 MB and parses it on the device. Expect roughly 1–3 s on a mid-range phone. M3 should time this on testers' devices.
3. **Playstyle and preferences can't narrow real results yet** (D-M4a-07). Testers will see everything under "Not yet evaluated" when they pick a playstyle.
4. **The keyword dropdown is long** (916 entries; D-M4a-09).
5. **Collection, Rules reader and favorite decks** remain sample data, separate from the real catalog.
6. **Favorites and shortlist entries saved in sample mode** don't carry over to the real catalog (different IDs). They simply don't appear.
7. **The 2% hold limit is still provisional.** Tomorrow's scheduled change-rate measurement will tune it.

## Owner review checklist (before M3)

- Approve or change D-M4a-01 to D-M4a-10 (docs/DECISIONS.md).
- Decide how M3 treats playstyle (D-M4a-07). Recommended: keep it as is and add one sample-data task.
- Decide whether to ask Scryfall about the static snapshot and image caching (one message covers both).
- Try the preview on a phone: load time, images, a long-name card page, and scrolling a large result list.
- Then: M3 test kit (script, tasks, results template).
