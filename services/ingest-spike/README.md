# M2 ingestion spike (throwaway)

This is a technical validation for the M2 data architecture amendment. **It is not production code.** It runs on small sample files in `samples/` that are shaped like Scryfall's Oracle Cards and MTGJSON's AtomicCards formats. All IDs and text in them are placeholders, and no provider data is downloaded or stored.

```bash
python3 -I -m pytest -q test_spike.py   # 8 experiments, E1–E8
```

| File | Contents |
| --- | --- |
| `schema.sql` | Registries (source, field policy, method), raw layer (snapshot, raw_record), canonical layer (card, card_version, external_id, reconciliation_issue), derived layer (derived_value). Written so it ports to PostgreSQL. |
| `spike.py` | Two source adapters, staged ingestion with atomic publish, the disappearance hold, secondary-source reconciliation, point-in-time reads and a fail-closed license gate. |
| `test_spike.py` | The experiments, one question each. Results are in the M2 doc. |

These questions are still open and need real files: parse time and memory at full size, real change rates, real cross-source conflicts, and Game Changer field names.

## Full-size measurements

`measurements/measure.py` reads the real Scryfall and MTGJSON bulk files from a folder given as its argument. Results from 13 Dec 2026 are in `measurements/results-2026-12-13.json`; the provider files themselves are not committed.
