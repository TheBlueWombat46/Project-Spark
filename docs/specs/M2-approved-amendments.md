# M2 approved amendments (owner approval: 13 December 2026)

These amend the approved specifications listed below. Where they conflict with the v0.1/v0.2 text, this document wins. The details are in the M2 Data Architecture and Source Feasibility doc.

## Architecture v0.2

**P1 — §02 Shared data model.** `Source(id, provider, permission_status)` is replaced by five registries:

- `source`: provider, kind (api, bulk, licensed, first_party, manual), terms URL, terms reviewed date, owner, rate limits, refresh cadence, `stale_after`, precedence.
- `license_terms` / `field_policy`: per source and field, whether it may be stored, displayed, exported, have images cached, or be used in paid features, plus attribution and a review-by date.
- `snapshot`: source, fetched at, upstream version, checksum, record count, status (staged, published, rejected, rolled back).
- `method`: key, version, approval.
- `derived_value`: entity, metric, value, method version, input snapshots, confidence, sample size, a needs-recompute flag.

Data is held in three layers. The raw layer is immutable and kept as received. The canonical layer holds internal IDs and a `card_version` history. The derived layer holds the computed values. Provider IDs live only in `external_id` (with status and match method). Cards are matched on oracle ID, never on name.

**P2 — §03 APIs.** A single usage-policy gate in the API covers display, export and paid-feature use, and fails closed. External-source fields are never allowed in paid features. Every response block carries its source, `as_of` and a `stale` flag. Explorer reaches data only through the data ports and our own API.

**P3 — §04 Ingestion.** Every source uses the 8-step job: check → download with checksum → stage raw → validate → normalize → diff → reconcile → atomic publish. A disappearance above 2% is held for review (to be tuned from the measured change rate). A secondary source attaches by cross-reference only; conflicts go to a review queue. Missing records are retired, never deleted.

**P4 — §01 System boundaries.** A simple scheduled job runner (a Postgres job table) arrives in M4 for ingestion. Heavier background processing stays deferred to M7.

## Development Roadmap v0.2

**P5 — M4.** Build two catalog adapters: Scryfall as primary, MTGJSON as secondary. The M4 estimate changes from 20–35 h to **25–45 h**. Adapter requirements:

- Always send `User-Agent` and `Accept` headers to the Scryfall API.
- Stream-parse files; don't load them whole. MTGJSON AtomicCards needs about 930 MB of memory if loaded whole.
- Filter out non-game layouts: art series, tokens, emblems, front cards.

## Product Vision v0.1 and Explorer v0.2

**P6 — §07 / F09, F11, F13.** Popularity sorting, global hidden gems and observed deck counts stay "Unknown" until a permitted source exists. Deck cost is shown only as an "estimated" value from daily prices, labeled with its source and date.

**P7 — §07 Data and commercial gates.** Wizards' Fan Content Policy requires free access, and Scryfall forbids paywalling its data. Owner direction (D-M2-01): free with ads; Patreon donations; the deck builder and AI assistant monetized through token-metered compute. Card data is never behind tokens, Patreon perks don't unlock Wizards or Scryfall content, and a legal review or written guidance from Wizards is required before tokens go on sale.

## Related owner decisions (13 December 2026)

- **D-M2-02:** Scryfall is the primary source; MTGJSON is secondary and the fallback.
- **D-M2-03 / D-M2-04:** First-party deck analytics and combo candidates instead of EDHREC and Commander Spellbook. Combo candidates stay unverified until reviewed.
- **Images:** link Scryfall image URLs through our API. Ask Scryfall before re-hosting images.
- **Deck sites (Moxfield, Archidekt):** user-initiated imports by paste or file only. Bulk access only through a written partnership; no scraping and no undocumented endpoints.

## Still pending

- **First-party analytics milestone** after The Anvil (proposed).
- **D-M2-06:** raw snapshot retention.
- **D-M2-07:** hold limit, tuned from the day-to-day change rate.
