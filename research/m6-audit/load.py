import gzip, json, sys
def load(path):
    d = json.load(gzip.open(path))
    ix = {k: i for i, k in enumerate(d["columns"])}
    cards = []
    for r in d["rows"]:
        if r[ix["commanderLegality"]] != "legal":
            continue
        cards.append({"name": r[ix["name"]], "faces": r[ix["faces"]], "identity": r[ix["identity"]] or "",
                      "role": r[ix["commanderRole"]], "gc": r[ix["gameChanger"]], "mv": r[ix["manaValue"]]})
    return cards
