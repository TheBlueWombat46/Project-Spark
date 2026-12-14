# Catalog test fixtures (real records, trimmed)

Extracted on 13 Dec 2026 from Scryfall bulk files (Oracle Cards and Default Cards, `updated_at` 2026-12-13T22:02Z / 22:07Z) and MTGJSON AtomicCards, then trimmed of price, link and marketplace fields. Card data from Scryfall; card names and text © Wizards of the Coast. MTGJSON data is MIT-licensed.

The 51 cards were chosen for unusual layouts and commander rules: transform, modal double-faced, flip, split, adventure, prepare, meld (part and result), mutate, leveler, saga, class, case, prototype, battle; legendary Vehicles and Spacecraft (with and without power/toughness); planeswalkers that say they can be commanders; Grist; Backgrounds and every partner style; banned, not-legal and digital-only cards; a token and an art card that must be excluded.

To refresh them, rerun the extraction described in docs/milestones/M4a-report.md and regenerate `sources.lock.json` with `python3 -I -m mtgc_catalog.fetch lock tests/fixtures`. Expected results in `contracts/test-vectors/commander-eligibility.json` are written by hand from the Comprehensive Rules, not generated.
