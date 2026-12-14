"""M2 full-size measurements: stream-parse cost, field coverage, and Scryfall <-> MTGJSON reconciliation."""
import gzip
import json
import resource
import sys
import time
from collections import Counter
from pathlib import Path

D = Path(sys.argv[1])


def peak_mb():
    return resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024


def stream(path):
    with gzip.open(path, "rt", encoding="utf-8") as f:
        for line in f:
            line = line.strip().rstrip(",")
            if line and line not in ("[", "]"):
                yield json.loads(line)


out = {}

# 1. Scryfall Oracle Cards (streamed)
t = time.time()
oracle = {}
fields = Counter()
layouts = Counter()
eligible = 0
for c in stream(D / "oracle_cards.jsonl.gz"):
    for k in ("game_changer", "edhrec_rank", "prices", "color_identity", "card_faces", "keywords", "legalities"):
        if k in c and c[k] is not None:
            fields[k] += 1
    layouts[c.get("layout")] += 1
    tl = c.get("type_line", "")
    text = c.get("oracle_text", "") or " ".join(f.get("oracle_text", "") for f in c.get("card_faces", []) or [])
    if c.get("legalities", {}).get("commander") == "legal" and (
            ("Legendary" in tl and "Creature" in tl.split("//")[0]) or "can be your commander" in text):
        eligible += 1
    oracle[c["oracle_id"]] = {
        "ci": "".join(sorted(c.get("color_identity", []))),
        "mv": float(c.get("cmc", 0) or 0),
        "cmd": c.get("legalities", {}).get("commander"),
        "kw": sorted(c.get("keywords", [])),
        "gc": c.get("game_changer"),
        "name": c.get("name"),
        "layout": c.get("layout"),
    }
gc_true = sum(1 for v in oracle.values() if v["gc"] is True)
out["scryfall_oracle"] = {
    "records": len(oracle), "seconds": round(time.time() - t, 1), "peak_rss_mb_after": round(peak_mb()),
    "field_coverage": dict(fields), "game_changer_true": gc_true, "commander_eligible_estimate": eligible,
    "top_layouts": layouts.most_common(6),
}

# 2. Scryfall Default Cards (streamed, count only — printings)
t = time.time()
n = 0
langs = Counter()
for c in stream(D / "default_cards.jsonl.gz"):
    n += 1
    langs[c.get("lang")] += 1
out["scryfall_default"] = {"records": n, "seconds": round(time.time() - t, 1), "peak_rss_mb_after": round(peak_mb()),
                           "top_langs": langs.most_common(3)}

# 3. Rulings (streamed)
t = time.time()
r_n, r_ids, r_src = 0, set(), Counter()
for r in stream(D / "rulings.jsonl.gz"):
    r_n += 1
    r_ids.add(r.get("oracle_id"))
    r_src[r.get("source")] += 1
out["scryfall_rulings"] = {"records": r_n, "cards_with_rulings": len(r_ids), "by_source": dict(r_src),
                           "seconds": round(time.time() - t, 1)}

# 4. MTGJSON AtomicCards (single JSON document: whole-file load)
t = time.time()
with gzip.open(D / "AtomicCards.json.gz", "rt", encoding="utf-8") as f:
    atomic = json.load(f)
load_s = round(time.time() - t, 1)
mj_keys = Counter()
mj = {}
no_ref = 0
for name, faces in atomic["data"].items():
    f0 = faces[0]
    mj_keys.update(k for k in f0.keys() if "ame" in k and "hanger" in k)
    oid = f0.get("identifiers", {}).get("scryfallOracleId")
    if not oid:
        no_ref += 1
        continue
    mj[oid] = {
        "ci": "".join(sorted(f0.get("colorIdentity", []))),
        "mv": float(f0.get("manaValue", 0) or 0),
        "cmd": (f0.get("legalities", {}).get("commander") or "not_legal").lower(),
        "kw": sorted(f0.get("keywords", [])),
        "gc": f0.get("isGameChanger"),
        "name": name,
    }
out["mtgjson_atomic"] = {"meta": atomic.get("meta"), "names": len(atomic["data"]), "load_seconds": load_s,
                         "peak_rss_mb_after": round(peak_mb()), "without_scryfall_oracle_id": no_ref,
                         "game_changer_like_keys": dict(mj_keys)}
del atomic

# 5. Reconciliation on oracle id
both = set(oracle) & set(mj)
conflicts = Counter()
examples = {}
for oid in both:
    a, b = oracle[oid], mj[oid]
    for k in ("ci", "mv", "cmd", "kw", "gc"):
        if k == "gc" and b[k] is None:
            continue
        av, bv = a[k], b[k]
        if k == "gc":
            av = bool(av)
            bv = bool(bv)
        if av != bv:
            conflicts[k] += 1
            examples.setdefault(k, (a["name"], av, bv))
out["reconciliation"] = {
    "scryfall_oracle_ids": len(oracle), "mtgjson_with_ref": len(mj), "matched": len(both),
    "only_in_scryfall": len(set(oracle) - set(mj)), "only_in_mtgjson": len(set(mj) - set(oracle)),
    "conflicts_by_field": dict(conflicts), "example_per_field": examples,
    "only_in_scryfall_layouts": Counter(oracle[o]["layout"] for o in set(oracle) - set(mj)).most_common(6),
}
print(json.dumps(out, indent=1, ensure_ascii=False))
