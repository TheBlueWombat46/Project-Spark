# M1b report: owner feedback, profile depth, shortlist and comparison

Date: 2026-12-13. Status: **at the M1b review gate**, waiting for the owner's review. M1 is complete after this review.

## Delivered

| Area | Delivered |
| --- | --- |
| Owner feedback | Home shows favorite decks (the 3 sample decks, starred, with Planning/Building/Built status) plus recently viewed cards. Favorite cards are on the Explorer screen. Advanced search has separate Card color and Color identity filters with the three-state control. Keywords are multi-select with an Included list and remove buttons, and all must be present. Toughness range added. Game Changer filter (Yes/No/Any) and a card-page line, both marked sample. |
| Fixes | "Edit search" now shows the criteria of the results you came from. Filter sections that hold active filters open by default. The search field no longer pushes the Search button off-screen at 360 px. |
| S7b Profile depth | Combos section (3 sample interactions, one marked unverified). Printings with green available and amber in-deck bubbles. Contextual Collection sheet (copies, decks holding them with status, read-only). Rulings with rule chips that open a popup (bottom sheet on phones) showing number, title and version. "Open in Rules" opens a minimal Rules reader at that rule; Back returns to the card. |
| S8 Shortlist + comparison | Shortlist button on commander pages. Shortlist sheet in the Profile menu (pick 2–3 to compare, remove, export). Side-by-side comparison with the same rows for each commander and Unknown and confidence shown. CSV/JSON download plus Copy CSV. "Build with The Anvil" shown as unavailable. Settings for total vs availability counts. |
| S9 Hardening | No horizontal overflow at 360 and 768 px on 8 screens. Axe scan on 8 screens with no serious or critical issues. Focus returns after closing popups. |

## Test results (actual)

- **Lint and typecheck:** clean.
- **Unit tests:** 54/54 pass.
- **End-to-end tests:** 26 tests × 2 viewports = 52/52 pass.

## Deviations

- **Rules module:** it moved from "Not available yet" to "Preview", because rule links need somewhere to land. It holds only 8 paraphrased sample excerpts.
- **Shortlist button placement:** the shortlist button is on commander pages only, not on result tiles. This keeps the image grid simple; it can be revisited after M3.
- **Downloads in the preview:** the hosted preview blocks downloads, so use Copy CSV there. Downloads work in a normal browser.
- **Browsers:** Safari/iOS was still not tested.

## Known issues and notes

1. **Unverified sample text:** rule excerpts and rulings are paraphrased and may not match the official rules. Card text is still hand-entered and unverified.
2. **Game Changer flags are sample:** the official list changes over time and needs an approved source (M2).
3. **"Not yet evaluated" ignores grouping:** that group always appears after the main results.
4. **Has/May keyword logic is noted for M3:** usability testing will check whether a "may include" option is needed.

## Next

- **Owner review of M1b:** this closes M1.
- **M2 data feasibility:** catalog, images, rules text, rulings, combos, popularity, prices and the Game Changers list.
- **M3 usability sessions:** 5–8 players.
