import uuid
from collections.abc import AsyncIterator, Sequence
from datetime import UTC, datetime, timedelta
from typing import Any

import httpx
import pytest
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import (
    AuditLog,
    Claim,
    ClaimSource,
    Craft,
    CraftPageSnapshot,
    Source,
    SourceUpkeep,
    SuppliedSource,
    User,
)
from app.research.craft_page import CRAFT_PAGE_SCHEMA_VERSION
from app.research.retrieval import SHOWN_CLAIM_STATUSES
from app.services import failed_quotes
from app.services.craft_page_stamp import page_stamp
from app.services.failed_quotes import recheck_failed_quotes
from app.services.source_titles import RETITLED
from app.services.static_pages import static_pages
from app.services.upkeep_archive import archive_sources, sources_at_risk
from app.services.upkeep_pages import stale_crafts
from app.services.upkeep_quotes import recheck_quotes, sources_due

from ..upkeep.fakes import ScriptedArchiver, ScriptedFetcher, fetched_page, gone
from .accounts import create_user, login, unique_email
from .testimony_seed import rolled_back_session

pytestmark = pytest.mark.db

NOW = datetime(2026, 11, 20, 0, 30, tzinfo=UTC)
LONG_AGO = NOW - timedelta(days=45)
LATELY = NOW - timedelta(days=3)
SITE = "https://upkeep-test.example.org"
CRAFT = uuid.UUID("5e1f0000-0000-4000-8000-000000000001")
CONCEPT_SUBJECT = uuid.UUID("5e1f0000-0000-4000-8000-000000000002")
TEXT = "Harde, the fruit of Terminalia chebula, gives the cloth its first yellow."
SAVED_PATH = chr(92).join(["C:", "Users", "USER", "OneDrive", "Desktop", ""])
CENSUS_URL = f"{SITE}/census"
SUPPLIED_TEXTS = (
    "Printers in Dhamadka dip the cloth in the indigo vat four times before it dries in the sun.",
    "The census counts 212 households of block printers in Dhamadka.",
)
UNLINKED_TEXT = "The dyer fixes the indigo blue with lime."


def source_id(n: int) -> uuid.UUID:
    return uuid.UUID(f"5e1f0000-0000-4000-8000-1000000000{n:02d}")


def claim_source_id(n: int) -> uuid.UUID:
    return uuid.UUID(f"5e1f0000-0000-4000-8000-2000000000{n:02d}")


async def cited(session: AsyncSession, n: int, quotes: list[str | None], **source: object) -> None:
    session.add(Source(id=source_id(n), kind="WEB_PAGE", title=f"Upkeep source {n}", **source))
    claim = uuid.uuid4()
    session.add(
        Claim(
            id=claim,
            subjectType="CONCEPT",
            subjectId=CONCEPT_SUBJECT,
            predicate="states",
            text=TEXT,
            evidenceLevel="PROVISIONAL",
            origin="IMPORT",
        )
    )
    await session.flush()
    for k, quote in enumerate(quotes):
        session.add(
            ClaimSource(id=claim_source_id(n * 10 + k), claimId=claim, sourceId=source_id(n), quote=quote)
        )
    await session.flush()


@pytest.fixture
async def session() -> AsyncIterator[AsyncSession]:
    async for opened in rolled_back_session():
        await cited(
            opened, 1, ["the fruit of Terminalia chebula", "boiled in alum for an hour"], url=f"{SITE}/harde"
        )
        await cited(opened, 2, ["anything"], url=f"{SITE}/gone")
        await cited(opened, 3, ["anything"], url=f"{SITE}/recent")
        await cited(opened, 4, ["anything"], url="http://upkeep-test.example.org/plain")
        await cited(opened, 5, [None], url=f"{SITE}/old")
        opened.add(SourceUpkeep(sourceId=source_id(3), checkedAt=LATELY, outcome="FETCHED"))
        opened.add(SourceUpkeep(sourceId=source_id(5), checkedAt=LONG_AGO, outcome="FETCHED"))
        await opened.flush()
        yield opened


def mine(ids: list[uuid.UUID]) -> list[int]:
    numbers = {source_id(n): n for n in range(1, 6)}
    return [numbers[found] for found in ids if found in numbers]


async def test_unchecked_sources_come_first_then_the_longest_unchecked(session: AsyncSession) -> None:
    due = await sources_due(session, now=NOW, limit=100_000)
    assert mine([entry.source_id for entry in due]) == [1, 2, 5]


async def test_a_recheck_records_each_quote_and_the_source_s_fetch(session: AsyncSession) -> None:
    fetcher = ScriptedFetcher(
        {f"{SITE}/harde": fetched_page(f"{SITE}/harde", TEXT), f"{SITE}/gone": gone(SITE)}
    )
    await recheck_quotes(session, fetcher, now=NOW, limit=100_000)
    checks = dict(
        (
            await session.execute(
                select(ClaimSource.id, ClaimSource.quoteCheck).where(ClaimSource.sourceId == source_id(1))
            )
        ).all()
    )
    assert checks == {claim_source_id(10): "PASS", claim_source_id(11): "FAIL"}
    kept = {row.sourceId: row for row in (await session.scalars(select(SourceUpkeep))).all()}
    assert (kept[source_id(1)].outcome, kept[source_id(1)].failures, kept[source_id(1)].checkedAt) == (
        "FETCHED",
        0,
        NOW,
    )
    assert (kept[source_id(2)].outcome, kept[source_id(2)].failures, kept[source_id(2)].problem) == (
        "FAILED",
        1,
        "not_found 404",
    )
    assert kept[source_id(3)].checkedAt == LATELY


async def quote_checks(session: AsyncSession, n: int) -> dict[uuid.UUID, str]:
    rows = await session.execute(
        select(ClaimSource.id, ClaimSource.quoteCheck).where(ClaimSource.sourceId == source_id(n))
    )
    return dict(rows.all())


async def test_the_one_off_recheck_passes_only_the_failing_quotes_now_found_and_lifts_their_hold(
    session: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    claim_id = await session.scalar(select(ClaimSource.claimId).where(ClaimSource.id == claim_source_id(10)))
    await session.execute(update(Claim).where(Claim.id == claim_id).values(status=SHOWN_CLAIM_STATUSES[0]))
    await session.execute(
        update(ClaimSource).where(ClaimSource.sourceId == source_id(1)).values(quoteCheck="FAIL")
    )
    refreshed: list[uuid.UUID] = []

    async def refresh_claim_pages(session: Any, claim_ids: Sequence[uuid.UUID]) -> bool:
        refreshed.extend(claim_ids)
        return True

    monkeypatch.setattr(failed_quotes, "refresh_claim_pages", refresh_claim_pages)
    fetcher = ScriptedFetcher({f"{SITE}/harde": fetched_page(f"{SITE}/harde", TEXT)})
    dry = await recheck_failed_quotes(session, fetcher, now=NOW, write=False)
    harde = [source.as_dict() for source in dry.sources if source.url == f"{SITE}/harde"]
    assert harde == [
        {"url": f"{SITE}/harde", "failing": 2, "found": 1, "outcome": "FETCHED", "problem": None}
    ]
    assert await quote_checks(session, 1) == {claim_source_id(10): "FAIL", claim_source_id(11): "FAIL"}
    written = await recheck_failed_quotes(session, fetcher, now=NOW, write=True)
    assert await quote_checks(session, 1) == {claim_source_id(10): "PASS", claim_source_id(11): "FAIL"}
    assert written.lifted == [claim_id] and claim_id in refreshed


async def test_a_link_that_stays_dead_counts_its_failures(session: AsyncSession) -> None:
    fetcher = ScriptedFetcher({f"{SITE}/gone": gone(SITE)})
    await recheck_quotes(session, fetcher, now=NOW, limit=100_000)
    await recheck_quotes(session, fetcher, now=NOW + timedelta(days=31), limit=100_000)
    kept = await session.get(SourceUpkeep, source_id(2), populate_existing=True)
    assert kept is not None and (kept.outcome, kept.failures) == ("FAILED", 2)


def supplied(user_id: uuid.UUID, text: str, linked: list[uuid.UUID]) -> SuppliedSource:
    return SuppliedSource(
        userId=user_id,
        state="READY",
        citeUrl=CENSUS_URL,
        title="District census handbook",
        identity={"url": CENSUS_URL, "title": "District census handbook"},
        accessKind="BLOCKED_SITE",
        accessedOn=NOW.date(),
        grade="A",
        gradeReason="supplied for the upkeep test",
        text=text,
        textSha256="a" * 64,
        characters=len(text),
        sourceIds=linked,
    )


async def supplier(session: AsyncSession) -> User:
    user = User(id=uuid.uuid4(), name="Upkeep supplier", email=f"{uuid.uuid4().hex[:12]}@example.org")
    session.add(user)
    await session.flush()
    return user


async def test_a_supplied_extract_passes_its_quotes_and_fails_none_it_does_not_hold(
    session: AsyncSession,
) -> None:
    quotes = ["four times before it dries", "212 households of block printers", "fixes the indigo blue"]
    await cited(session, 6, list(quotes), url=CENSUS_URL)
    user = await supplier(session)
    linked = [supplied(user.id, text, [source_id(6)]) for text in SUPPLIED_TEXTS]
    session.add_all([*linked, supplied(user.id, UNLINKED_TEXT, [])])
    await session.flush()
    fetcher = ScriptedFetcher({})
    await recheck_quotes(session, fetcher, now=NOW, limit=100_000)
    assert CENSUS_URL in fetcher.asked
    checks = dict(
        (
            await session.execute(
                select(ClaimSource.id, ClaimSource.quoteCheck).where(ClaimSource.sourceId == source_id(6))
            )
        ).all()
    )
    assert checks == {claim_source_id(60): "PASS", claim_source_id(61): "PASS", claim_source_id(62): "NA"}
    kept = await session.get(SourceUpkeep, source_id(6))
    assert kept is not None
    assert (kept.outcome, kept.failures, kept.problem, kept.checkedAt) == (
        "SUPPLIED",
        0,
        "ROBOTS_DISALLOWED",
        NOW,
    )


async def test_a_misread_title_heals_from_its_page_or_its_own_words_and_a_short_title_stays(
    session: AsyncSession,
) -> None:
    titles = {
        6: SAVED_PATH,
        7: "<em>IARC Monographs</em> Volume 131: Cobalt",
        8: "Taj Mahal",
        9: 'Full text of "A practical handbook of dyeing and calico-printing"',
    }
    for n, title in titles.items():
        await cited(session, n, ["the fruit of Terminalia chebula"], url=f"{SITE}/titled-{n}")
        await session.execute(update(Source).where(Source.id == source_id(n)).values(title=title))
    pages = {
        f"{SITE}/titled-{n}": fetched_page(f"{SITE}/titled-{n}", TEXT, title="Harde in the dyer's vat")
        for n in titles
    }
    await recheck_quotes(session, ScriptedFetcher(pages), now=NOW, limit=100_000)
    stored = dict(
        (
            await session.execute(select(Source.id, Source.title).where(Source.url.like(f"{SITE}/titled-%")))
        ).all()
    )
    assert stored == {
        source_id(6): "Harde in the dyer's vat",
        source_id(7): "IARC Monographs Volume 131: Cobalt",
        source_id(8): "Taj Mahal",
        source_id(9): "A practical handbook of dyeing and calico-printing",
    }
    audited = await session.scalars(
        select(AuditLog.targetId).where(AuditLog.action == RETITLED, AuditLog.actorKind == "SYSTEM")
    )
    assert {str(source_id(6)), str(source_id(7)), str(source_id(9))} <= set(audited)


async def test_only_open_live_unarchived_sources_without_a_doi_are_archived(session: AsyncSession) -> None:
    await cited(session, 6, ["x"], url=f"{SITE}/restricted", sensitivity="RESTRICTED")
    await cited(session, 7, ["x"], url=f"{SITE}/doi", doi="10.5555/upkeep-test")
    await cited(
        session,
        8,
        ["x"],
        url=f"{SITE}/kept",
        externalIds={"archivedUrl": "https://web.archive.org/web/2025/x"},
    )
    for n in (6, 7, 8):
        session.add(SourceUpkeep(sourceId=source_id(n), checkedAt=LONG_AGO, outcome="FETCHED"))
    await session.flush()
    at_risk = await sources_at_risk(session, now=NOW, limit=100_000)
    assert mine([entry.source_id for entry in at_risk]) == [3, 5]
    archiver = ScriptedArchiver()
    report = await archive_sources(session, archiver, now=NOW, limit=100_000)
    assert f"{SITE}/old" in archiver.saved
    kept = await session.get(SourceUpkeep, source_id(5), populate_existing=True)
    assert kept is not None
    assert kept.archiveUrl == f"https://web.archive.org/web/20261120003000/{SITE}/old"
    assert str(source_id(5)) in report.archived
    assert mine([entry.source_id for entry in await sources_at_risk(session, now=NOW, limit=100_000)]) == []


async def test_the_static_page_list_holds_crafts_with_an_open_snapshot(session: AsyncSession) -> None:
    session.add(Craft(id=CRAFT, name="Upkeep Test Craft", slug="Upkeep-Test-Craft"))
    await session.flush()
    session.add(
        CraftPageSnapshot(
            craftId=CRAFT, variant="OPEN", stamp="s", schemaVersion=1, body={}, etag="e", builtAt=NOW
        )
    )
    await session.flush()
    listed = await static_pages(session)
    assert "Upkeep-Test-Craft" in listed.crafts
    assert listed.as_dict()["schemaVersion"] == 1


async def snapshot(session: AsyncSession, variant: str, stamp: str) -> None:
    session.add(
        CraftPageSnapshot(
            craftId=CRAFT,
            variant=variant,
            stamp=stamp,
            schemaVersion=CRAFT_PAGE_SCHEMA_VERSION,
            body={},
            etag="e",
            builtAt=NOW,
        )
    )
    await session.flush()


async def test_a_page_is_stale_while_a_variant_s_stamp_lags_and_a_monograph_is_skipped(
    session: AsyncSession,
) -> None:
    craft = Craft(id=CRAFT, name="Upkeep Test Craft", slug="Upkeep-Test-Craft")
    session.add(craft)
    await session.flush()
    await snapshot(session, "OPEN", await page_stamp(session, craft, "OPEN"))
    await snapshot(session, "RESEARCHER", "an older stamp")
    assert (CRAFT, "Upkeep-Test-Craft") in await stale_crafts(session, skip=frozenset())
    assert (CRAFT, "Upkeep-Test-Craft") not in await stale_crafts(
        session, skip=frozenset({"Upkeep-Test-Craft"})
    )
    researcher = await session.get(CraftPageSnapshot, (CRAFT, "RESEARCHER"))
    assert researcher is not None
    researcher.stamp = await page_stamp(session, craft, "RESEARCHER")
    await session.flush()
    assert (CRAFT, "Upkeep-Test-Craft") not in await stale_crafts(session, skip=frozenset())


async def signed_in(client: httpx.AsyncClient, role: str) -> str:
    email = unique_email(f"upkeep-{role.lower().replace('_', '-')}")
    secret = await create_user(email, role, with_two_factor=True)
    return await login(client, email, secret)
