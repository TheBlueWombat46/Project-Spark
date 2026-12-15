# Roadmap adjustment: M4a before M3 (owner request, 13 December 2026)

This amends Development Roadmap v0.2 and docs/specs/M2-approved-amendments.md (P5). Where they conflict, this document wins.

## New sequence

**M2 → M4a → owner review → M3 → M4b**

M3 usability testing now runs against the real card catalog instead of the M1 sample data. To make that possible, M4 is split into two parts:

- **M4a: catalog and search foundation (this milestone).** It covers only what usability testing needs.
- **M4b: rest of M4.** It starts after M3, so M3 findings can still change search behavior.

## M4a scope (built)

1. **Catalog import job.** Scryfall is the primary source and MTGJSON the cross-check (D-M2-02). The job follows the M2 eight-step pipeline with the field-policy gate and the 2% disappearance hold. It writes a canonical store (SQLite, PostgreSQL-ready) and a versioned catalog snapshot that the app reads.
2. **Internal IDs.** Every card and printing gets its own internal ID, and provider IDs live only in an external ID map.
3. **Full coverage.** The catalog holds every deck-legal paper card and printing. Commander eligibility, unusual layouts and color identity are handled by our own rules.
4. **Real data in Explorer.** Search, filters, sorting, commander discovery, Chaos and card detail are connected through a new catalog adapter behind the existing data ports. The UI does not talk to providers.
5. **Provenance and freshness.** Sources and dates are shown in the app. "Unknown" is shown wherever data doesn't exist yet.
6. **Tests.** Automated tests cover unusual layouts and commander eligibility, in Python and TypeScript, using shared hand-written expectations.

## Moved to M4b (not built)

- **API and database.** The Python HTTP API and PostgreSQL deployment, the scheduled job runner (P4), and an `HttpAdapter` replacing the static snapshot.
- **More card data.**
  - Rulings import (needs a field-policy decision; see below).
  - Set and finish filters.
  - The real Comprehensive Rules text.
- **Images.** Image caching on our own host. Needs Scryfall's agreement first (D-M2-08).
- **Collection on the real catalog.** Ownership and the sample collection connected to real printings.
- **Automation.** Scheduled daily refresh and change-rate monitoring. The first measurement runs on 14 Dec (D-M2-07).

## Added to M4b by the owner (14 Dec 2026)

- **Floating compare button (D-M4a-18).** The compare entry leaves the Profile menu. In its place, a round button sits in the bottom-right corner of every screen, like a scroll-to-top arrow. It appears only when at least one commander is picked for comparison and shows how many are picked. Tapping it opens the compare screen.
- **The compare screen takes over the Profile sheet's jobs:** choosing which 2–3 to show side by side when more are picked, removing one, export, and a new **Clear all** (with an undo, since it removes several at once).
- M3 still tests the current Profile placement. Any findings about finding the compare list feed into this design before it is built.

- **Partner search (owner, 15 Dec 2026):** the same page for every partner-style pairing (Partner, Partner with, Friends forever, group partners, Doctor and companion).
- **Background search for "Choose a Background" commanders (D-M4a-03).** From such a commander (its card page and its results), browse the Backgrounds that can join it, filtered to the pair's combined color identity. Backgrounds stay out of ordinary commander discovery.

## M4b plan (approved 15 Dec 2026)

The draft plan is in Claude Docs: "MTG Companion — M4b plan" (https://claude.ai/artifact/5zASgvTYedp1wy572qzUni). It proposes two phases: phase 1 ships player-facing work to the static test site; phase 2 adds the API and database once a feature needs a server. All six owner decisions were approved (D-M4b-01 to 06), including moving the API later.

## Estimate

M4 was 25–45 h (P5). M4a used roughly 60% of that range. M4b keeps the remaining work: 12–20 h, plus whatever M3 adds.

## Architectural decisions needing approval

These are listed in docs/DECISIONS.md as **D-M4a-01 to D-M4a-10**, with what was built and the alternative for each.
