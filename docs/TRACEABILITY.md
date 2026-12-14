# Requirement → test map (M1b)

Results come from the actual runs on 2026-12-13 after M1b: 54 unit tests (Vitest) and 26 end-to-end tests × 2 viewports (Playwright with desktop Chrome at 1440×900 and Pixel 7 emulation) = 52 runs. All passed.

Status values:

- **Pass:** automated test exists and passed.
- **Manual:** checked by screenshot review only.
- **M1b:** scheduled for the next build.
- **Not yet:** in M1a scope but not yet tested.

| Req | Tests | Where | Status |
| --- | --- | --- | --- |
| F01 Responsive, accessible | T02 keyboard color selector + Tab order | e2e | Pass |
| | T03 axe (WCAG 2 A/AA): no serious/critical issues on 7 screens | e2e | Pass |
| | T01 no horizontal overflow at 360 and 768 px on 8 screens | e2e | Pass |
| | T01 visual review at 412 px and 1440 px | screenshots | Manual |
| | T04 non-color cues (state words + icons on color toggles, tags) | review | Manual |
| F02 Header, menu, profile | T05 7 destinations; T06 5 labeled unavailable; T07 no header search, empty notifications | e2e | Pass |
| F03 Module state | T08 Explorer → Rules → Explorer restores URL and scroll (±40 px) | e2e | Pass |
| | T10 browser back restores results position | e2e | Pass |
| | T11 refresh keeps commander draft | e2e | Pass |
| | T09 rule opened from a card doesn’t replace your own place in Rules | e2e | Pass |
| F04 Entry, no account | T12, T13 | e2e | Pass |
| F05 Shared components; Chaos → profile | T15 | e2e | Pass |
| | T14 | review | Manual |
| F06 Search | T16 autocomplete (unit + e2e) | unit, e2e | Pass |
| | Card color and color identity three-state filters; all keywords required; toughness; Game Changer (D-32–D-35) | unit, e2e | Pass |
| | T17–T20 collapsed values kept, counts, clear, explicit Search | unit, e2e | Pass |
| F07 Colors | T21 cycle; T22 12 shared vectors + fixture cases; T23 conflict blocks; T24 no-effect notices; T25 "Within"/"Any colors" summary | unit, e2e | Pass |
| | T26 labels + icons | e2e (accessible names) | Pass |
| F08 Playstyles | T27 primary filters + Not yet evaluated; T28 secondary disabled/never equal; T29 clears with notice; T30 secondary reorders only; T31 Other | unit, e2e | Pass |
| F09 Preferences | T33 unknown hidden from hard filter and reported; T34 relaxation; T35 live count | unit, e2e | Pass |
| | T32 hard vs soft visible | review | Manual |
| F10 Chaos | T36 1,000 seeded draws eligible; T37 empty pool explained; T38 reroll keeps constraints; uniformity check | unit, e2e | Pass |
| | T39 disclosure text | review | Manual |
| F11 Results | T40 image/text same order; T41 stable sort; T42 grouping; T43 back-to-top | unit, e2e | Pass |
| | T44 view settings persist across reload | e2e | Pass |
| F12 Profile | T45 section order; T46 multi-face; T47 owned + favorite at top | e2e | Pass |
| F13 Commander Specs | T48 absent for ineligible; T49 SAMPLE + rationale/confidence/version; T50 Unknown | e2e | Pass |
| F14 Combos | T51 components, prerequisites, steps, outcome; T52 unverified labeled | e2e | Pass |
| F15 Shortlist + comparison | T53 shortlist keeps identity, commanders only; T54 compare same rows with Unknown and confidence; T55 export buttons; T56 Anvil unavailable; CSV keeps "unknown" (unit) | unit, e2e | Pass |
| F16 Ownership | T57 0/1/3, mixed, fully allocated; T58 unknown ≠ 0 | unit, e2e | Pass |
| | T59 total vs availability setting | e2e | Pass |
| F17 Lifecycle + allocation | T60 fixture validator rejects over-allocation and Planning allocations; T61 Planning demand "not reserved" | unit, e2e | Pass |
| | T62 printing → Collection sheet with lots and decks; focus returns on close | e2e | Pass |
| F18 Rulings / rules | T63 popup shows number, title, version; T64 close restores focus; T65 Open in Rules then Back to card; T66 unmapped ruling has no link | e2e | Pass |
| | T67 bottom sheet on mobile | screenshots | Manual |
| F19 Testing eligibility | — | — | Deferred |
| F20 States | T68 error state via prototype tools; T69 input kept, retry recovers | e2e | Pass |
| Owner feedback | Favorite decks on Home with status and star (D-31); favorite cards on Explorer; Edit search follows the results link | e2e | Pass |

# M4a: real catalog → test map

Results from runs on 2026-12-13 after M4a:

- **Web:** 124 unit tests (Vitest) and 39 end-to-end tests × 2 viewports = 78 runs. All passed.
- **Catalog build:** 59 Python tests.
- **M2 spike:** 8 Python tests.

Unit tests run against the committed mini catalog, built from 51 real records. The full-catalog unit test and the end-to-end tests ran against the full 13 Dec build.

| Requirement / acceptance criterion | Tests | Where | Status |
| --- | --- | --- | --- |
| 1 Scryfall primary, MTGJSON cross-reference | test_reconciliation_matches_and_logs_conflicts (primary wins; conflicts logged); full build: 34,302 matched, 0 conflicts | pytest | Pass |
| 2 Internal IDs and external ID map | test_ids_are_internal_deterministic_and_stable; adapter "uses internal IDs" | pytest, unit | Pass |
| 3 / AC "complete catalog" | full build 34,317 cards, 103,730 printings; catalog.full.test "loads and indexes"; M4a-01, M4a-02 | unit, e2e | Pass |
| 4 Explorer wired to real data | M4a-02–M4a-10 | e2e | Pass |
| AC "filters behave correctly on real cards" | adapter card-search suite (names on any face, split identity, all-keywords, Game Changer, rarity across printings, front-face power); M4a-03, M4a-08 | unit, e2e | Pass |
| AC "eligible commanders, not curated examples" | adapter "offers every eligible commander"; full test (>3,500, named cases); M4a-02; cross-check against Scryfall `is:commander` (3,762 = 3,733 + 29 Backgrounds) | unit, e2e, manual | Pass |
| 5 / AC unusual layouts and eligibility | 48 hand-written vectors × (Python + TypeScript): transform, MDFC, flip, split, adventure, prepare, meld (part and result), mutate, leveler, saga, class, case, prototype, battle, vehicles, spacecraft, planeswalkers, Grist, Backgrounds, partner types, banned, not legal; exclusions | pytest, unit | Pass |
| | M4a-05 card pages for transform, split, meld result, Background, banned, Grist | e2e | Pass |
| 6 Color selector behavior preserved | M1 color tests unchanged (sample mode); M4a-03 on real identities; adapter color-rule test incl. required colorless | unit, e2e | Pass |
| 7 Provenance, freshness, unknown | test_manifest_records_provenance_and_unknowns; adapter source/stale test; M4a-01, M4a-04, M4a-06, M4a-10 | pytest, unit, e2e | Pass |
| 8 Provider logic behind adapters | Scryfall and MTGJSON field names appear only in `services/catalog/mtgc_catalog/adapters/`; the web app reads our snapshot format | review | Manual |
| 9 / AC responsive search | full catalog: load 0.51 s; first search 158 ms then 11–21 ms; text search 39/20 ms; autocomplete 46 ms (Node, this machine); M4a-09 paging + return to place; M4a-11 no overflow at 360 px | unit, e2e | Pass |
| 10 No invented ratings, popularity, combos or prices | adapter "never invents profiles", "returns no combos or rulings"; M4a-04, M4a-06, M4a-10 | unit, e2e | Pass |
| 11 Licence gate kept | test_field_policy_fails_closed (missing field, paid flag); manifest carries the policy | pytest | Pass |
| AC reproducible from documented files | sources.lock.json checksums; test_checksum_mismatch_is_rejected; byte-identical rebuilds; committed mini catalog equals a fresh build | pytest | Pass |
| Ingestion safety | 2% hold leaves the published catalog untouched; corrupt / incomplete records rejected; same-input rebuild is a no-op | pytest | Pass |
| Accessibility | axe on a real card page (M4a-06); M1 axe suite unchanged | e2e | Pass |
| Error states | M4a-12 catalog unavailable → retry recovers; adapter missing/404 test | unit, e2e | Pass |
