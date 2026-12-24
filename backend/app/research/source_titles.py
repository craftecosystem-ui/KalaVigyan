from __future__ import annotations

import re
import unicodedata
from html import unescape

__all__ = [
    "ARCHIVE_TEXT_PAGE",
    "HEADING_MAX_CHARS",
    "TITLE_WORDS_MIN",
    "file_title",
    "first_heading",
    "junk_title",
    "misread_title",
    "title_text",
    "title_words",
    "usable_title",
]

TITLE_WORDS_MIN = 3
HEADING_MAX_CHARS = 300
HEADING_LINES_READ = 40
FILE_NAME = re.compile(r"^[\w\-.]+\.[A-Za-z0-9]{2,5}$")
FILE_PATH = re.compile(r"^[A-Za-z]:[\\/]|\\")
DOCUMENT_FILE = re.compile(r"^[^/\\]*\.(?:pmd|docx?|indd|pdf)$", re.IGNORECASE)
TAG = re.compile(r"</?[A-Za-z][^<>]*>")
ENTITY = re.compile(r"&(?:[A-Za-z][A-Za-z0-9]*|#[0-9]+|#[xX][0-9A-Fa-f]+);")
FOOTNOTE_MARK = re.compile(r"\[(?:\d{1,3}|[a-z]|(?:note|nb) \d{1,3}|[a-z][a-z ]*(?:needed|\?))\](?!\w)")
LETTER_WORD = re.compile(r"[^\W\d_]{2,}")
TITLE_WORD = re.compile(r"[^\W_]+")
ARCHIVE_TEXT_PAGE = re.compile(r"^Full text of\s+(?P<title>.+)$", re.IGNORECASE)
ENCYCLOPEDIA_ARTICLE = re.compile(r"^(?P<article>.+?)\s[-–—]\sWikipedia$")
TABLE_ROW = re.compile(r"^\|.*\|$")
TITLE_QUOTES = "\"' “”‘’"


def title_text(value: str | None) -> str | None:
    if value is None:
        return None
    text = " ".join(FOOTNOTE_MARK.sub("", TAG.sub("", unescape(value))).split())
    page = ARCHIVE_TEXT_PAGE.match(text)
    return (page.group("title").strip(TITLE_QUOTES) if page else text) or None


def title_words(title: str) -> tuple[str, ...]:
    return tuple(word.casefold() for word in TITLE_WORD.findall(unicodedata.normalize("NFKC", title)))


def file_title(title: str) -> bool:
    text = title.strip()
    return bool(FILE_PATH.search(text) or DOCUMENT_FILE.fullmatch(text))


def misread_title(title: str | None) -> bool:
    text = (title or "").strip()
    if not text or file_title(text):
        return True
    return any(pattern.search(text) for pattern in (TAG, ENTITY, FOOTNOTE_MARK, ARCHIVE_TEXT_PAGE, TABLE_ROW))


def junk_title(title: str | None) -> bool:
    text = (title or "").strip()
    if misread_title(text) or FILE_NAME.fullmatch(text):
        return True
    article = ENCYCLOPEDIA_ARTICLE.fullmatch(text)
    if article is not None and LETTER_WORD.search(article.group("article")):
        return False
    return len(LETTER_WORD.findall(text)) < TITLE_WORDS_MIN


def usable_title(*offered: str | None) -> str | None:
    return next((title.strip() for title in offered if title is not None and not junk_title(title)), None)


def first_heading(text: str | None) -> str | None:
    lines = (title_text(line) for line in (text or "").splitlines()[:HEADING_LINES_READ])
    return next(
        (line for line in lines if line and len(line) <= HEADING_MAX_CHARS and not junk_title(line)), None
    )
