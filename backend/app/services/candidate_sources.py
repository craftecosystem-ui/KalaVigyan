from __future__ import annotations

import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import dataclass, replace
from typing import Literal

import httpx
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.db import session_scope
from app.core.errors import ExternalFailure
from app.models import Source
from app.research.archive_copies import archive_identifier, is_archive_copy, wayback_original
from app.research.candidate_gates import CitedSource
from app.research.evidence import SourceDocument, canonical_url
from app.research.fetcher import HTML_CONTENT_TYPE, FetchedPage, Fetcher, FetchRefused, FetchRequest
from app.research.knowledge_writes import FactProposal, ProposedSource
from app.research.source_titles import first_heading, junk_title, usable_title
from app.sources.adapter import build_document
from app.sources.fetcher_client import FetcherClient
from app.sources.web.page import page_item, stated_front

from .scholarly_keys import scholarly_keys
from .supplied_sources_gate import held_read, supplied_read
from .upkeep_archive import recorded_snapshot
from .web_fetches import web_fetch_recorder
from .work_grades import (
    CitedWork,
    DoiRegistries,
    archive_described,
    cited_doi,
    doi_registries,
    keyed_by,
    matched_work,
    registry_work,
    with_match,
    with_work,
)
from .work_records import WorkRecords, work_records

__all__ = [
    "ARCHIVED",
    "HELD",
    "HELD_PRIVATELY",
    "LIVE",
    "PROPOSAL_ADAPTER",
    "READ_ROUTES",
    "SUPPLIED",
    "ReadRoute",
    "ReadSource",
    "proposal_fetcher",
    "proposal_registries",
    "read_source",
    "read_sources",
    "read_title",
    "stored_source",
    "unrecorded_fetcher",
]

PROPOSAL_ADAPTER = "proposal"
FULL_TEXT = "FULL_TEXT"
NO_TEXT = "the page has no readable text"
ARCHIVE_UNREAD = "its archived copy {url} could not be read either: {reason}"
HELD_PRIVATELY = (
    "the page itself could not be read, and the text supplied for this source is held privately for "
    "reviewers: it checks quotes as the gates do, and its words are never shown"
)
READ_ROUTES = ("LIVE", "SUPPLIED", "HELD", "ARCHIVED")
LIVE, SUPPLIED, HELD, ARCHIVED = READ_ROUTES

ReadRoute = Literal[*READ_ROUTES]


@dataclass(frozen=True)
class ReadSource:
    proposed: ProposedSource
    cited: CitedSource
    document: SourceDocument | None
    stored: Source | None
    route: ReadRoute = LIVE

    @property
    def hides_text(self) -> bool:
        return self.route == HELD

    @property
    def fell_back(self) -> bool:
        return self.route in (HELD, ARCHIVED)


@dataclass(frozen=True)
class _Fetched:
    page: FetchedPage | None
    unread: str | None


@dataclass(frozen=True)
class _Reading:
    document: SourceDocument | None
    route: ReadRoute = LIVE
    page: FetchedPage | None = None
    unread: str | None = None
    supplied: str | None = None
    archived: str | None = None
    record: Source | None = None


@asynccontextmanager
async def proposal_fetcher() -> AsyncIterator[Fetcher]:
    async with httpx.AsyncClient() as client:
        yield FetcherClient(get_settings().fetcher_url, client, record=web_fetch_recorder(session_scope))


@asynccontextmanager
async def unrecorded_fetcher() -> AsyncIterator[Fetcher]:
    async with httpx.AsyncClient() as client:
        yield FetcherClient(get_settings().fetcher_url, client)


@asynccontextmanager
async def proposal_registries(session: AsyncSession) -> AsyncIterator[DoiRegistries]:
    async with doi_registries(await scholarly_keys(session)) as registries:
        yield registries


async def read_sources(
    session: AsyncSession,
    fetcher: Fetcher,
    proposal: FactProposal,
    *,
    registries: DoiRegistries,
    proposer_id: uuid.UUID | None = None,
) -> tuple[ReadSource, ...]:
    return tuple(
        [
            await read_source(session, fetcher, proposed, registries=registries, proposer_id=proposer_id)
            for proposed in proposal.sources
        ]
    )


async def stored_source(session: AsyncSession, url: str, doi: str | None = None) -> Source | None:
    by_doi = await _stored_by_doi(session, doi) if doi is not None else None
    if by_doi is not None:
        return by_doi
    address = canonical_url(url)
    return await session.scalar(
        select(Source)
        .where(or_(Source.url.in_(sorted({url, address})), Source.canonicalUrl == address))
        .order_by(Source.createdAt, Source.id)
        .limit(1)
    )


async def read_source(
    session: AsyncSession,
    fetcher: Fetcher,
    proposed: ProposedSource,
    *,
    registries: DoiRegistries,
    proposer_id: uuid.UUID | None = None,
) -> ReadSource:
    doi = await cited_doi(registries, proposed.url, proposed.doi)
    stored = await stored_source(session, proposed.url, doi)
    reading = await _first_reading(session, fetcher, proposed, proposer_id)
    if reading.route == LIVE and reading.document is not None:
        document = await _graded(reading.document, stored, doi, registries, proposed.url)
        reading = replace(reading, document=document)
        stored = stored or await _held_work(session, document, doi)
    work = await work_records(session, proposed.url, _work_doi(doi, reading.document), stored)
    if reading.document is None:
        reading = await _stand_in(session, fetcher, proposed, work, reading)
        stored = stored or reading.record
    return ReadSource(
        proposed=proposed,
        cited=_cited(proposed, reading, stored, work),
        document=reading.document,
        stored=stored,
        route=reading.route,
    )


def read_title(page: FetchedPage, proposed: str | None = None) -> str | None:
    front = stated_front(page)
    heading = None if page.content_type == HTML_CONTENT_TYPE else first_heading(page.text)
    return usable_title(page.metadata.title, proposed, front.title if front else None, heading)


async def _first_reading(
    session: AsyncSession, fetcher: Fetcher, proposed: ProposedSource, proposer_id: uuid.UUID | None
) -> _Reading:
    supplied = await supplied_read(session, proposed.url, proposer_id)
    if supplied is not None:
        return _Reading(document=supplied.document, route=SUPPLIED, supplied=supplied.note)
    fetched = await _fetched(fetcher, proposed.url)
    document = _document(proposed, fetched.page) if fetched.page is not None else None
    unread = None if document is not None else fetched.unread or NO_TEXT
    return _Reading(document=document, page=fetched.page, unread=unread)


async def _stand_in(
    session: AsyncSession, fetcher: Fetcher, proposed: ProposedSource, work: WorkRecords, live: _Reading
) -> _Reading:
    held = await held_read(session, work.ids)
    if held is not None:
        record = next((record for record in work.records if record.id in held.sources), work.records[0])
        return _Reading(document=held.document, route=HELD, supplied=held.note, record=record)
    for record in work.records:
        snapshot = await recorded_snapshot(session, record)
        if snapshot is not None and wayback_original(snapshot) is not None:
            return await _archived(fetcher, proposed, live, snapshot=snapshot, record=record)
    return live


async def _archived(
    fetcher: Fetcher, proposed: ProposedSource, live: _Reading, *, snapshot: str, record: Source
) -> _Reading:
    copy = await _fetched(fetcher, snapshot)
    document = _document(proposed, copy.page) if copy.page is not None else None
    if document is None:
        missed = ARCHIVE_UNREAD.format(url=snapshot, reason=copy.unread or NO_TEXT)
        return replace(live, unread=f"{live.unread}; {missed}")
    return _Reading(document=document, route=ARCHIVED, page=copy.page, archived=snapshot, record=record)


def _cited(
    proposed: ProposedSource, reading: _Reading, stored: Source | None, work: WorkRecords
) -> CitedSource:
    document = reading.document
    return CitedSource(
        url=proposed.url,
        quotes=[quote.text for quote in proposed.quotes],
        text=document.text if document is not None else None,
        unread=reading.unread if document is None else None,
        grade=work.grade or (document.item.trust if document is not None else None),
        declared_licence=proposed.licence,
        stated_licence=reading.page.metadata.licence if reading.page is not None else None,
        restricted=work.restricted,
        supplied=reading.supplied,
        archived=reading.archived,
        published=_published(stored, document),
        untitled=document.item.title if document is not None and junk_title(document.item.title) else None,
    )


def _work_doi(doi: str | None, document: SourceDocument | None) -> str | None:
    return doi or (document.item.doi if document is not None else None)


async def _fetched(fetcher: Fetcher, url: str) -> _Fetched:
    try:
        return _Fetched(page=await fetcher.fetch(FetchRequest(url=url)), unread=None)
    except FetchRefused as refused:
        return _Fetched(page=None, unread=refused.message)
    except ExternalFailure as failure:
        if failure.retryable:
            raise
        return _Fetched(page=None, unread=str(failure))


def _document(proposed: ProposedSource, page: FetchedPage) -> SourceDocument | None:
    if not page.text.strip():
        return None
    item = page_item(PROPOSAL_ADAPTER, proposed.url, page)
    title = read_title(page, proposed.title)
    titled = item if title is None else item.model_copy(update={"title": title})
    licensed = titled if titled.licence else titled.model_copy(update={"licence": proposed.licence})
    return build_document(licensed, page.text, FULL_TEXT, truncated=page.truncated)


async def _stored_by_doi(session: AsyncSession, doi: str) -> Source | None:
    return await session.scalar(
        select(Source)
        .where(func.lower(Source.doi) == doi.lower())
        .order_by(Source.createdAt, Source.id)
        .limit(1)
    )


async def _graded(
    document: SourceDocument, stored: Source | None, doi: str | None, registries: DoiRegistries, cited: str
) -> SourceDocument:
    if doi is not None:
        return await _by_doi(document, stored, doi, registries)
    if stored is not None:
        return document
    identifier = archive_identifier(cited) or archive_identifier(document.item.url)
    if identifier is not None:
        return await archive_described(document, registries, identifier)
    if is_archive_copy(cited) or is_archive_copy(document.item.url):
        return document
    match = await matched_work(registries, _cited_work(document, cited))
    return document if match is None else with_match(document, match)


def _cited_work(document: SourceDocument, cited: str) -> CitedWork:
    item = document.item
    year = int(item.published[:4]) if item.published else None
    return CitedWork(tuple(dict.fromkeys((cited, item.url))), item.title, year)


async def _held_work(session: AsyncSession, document: SourceDocument, doi: str | None) -> Source | None:
    if doi is not None or document.item.doi is None:
        return None
    return await _stored_by_doi(session, document.item.doi)


async def _by_doi(
    document: SourceDocument, stored: Source | None, doi: str, registries: DoiRegistries
) -> SourceDocument:
    if stored is not None:
        return keyed_by(document, stored.doi) if stored.doi else document
    work = await registry_work(registries, doi)
    return document if work is None else with_work(document, work)


def _published(stored: Source | None, document: SourceDocument | None) -> str | None:
    if document is not None and document.item.published:
        return document.item.published
    return f"{stored.year:04d}" if stored is not None and stored.year else None
