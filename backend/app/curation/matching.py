from __future__ import annotations

from collections.abc import Iterable

from app.research.quotes import match_key, quote_found

__all__ = ["stated_in"]


def stated_in(words: str, texts: Iterable[str]) -> bool:
    return any(quote_found(words, match_key(text)) for text in texts)
