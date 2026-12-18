# Commander profiles (M7)

`curated.json` holds the Tier 1 commander profiles under Commander Evaluation Framework v0.3
(D-M6-24..29). The catalog build validates it, checks each profile against today's card text, and
writes `profiles.json.gz` beside `cards.json.gz` (D-M7-01). Any error stops the build.

## One profile

| Field | Notes |
| --- | --- |
| `cardId`, `name` | Internal card ID and its exact catalog name. A name mismatch stops the build. |
| `method` | `"v0.3"`. |
| `reviewedAt`, `reviewer`, `checkedBy`, `batch` | Who rated it and when; `checkedBy` is `"owner"` after a spot-check. |
| `basis` | `profiles.basis_of(faces, gameChanger, commanderLegality)` at review time. If the card changes, the profile ships with `stale: true` and the run summary lists it for re-checking. |
| `resilience` | `{level, reason, confidence}`. Level from the D-M6-22/29 rule; confidence is always High. |
| `floor`, `ceiling` | One sentence each. |
| `strategies` | `[{name, tag, dependence, support}]`. `tag` is one of the 13 playstyle tags or `null` (shown, not searchable). `dependence` and `support` are `{level, reason, confidence}`; `support` may carry a catalog `count` (D-M6-25). |
| `goodStuff` | `true` for "Good-stuff / no specific strategy" (D-M6-28); then `strategies` may be empty. |

Levels and confidence are `Low`, `Medium` or `High`. Confidence follows the v0.3 rule: one rater
from card text is Medium; two raters agreeing or a catalog count backing it is High; indirect evidence
only is Low.

A profile whose card leaves the catalog is dropped and reported, not fatal. Batches after the first
are chosen by the owner, never by popularity (D-M7-05).
