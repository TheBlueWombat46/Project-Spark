"""M2 spike experiments E1–E8. Each test is one question the architecture must answer."""
import json
from pathlib import Path

import spike

S = Path(__file__).parent / "samples"
SF, MJ = spike.ScryfallOracleAdapter(), spike.MtgjsonAtomicAdapter()
OID = lambda n: f"00000000-0000-4000-8000-{n:012d}"


def fresh():
    db = spike.connect()
    r = spike.ingest_primary(db, SF, S / "scryfall_oracle_day1.json")
    assert r.status == "published" and r.added == 5
    return db


def test_e1_internal_ids_are_provider_independent():
    db = fresh()
    cid = spike.card_id_for(db, OID(1))
    assert cid != OID(1)  # our ID, not Scryfall's
    row = db.execute("SELECT source_id, id_type, match_method FROM external_id WHERE entity_id=?", (cid,)).fetchone()
    assert row == ("scryfall-bulk-oracle", "oracle_id", "provider_id")


def test_e2_incremental_update_detects_add_change_unchanged_and_keeps_history():
    db = fresh()
    karn = spike.card_id_for(db, OID(3))
    r = spike.ingest_primary(db, SF, S / "scryfall_oracle_day2.json")
    assert (r.status, r.added, r.changed, r.unchanged, r.retired) == ("published", 1, 1, 4, 0)
    assert spike.card_as_of(db, karn, 1)["oracle_text"] == "Original wording."   # point-in-time read
    assert spike.card_as_of(db, karn, r.snapshot_id)["oracle_text"] == "Errata wording."


def test_e3_rerunning_the_same_file_is_a_no_op():
    db = fresh()
    r = spike.ingest_primary(db, SF, S / "scryfall_oracle_day1.json")
    assert r.status == "duplicate"
    assert db.execute("SELECT COUNT(*) FROM card_version").fetchone()[0] == 5


def test_e4_mass_disappearance_is_held_for_review_and_nothing_changes():
    db = fresh()
    spike.ingest_primary(db, SF, S / "scryfall_oracle_day2.json")
    before = db.execute("SELECT card_id, status, current_hash FROM card ORDER BY card_id").fetchall()
    r = spike.ingest_primary(db, SF, S / "scryfall_oracle_day3.json")          # 1 of 6 gone = 17% > 2%
    assert r.status == "rejected" and "held for review" in r.reason
    assert db.execute("SELECT card_id, status, current_hash FROM card ORDER BY card_id").fetchall() == before
    # With an approved higher threshold the card is retired — kept, not deleted.
    db2 = fresh()
    spike.ingest_primary(db2, SF, S / "scryfall_oracle_day2.json")
    r2 = spike.ingest_primary(db2, SF, S / "scryfall_oracle_day3.json", max_drop_ratio=0.25)
    assert (r2.status, r2.retired) == ("published", 1)
    thr = spike.card_id_for(db2, OID(4))
    assert db2.execute("SELECT status FROM card WHERE card_id=?", (thr,)).fetchone()[0] == "retired"


def test_e5_corrupt_or_schema_breaking_files_never_reach_published_data():
    db = fresh()
    before = db.execute("SELECT * FROM card ORDER BY card_id").fetchall()
    r1 = spike.ingest_primary(db, SF, S / "scryfall_oracle_corrupt.json")
    r2 = spike.ingest_primary(db, SF, S / "scryfall_oracle_schema_break.json")
    assert r1.status == r2.status == "rejected"
    assert db.execute("SELECT * FROM card ORDER BY card_id").fetchall() == before
    statuses = [s for (s,) in db.execute("SELECT status FROM snapshot ORDER BY snapshot_id")]
    assert statuses == ["published", "rejected", "rejected"]  # every attempt is audited


def test_e6_second_provider_reconciles_by_cross_reference_and_logs_conflicts():
    db = fresh()
    spike.ingest_primary(db, SF, S / "scryfall_oracle_day2.json")               # primary now has Karn errata
    r = spike.reconcile_secondary(db, MJ, S / "mtgjson_atomic.json")
    issues = db.execute("SELECT kind, detail FROM reconciliation_issue ORDER BY issue_id").fetchall()
    kinds = [k for k, _ in issues]
    assert kinds.count("unmatched") == 1                                         # no oracle cross-ref: never auto-merged
    assert any(k == "field_conflict" and "oracle_text" in d for k, d in issues)  # secondary lags the errata
    # Unknown game_changer in the secondary is not treated as a disagreement.
    assert not any("game_changer" in d for _, d in issues)
    atraxa = spike.card_id_for(db, OID(1))
    ids = db.execute("SELECT source_id, match_method FROM external_id WHERE entity_id=? ORDER BY source_id", (atraxa,)).fetchall()
    assert ids == [("mtgjson-atomic", "cross_reference"), ("scryfall-bulk-oracle", "provider_id")]
    # Primary data was not overwritten by the secondary.
    karn = spike.card_id_for(db, OID(3))
    assert json.loads(db.execute("SELECT fields FROM card_version WHERE card_id=? AND valid_to_snapshot IS NULL", (karn,)).fetchone()[0])["oracle_text"] == "Errata wording."
    assert r.status == "published"


def test_e7_derived_values_are_flagged_when_their_input_changes():
    db = fresh()
    db.execute("INSERT INTO method VALUES ('consistency','sample-0','2026-12-13')")
    karn, atraxa = spike.card_id_for(db, OID(3)), spike.card_id_for(db, OID(1))
    for cid in (karn, atraxa):
        db.execute("INSERT INTO derived_value VALUES (?,?,?,?,?,?,?,0)", (cid, "consistency", 3, "consistency", "sample-0", 1, "low"))
    spike.ingest_primary(db, SF, S / "scryfall_oracle_day2.json")
    flags = dict(db.execute("SELECT entity_id, needs_recompute FROM derived_value").fetchall())
    assert flags[karn] == 1 and flags[atraxa] == 0


def test_e8_license_gate_fails_closed():
    db = fresh()
    assert spike.export_fields(db, "scryfall-bulk-oracle", ["card_text", "price_usd"], "display") == ["card_text", "price_usd"]
    assert spike.export_fields(db, "scryfall-bulk-oracle", ["card_text", "price_usd"], "export") == ["card_text"]
    assert spike.export_fields(db, "scryfall-bulk-oracle", ["card_text"], "paywall") == []
    assert spike.export_fields(db, "scryfall-bulk-oracle", ["unlisted_field"], "display") == []
