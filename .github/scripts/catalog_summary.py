"""Writes the catalog run summary (Markdown) for the GitHub Actions run page.

Usage: catalog_summary.py MANIFEST [BUILD_ERRORS_FILE]
Shows what changed since the live catalog, official Game Changer / legality updates, and why a run stopped.
"""
import json
import sys
from pathlib import Path


def names(items, limit=25):
    shown = ', '.join(items[:limit])
    return shown + (f' and {len(items) - limit} more' if len(items) > limit else '')


def main(manifest_path, errors_path=None):
    errors = Path(errors_path).read_text().strip() if errors_path and Path(errors_path).exists() else ''
    stop = next((ln for ln in errors.splitlines() if ln.startswith(('HELD:', 'REJECTED:'))), '')
    print('## Catalog')
    if stop:
        kind, _, why = stop.partition(':')
        print(f"**Stopped ({'safety hold' if kind == 'HELD' else 'rejected'}).** The live site keeps its current catalog.\n")
        print(f'> {why.strip()}\n')
        if kind == 'HELD':
            print('After checking the change, run this workflow by hand with “Accept the hold” ticked.')
        return
    p = Path(manifest_path)
    if not p.exists():
        print('No catalog was built in this run (an earlier step failed). The live site keeps its current catalog.')
        return
    m = json.loads(p.read_text())
    c, d = m['counts'], m['diff']
    print(f"Build `{m['buildId']}` · data as of {m['asOf'][:16].replace('T', ' ')} UTC\n")
    print(f"{c['cards']:,} cards · {c['commanders']:,} commanders · {c['printings']:,} printings · {c.get('rulings', 0):,} rulings\n")
    pr = m.get('profiles')
    if pr:
        print(f"Commander profiles ({pr['method']}): {pr['curated']:,} curated · {pr.get('computed', 0):,} computed "
              f"({pr.get('resilienceNeedsPerson', 0):,} need a person for resilience; "
              f"{pr.get('withSuggestedStrategies', 0):,} with suggested strategies)\n")
        if pr['stale']:
            print(f"**Profiles to re-check, card changed ({len(pr['stale'])}):** {names(pr['stale'])}\n")
        if pr['orphaned']:
            print(f"**Profiles whose card left the catalog ({len(pr['orphaned'])}):** {names(pr['orphaned'])}\n")
    if not d.get('previous'):
        print('Not compared with a previous catalog.')
        return
    pct = d['removed'] / d['previous'] * 100
    print('| Since the live catalog | Cards |\n|---|---:|')
    print(f"| Added | {d['added']:,} |\n| Changed | {d['changed']:,} |\n| Removed | {d['removed']:,} ({pct:.2f}%; hold at 0.5%) |\n")
    for key, label in (('gameChangerChanged', 'Game Changer list updates'), ('legalityChanged', 'Commander legality updates'),
                       ('removedNames', 'Removed')):
        if d.get(key):
            print(f"**{label} ({len(d[key])}):** {names(d[key])}\n")


if __name__ == '__main__':
    main(*sys.argv[1:3])
