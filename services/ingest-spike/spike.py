"""
M2 SPIKE — source adapters, staged ingestion, reconciliation and a license gate.

Scope: technical validation only (Roadmap M2). Runs on small SAMPLE files shaped like the
providers' documented formats; it does not download or store real provider data.
"""
from __future__ import annotations

import hashlib
import json
import sqlite3
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable, Iterator, Protocol

COLOR_BITS = {"W": 1, "U": 2, "B": 4, "R": 8, "G": 16}
HERE = Path(__file__).parent


def sha(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


def mask(colors: Iterable[str]) -> int:
    m = 0
    for c in colors:
        m |= COLOR_BITS[c]
    return m


# ---------------------------------------------------------------- adapters

@dataclass(frozen=True)
class Canonical:
    """Provider-independent card fields. No provider IDs live here."""
    name: str
    layout: str
    identity_mask: int
    mana_value: float
    type_line: str
    oracle_text: str
    keywords: tuple[str, ...]
    commander_legal: str
    game_changer: bool | None  # None = the source doesn't say (unknown, not False)

    def as_json(self) -> str:
        d = self.__dict__.copy()
        d["keywords"] = list(self.keywords)
        return json.dumps(d, sort_keys=True)


@dataclass(frozen=True)
class Normalized:
    external_key: str            # the source's own primary key for this record
    id_type: str
    cross_refs: dict[str, str]   # other providers' IDs this record vouches for, e.g. {'oracle_id': ...}
    fields: Canonical


class SourceAdapter(Protocol):
    source_id: str

    def read(self, path: Path) -> tuple[str, list[dict]]: ...          # (upstream version, raw records)
    def key(self, raw: dict) -> str: ...
    def normalize(self, raw: dict) -> Normalized: ...


class ScryfallOracleAdapter:
    """Shaped like Scryfall's 'Oracle Cards' bulk file: a JSON array of card objects keyed by oracle_id."""
    source_id = "scryfall-bulk-oracle"

    def read(self, path: Path):
        doc = json.loads(path.read_text())
        return doc["updated_at"], doc["data"]

    def key(self, raw):
        return raw["oracle_id"]

    def normalize(self, raw):
        faces = raw.get("card_faces") or [raw]
        text = "\n//\n".join(f.get("oracle_text", "") for f in faces)
        return Normalized(
            external_key=raw["oracle_id"], id_type="oracle_id", cross_refs={},
            fields=Canonical(
                name=raw["name"], layout=raw["layout"], identity_mask=mask(raw["color_identity"]),
                mana_value=float(raw["cmc"]), type_line=raw["type_line"], oracle_text=text,
                keywords=tuple(sorted(raw.get("keywords", []))),
                commander_legal=raw["legalities"]["commander"],
                game_changer=raw.get("game_changer"),
            ),
        )


class MtgjsonAtomicAdapter:
    """Shaped like MTGJSON 'AtomicCards': {meta, data: {name: [face, ...]}} with identifiers.scryfallOracleId."""
    source_id = "mtgjson-atomic"

    def read(self, path: Path):
        doc = json.loads(path.read_text())
        records = [{"name": name, "faces": faces} for name, faces in doc["data"].items()]
        return doc["meta"]["version"], records

    def key(self, raw):
        return raw["name"]

    def normalize(self, raw):
        f0 = raw["faces"][0]
        text = "\n//\n".join(f.get("text", "") for f in raw["faces"])
        return Normalized(
            external_key=raw["name"], id_type="mtgjson_name",
            cross_refs={"oracle_id": f0.get("identifiers", {}).get("scryfallOracleId", "")},
            fields=Canonical(
                name=raw["name"], layout=f0["layout"], identity_mask=mask(f0["colorIdentity"]),
                mana_value=float(f0["manaValue"]), type_line=f0["type"] if len(raw["faces"]) == 1 else " // ".join(f["type"] for f in raw["faces"]),
                oracle_text=text, keywords=tuple(sorted(f0.get("keywords", []))),
                commander_legal=f0["legalities"].get("commander", "not_legal").lower(),
                game_changer=None,  # not asserted by this sample shape: unknown, never False
            ),
        )


# ---------------------------------------------------------------- pipeline

class IngestError(Exception):
    pass


@dataclass
class Report:
    snapshot_id: int
    status: str
    added: int = 0
    changed: int = 0
    retired: int = 0
    unchanged: int = 0
    issues: int = 0
    reason: str = ""


def connect(path: str = ":memory:") -> sqlite3.Connection:
    db = sqlite3.connect(path, isolation_level=None)
    db.execute("PRAGMA foreign_keys = ON")
    db.executescript((HERE / "schema.sql").read_text())
    db.executemany("INSERT INTO source VALUES (?,?,?,?,?,?,?)", [
        ("scryfall-bulk-oracle", "Scryfall", "bulk", "https://scryfall.com/docs/api", "2026-12-13", 24 * 7, 1),
        ("mtgjson-atomic", "MTGJSON", "bulk", "https://mtgjson.com/faq/", "2026-12-13", 24 * 7, 2),
    ])
    db.executemany("INSERT INTO field_policy VALUES (?,?,?,?,?,?)", [
        ("scryfall-bulk-oracle", "card_text", 1, 1, 0, "Card data: Scryfall"),
        ("scryfall-bulk-oracle", "price_usd", 1, 0, 0, "Prices via Scryfall, estimates only"),
    ])
    return db


def ingest_primary(db: sqlite3.Connection, adapter: SourceAdapter, path: Path, *,
                   max_drop_ratio: float = 0.02) -> Report:
    """Stage a full snapshot, validate it, then publish atomically. Any failure leaves published data untouched."""
    body = path.read_bytes()
    checksum = hashlib.sha256(body).hexdigest()
    dup = db.execute("SELECT snapshot_id FROM snapshot WHERE source_id=? AND checksum=?", (adapter.source_id, checksum)).fetchone()
    if dup:
        return Report(dup[0], "duplicate", reason="identical file already ingested")

    try:
        upstream, records = adapter.read(path)
    except (json.JSONDecodeError, KeyError) as e:
        sid = _new_snapshot(db, adapter.source_id, None, checksum, 0, "rejected", f"unreadable: {type(e).__name__}")
        return Report(sid, "rejected", reason=f"unreadable: {type(e).__name__}")

    sid = _new_snapshot(db, adapter.source_id, upstream, checksum, len(records), "staged", None)
    for raw in records:  # raw layer: keep exactly what arrived
        blob = json.dumps(raw, sort_keys=True)
        db.execute("INSERT INTO raw_record VALUES (?,?,?,?)", (sid, adapter.key(raw), blob, sha(blob)))

    report = Report(sid, "staged")
    try:
        db.execute("BEGIN")
        normalized = [adapter.normalize(r) for r in records]        # schema validation happens here
        seen: set[str] = set()
        for n in normalized:
            seen.add(n.external_key)
            fjson = n.fields.as_json()
            h = sha(fjson)
            row = db.execute(
                "SELECT entity_id FROM external_id WHERE source_id=? AND id_type=? AND external_value=?",
                (adapter.source_id, n.id_type, n.external_key)).fetchone()
            if row is None:
                card_id = str(uuid.uuid4())
                db.execute("INSERT INTO card VALUES (?,?,?)", (card_id, "active", h))
                db.execute("INSERT INTO external_id VALUES ('card',?,?,?,?,'active','provider_id',1.0,?,?)",
                           (card_id, adapter.source_id, n.id_type, n.external_key, sid, sid))
                _write_version(db, card_id, sid, fjson, h)
                report.added += 1
                continue
            card_id = row[0]
            db.execute("UPDATE external_id SET last_seen_snapshot=?, status='active' WHERE source_id=? AND id_type=? AND external_value=?",
                       (sid, adapter.source_id, n.id_type, n.external_key))
            cur = db.execute("SELECT current_hash, status FROM card WHERE card_id=?", (card_id,)).fetchone()
            if cur[0] == h and cur[1] == "active":
                report.unchanged += 1
                continue
            db.execute("UPDATE card SET current_hash=?, status='active' WHERE card_id=?", (h, card_id))
            _write_version(db, card_id, sid, fjson, h)
            # Derived values computed from the old version are flagged, never silently kept as current.
            db.execute("UPDATE derived_value SET needs_recompute=1 WHERE entity_id=?", (card_id,))
            report.changed += 1

        active = db.execute(
            "SELECT e.entity_id, e.external_value FROM external_id e JOIN card c ON c.card_id=e.entity_id "
            "WHERE e.source_id=? AND c.status='active'", (adapter.source_id,)).fetchall()
        missing = [(cid, key) for cid, key in active if key not in seen]
        if active and len(missing) / len(active) > max_drop_ratio:
            raise IngestError(f"{len(missing)} of {len(active)} records disappeared (limit {max_drop_ratio:.0%}); held for review")
        for cid, key in missing:  # retired upstream: kept, marked, never deleted
            db.execute("UPDATE card SET status='retired' WHERE card_id=?", (cid,))
            db.execute("UPDATE external_id SET status='retired' WHERE source_id=? AND external_value=?", (adapter.source_id, key))
            report.retired += 1

        db.execute("UPDATE snapshot SET status='published' WHERE snapshot_id=?", (sid,))
        db.execute("COMMIT")
        report.status = "published"
    except (IngestError, KeyError, TypeError, ValueError) as e:
        db.execute("ROLLBACK")
        db.execute("UPDATE snapshot SET status='rejected', reason=? WHERE snapshot_id=?", (str(e), sid))
        report = Report(sid, "rejected", reason=str(e))
    return report


def reconcile_secondary(db: sqlite3.Connection, adapter: SourceAdapter, path: Path) -> Report:
    """Attach a second provider's IDs via its cross-references; log conflicts instead of overwriting."""
    upstream, records = adapter.read(path)
    body = path.read_bytes()
    sid = _new_snapshot(db, adapter.source_id, upstream, hashlib.sha256(body).hexdigest(), len(records), "staged", None)
    rep = Report(sid, "staged")
    db.execute("BEGIN")
    for raw in records:
        n = adapter.normalize(raw)
        oracle = n.cross_refs.get("oracle_id")
        row = db.execute("SELECT entity_id FROM external_id WHERE id_type='oracle_id' AND external_value=?",
                         (oracle,)).fetchone() if oracle else None
        if row is None:
            db.execute("INSERT INTO reconciliation_issue(snapshot_id, kind, entity_id, detail) VALUES (?,?,?,?)",
                       (sid, "unmatched", None, f"{adapter.source_id} '{n.external_key}' has no matching card"))
            rep.issues += 1
            continue
        card_id = row[0]
        db.execute("INSERT OR IGNORE INTO external_id VALUES ('card',?,?,?,?,'active','cross_reference',0.99,?,?)",
                   (card_id, adapter.source_id, n.id_type, n.external_key, sid, sid))
        current = json.loads(db.execute("SELECT fields FROM card_version WHERE card_id=? AND valid_to_snapshot IS NULL",
                                        (card_id,)).fetchone()[0])
        theirs = json.loads(n.fields.as_json())
        for field, value in theirs.items():
            if value is None:
                continue  # unknown in this source: not a disagreement
            if current.get(field) != value:
                db.execute("INSERT INTO reconciliation_issue(snapshot_id, kind, entity_id, detail) VALUES (?,?,?,?)",
                           (sid, "field_conflict", card_id, f"{field}: primary={current.get(field)!r} secondary={value!r}"))
                rep.issues += 1
        rep.unchanged += 1
    db.execute("UPDATE snapshot SET status='published' WHERE snapshot_id=?", (sid,))
    db.execute("COMMIT")
    rep.status = "published"
    return rep


def card_as_of(db: sqlite3.Connection, card_id: str, snapshot_id: int) -> dict | None:
    """Point-in-time read: the version that was current at a given snapshot (supports rollback and audits)."""
    row = db.execute(
        "SELECT fields FROM card_version WHERE card_id=? AND snapshot_id<=? "
        "AND (valid_to_snapshot IS NULL OR valid_to_snapshot>?) ORDER BY snapshot_id DESC LIMIT 1",
        (card_id, snapshot_id, snapshot_id)).fetchone()
    return json.loads(row[0]) if row else None


def export_fields(db: sqlite3.Connection, source_id: str, wanted: list[str], purpose: str) -> list[str]:
    """License gate: return only the fields this source allows for the purpose. Unknown policy fails closed."""
    col = {"display": "may_display", "export": "may_export", "paywall": "may_paywall"}[purpose]
    allowed = []
    for f in wanted:
        row = db.execute(f"SELECT {col} FROM field_policy WHERE source_id=? AND field=?", (source_id, f)).fetchone()
        if row and row[0]:
            allowed.append(f)
    return allowed


def card_id_for(db: sqlite3.Connection, oracle_id: str) -> str:
    return db.execute("SELECT entity_id FROM external_id WHERE id_type='oracle_id' AND external_value=?", (oracle_id,)).fetchone()[0]


def _new_snapshot(db, source_id, upstream, checksum, count, status, reason) -> int:
    cur = db.execute("INSERT INTO snapshot(source_id, upstream_ver, checksum, record_count, status, reason, fetched_at) "
                     "VALUES (?,?,?,?,?,?,datetime('now'))", (source_id, upstream, checksum, count, status, reason))
    return cur.lastrowid


def _write_version(db, card_id, sid, fjson, h):
    db.execute("UPDATE card_version SET valid_to_snapshot=? WHERE card_id=? AND valid_to_snapshot IS NULL", (sid, card_id))
    db.execute("INSERT INTO card_version VALUES (?,?,?,?,NULL)", (card_id, sid, fjson, h))
