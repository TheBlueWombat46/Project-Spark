# M4b phase 1 (closed 15 December 2026)

**Result:** all seven build items in the approved plan (D-M4b-01 to 06) are built, tested and live on the test site. The owner re-tested on 15 Dec 2026 and approved continuing. The Collection page's layout and flow still need a proper design pass, deferred below.

- Plan: "MTG Companion — M4b plan" (Claude Docs).
- Test site: https://thebluewombat46.github.io/Project-Spark/

## What was built

| # | Item | Outcome |
| --- | --- | --- |
| 1 | Floating compare button + Clear all (D-M4a-18, closes I-02) | Bottom-right button with a count, shown only when commanders are picked; Clear all with Undo on the compare screen |
| 2 | Background search (D-M4a-03) | "Find a Background" on "Choose a Background" commanders, grouped by the colors each Background adds |
| 2b | Partner search (owner request, 15 Dec) | Same pattern for Partner, Partner with, Friends forever, Partner—group and Doctor's companion |
| 3 | Official rulings | From Scryfall's bulk rulings, labeled by source, on every card profile |
| 4 | Set and finish filters | Advanced search → Printing: Set (707 sets) and Finish |
| 5 | Comprehensive Rules (D-M4b-04) | Linked, not copied: Wizards' Fan Content Policy excludes verbatim copying |
| 6 | Collection on the real catalog (D-M4b-02, 06) | In-browser collection; Moxfield, Archidekt, CSV and pasted-list import with a check-before-saving preview; backup and restore; real ownership on cards and filters |
| 7 | Daily catalog refresh | 23:30 UTC; compared with the live site's catalog; 0.5% disappearance hold stops the run and keeps yesterday's catalog; run summary lists Game Changer and legality updates |

## Testing

- 149 unit tests, 90 browser runs (desktop and mobile, with accessibility checks), 65 catalog tests.
- GitHub CI and the Test site workflow pass on the final commit (f153cae).
- Owner re-test, 15 Dec 2026: "Everything looks good."

## Deferred and open items

| Item | Status |
| --- | --- |
| Collection page layout and flow | **Deferred by owner, 15 Dec 2026.** Built without a design pass; the owner wants the layout and flow redesigned. Revisit in a design stage before the collection is promoted out of Preview. |
| I-04 color selector contrast | Deferred to the visual design stage (D-M4a-20) |
| Playstyle evaluation method | Open (D-M4a-07) |
| Ship from MTGJSON instead of Scryfall | Deferred (D-M4a-12) |
| First-party analytics milestone; legal review before tokens | Open, not started |
| Daily run's first live comparison | The 15 Dec push ran it; the run page's "Catalog" summary shows whether the live catalog was found |

## Review gate

Phase 1 stops here for owner review. Nothing from phase 2 or any deferred item starts without approval.
