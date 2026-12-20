# M7 report: Commander profiles in Explorer

Closed 20 Dec 2026 after the owner's re-test. Full record: https://claude.ai/artifact/WscbgBSM15U1zabiU6x4F7

## Built
- **7.1** Curated profiles file (`services/catalog/profiles/curated.json`), validation, staleness by card-text fingerprint, `profiles.json.gz` in the catalog (D-M7-01).
- **7.2** Automatic (Tier 0) profiles for every commander (`mtgc_catalog/tier0.py`): removal resilience by rule (D-M6-22/29, D-M7-08/09), strategies suggested from audited patterns; "Good-stuff" by curation only (D-M7-07).
- **7.3** Commander Specs on the card profile, framework v0.3 (D-M7-03).
- **7.4** Search, compare and export on v0.3.
- **7.5** 36 reviewed profiles from the 35-commander benchmark (`profiles/convert_benchmark.py`); sample fixtures use the same ratings.
- **7.6** Owner re-test passed; changes: development-notes switch (D-M7-11), specs as sort options (D-M7-12), bars in compare (D-M7-13).

## Results
- Resilience rule: 31 of 32 benchmark ratings it settles; 58 of 60 rule-consistent on two fresh samples; 416 of 3,762 commanders need a person.
- Suggested strategies: about 24 of 25 correct on fresh samples; 1,088 commanders have a suggestion.
- Tests at close: 117 catalog (pytest), 154 app (Vitest), 92 browser (Playwright, desktop and mobile), all passing; CI and Test site green.

## Known limits
- Dependence, support, floor and ceiling exist for the 36 reviewed profiles only; rating work paused until a deck database exists (D-M7-10).
- Playstyle mapping of the reviewed batch not separately reviewed; no searchable typal/lands/blink/stax/legends playstyle.
- Preferences filter to be rebuilt once profiles are more established.
- Not confirmed from this environment: whether any reviewed profile is already flagged out of date on the live catalog (see the Test site run summary).
