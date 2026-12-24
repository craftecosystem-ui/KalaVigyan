from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ExternalFailure
from app.core.system_actor import RELEASE_CORRECTION
from app.models import Claim, ClaimSource, Craft, Source
from app.research.article_sections import SectionSentence
from app.research.fetcher import Fetcher
from app.research.knowledge_writes import ProposedQuote, ProposedSource
from app.research.page_revalidation import PageOwners
from app.research.quotes import FACT_QUOTE_MIN_CHARS, quote_occurs, short_fact_quote
from app.research.release_corrections import QuoteCorrection, SectionCorrection
from app.retrieval.quote_passages import PASSAGE_JOIN, source_passages

from . import audit, knowledge_view
from .candidate_sources import read_source
from .live_source_store import chunk_for_quote
from .monograph_generated_sections import (
    ReviewedBy,
    SectionOwner,
    publish_reviewed_section,
    published_section,
)
from .page_revalidation import claim_owners, craft_owners
from .work_grades import DoiRegistries

__all__ = [
    "QUOTE_WIDENED",
    "SECTION_CORRECTED",
    "Already",
    "CheckRefused",
    "Differs",
    "StepTools",
    "quote_step",
    "section_step",
]

SECTION_CORRECTED = "section.corrected"
QUOTE_WIDENED = "quote.widened"
PASSED = "PASS"
WORD = re.compile(r"\w+")


class CheckRefused(Exception):
    pass


class Differs(Exception):
    pass


class Already(Exception):
    pass


@dataclass(frozen=True)
class StepTools:
    fetcher: Fetcher
    registries: DoiRegistries
    now: datetime
    reason: str


async def section_step(session: AsyncSession, entry: SectionCorrection, tools: StepTools) -> PageOwners:
    craft = await session.scalar(select(Craft).where(Craft.slug == entry.craft))
    if craft is None:
        raise Differs(f"no craft has the slug {entry.craft}")
    owner = SectionOwner.craft(craft.id)
    current = await published_section(session, owner, entry.field)
    if current is None:
        raise Differs(f"{entry.craft} has no published {entry.field} section")
    if current.version == entry.version + 1 and current.reviewedAt == entry.reviewed_at:
        raise Already(f"the {entry.field} section is already version {current.version}")
    if current.version != entry.version:
        raise Differs(f"the {entry.field} section is version {current.version}, not {entry.version}")
    held = [SectionSentence.model_validate(sentence) for sentence in current.sentences]
    sentences = _corrected_sentences(held, entry)
    await _cites_shown(session, entry)
    reviewed = ReviewedBy(writer_id=current.writtenById, reviewer_id=None, at=entry.reviewed_at)
    section_id = await publish_reviewed_section(
        session, owner, entry.field, sentences, reviewed, at_least=entry.version + 1
    )
    await audit.record(
        session,
        action=SECTION_CORRECTED,
        actor=RELEASE_CORRECTION,
        target_type="ArticleSection",
        target_id=section_id,
        detail={
            "craft": entry.craft,
            "field": entry.field,
            "replaces": str(current.id),
            "dropped": [sentence.text for sentence in entry.dropped],
            "recited": [recited.model_dump(mode="json") for recited in entry.recited],
            "reason": tools.reason,
        },
    )
    return await craft_owners(session, [craft.id])


def _corrected_sentences(held: list[SectionSentence], entry: SectionCorrection) -> list[SectionSentence]:
    for gone in entry.dropped:
        if gone not in held:
            raise Differs(f"the section holds no sentence {gone.text!r} citing {gone.claim_ids}")
    kept = [sentence for sentence in held if sentence not in entry.dropped]
    for recited in entry.recited:
        before = SectionSentence(text=recited.text, claim_ids=recited.before)
        if before not in kept:
            raise Differs(f"the section holds no sentence {recited.text!r} citing {recited.before}")
        kept[kept.index(before)] = SectionSentence(text=recited.text, claim_ids=recited.after)
    return kept


async def _cites_shown(session: AsyncSession, entry: SectionCorrection) -> None:
    cited = [claim for recited in entry.recited for claim in recited.after]
    shown, _ = await knowledge_view.claims_by_id(session, cited)
    unseen = sorted(str(claim) for claim in cited if claim not in shown)
    if unseen:
        raise CheckRefused(f"the section would newly cite facts readers cannot see: {', '.join(unseen)}")


async def quote_step(session: AsyncSession, entry: QuoteCorrection, tools: StepTools) -> PageOwners:
    row = await session.get(ClaimSource, entry.claim_source, with_for_update=True, populate_existing=True)
    if row is None:
        raise Differs(f"no quote has the id {entry.claim_source}")
    if row.quote == entry.after:
        raise Already("the quote already reads so")
    if row.quote != entry.before:
        raise Differs(f"the quote reads {row.quote!r}")
    if not _keeps_words(entry.before, entry.after):
        raise CheckRefused("a widened quote keeps every word of the quote it widens")
    claim = await session.get(Claim, row.claimId)
    source = await session.get(Source, row.sourceId)
    if claim is None or source is None or source.url is None:
        raise Differs("the quote's fact or source is gone")
    await _gated(session, source, row.locator, entry.after, tools)
    chunk = await chunk_for_quote(session, source.id, entry.after)
    row.quote, row.quoteCheck, row.checkedAt = entry.after, PASSED, tools.now
    row.chunkId = chunk.chunk_id if chunk is not None else row.chunkId
    await audit.record(
        session,
        action=QUOTE_WIDENED,
        actor=RELEASE_CORRECTION,
        target_type="ClaimSource",
        target_id=row.id,
        detail={
            "claim": str(claim.id),
            "source": str(source.id),
            "from": entry.before,
            "to": entry.after,
            "reason": tools.reason,
        },
    )
    await session.flush()
    return await claim_owners(session, [claim.id])


async def _gated(
    session: AsyncSession, source: Source, locator: str | None, quote: str, tools: StepTools
) -> None:
    if short_fact_quote(quote):
        raise CheckRefused(f"the wider quote is still under {FACT_QUOTE_MIN_CHARS} characters")
    proposed = ProposedSource(
        url=source.url, title=source.title, quotes=[ProposedQuote(text=quote, locator=locator)]
    )
    read = await read_source(session, tools.fetcher, proposed, registries=tools.registries)
    text = read.cited.text if read.cited.text is not None else await _stored_text(session, source)
    if not quote_occurs(quote, text):
        raise CheckRefused(f"the wider quote is not in {source.url} as it reads today")


async def _stored_text(session: AsyncSession, source: Source) -> str:
    passages = (await source_passages(session, source.id)).passages
    if not passages:
        raise ExternalFailure(f"{source.url} could not be read just then and no text of it is stored")
    return PASSAGE_JOIN.join(passage.text for passage in passages)


def _keeps_words(before: str, after: str) -> bool:
    kept, wider = WORD.findall(before), WORD.findall(after)
    return any(wider[at : at + len(kept)] == kept for at in range(len(wider) - len(kept) + 1))
