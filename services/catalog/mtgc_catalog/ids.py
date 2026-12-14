"""Internal identifiers (M2 P1).

Internal IDs are ours. Provider IDs live only in the external_id map. A new card
gets an ID minted deterministically from the first source that introduced it, so a
rebuild from the same files reproduces the same IDs. Once stored, the map is the
authority: if a provider later changes its identifier, the reconciliation step
re-points the external_id row and the internal ID does not change.
"""
from __future__ import annotations

import base64
import uuid

_NS = uuid.UUID('6f1d1c64-5b8e-4f0a-9d7e-4d544743c0a1')  # MTG Companion namespace


def _mint(prefix: str, key: str) -> str:
    raw = uuid.uuid5(_NS, key).bytes[:10]
    return prefix + base64.b32encode(raw).decode().lower().rstrip('=')


def mint_card_id(provider: str, ref: str) -> str:
    return _mint('c', f'{provider}:card:{ref}')


def mint_printing_id(provider: str, ref: str) -> str:
    return _mint('p', f'{provider}:printing:{ref}')


class IdMap:
    """external (provider, kind, ref) -> internal id. Seeded from the store when it exists."""

    def __init__(self, rows: list[tuple[str, str, str, str]] | None = None):
        self._m: dict[tuple[str, str, str], str] = {}
        for provider, kind, ref, internal in rows or []:
            self._m[(provider, kind, ref)] = internal
        self.minted = 0

    def card(self, provider: str, ref: str) -> str:
        k = (provider, 'card', ref)
        if k not in self._m:
            self._m[k] = mint_card_id(provider, ref)
            self.minted += 1
        return self._m[k]

    def printing(self, provider: str, ref: str) -> str:
        k = (provider, 'printing', ref)
        if k not in self._m:
            self._m[k] = mint_printing_id(provider, ref)
            self.minted += 1
        return self._m[k]

    def rows(self):
        for (provider, kind, ref), internal in sorted(self._m.items()):
            yield provider, kind, ref, internal
