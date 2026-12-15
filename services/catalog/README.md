# Catalog import (M4a)

Turns the documented provider files into our canonical store and the catalog snapshot the web app reads. Scryfall is the primary source. MTGJSON is used only as a cross-check.

```bash
cd services/catalog
pip install -r requirements.txt                       # ijson, pytest
python3 -m mtgc_catalog.fetch download ~/mtg-sources  # downloads files + writes sources.lock.json
python3 -m mtgc_catalog.build --sources ~/mtg-sources \
    --out ../../apps/web/public/catalog --db ~/mtg-sources/catalog.sqlite --report-dir ~/mtg-sources/reports
python3 -I -m pytest -q tests                         # 59 tests on real-record fixtures
```

To reproduce the 13 Dec 2026 build exactly, use the files whose checksums are listed in `docs/milestones/M4a-report.md`, then run `python3 -m mtgc_catalog.fetch lock DIR` and `build`. The same files always produce byte-identical card and printing files with the same internal IDs. Set `SOURCE_DATE_EPOCH` to fix the build time as well.

| Step | What happens |
| --- | --- |
| 1 Check | The field policy must allow every shipped field, and external fields are never usable in paid features (fail closed). `sources.lock.json` must list both Scryfall files. |
| 2 Checksum | Every input is checked against the lock. A mismatch rejects the build. |
| 3–5 Stage, validate, normalize | Files are streamed (about 22 s and 440 MB peak for the full set). Records missing required fields or with broken JSON are rejected. Non-game layouts and cards without a paper printing are dropped. |
| 6 Diff | Results are compared with the last published build. If more than 0.5% of cards would disappear, nothing is published (exit code 3) until you rerun with `--accept-hold`. |
| 7 Reconcile | Cards are matched to MTGJSON by oracle ID. Identity, mana value, legality and Game Changer differences are logged, and Scryfall wins. |
| 8 Publish | One store transaction, then an atomic swap of the snapshot folder. |

Layout:

- `mtgc_catalog/adapters/`: the only place that knows Scryfall or MTGJSON field names.
- `model.py`: canonical records.
- `rules.py`: commander eligibility and type parsing.
- `ids.py`: internal IDs.
- `store.py`: SQLite schema, written to port to PostgreSQL.
- `build.py`: the job.
- `field_policy.json`: the usage-policy registry.
- `tests/fixtures/`: 51 real records with hand-picked edge cases.

The expected results are in `contracts/test-vectors/commander-eligibility.json`.

Exit codes: 0 published, 2 rejected, 3 held.
