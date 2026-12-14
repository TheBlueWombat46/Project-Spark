# M1a report: navigable Explorer

Date: 2026-12-13. Status: **at the M1a review gate**, waiting for the owner's review.

## Delivered

| Slice | Delivered |
| --- | --- |
| S0 Setup | Repo layout, Vite + React 19 + TypeScript (strict), ESLint, Vitest, Playwright + axe, CI workflow, README, decision log, traceability map |
| S1 Data + domain | Typed contracts and ports; FixtureAdapter with simulated latency and errors; pure color, commander search, Chaos sampler, sort/group, ownership and card search logic; shared JSON color vectors; fixture loader that refuses data breaking the allocation invariants |
| S2 Shell | Minimal header (menu left, profile right, no search); 7 destinations with 5 labeled unavailable; per-module resume; scroll restore by anchor; prototype banner; Prototype tools (latency, failures, unknown collection, Chaos seed, reset) |
| S3 Entry | Name search with keyboard-accessible autocomplete (back faces included); Advanced and Find Commanders entries |
| S4 Advanced | Six collapsible categories that keep values, active counts, Clear all, explicit Search; price shown unavailable |
| S5 Commanders | Three-state selector (neutral = excluded; all neutral = Any colors); conflict and no-effect messages; live "Within" summary; primary/secondary/Other playstyles; preferences with Require; live count; Chaos with reroll and optional playstyle suggestion |
| S6 Results | Image and text views, sort, group, type highlights, back-to-top, Not yet evaluated group, relaxation suggestions, distinct loading/empty/error states |
| S7a Profile | Placeholder card frame, multi-face toggle, card information, owned icon, favorite, Commander Specs with SAMPLE, evidence kind, confidence and Unknown values; M1b sections shown as labeled placeholders |

## Test results (actual)

- **Lint and typecheck:** clean.
- **Unit tests:** 45/45 pass, including the 12 shared color vectors and 1,000 seeded Chaos draws.
- **End-to-end tests:** 17 tests × 2 viewports (desktop 1440×900, Pixel 7) = 34/34 pass. These include axe checks on 7 screens with no serious or critical violations.
- **Coverage gaps:** see `docs/TRACEABILITY.md` for what is manual or not yet tested.

## Deviations from the plan

- **Single stylesheet:** one global stylesheet instead of CSS Modules, to keep the prototype small. Revisit in M4.
- **Fixture size:** 39 commanders and 10 other cards, against the planned ~40 and ~20.
- **Browsers:** only Chromium (desktop and Pixel 7 emulation) was tested. Safari/iOS was not tested, because WebKit isn't available in the build environment.
- **Small-screen color selector:** the color selector uses two rows of three below 420 px, so it doesn't overflow on phones.

## Known issues

1. **"Edit search" can show stale criteria.** If results are opened from a pasted link, "Edit search" shows the saved draft rather than the link's criteria.
2. **Long type lines are cut off.** On compact card frames, long type lines end in an ellipsis.
3. **"Not yet evaluated" ignores grouping.** That group always appears after the main results, whatever sort or grouping is chosen.
4. **View settings persistence is untested.** It is implemented, but T44 has no test yet.
5. **Card text is unverified.** The fixture text was entered by hand (D-20).

## Needs owner review

- Walk the preview on a phone and on a desktop.
- Confirm the defaults marked (default) in `docs/DECISIONS.md`. The most visible are D-13 (type highlights) and D-12 (preference controls).
