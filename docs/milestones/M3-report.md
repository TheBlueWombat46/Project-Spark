# M3: usability testing (closed 15 December 2026)

**Result:** players could find their way around the real catalog. The one serious problem was the shortlist: testers didn't recognize what it was for. It has been redesigned and shipped as Compare. Every issue found is logged with a fix, a plan or a deferral. The owner accepted the revised flows on 14 Dec 2026, which meets the roadmap's exit condition.

**Materials:**

- Moderator guide: "MTG Companion — M3 usability test kit" (Claude Docs).
- Results: "MTG Companion — M3 results" (Claude Sheets).
- Test site: https://thebluewombat46.github.io/Project-Spark/

## How it was run

The kit was built for moderated sessions. To move faster, the owner sent the scenarios to testers by text and collected their replies (13–14 Dec). One tester's results were logged task by task (P1: phone, under a year of Commander, no decks built in the last year). The other feedback came back as the owner's notes. Text replies give no reliable times, so the 2-minute shortlist target and phone/computer parity could not be measured.

## Results against the targets

| Target | Result | Notes |
| --- | --- | --- |
| 90% of primary tasks (1–9) done alone | 7 of 9 (P1) | Both failures were tasks 3 and 4, saving a shortlist and comparing: the problem that was then fixed |
| First useful shortlist within 2 minutes | Not measured | Text-based testing gave no times |
| No hints needed | 0 hints | Unmoderated by design |
| Phone and computer parity | Not measured | Only phone results were logged |
| Tasks 10–11 (sample data) | 2 of 2 (P1) | Playstyle and rules popup |

One logged participant can show what confuses people, not how common it is. These counts are evidence for the fixes, not a pass mark.

## Issues and what happened to them

| ID | Severity | Issue | Outcome |
| --- | --- | --- | --- |
| I-01 | 4 Blocker | "Shortlist" wasn't recognized, so saving and comparing failed | **Fixed:** renamed Compare; the heart, compare button and collection marker sit beside the card image, and the compare button grows into "Comparing" (D-M4a-14 to 17) |
| I-02 | 3 Major | The compare list is hidden in the Profile menu | **Planned for M4b:** a floating compare button with a count, and Clear all on the compare screen (D-M4a-18) |
| I-03 | 2 Minor | Keywords typed into the rules-text box; the dropdown went unnoticed | **Fixed:** keywords now come first in Abilities (D-M4a-19) |
| I-04 | 2 Minor | The color selector's colors may not stand out enough | **Deferred** to the visual design stage (D-M4a-20) |

## Decisions made during M3

- **D-M4a-01 to D-M4a-10:** owner review on 15 Dec. All approved. D-M4a-03 gained a requirement: Background search for "Choose a Background" commanders, planned for M4b. D-M4a-07 was approved as built: playstyle controls stay visible and real commanders show "Not yet evaluated". How playstyles will be evaluated is an open item.
- **D-M2-07:** the safety limit drops to 0.5% of cards disappearing in one update, based on the 14 Dec change-rate measurement (2 cards added, none removed, 0.08% changed). Game Changer and Commander legality changes are now reported in each build's summary, not held.

## Not re-tested

The Compare redesign and the keyword order were built after testing and haven't been re-tested with players. Include them in the first round of M4b testing, together with the floating compare button.

## Next

M4b: the API and database, the floating compare button, Background search, and the rest of the M4b scope in docs/specs/M4a-roadmap-adjustment.md. The playstyle evaluation method still needs deciding, before the first-party analytics work.
