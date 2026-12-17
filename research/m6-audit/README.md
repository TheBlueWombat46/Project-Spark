# M6 phase 6.1 — data audit (research only, not app code)

Measures whether rules-text patterns can identify cards that support a Commander strategy well enough to count "strategy support" from our catalog.

- `patterns.py` — strategy patterns v0.2 (typal, legends, tokens, aristocrats, lands, stax, blink, group hug, Zada-style targeted spells).
- `reference_sets.py` — support cards hand-picked from the representative decklists (used to tune; recall on it is optimistic).
- `heldout.py` — well-known support cards chosen before reviewing pattern output (honest recall).
- `load.py` — reads the built catalog (`cards.json.gz`).

Precision was judged by hand on 15 random matches per text pattern (seed 20261217). Results and conclusions: "M6 data audit (phase 6.1)" in Claude Docs, linked from docs/DECISIONS.md.
