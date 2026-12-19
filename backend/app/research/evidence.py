from __future__ import annotations

import hashlib
import re
from collections.abc import Callable, Sequence
from typing import Annotated, Literal, Protocol, Self, runtime_checkable
from urllib.parse import unquote_plus, urlsplit, urlunsplit

from pydantic import AfterValidator, AwareDatetime, Field, field_validator, model_validator

from app.models.knowledge import CONTAINER_TITLE_CHARS, QUOTE_MAX_CHARS

from .base import ContractModel, HttpsUrl, PartialDate, https_url
from .quotes import quote_occurs
from .vocabulary import FacetType, LiveTier, SourceType, TrustTier

__all__ = [
    "ADAPTER_NAME_PATTERN",
    "DOI_PATTERN",
    "EVIDENCE_ID_MAX_CHARS",
    "OPEN_ACCESS_STATUSES",
    "PERSONAL_DATA_PLACEHOLDERS",
    "SEARCH_MAX_K",
    "SEARCH_QUERY_MAX_CHARS",
    "SPEECH_PERSONAL_DATA",
    "TRACKING_PARAMS",
    "TRACKING_PREFIXES",
    "EvidenceItem",
    "LocationRegistry",
    "OpenAccessLocation",
    "OpenAccessLocator",
    "Quote",
    "ReferenceLister",
    "SearchQuery",
    "SourceAdapter",
    "SourceDocument",
    "SourceUrl",
    "TitleRegistry",
    "WorkRegistry",
    "canonical_url",
    "personal_data_in",
    "shares_an_author",
    "signed_url",
    "source_key",
    "speech_personal_data_in",
    "unsigned_url",
    "untracked_url",
    "without_personal_data",
    "without_speech_personal_data",
]

SEARCH_MAX_K = 50
EVIDENCE_ID_MAX_CHARS = 500
SEARCH_QUERY_MAX_CHARS = 300
ADAPTER_NAME_PATTERN = r"^[a-z][a-z0-9_]{1,39}$"
DOI_PATTERN = r"^10\.\d{4,9}/\S+$"
OPEN_ACCESS_STATUSES = ("GOLD", "DIAMOND", "HYBRID", "BRONZE", "GREEN", "CLOSED")
NUMBER_GAP = r"[\s\u2010-\u2015-]"
SPEECH_NUMBER_GAP = r"[\s.\u2010-\u2015/-]"
SPOKEN_AT = r"(?:\s+at(?:\s+the\s+rate(?:\s+of)?)?\s+|\s*[\[(]at[\])]\s*)"
SPOKEN_DOT = r"(?:\s+dot\s+|\s*[\[(]dot[\])]\s*)"


def _aadhaar_like(gap: str) -> re.Pattern[str]:
    return re.compile(rf"(?<!\d)\d{{4}}{gap}{{0,3}}\d{{4}}{gap}{{0,3}}\d{{4}}(?!\d)")


def _phone_like(gap: str) -> re.Pattern[str]:
    plain = rf"\+?\d(?:{gap}{{0,2}}\d){{9,}}"
    with_area_code = rf"\+?\(\d{{2,5}}\){gap}{{0,2}}\d(?:{gap}{{0,2}}\d){{4,}}"
    return re.compile(rf"(?<!\d)(?:{plain}|{with_area_code})(?!\d)")


PERSONAL_DATA = {
    "email address": re.compile(r"[^\s@]+@[^\s@]+\.[^\s@]+"),
    "spoken email address": re.compile(
        rf"\b[\w.+-]+{SPOKEN_AT}[\w-]+(?:{SPOKEN_DOT}[a-z]{{2,}})+\b", re.IGNORECASE
    ),
    "Aadhaar-like number": _aadhaar_like(NUMBER_GAP),
    "masked Aadhaar-like number": re.compile(r"(?<![A-Za-z0-9])[Xx*]{4}[ -]?[Xx*]{4}[ -]?\d{4}(?!\d)"),
    "phone-like number": _phone_like(NUMBER_GAP),
}
SPEECH_PERSONAL_DATA = {
    **PERSONAL_DATA,
    "Aadhaar-like number": _aadhaar_like(SPEECH_NUMBER_GAP),
    "phone-like number": _phone_like(SPEECH_NUMBER_GAP),
}
NAME_WORD = re.compile(r"[^\W_]+")
TRACKING_PREFIXES = ("utm_", "__cf_chl_")
TRACKING_PARAMS = frozenset(
    {
        "fbclid",
        "gclid",
        "gclsrc",
        "dclid",
        "gbraid",
        "wbraid",
        "msclkid",
        "yclid",
        "twclid",
        "ttclid",
        "igshid",
        "mc_cid",
        "mc_eid",
        "_ga",
        "_gl",
        "_hsenc",
        "_hsmi",
        "jsessionid",
        "phpsessid",
        "sessionid",
        "session_id",
        "cfid",
        "cftoken",
    }
)
SESSION_PATH_PARAM = re.compile(r";jsessionid=[^/?#;]*", re.IGNORECASE)
SIGNING_MARKS = frozenset({"x-amz-signature", "x-amz-credential", "x-goog-signature", "key-pair-id"})
SIGNED_PAIR = frozenset({"signature", "expires"})
SIGNING_PREFIXES = ("x-amz-", "x-goog-")
SIGNING_PARAMS = frozenset({"signature", "expires", "key-pair-id", "policy"})
PERSONAL_DATA_PLACEHOLDERS = {
    "email address": "[email]",
    "spoken email address": "[email]",
    "Aadhaar-like number": "[number]",
    "masked Aadhaar-like number": "[number]",
    "phone-like number": "[number]",
}


def untracked_url(url: str) -> str:
    parts = urlsplit(url)
    pairs = parts.query.split("&") if parts.query else []
    kept = [pair for pair in pairs if not _tracking(pair)]
    path = SESSION_PATH_PARAM.sub("", parts.path)
    if len(kept) == len(pairs) and path == parts.path:
        return url
    return urlunsplit((parts.scheme, parts.netloc, path, "&".join(kept), parts.fragment))


def signed_url(url: str) -> bool:
    query = urlsplit(url).query
    names = {_param_name(pair) for pair in query.split("&")} if query else set()
    return bool(names & SIGNING_MARKS) or names >= SIGNED_PAIR


def unsigned_url(url: str) -> str:
    if not signed_url(url):
        return url
    parts = urlsplit(url)
    kept = [pair for pair in parts.query.split("&") if not _signing(pair)]
    return urlunsplit((parts.scheme, parts.netloc, parts.path, "&".join(kept), parts.fragment))


def _param_name(pair: str) -> str:
    return unquote_plus(pair.partition("=")[0]).strip().casefold()


def _tracking(pair: str) -> bool:
    name = _param_name(pair)
    return name in TRACKING_PARAMS or name.startswith(TRACKING_PREFIXES)


def _signing(pair: str) -> bool:
    name = _param_name(pair)
    return name in SIGNING_PARAMS or name.startswith(SIGNING_PREFIXES)


SourceUrl = Annotated[str, AfterValidator(https_url), AfterValidator(untracked_url)]


class Quote(ContractModel):
    text: str = Field(min_length=1, max_length=QUOTE_MAX_CHARS)
    locator: str | None = Field(default=None, max_length=300)


class EvidenceItem(ContractModel):
    id: str = Field(min_length=3, max_length=EVIDENCE_ID_MAX_CHARS)
    adapter: str = Field(pattern=ADAPTER_NAME_PATTERN)
    tier: LiveTier
    source_type: SourceType
    url: SourceUrl
    title: str = Field(min_length=1, max_length=1000)
    authors: list[str] = Field(default_factory=list)
    published: PartialDate | None = None
    retrieved_at: AwareDatetime
    licence: str | None = Field(default=None, max_length=200)
    attribution: str | None = None
    doi: str | None = Field(default=None, pattern=DOI_PATTERN, max_length=255)
    publisher: str | None = Field(default=None, max_length=300)
    container_title: str | None = Field(default=None, min_length=1, max_length=CONTAINER_TITLE_CHARS)
    trust: TrustTier
    quotes: list[Quote] = Field(default_factory=list)
    external_ids: dict[str, str] = Field(default_factory=dict)

    @model_validator(mode="after")
    def _id_names_the_adapter(self) -> Self:
        if not self.id.startswith(f"{self.adapter}:") or self.id == f"{self.adapter}:":
            raise ValueError("an evidence id is '<adapter>:<id at the service>'")
        return self

    @property
    def source_key(self) -> str:
        return source_key(self.url, self.doi)


class SearchQuery(ContractModel):
    text: str = Field(min_length=2, max_length=SEARCH_QUERY_MAX_CHARS)
    facet: FacetType | None = None
    language: str = Field(default="en", min_length=2, max_length=16)
    freshness_days: int | None = Field(default=None, ge=1)

    @field_validator("text")
    @classmethod
    def _no_personal_data(cls, value: str) -> str:
        found = personal_data_in(value)
        if found:
            raise ValueError(f"a search query never carries personal data ({', '.join(found)})")
        return value


class SourceDocument(ContractModel):
    item: EvidenceItem
    text: str = Field(min_length=1)
    text_sha256: str = Field(pattern=r"^[0-9a-f]{64}$")
    truncated: bool
    content: Literal["FULL_TEXT", "ABSTRACT", "EXCERPT"]

    @model_validator(mode="after")
    def _text_backs_the_quotes(self) -> Self:
        if hashlib.sha256(self.text.encode("utf-8")).hexdigest() != self.text_sha256:
            raise ValueError("text_sha256 is the SHA-256 of text in UTF-8")
        missing = [q.text for q in self.item.quotes if not quote_occurs(q.text, self.text)]
        if missing:
            raise ValueError(f"{len(missing)} quote(s) do not occur in the document text")
        return self


class OpenAccessLocation(ContractModel):
    doi: str = Field(pattern=DOI_PATTERN, max_length=255)
    status: Literal[*OPEN_ACCESS_STATUSES]
    landing_url: HttpsUrl | None = None
    pdf_url: HttpsUrl | None = None
    licence: str | None = Field(default=None, max_length=200)
    version: str | None = Field(default=None, max_length=100)
    host_type: Literal["PUBLISHER", "REPOSITORY"] | None = None
    checked_at: AwareDatetime

    @property
    def is_open(self) -> bool:
        return self.status != "CLOSED"

    @model_validator(mode="after")
    def _closed_has_no_copy(self) -> Self:
        if not self.is_open and (self.landing_url or self.pdf_url or self.host_type):
            raise ValueError("a CLOSED work has no open-access copy")
        return self


def personal_data_in(text: str) -> list[str]:
    return [label for label, pattern in PERSONAL_DATA.items() if pattern.search(text)]


def without_personal_data(text: str) -> str:
    return _scrubbed(text, PERSONAL_DATA)


def speech_personal_data_in(text: str) -> list[str]:
    return [label for label, pattern in SPEECH_PERSONAL_DATA.items() if pattern.search(text)]


def without_speech_personal_data(text: str) -> str:
    return _scrubbed(text, SPEECH_PERSONAL_DATA)


def _scrubbed(text: str, patterns: dict[str, re.Pattern[str]]) -> str:
    for label, pattern in patterns.items():
        text = pattern.sub(_replacement(PERSONAL_DATA_PLACEHOLDERS[label]), text)
    return text


def _replacement(placeholder: str) -> Callable[[re.Match[str]], str]:
    def replace(found: re.Match[str]) -> str:
        return placeholder + (" " if found.group()[-1] in " -" else "")

    return replace


def shares_an_author(declared: Sequence[str], listed: Sequence[str]) -> bool:
    words = {word for name in listed for word in _name_words(name)}
    surnames = {found[-1] for found in map(_name_words, declared) if found}
    return bool(surnames & words)


def _name_words(name: str) -> tuple[str, ...]:
    return tuple(word.casefold() for word in NAME_WORD.findall(name))


def source_key(url: str, doi: str | None) -> str:
    return f"doi:{doi.lower()}" if doi else f"url:{canonical_url(url)}"


def canonical_url(url: str) -> str:
    parts = urlsplit(unsigned_url(untracked_url(url)))
    host = (parts.hostname or "").lower()
    port = f":{parts.port}" if parts.port and parts.port != 443 else ""
    path = parts.path.rstrip("/") or "/"
    return urlunsplit((parts.scheme.lower(), host + port, path, parts.query, ""))


@runtime_checkable
class SourceAdapter(Protocol):
    name: str
    tier: LiveTier

    async def search(self, query: SearchQuery, k: int) -> list[EvidenceItem]: ...

    async def fetch(self, item_id: str) -> SourceDocument: ...


@runtime_checkable
class OpenAccessLocator(Protocol):
    name: str

    async def locate(self, doi: str) -> OpenAccessLocation: ...


@runtime_checkable
class WorkRegistry(Protocol):
    name: str

    async def work(self, doi: str) -> EvidenceItem: ...


@runtime_checkable
class LocationRegistry(Protocol):
    name: str

    async def located(self, urls: Sequence[str]) -> list[EvidenceItem]: ...


@runtime_checkable
class TitleRegistry(Protocol):
    name: str

    async def titled(self, title: str, year: int) -> list[EvidenceItem]: ...


@runtime_checkable
class ReferenceLister(Protocol):
    name: str

    def lists(self, item: EvidenceItem) -> bool: ...

    async def references(self, item: EvidenceItem, k: int) -> list[SourceDocument]: ...
