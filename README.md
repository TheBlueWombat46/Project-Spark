# MTG Companion

A modular Magic: The Gathering companion. The Commander Explorer comes first, and it is designed to be useful on its own.

**Status: M4a, real catalog and search (awaiting owner review before M3).** By default, Explorer searches the real card catalog: 34,317 cards from Scryfall, cross-checked with MTGJSON. Commander ratings, popularity, prices, combos and rulings don't exist yet and show as unknown. The M1 sample data is still available under Profile → Prototype tools → Data. There is no server and no AI. See docs/milestones/M4a-report.md.

## Run it

The app needs a catalog snapshot in `apps/web/public/catalog`. Build the full one from provider files (see services/catalog/README.md), or a small test one from the committed fixtures:

```bash
cd services/catalog && pip install -r requirements.txt
python3 -m mtgc_catalog.build --sources tests/fixtures --out ../../apps/web/public/catalog --scope test
```

```bash
cd apps/web
pnpm install
pnpm dev            # http://localhost:5173
pnpm lint && pnpm typecheck && pnpm test   # unit tests (Vitest)
pnpm exec playwright install chromium      # first time only
PW_CHANNEL=chromium pnpm e2e               # end-to-end tests, desktop + mobile
pnpm build          # static build in apps/web/dist (hash routing, works on any static host)
```

## Layout

```
docs/specs/        approved specifications (Vision v0.1; Explorer, Architecture, Roadmap v0.2)
docs/mockups/      owner mockups
docs/DECISIONS.md  decision log
docs/TRACEABILITY.md  requirement → test map with results
docs/milestones/   milestone reports
contracts/test-vectors/  JSON cases shared by the web app and the Python catalog build (incl. catalog-mini)
services/catalog/  M4a catalog import: adapters, commander rules, IDs, store, snapshot
services/ingest-spike/  M2 throwaway validation spike
apps/web/src/
  app/             shell: header, menu, profile dropdown, prototype tools
  modules/         explorer (entry, advanced, commanders, results, card profile), home, stubs
  shared/data/     contracts, ports, CatalogAdapter (M4a, default), FixtureAdapter (M1 sample) — HttpAdapter in M4b
  shared/domain/   pure logic: colors, commander search, Chaos sampler, sort/group, ownership
  shared/state/    workspace registry (per-module state, drafts, scroll anchors), dev settings
  fixtures/        SAMPLE cards, profiles and collection
```

## Rules this code follows

- UI code talks to data only through the ports in `shared/data/ports.ts`, never to fixtures directly.
- Search criteria live in the URL. View state lives in the workspace registry, persisted in localStorage with a schema version.
- Unknown is never zero. A missing metric, popularity value, price or collection status is shown as unknown.
- Nothing here mutates inventory or allocations. Deck lifecycle, allocation and transfers are deferred and need approval.
