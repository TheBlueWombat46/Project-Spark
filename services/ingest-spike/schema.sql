-- M2 SPIKE: layered data model for provider independence.
-- SQLite for the experiment; types and constraints chosen to port directly to PostgreSQL.
-- Layers: registries -> raw (as imported) -> canonical (normalized, provider-independent) -> derived.

PRAGMA foreign_keys = ON;

-- ---------- Registries: provenance, licensing, methodology ----------
CREATE TABLE source (
  source_id      TEXT PRIMARY KEY,           -- e.g. 'scryfall-bulk-oracle'
  provider       TEXT NOT NULL,
  kind           TEXT NOT NULL CHECK (kind IN ('api','bulk','licensed','first_party','manual')),
  terms_url      TEXT,
  terms_reviewed TEXT,                       -- ISO date
  stale_after_h  INTEGER NOT NULL,
  precedence     INTEGER NOT NULL            -- lower wins when sources disagree
);

CREATE TABLE field_policy (                  -- what each source's fields may be used for
  source_id   TEXT NOT NULL REFERENCES source(source_id),
  field       TEXT NOT NULL,
  may_display INTEGER NOT NULL,
  may_export  INTEGER NOT NULL,
  may_paywall INTEGER NOT NULL DEFAULT 0,
  attribution TEXT,
  PRIMARY KEY (source_id, field)
);

CREATE TABLE method (
  method_key TEXT NOT NULL, version TEXT NOT NULL, approved_on TEXT,
  PRIMARY KEY (method_key, version)
);

-- ---------- Raw layer: immutable, as received ----------
CREATE TABLE snapshot (
  snapshot_id    INTEGER PRIMARY KEY,
  source_id      TEXT NOT NULL REFERENCES source(source_id),
  upstream_ver   TEXT,                       -- provider's updated_at / version
  checksum       TEXT NOT NULL,
  record_count   INTEGER NOT NULL,
  status         TEXT NOT NULL CHECK (status IN ('staged','published','rejected','rolled_back')),
  reason         TEXT,
  fetched_at     TEXT NOT NULL,
  UNIQUE (source_id, checksum)               -- re-running the same file is a no-op
);

CREATE TABLE raw_record (
  snapshot_id  INTEGER NOT NULL REFERENCES snapshot(snapshot_id),
  external_key TEXT NOT NULL,
  payload      TEXT NOT NULL,                -- JSON exactly as received
  record_hash  TEXT NOT NULL,
  PRIMARY KEY (snapshot_id, external_key)
);

-- ---------- Canonical layer: our IDs, provider-independent ----------
CREATE TABLE card (
  card_id      TEXT PRIMARY KEY,             -- issued by MTG Companion
  status       TEXT NOT NULL CHECK (status IN ('active','retired')),
  current_hash TEXT NOT NULL
);

CREATE TABLE card_version (                  -- history: one row per change, enables rollback and as-of reads
  card_id      TEXT NOT NULL REFERENCES card(card_id),
  snapshot_id  INTEGER NOT NULL REFERENCES snapshot(snapshot_id),
  fields       TEXT NOT NULL,                -- canonical JSON
  field_hash   TEXT NOT NULL,
  valid_to_snapshot INTEGER,                 -- NULL = current
  PRIMARY KEY (card_id, snapshot_id)
);

CREATE TABLE external_id (
  entity_type   TEXT NOT NULL,               -- 'card', 'printing', ...
  entity_id     TEXT NOT NULL,
  source_id     TEXT NOT NULL REFERENCES source(source_id),
  id_type       TEXT NOT NULL,               -- 'oracle_id', 'mtgjson_name', ...
  external_value TEXT NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('active','superseded','retired')),
  match_method  TEXT NOT NULL CHECK (match_method IN ('provider_id','cross_reference','rule','manual')),
  match_confidence REAL NOT NULL,
  first_seen_snapshot INTEGER NOT NULL,
  last_seen_snapshot  INTEGER NOT NULL,
  UNIQUE (source_id, id_type, external_value)
);

CREATE TABLE reconciliation_issue (          -- review queue: nothing ambiguous merges automatically
  issue_id    INTEGER PRIMARY KEY,
  snapshot_id INTEGER NOT NULL,
  kind        TEXT NOT NULL CHECK (kind IN ('unmatched','field_conflict','id_change')),
  entity_id   TEXT,
  detail      TEXT NOT NULL,
  resolved    INTEGER NOT NULL DEFAULT 0
);

-- ---------- Derived layer: never presented without method + inputs ----------
CREATE TABLE derived_value (
  entity_id   TEXT NOT NULL REFERENCES card(card_id),
  metric      TEXT NOT NULL,
  value       REAL,
  method_key  TEXT NOT NULL,
  method_ver  TEXT NOT NULL,
  input_snapshot INTEGER NOT NULL,
  confidence  TEXT,
  needs_recompute INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (entity_id, metric, method_key, method_ver),
  FOREIGN KEY (method_key, method_ver) REFERENCES method(method_key, version)
);
