from __future__ import annotations

import re
import unicodedata
from collections.abc import Iterable

from .stated_figures import (
    StatedQuantity,
    element_formulas_in,
    quantities_in,
    quantity_supported,
    rounded_from,
)
from .storable import storable_text

__all__ = [
    "FACT_QUOTE_MIN_CHARS",
    "FORMULA",
    "QUOTE_MIN_CHARS",
    "QUOTE_OVERLAP_MIN",
    "content_stem",
    "content_stems",
    "content_words",
    "figures_in",
    "fold_digits",
    "formulas_in",
    "match_key",
    "normalise_quote_lines",
    "normalise_quote_text",
    "numbers_in",
    "occurs_in_key",
    "quote_chars",
    "quote_found",
    "quote_key",
    "quote_occurs",
    "quote_overlap",
    "reread_found",
    "rounded_figures",
    "short_fact_quote",
    "spans_in_key",
    "states_value",
    "trivial_quote",
    "unsupported_figures",
    "without_digit_formulas",
]

QUOTE_MIN_CHARS = 20
FACT_QUOTE_MIN_CHARS = 25
QUOTE_OVERLAP_MIN = 0.5
STEM_CHARS = 4

SOFT_HYPHEN = chr(0x00AD)
PIPE = "|"
ESCAPED_PIPE = "\\" + PIPE
DASH_CODEPOINTS = (0x2010, 0x2011, 0x2012, 0x2013, 0x2014, 0x2212)
SINGLE_QUOTE_CODEPOINTS = (0x2018, 0x2019, 0x201A, 0x201B)
DOUBLE_QUOTE_CODEPOINTS = (0x201C, 0x201D, 0x201E, 0x201F)
TYPOGRAPHIC = str.maketrans(
    {chr(c): "-" for c in DASH_CODEPOINTS}
    | {chr(c): "'" for c in SINGLE_QUOTE_CODEPOINTS}
    | {chr(c): '"' for c in DOUBLE_QUOTE_CODEPOINTS}
)
ARABIC_DECIMAL_SEPARATOR = chr(0x066B)
ARABIC_THOUSANDS_SEPARATOR = chr(0x066C)
NUMERAL_SEPARATORS = str.maketrans({ARABIC_DECIMAL_SEPARATOR: ".", ARABIC_THOUSANDS_SEPARATOR: ","})
LINE_BREAK_HYPHEN = re.compile(r"(\w)-[ \t]*\r?\n\s*(\w)")
WHITESPACE = re.compile(r"\s+")
FORMULA = re.compile(r"(?<![A-Za-z0-9])(?:[A-Z][a-z]?\d*|\((?:[A-Z][a-z]?\d*)+\)\d*)+(?![A-Za-z0-9])")
NUMBER = re.compile(r"\d+(?:[.,]\d+)*")
WORD_HYPHEN = re.compile(r"(?<=[^\W\d_])-(?=[^\W\d_])")
CONTENT_WORD = re.compile(r"[^\W\d_]{4,}")
OPEN_BOUNDARY = r"(?<!\w)(?<!\d[.,])"
CLOSE_BOUNDARY = r"(?!\w)(?![.,]\d)"
SPLIT_HYPHEN = re.compile(r"(?<=[^\W\d_])(?: - |- | -)(?=[^\W\d_])")
SPACE_BEFORE_PUNCTUATION = re.compile(r"(?<=[^\W\d_]) (?=[,;:.!?](?!\d))")
SPLIT_WORD = re.compile(r"(?<![^\W_'])([a-z]+) (?=([a-z]+)(?![^\W_]))")
VOWEL = re.compile("[aeiouy]")
LETTERS_AT_END = re.compile(r"[^\W\d_]*\Z")
LETTERS_AT_START = re.compile(r"\A[^\W\d_]*")
FIGURE_BEFORE = re.compile(r"\d[^\w]*\Z")
FIGURE_AFTER = re.compile(r"\A[^\w]*\d")
ONE_LETTER_WORDS = frozenset("aio")
STOP_WORDS = frozenset(
    {
        "about",
        "after",
        "also",
        "been",
        "before",
        "being",
        "both",
        "could",
        "does",
        "done",
        "each",
        "from",
        "have",
        "having",
        "into",
        "more",
        "most",
        "much",
        "must",
        "only",
        "onto",
        "other",
        "over",
        "same",
        "should",
        "some",
        "such",
        "than",
        "that",
        "their",
        "them",
        "then",
        "there",
        "these",
        "they",
        "this",
        "those",
        "through",
        "under",
        "very",
        "were",
        "what",
        "when",
        "where",
        "which",
        "while",
        "will",
        "with",
        "within",
        "would",
        "your",
    }
)


def normalise_quote_lines(text: str) -> list[str]:
    folded = unicodedata.normalize("NFKC", storable_text(text)).replace(SOFT_HYPHEN, "")
    joined = LINE_BREAK_HYPHEN.sub(r"\1\2", folded).translate(TYPOGRAPHIC)
    return [line for line in (WHITESPACE.sub(" ", raw).strip() for raw in joined.splitlines()) if line]


def normalise_quote_text(text: str) -> str:
    return " ".join(normalise_quote_lines(text))


def quote_key(text: str) -> str:
    return WORD_HYPHEN.sub("", normalise_quote_text(text).replace(ESCAPED_PIPE, PIPE))


def match_key(text: str) -> str:
    return quote_key(text.casefold())


def quote_found(quote: str, key: str) -> bool:
    return occurs_in_key(quote.casefold(), key)


def quote_occurs(quote: str, text: str) -> bool:
    return occurs_in_key(quote, quote_key(text))


def reread_found(quote: str, key: str) -> bool:
    if quote_found(quote, key):
        return True
    needle = match_key(quote)
    gaps = _earlier_spacings(needle)
    if not gaps:
        return False
    pieces, done = [], 0
    for start, end, pattern in sorted(gaps):
        pieces += [re.escape(needle[done:start]), pattern]
        done = end
    pieces.append(re.escape(needle[done:]))
    return _within_words(needle, "".join(pieces)).search(key) is not None


def _earlier_spacings(needle: str) -> list[tuple[int, int, str]]:
    hyphens = [
        (*found.span(), "(?: ?- ?)?")
        for found in SPLIT_HYPHEN.finditer(needle)
        if not _beside_a_figure(
            LETTERS_AT_END.sub("", needle[: found.start()]), LETTERS_AT_START.sub("", needle[found.end() :])
        )
    ]
    punctuation = [(*found.span(), " ?") for found in SPACE_BEFORE_PUNCTUATION.finditer(needle)]
    words = [
        (found.end(1), found.end(1) + 1, " ?")
        for found in SPLIT_WORD.finditer(needle)
        if (_fragment(found[1]) or _fragment(found[2]))
        and not _beside_a_figure(needle[: found.start(1)], needle[found.end(2) :])
    ]
    return [*hyphens, *punctuation, *words]


def _beside_a_figure(before: str, after: str) -> bool:
    return FIGURE_BEFORE.search(before) is not None or FIGURE_AFTER.search(after) is not None


def _fragment(letters: str) -> bool:
    if len(letters) == 1:
        return letters not in ONE_LETTER_WORDS
    return VOWEL.search(letters) is None


def occurs_in_key(quote: str, key: str) -> bool:
    needle = quote_key(quote)
    start = key.find(needle) if needle else -1
    return start >= 0 and _bounded(needle).search(key, start) is not None


def spans_in_key(quote: str, key: str) -> list[tuple[int, int]]:
    needle = quote_key(quote)
    return [found.span() for found in _bounded(needle).finditer(key)] if needle else []


def _bounded(needle: str) -> re.Pattern[str]:
    return _within_words(needle, re.escape(needle))


def _within_words(needle: str, body: str) -> re.Pattern[str]:
    opening = OPEN_BOUNDARY if needle[0].isalnum() else ""
    closing = CLOSE_BOUNDARY if needle[-1].isalnum() else ""
    return re.compile(opening + body + closing)


def trivial_quote(quote: str) -> bool:
    return len(quote_key(quote)) < QUOTE_MIN_CHARS


def quote_chars(quote: str) -> int:
    return len(normalise_quote_text(quote))


def short_fact_quote(quote: str) -> bool:
    return quote_chars(quote) < FACT_QUOTE_MIN_CHARS


def quote_overlap(text: str, quotes: Iterable[str]) -> float:
    wanted = content_stems(text)
    if not wanted:
        return 0.0
    found = {stem for quote in quotes for stem in content_stems(quote)}
    return len(wanted & found) / len(wanted)


def fold_digits(text: str) -> str:
    return "".join(_ascii_digit(ch) for ch in text.translate(NUMERAL_SEPARATORS))


def formulas_in(text: str) -> list[str]:
    folded = _figure_text(text)
    return list(
        dict.fromkeys(m.group() for m in FORMULA.finditer(folded) if any(c.isdigit() for c in m.group()))
    )


def numbers_in(text: str) -> list[str]:
    rest = FORMULA.sub(" ", _figure_text(text))
    return list(dict.fromkeys(m.group().replace(",", "") for m in NUMBER.finditer(rest)))


def states_value(text: str, value: float) -> bool:
    for figure in numbers_in(text):
        try:
            if float(figure) == value:
                return True
        except ValueError:
            continue
    return False


def figures_in(text: str) -> list[str]:
    return list(dict.fromkeys([*formulas_in(text), *numbers_in(text)]))


def unsupported_figures(text: str, cited_texts: Iterable[str]) -> list[str]:
    cited = [_figure_text(each) for each in cited_texts]
    said = _figure_text(text)
    held = _held_quantities(cited)
    formulas = {formula for each in cited for formula in [*formulas_in(each), *element_formulas_in(each)]}
    numbers = [
        quantity.number
        for quantity in quantities_in(without_digit_formulas(said))
        if not quantity_supported(quantity, held)
    ]
    shapes = [f for f in [*formulas_in(said), *element_formulas_in(said)] if f not in formulas]
    return list(dict.fromkeys([*shapes, *numbers]))


def rounded_figures(text: str, cited_texts: Iterable[str]) -> list[str]:
    held = _held_quantities([_figure_text(each) for each in cited_texts])
    found = [
        (quantity, rounded)
        for quantity in quantities_in(without_digit_formulas(_figure_text(text)))
        if (rounded := rounded_from(quantity, held)) is not None
    ]
    return list(dict.fromkeys(f"{_shown(quantity)} rounds {_shown(rounded)}" for quantity, rounded in found))


def _held_quantities(cited: Iterable[str]) -> list[StatedQuantity]:
    return [quantity for each in cited for quantity in quantities_in(without_digit_formulas(each))]


def _shown(quantity: StatedQuantity) -> str:
    return f"{quantity.number} {quantity.unit}".strip()


def without_digit_formulas(text: str) -> str:
    return FORMULA.sub(lambda match: " " if any(c.isdigit() for c in match.group()) else match.group(), text)


def content_words(text: str) -> list[str]:
    words = (word.casefold() for word in CONTENT_WORD.findall(quote_key(text)))
    return [word for word in words if word not in STOP_WORDS]


def content_stems(text: str) -> set[str]:
    return {content_stem(word) for word in content_words(text)}


def content_stem(word: str) -> str:
    return word.casefold()[:STEM_CHARS]


def _figure_text(text: str) -> str:
    return fold_digits(normalise_quote_text(text))


def _ascii_digit(char: str) -> str:
    value = unicodedata.decimal(char, None)
    return char if value is None else str(value)
