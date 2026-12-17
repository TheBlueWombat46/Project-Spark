"""M6 phase 6.1 data audit: rules-text patterns for strategy support (research only, not app code).

Each pattern decides whether a Commander-legal card *supports* a strategy, from Oracle text and type line only.
Version 0.2 — 17 Dec 2026 (after the first recall check).
"""
import re

def _t(card):  # lower-cased oracle text of all faces
    return "\n".join((f[3] or "") for f in card["faces"]).lower()

def _types(card):
    return " ".join((f[2] or "") for f in card["faces"]).lower()

def typal(sub):
    def f(c):
        return (sub in _types(c)) or ("changeling" in _t(c)) or (f"{sub} spell" in _t(c)) or (re.search(rf"\b{sub}s?\b", _t(c)) is not None)
    return f

def legends(c):
    return "legendary" in _types(c) or "legendary" in _t(c)

TOKENS = re.compile(r"\bcreates? (?:a|an|one|two|three|four|five|x|that many|[a-z]+) .*?tokens?\b")
ARISTO = re.compile(r"whenever (?:this creature or )?(?:a|another|one or more) (?:nontoken )?creatures?[^.]*?\bdies?\b|whenever equipped creature dies|sacrifice (?:a|another|any number of) (?:creature|artifact or creature)|whenever you sacrifice")
LANDS = re.compile(r"landfall|whenever a land (?:you control )?enters|whenever one or more lands (?:you control )?enter|play an additional land|play (?:two|three) additional lands|additional land on each|put (?:a|up to (?:one|two|three)|that|those|any number of) (?:basic )?(?:land|forest|plains|island|swamp|mountain)[^.]* onto the battlefield|search your library for[^.]*?(?:land|forest|plains|island|swamp|mountain) cards?[^.]*?onto the battlefield|lands? cards? from your graveyard (?:to|onto) the battlefield")
STAX = re.compile(r"cost \{\d\} more|costs? \{\d\} more|cost [a-z]+ more to cast|don't untap|doesn't untap|can't untap|untap (?:only|no more than)|can't cast more than|can't cast (?:noncreature )?spells|each player can't|(?:your )?opponents can't|can't be cast|spells? (?:your opponents cast )?cost .* more|(?:opponents? control|your opponents control|each opponent controls)[^.]*enters? (?:the battlefield )?tapped|enter(?:s)? the battlefield tapped under an opponent|can't search|can't draw more than|skip (?:their|your|his or her) untap|whenever an opponent casts[^.]*unless (?:that player|they) pays?|can\'t attack you[^.]*unless|don\'t cause abilities to trigger|whenever an opponent draws[^.]*may pay")
BLINK = re.compile(r"exile (?:this creature|this permanent|target|another target|up to (?:one|two) (?:other )?target|two target|it|each|all|any number of)[^.]*?(?:\. |, )?(?:then )?return (?:it|that card|them|those cards|the exiled card|each card exiled this way)[^.]*to the battlefield|return (?:it|that card|them|those cards|the exiled cards?) to the battlefield under (?:its|their) owner's control")
HUG = re.compile(r"each player (?:draws|may draw|may put|adds|gains|creates)|each other player (?:draws|may draw|creates|gains)|each opponent (?:draws|may draw|creates|gains)|target (?:player|opponent) (?:draws|may draw|creates|gains|puts)|each player may|that player may draw|an opponent (?:draws|creates)|(?:that creature\'s|its|target creature\'s) controller[^.]*creates|you and (?:that|target) (?:player|opponent) each")

def text(rx):
    return lambda c: rx.search(_t(c)) is not None

def targeted_pump(c):
    # Zada-style: an instant or sorcery that can target a creature you control (any single creature target that isn't restricted to opponents)
    ty = _types(c)
    if "instant" not in ty and "sorcery" not in ty:
        return False
    t = _t(c)
    if not re.search(r"\btarget (?:attacking |blocking |tapped |untapped |nonblack |legendary )?creature\b(?! (?:an opponent controls|you don't control|your opponents control))|target creatures you control", t):
        return False
    # exclude obvious removal: destroy / exile / damage to target creature with no positive effect
    if re.search(r"(destroy|exile|deals? \d+ damage to|deals x damage to|-\d+/-\d+) (?:up to one )?target creature", t) and not re.search(r"gets? \+|gains?|untap target|draw a card", t):
        return False
    return True

STRATEGIES = {
    "Goblins": typal("goblin"),
    "Vampires": typal("vampire"),
    "Legends": legends,
    "Tokens": text(TOKENS),
    "Aristocrats": text(ARISTO),
    "Lands": text(LANDS),
    "Stax": text(STAX),
    "Blink": text(BLINK),
    "Group hug": text(HUG),
    "Targeted spells (Zada)": targeted_pump,
}
