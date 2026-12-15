"""Canonical store (SQLite now; the schema ports to PostgreSQL in M4b).

Holds the source registry, input snapshots, internal IDs with their external ID
map, canonical card/printing rows (with a content hash for diffs), and the
reconciliation queue. The web bundle is generated from this store's contents.
"""
from __future__ import annotations

import json
import sqlite3
from pathlib import Path

SCHEMA = """
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS source (
  source_id TEXT PRIMARY KEY, provider TEXT NOT NULL, role TEXT NOT NULL,
  terms_url TEXT, attribution TEXT, precedence INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS snapshot (
  snapshot_id INTEGER PRIMARY KEY, build_id TEXT NOT NULL,
  source_id TEXT NOT NULL REFERENCES source(source_id),
  file_name TEXT NOT NULL, upstream_ver TEXT, sha256 TEXT NOT NULL, record_count INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('staged','published','rejected','held')), reason TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS external_id (
  provider TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('card','printing')), external_ref TEXT NOT NULL,
  internal_id TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', match_method TEXT NOT NULL,
  PRIMARY KEY (provider, kind, external_ref)
);
CREATE TABLE IF NOT EXISTS card (
  card_id TEXT PRIMARY KEY, status TEXT NOT NULL CHECK (status IN ('active','retired')),
  name TEXT NOT NULL, content_hash TEXT NOT NULL, canonical TEXT NOT NULL, last_build TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS printing (
  printing_id TEXT PRIMARY KEY, card_id TEXT NOT NULL REFERENCES card(card_id),
  status TEXT NOT NULL CHECK (status IN ('active','retired')), canonical TEXT NOT NULL, last_build TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS reconciliation_issue (
  build_id TEXT NOT NULL, card_id TEXT, field TEXT NOT NULL, primary_value TEXT, secondary_value TEXT,
  status TEXT NOT NULL DEFAULT 'open'
);
CREATE TABLE IF NOT EXISTS build (
  build_id TEXT PRIMARY KEY, status TEXT NOT NULL, created_at TEXT NOT NULL, summary TEXT NOT NULL
);
"""


class Store:
    def __init__(self, path: str | Path):
        self.db = sqlite3.connect(str(path))
        self.db.executescript(SCHEMA)

    def has_build(self, build_id: str) -> bool:
        return self.db.execute('SELECT 1 FROM build WHERE build_id=?', (build_id,)).fetchone() is not None

    def id_rows(self):
        return self.db.execute('SELECT provider, kind, external_ref, internal_id FROM external_id').fetchall()

    def active_card_ids(self) -> set[str]:
        return {r[0] for r in self.db.execute("SELECT card_id FROM card WHERE status='active'")}

    def canonical_of(self, ids: list[str]) -> dict[str, dict]:
        out = {}
        for i in range(0, len(ids), 500):
            chunk = ids[i:i + 500]
            q = f"SELECT card_id, canonical FROM card WHERE card_id IN ({','.join('?' * len(chunk))})"
            out.update({k: json.loads(v) for k, v in self.db.execute(q, chunk)})
        return out

    def card_hashes(self) -> dict[str, str]:
        return dict(self.db.execute("SELECT card_id, content_hash FROM card WHERE status='active'"))

    def record_snapshot(self, build_id, source_id, file_name, upstream, sha, count, status, reason, now):
        self.db.execute('INSERT INTO snapshot (build_id, source_id, file_name, upstream_ver, sha256, record_count, status, reason, created_at) VALUES (?,?,?,?,?,?,?,?,?)',
                        (build_id, source_id, file_name, upstream, sha, count, status, reason, now))

    def publish(self, build_id, now, sources, cards, printings, id_rows, issues, summary):
        """One transaction: either the whole build lands or nothing does."""
        with self.db:
            for s in sources:
                self.db.execute('INSERT OR REPLACE INTO source VALUES (?,?,?,?,?,?)',
                                (s['key'], s['provider'], s['role'], s['termsUrl'], s['attribution'], s['precedence']))
                self.record_snapshot(build_id, s['key'], s['file'], s['upstreamVersion'], s['sha256'], s['records'], 'staged', None, now)
            self.db.executemany(
                "INSERT INTO external_id (provider, kind, external_ref, internal_id, match_method) VALUES (?,?,?,?,'minted') "
                'ON CONFLICT DO NOTHING', list(id_rows))
            live = {c['id'] for c in cards}
            self.db.executemany(
                'INSERT INTO card VALUES (?,?,?,?,?,?) ON CONFLICT(card_id) DO UPDATE SET status=excluded.status, name=excluded.name, '
                'content_hash=excluded.content_hash, canonical=excluded.canonical, last_build=excluded.last_build',
                [(c['id'], 'active', c['name'], c['hash'], json.dumps(c['canonical'], sort_keys=True), build_id) for c in cards])
            retired = self.active_card_ids() - live
            self.db.executemany("UPDATE card SET status='retired' WHERE card_id=?", [(r,) for r in retired])
            self.db.executemany(
                'INSERT INTO printing VALUES (?,?,?,?,?) ON CONFLICT(printing_id) DO UPDATE SET status=excluded.status, '
                'canonical=excluded.canonical, last_build=excluded.last_build',
                [(p['id'], p['cardId'], 'active', json.dumps(p['canonical'], sort_keys=True), build_id) for p in printings])
            livep = {p['id'] for p in printings}
            oldp = {r[0] for r in self.db.execute("SELECT printing_id FROM printing WHERE status='active'")}
            self.db.executemany("UPDATE printing SET status='retired' WHERE printing_id=?", [(r,) for r in oldp - livep])
            self.db.executemany('INSERT INTO reconciliation_issue (build_id, card_id, field, primary_value, secondary_value) VALUES (?,?,?,?,?)',
                                [(build_id, i['cardId'], i['field'], str(i['primary']), str(i['secondary'])) for i in issues])
            self.db.execute("UPDATE snapshot SET status='published' WHERE build_id=?", (build_id,))
            self.db.execute('INSERT INTO build VALUES (?,?,?,?)', (build_id, 'published', now, json.dumps(summary, sort_keys=True)))
        return len(retired)

    def close(self):
        self.db.close()
