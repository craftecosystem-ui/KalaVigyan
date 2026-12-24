import uuid
from collections.abc import AsyncIterator
from datetime import UTC, datetime
from typing import Any

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import AuditLog, ClaimSource, Source, StagedReview, User
from app.research.article_sections import SectionSentence
from app.research.release_corrections import CorrectionList
from app.services.monograph_generated_sections import (
    ReviewedBy,
    SectionOwner,
    publish_reviewed_section,
    published_section,
)
from app.services.release_corrections import CorrectionTools, apply_corrections, correction_list
from app.services.work_grades import DoiRegistries

from ..knowledge_writes.fakes import PAGE_URL, QUOTE, FakeFetcher, page
from .claim_holds_seed import CRAFT, FAILING, SLUG, SOUND, held_session

pytestmark = pytest.mark.db

NOW = datetime(2026, 12, 25, 9, 0, tzinfo=UTC)
WRITTEN = datetime(2026, 11, 28, 8, 0, tzinfo=UTC)
REVIEWED = datetime(2026, 12, 25, 8, 0, tzinfo=UTC)
ARTICLE = uuid.uuid5(uuid.NAMESPACE_URL, "test-release-corrections/article")
CITED = uuid.uuid5(uuid.NAMESPACE_URL, "test-release-corrections/cited")
ARTICLE_URL = "https://en.wikipedia.org/wiki/Alizarin"
SHORT = "dipped in the vat four times"
KEPT = SectionSentence(text="Indigo is reduced in the vat.", claim_ids=[SOUND])
GONE = SectionSentence(text="A failing fact.", claim_ids=[FAILING])
MOVED = "The colour deepens with each dip."


@pytest.fixture
async def session() -> AsyncIterator[AsyncSession]:
    async for opened in held_session():
        writer = User(id=uuid.uuid4(), name="Writer", email="writer@example.org", role="MASTER_ADMIN")
        article = Source(
            id=ARTICLE,
            kind="WEB_PAGE",
            title="Alizarin",
            url=ARTICLE_URL,
            authors=["Authority control databases"],
        )
        stored = Source(id=uuid.uuid4(), kind="WEB_PAGE", title="Indigo in Ajrakh", url=PAGE_URL)
        opened.add_all([writer, article, stored])
        await opened.flush()
        opened.add(
            ClaimSource(claimId=SOUND, sourceId=ARTICLE, quote=QUOTE, locator="lead", quoteCheck="PASS")
        )
        opened.add(
            ClaimSource(
                id=CITED, claimId=SOUND, sourceId=stored.id, quote=SHORT, locator="p. 2", quoteCheck="PASS"
            )
        )
        sentences = [KEPT, GONE, SectionSentence(text=MOVED, claim_ids=[FAILING])]
        reviewed = ReviewedBy(writer_id=writer.id, reviewer_id=writer.id, at=WRITTEN)
        await publish_reviewed_section(opened, SectionOwner.craft(CRAFT), "CHEMISTRY", sentences, reviewed)
        yield opened


def listed(**changed: Any) -> CorrectionList:
    entries = {
        "records": [
            {
                "key": "alizarin",
                "source": str(ARTICLE),
                "url": ARTICLE_URL,
                "before": {"title": "Alizarin", "authors": ["Authority control databases"]},
                "after": {"title": "Alizarin - Wikipedia", "authors": []},
            }
        ],
        "sections": [
            {
                "key": "section",
                "craft": SLUG,
                "field": "CHEMISTRY",
                "version": 1,
                "dropped": [GONE.model_dump(mode="json", by_alias=True)],
                "recited": [{"text": MOVED, "before": [str(FAILING)], "after": [str(SOUND)]}],
                "reviewedAt": REVIEWED.isoformat(),
            }
        ],
        "quotes": [{"key": "quote", "claimSource": str(CITED), "before": SHORT, "after": QUOTE}],
    }
    body = {
        "schemaVersion": 1,
        "decision": "0308",
        "reason": "Corrections this test lists, as decision 0308.",
    }
    return CorrectionList.model_validate({**body, **entries, **changed})


async def outcomes(session: AsyncSession, entries: CorrectionList, *, write: bool = True) -> list[str]:
    tools = CorrectionTools(fetcher=FakeFetcher({PAGE_URL: page()}), registries=DoiRegistries(), now=NOW)
    run = await apply_corrections(session, entries, tools, write=write)
    return [entry["outcome"] for entry in run.entries]


async def state(session: AsyncSession) -> tuple[Any, ...]:
    article = await session.get(Source, ARTICLE, populate_existing=True)
    cited = await session.get(ClaimSource, CITED, populate_existing=True)
    section = await published_section(session, SectionOwner.craft(CRAFT), "CHEMISTRY")
    assert article is not None and cited is not None and section is not None
    return article.title, article.authors, cited.quote, section.version, section.sentences


async def test_the_listed_corrections_are_staged_confirmed_and_audited_as_the_system_once(
    session: AsyncSession,
) -> None:
    assert correction_list().schema_version == 1
    before = await state(session)
    assert await outcomes(session, listed(), write=False) == ["APPLIED"] * 3
    assert await state(session) == before
    assert await outcomes(session, listed()) == ["APPLIED"] * 3
    title, authors, quote, version, sentences = await state(session)
    assert (title, authors, quote, version) == ("Alizarin - Wikipedia", [], QUOTE, 2)
    assert sentences == [
        KEPT.model_dump(mode="json", by_alias=True),
        {"text": MOVED, "claimIds": [str(SOUND)]},
    ]
    batch = (await session.scalars(select(StagedReview))).one()
    assert (batch.status, batch.proposerId, batch.decidedById) == ("CONFIRMED", None, None)
    section = await published_section(session, SectionOwner.craft(CRAFT), "CHEMISTRY")
    assert section is not None
    targets = [str(ARTICLE), str(CITED), str(section.id)]
    audited = await session.execute(
        select(AuditLog.action, AuditLog.actorKind).where(AuditLog.targetId.in_(targets))
    )
    rows = audited.tuples().all()
    assert {"review.staged_applied", "section.corrected", "quote.widened"} <= {action for action, _ in rows}
    assert {kind for _, kind in rows} == {"SYSTEM"}
    assert await outcomes(session, listed()) == ["ALREADY"] * 3
    stale = listed(
        quotes=[{"key": "quote", "claimSource": str(CITED), "before": "another quote", "after": QUOTE + "!"}]
    )
    assert (await outcomes(session, stale, write=False))[-1] == "DIFFERS"
