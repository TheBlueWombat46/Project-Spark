"""Download the documented source files and record them in sources.lock.json.

    python3 -I -m mtgc_catalog.fetch download DIR   # Scryfall Oracle + Default Cards, MTGJSON AtomicCards
    python3 -I -m mtgc_catalog.fetch lock DIR       # record files already in DIR (uses DIR/bulk-index.json if present)

Scryfall asks every API request to send a User-Agent and an Accept header. The
User-Agent names the app only: never put personal details in request headers.
Bulk files come from Scryfall's own download links (no rate limit applies to them).
"""
from __future__ import annotations

import datetime as dt
import hashlib
import json
import sys
import urllib.request
from pathlib import Path

UA = 'MTGCompanion-catalog/0.1'
HEADERS = {'User-Agent': UA, 'Accept': 'application/json;q=0.9,*/*;q=0.8'}
BULK_INDEX = 'https://api.scryfall.com/bulk-data'
MTGJSON_ATOMIC = 'https://mtgjson.com/api/v5/AtomicCards.json.gz'
FILES = {
    'scryfall-oracle': ('oracle_cards', 'oracle_cards.jsonl.gz'),
    'scryfall-default': ('default_cards', 'default_cards.jsonl.gz'),
    'scryfall-rulings': ('rulings', 'rulings.jsonl.gz'),  # optional for builds; M4b item 3
}


def _get(url: str) -> bytes:
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=300) as r:
        return r.read()


def _sha(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, 'rb') as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def _index_entries(index: dict) -> dict:
    return {d['type']: d for d in index.get('data', [])}


def write_lock(d: Path, entries: list[dict]):
    (d / 'sources.lock.json').write_text(json.dumps({'files': entries}, indent=1))


def download(d: Path):
    d.mkdir(parents=True, exist_ok=True)
    index = json.loads(_get(BULK_INDEX))
    (d / 'bulk-index.json').write_text(json.dumps(index, indent=1))
    entries = []
    now = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    for role, (kind, name) in FILES.items():
        e = _index_entries(index)[kind]
        url = e.get('jsonl_download_uri') or e['download_uri']
        (d / name).write_bytes(_get(url))
        entries.append({'role': role, 'file': name, 'url': url, 'upstreamVersion': e['updated_at'], 'sha256': _sha(d / name), 'fetchedAt': now})
    blob = _get(MTGJSON_ATOMIC)
    expected = _get(MTGJSON_ATOMIC + '.sha256').decode().split()[0]
    if hashlib.sha256(blob).hexdigest() != expected:
        raise SystemExit('MTGJSON AtomicCards checksum does not match its published .sha256')
    (d / 'AtomicCards.json.gz').write_bytes(blob)
    entries.append({'role': 'mtgjson-atomic', 'file': 'AtomicCards.json.gz', 'url': MTGJSON_ATOMIC, 'upstreamVersion': None,
                    'sha256': hashlib.sha256(blob).hexdigest(), 'fetchedAt': now})
    write_lock(d, entries)


def lock_existing(d: Path):
    idx = _index_entries(json.loads((d / 'bulk-index.json').read_text())) if (d / 'bulk-index.json').exists() else {}
    entries = []
    for role, (kind, name) in FILES.items():
        if (d / name).exists():
            e = idx.get(kind, {})
            entries.append({'role': role, 'file': name, 'url': e.get('jsonl_download_uri') or e.get('download_uri'),
                            'upstreamVersion': e.get('updated_at'), 'sha256': _sha(d / name), 'fetchedAt': None})
    for name in ('AtomicCards.json.gz', 'AtomicCards.json'):
        if (d / name).exists():
            entries.append({'role': 'mtgjson-atomic', 'file': name, 'url': MTGJSON_ATOMIC, 'upstreamVersion': None,
                            'sha256': _sha(d / name), 'fetchedAt': None})
            break
    write_lock(d, entries)


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[1] not in ('download', 'lock'):
        raise SystemExit(__doc__)
    (download if sys.argv[1] == 'download' else lock_existing)(Path(sys.argv[2]))
