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

## Estimate

M4 was 25–45 h (P5). M4a used roughly 60% of that range. M4b keeps the remaining work: 12–20 h, plus whatever M3 adds.

## Architectural decisions needing approval

These are listed in docs/DECISIONS.md as **D-M4a-01 to D-M4a-10**, with what was built and the alternative for each.
