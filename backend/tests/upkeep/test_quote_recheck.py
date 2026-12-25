import uuid
from typing import Any

import pytest

from app.core.errors import ExternalFailure
from app.research.supplied_sources import PASSAGE_SEPARATOR
from app.services import upkeep_quotes
from app.services.upkeep_quotes import (
    QUOTE_SOURCES_PER_NIGHT,
    CitedQuote,
    DueSource,
    check_source,
    quote_verdicts,
    recheck_quotes,
)

from .fakes import NIGHT, ScriptedFetcher, fetched_page, gone

KEPT = uuid.UUID(int=1)
LOST = uuid.UUID(int=2)
EN_DASH = chr(0x2013)
CURLY_APOSTROPHE = chr(0x2019)
PAGE = f"Alum, a double sulphate, binds the madder red to the cotton.\nIt is boiled for an hour {EN_DASH} the dyer's rule."
PAGE_URL = "https://crafts.example.org/ajrakh/mordants"
GONE_URL = "https://crafts.example.org/ajrakh/missing"
ROBOTS_URL = "https://crafts.example.org/ajrakh/private"
PDF_URL = "https://ibm.gov.in/writereaddata/files/171015789265eef0449c986Cobalt_2022.pdf"
SAVED_PATH = chr(92).join(["C:", "Users", "USER", "OneDrive", "Desktop", ""])
CENSUS_URL = "https://censusindia.gov.in/nada/index.php/catalog/1234"
CENSUS = "The census counts 212 households of block printers in Dhamadka."
SUPPLIED_TEXT = PASSAGE_SEPARATOR.join([PAGE, CENSUS])


def test_a_quote_found_in_the_fetched_text_passes_and_one_missing_fails() -> None:
    quotes = [
        CitedQuote(KEPT, "binds the Madder red to the cotton"),
        CitedQuote(LOST, "fixes the indigo blue"),
    ]
    assert quote_verdicts(PAGE, truncated=False, quotes=quotes) == {KEPT: "PASS", LOST: "FAIL"}


def test_line_breaks_dashes_and_curly_apostrophes_do_not_fail_a_quote() -> None:
    quotes = [
        CitedQuote(KEPT, "cotton. It is boiled for an hour"),
        CitedQuote(LOST, f"an hour - the dyer{CURLY_APOSTROPHE}s rule"),
    ]
    assert quote_verdicts(PAGE, truncated=False, quotes=quotes) == {KEPT: "PASS", LOST: "PASS"}


def test_a_missing_quote_in_a_truncated_text_stays_undecided() -> None:
    quotes = [CitedQuote(KEPT, "binds the madder red"), CitedQuote(LOST, "fixes the indigo blue")]
    assert quote_verdicts(PAGE, truncated=True, quotes=quotes) == {KEPT: "PASS"}


class Recorded:
    def __init__(self) -> None:
        self.fetches: list[tuple[uuid.UUID, str, str | None]] = []
        self.verdicts: dict[uuid.UUID, str] = {}
        self.limits: list[int] = []
        self.retitles: list[tuple[uuid.UUID, str | None]] = []
        self.commits = 0

    async def commit(self) -> None:
        self.commits += 1


@pytest.fixture
def recorded(monkeypatch: pytest.MonkeyPatch) -> Recorded:
    seen = Recorded()
    due = [
        DueSource(
            uuid.UUID(int=10),
            PAGE_URL,
            (CitedQuote(KEPT, "binds the madder red"), CitedQuote(LOST, "indigo")),
        ),
        DueSource(uuid.UUID(int=11), GONE_URL, (CitedQuote(uuid.UUID(int=3), "anything at all here"),)),
        DueSource(uuid.UUID(int=12), ROBOTS_URL, ()),
    ]

    async def sources_due(session: Any, *, now: Any, limit: int) -> list[DueSource]:
        seen.limits.append(limit)
        return due[:limit]

    async def record_fetch(
        session: Any, source_id: uuid.UUID, *, outcome: str, problem: str | None, now: Any
    ) -> None:
        seen.fetches.append((source_id, outcome, problem))

    async def record_verdicts(session: Any, verdicts: dict[uuid.UUID, str], now: Any) -> None:
        seen.verdicts.update(verdicts)

    async def retitle_misread(session: Any, source_id: uuid.UUID, read: str | None) -> bool:
        seen.retitles.append((source_id, read))
        return read is not None

    monkeypatch.setattr(upkeep_quotes, "sources_due", sources_due)
    monkeypatch.setattr(upkeep_quotes, "record_fetch", record_fetch)
    monkeypatch.setattr(upkeep_quotes, "_record_verdicts", record_verdicts)
    monkeypatch.setattr(upkeep_quotes, "retitle_misread", retitle_misread)
    return seen


async def test_each_source_records_its_fetch_outcome_and_its_quotes(recorded: Recorded) -> None:
    titled = fetched_page(PAGE_URL, PAGE, title="Mordants of the Ajrakh printers")
    fetcher = ScriptedFetcher({PAGE_URL: titled, GONE_URL: gone(GONE_URL)})
    report = await recheck_quotes(recorded, fetcher, now=NIGHT)  # type: ignore[arg-type]
    assert recorded.limits == [QUOTE_SOURCES_PER_NIGHT] == [50]
    assert recorded.fetches == [
        (uuid.UUID(int=10), "FETCHED", None),
        (uuid.UUID(int=11), "FAILED", "not_found 404"),
        (uuid.UUID(int=12), "REFUSED", "ROBOTS_DISALLOWED"),
    ]
    assert recorded.verdicts == {KEPT: "PASS", LOST: "FAIL"}
    assert report.as_dict() == {
        "sourcesChecked": 3,
        "fetched": 1,
        "refused": 1,
        "unreachable": 1,
        "supplied": 0,
        "quotesPassed": 1,
        "quotesFailed": 1,
        "quotesUndecided": 0,
        "fetcherUnavailable": False,
        "sourcesRetitled": 1,
    }
    assert recorded.commits == 1


async def test_a_pdf_whose_file_names_no_title_offers_its_first_heading() -> None:
    text = "\n".join([SAVED_PATH, "Indian Minerals Yearbook 2022[1]", "(Part- II : Metals & Alloys)"])
    page = fetched_page(PDF_URL, text).model_copy(update={"content_type": "application/pdf"})
    check = await check_source(ScriptedFetcher({PDF_URL: page}), DueSource(uuid.UUID(int=14), PDF_URL, ()))
    assert (check.outcome, check.title) == ("FETCHED", "Indian Minerals Yearbook 2022")


async def test_the_night_checks_no_more_sources_than_its_bound(recorded: Recorded) -> None:
    fetcher = ScriptedFetcher({PAGE_URL: fetched_page(PAGE_URL, PAGE)})
    report = await recheck_quotes(recorded, fetcher, now=NIGHT, limit=2)  # type: ignore[arg-type]
    assert fetcher.asked == [PAGE_URL, GONE_URL]
    assert len(report.checks) == 2


def fetcher_away() -> ExternalFailure:
    return ExternalFailure("the fetcher could not be reached", kind="unavailable", service="fetcher")


async def test_a_night_when_the_fetcher_is_away_blames_no_source(recorded: Recorded) -> None:
    away = fetcher_away()
    report = await recheck_quotes(
        recorded,  # type: ignore[arg-type]
        ScriptedFetcher({PAGE_URL: away, GONE_URL: away, ROBOTS_URL: away}),
        now=NIGHT,
    )
    assert report.fetcher_unavailable is True
    assert (recorded.fetches, recorded.verdicts, recorded.commits) == ([], {}, 0)


async def test_two_unreachable_sources_are_not_yet_an_outage(recorded: Recorded) -> None:
    away = fetcher_away()
    fetcher = ScriptedFetcher({PAGE_URL: away, GONE_URL: away})
    report = await recheck_quotes(recorded, fetcher, now=NIGHT, limit=2)  # type: ignore[arg-type]
    assert report.fetcher_unavailable is False
    assert [outcome for _, outcome, _ in recorded.fetches] == ["FAILED", "FAILED"]


async def test_an_address_that_is_not_a_fetchable_url_is_refused_without_a_fetch() -> None:
    fetcher = ScriptedFetcher({})
    check = await check_source(fetcher, DueSource(uuid.UUID(int=13), "https://", ()))
    assert fetcher.asked == []
    assert (check.outcome, check.problem) == ("REFUSED", "BAD_URL")


def supplied_due(n: int, *quotes: CitedQuote) -> DueSource:
    return DueSource(uuid.UUID(int=n), CENSUS_URL, quotes, SUPPLIED_TEXT)


def nightly(monkeypatch: pytest.MonkeyPatch, due: list[DueSource]) -> None:
    async def sources_due(session: Any, *, now: Any, limit: int) -> list[DueSource]:
        return due[:limit]

    monkeypatch.setattr(upkeep_quotes, "sources_due", sources_due)


async def test_a_night_reads_a_supplied_source_in_its_text_and_fetches_only_the_others(
    recorded: Recorded, monkeypatch: pytest.MonkeyPatch
) -> None:
    fetched = uuid.UUID(int=4)
    nightly(
        monkeypatch,
        [
            supplied_due(17, CitedQuote(KEPT, "212 households"), CitedQuote(LOST, "fixes the indigo blue")),
            DueSource(uuid.UUID(int=10), PAGE_URL, (CitedQuote(fetched, "binds the madder red"),)),
        ],
    )
    fetcher = ScriptedFetcher({PAGE_URL: fetched_page(PAGE_URL, PAGE)})
    report = await recheck_quotes(recorded, fetcher, now=NIGHT)  # type: ignore[arg-type]
    assert fetcher.asked == [CENSUS_URL, PAGE_URL]
    assert recorded.fetches == [
        (uuid.UUID(int=17), "SUPPLIED", "ROBOTS_DISALLOWED"),
        (uuid.UUID(int=10), "FETCHED", None),
    ]
    assert recorded.verdicts == {KEPT: "PASS", fetched: "PASS"}
    counts = report.as_dict()
    named = ("supplied", "fetched", "quotesPassed", "quotesFailed", "quotesUndecided")
    assert [counts[name] for name in named] == [1, 1, 2, 0, 1]


async def test_a_supplied_source_does_not_hide_a_night_when_the_fetcher_is_away(
    recorded: Recorded, monkeypatch: pytest.MonkeyPatch
) -> None:
    urls = [PAGE_URL, GONE_URL, ROBOTS_URL]
    fetched = [DueSource(uuid.UUID(int=30 + n), url, ()) for n, url in enumerate(urls)]
    nightly(monkeypatch, [supplied_due(18), *fetched])
    fetcher = ScriptedFetcher(dict.fromkeys(urls, fetcher_away()))
    report = await recheck_quotes(recorded, fetcher, now=NIGHT)  # type: ignore[arg-type]
    assert report.fetcher_unavailable is True
    assert (recorded.fetches, recorded.verdicts, recorded.commits) == ([], {}, 0)


SHELL_PAGE = "Just a moment while we check your browser."
NOT_JUDGED = "no quote found; not judged on one reading"


async def test_a_page_that_holds_none_of_a_source_s_quotes_judges_none_of_them() -> None:
    quotes = (CitedQuote(KEPT, "binds the madder red"), CitedQuote(LOST, "fixes the indigo blue"))
    fetcher = ScriptedFetcher({PAGE_URL: fetched_page(PAGE_URL, SHELL_PAGE)})
    check = await check_source(fetcher, DueSource(uuid.UUID(int=19), PAGE_URL, quotes))
    assert (check.outcome, check.problem, check.verdicts) == ("FETCHED", NOT_JUDGED, {})
    assert (check.undecided, check.title) == (2, None)


async def test_a_lone_quote_missing_from_its_page_still_fails() -> None:
    fetcher = ScriptedFetcher({PAGE_URL: fetched_page(PAGE_URL, SHELL_PAGE)})
    check = await check_source(fetcher, DueSource(uuid.UUID(int=20), PAGE_URL, (CitedQuote(LOST, "indigo"),)))
    assert (check.outcome, check.problem, check.verdicts) == ("FETCHED", None, {LOST: "FAIL"})


async def test_a_night_writes_no_verdict_for_a_page_that_holds_none_of_its_source_s_quotes(
    recorded: Recorded, monkeypatch: pytest.MonkeyPatch
) -> None:
    quotes = (CitedQuote(KEPT, "212 households"), CitedQuote(LOST, "fixes the indigo blue"))
    nightly(monkeypatch, [DueSource(uuid.UUID(int=21), PAGE_URL, quotes)])
    fetcher = ScriptedFetcher({PAGE_URL: fetched_page(PAGE_URL, PAGE)})
    report = await recheck_quotes(recorded, fetcher, now=NIGHT)  # type: ignore[arg-type]
    assert recorded.fetches == [(uuid.UUID(int=21), "FETCHED", NOT_JUDGED)]
    assert recorded.verdicts == {}
    counts = report.as_dict()
    assert [counts[name] for name in ("fetched", "quotesFailed", "quotesUndecided")] == [1, 0, 2]


FOUND = CitedQuote(KEPT, "212 households")
OUTSIDE = CitedQuote(LOST, "binds the madder red")
ABSENT = CitedQuote(uuid.UUID(int=5), "fixes the indigo blue")
SNAPSHOT_URL = (
    "https://web.archive.org/web/20251106063657id_/https://censusindia.gov.in/nada/index.php/catalog/1234"
)


def extract_of(*quotes: CitedQuote, snapshot: str | None = None) -> DueSource:
    return DueSource(uuid.UUID(int=22), CENSUS_URL, quotes, CENSUS, snapshot)


async def test_a_quote_outside_a_supplied_extract_is_judged_by_the_page_itself() -> None:
    fetcher = ScriptedFetcher({CENSUS_URL: fetched_page(CENSUS_URL, PAGE)})
    check = await check_source(fetcher, extract_of(FOUND, OUTSIDE, ABSENT))
    assert check.verdicts == {KEPT: "PASS", LOST: "PASS", ABSENT.claim_source_id: "FAIL"}
    assert (check.outcome, check.undecided) == ("FETCHED", 0)


async def test_an_extract_never_fails_a_quote_when_the_page_is_a_shell() -> None:
    fetcher = ScriptedFetcher({CENSUS_URL: fetched_page(CENSUS_URL, SHELL_PAGE)})
    check = await check_source(fetcher, extract_of(FOUND, OUTSIDE, ABSENT))
    assert (check.verdicts, check.undecided, check.problem) == ({KEPT: "PASS"}, 2, NOT_JUDGED)


async def test_an_extract_that_holds_every_quote_asks_for_no_page() -> None:
    fetcher = ScriptedFetcher({})
    check = await check_source(fetcher, extract_of(FOUND))
    assert (fetcher.asked, check.outcome, check.verdicts) == ([], "SUPPLIED", {KEPT: "PASS"})


async def test_an_archived_copy_passes_a_quote_of_an_unreadable_page_and_never_fails_one() -> None:
    fetcher = ScriptedFetcher({SNAPSHOT_URL: fetched_page(SNAPSHOT_URL, PAGE)})
    check = await check_source(fetcher, extract_of(FOUND, OUTSIDE, ABSENT, snapshot=SNAPSHOT_URL))
    assert fetcher.asked == [CENSUS_URL, SNAPSHOT_URL]
    assert (check.verdicts, check.undecided) == ({KEPT: "PASS", LOST: "PASS"}, 1)
    assert (check.outcome, check.problem) == ("SUPPLIED", "ROBOTS_DISALLOWED")


async def test_a_night_when_the_fetcher_is_away_writes_nothing_for_extracts(
    recorded: Recorded, monkeypatch: pytest.MonkeyPatch
) -> None:
    away = fetcher_away()
    urls = [CENSUS_URL, PAGE_URL, GONE_URL]
    nightly(
        monkeypatch, [extract_of(FOUND, OUTSIDE), *(DueSource(uuid.UUID(int=n), urls[n], ()) for n in (1, 2))]
    )
    fetcher = ScriptedFetcher(dict.fromkeys(urls, away))
    report = await recheck_quotes(recorded, fetcher, now=NIGHT)  # type: ignore[arg-type]
    assert report.fetcher_unavailable is True
    assert (recorded.fetches, recorded.verdicts, recorded.commits) == ([], {}, 0)


async def test_a_dead_host_s_quote_is_read_from_the_recorded_snapshot() -> None:
    pages = {PAGE_URL: fetcher_away(), SNAPSHOT_URL: fetched_page(SNAPSHOT_URL, PAGE)}
    due = DueSource(uuid.UUID(int=23), PAGE_URL, (OUTSIDE,), snapshot=SNAPSHOT_URL)
    fetcher = ScriptedFetcher(pages)
    check = await check_source(fetcher, due)
    assert fetcher.asked == [PAGE_URL, SNAPSHOT_URL]
    assert (check.outcome, check.verdicts, check.unreachable) == ("FAILED", {LOST: "PASS"}, False)


async def test_a_page_with_no_text_of_its_own_asks_the_recorded_snapshot() -> None:
    pages = {PAGE_URL: fetched_page(PAGE_URL, SHELL_PAGE), SNAPSHOT_URL: fetched_page(SNAPSHOT_URL, PAGE)}
    due = DueSource(uuid.UUID(int=24), PAGE_URL, (OUTSIDE, ABSENT), snapshot=SNAPSHOT_URL)
    fetcher = ScriptedFetcher(pages)
    check = await check_source(fetcher, due)
    assert fetcher.asked == [PAGE_URL, SNAPSHOT_URL]
    assert (check.outcome, check.verdicts, check.undecided) == ("FETCHED", {LOST: "PASS"}, 1)


async def test_a_page_read_whole_that_lacks_one_quote_of_several_asks_no_snapshot() -> None:
    due = DueSource(uuid.UUID(int=25), PAGE_URL, (OUTSIDE, ABSENT), snapshot=SNAPSHOT_URL)
    fetcher = ScriptedFetcher({PAGE_URL: fetched_page(PAGE_URL, PAGE)})
    check = await check_source(fetcher, due)
    assert fetcher.asked == [PAGE_URL]
    assert check.verdicts == {LOST: "PASS", ABSENT.claim_source_id: "FAIL"}


async def test_a_supplied_source_s_lone_quote_is_not_failed_by_a_page_holding_none() -> None:
    fetcher = ScriptedFetcher({CENSUS_URL: fetched_page(CENSUS_URL, SHELL_PAGE)})
    check = await check_source(fetcher, extract_of(ABSENT))
    assert (check.outcome, check.problem, check.verdicts, check.undecided) == ("FETCHED", NOT_JUDGED, {}, 1)


async def test_a_lone_quote_a_shell_page_fails_passes_from_the_snapshot() -> None:
    pages = {PAGE_URL: fetched_page(PAGE_URL, SHELL_PAGE), SNAPSHOT_URL: fetched_page(SNAPSHOT_URL, PAGE)}
    due = DueSource(uuid.UUID(int=26), PAGE_URL, (OUTSIDE,), snapshot=SNAPSHOT_URL)
    fetcher = ScriptedFetcher(pages)
    check = await check_source(fetcher, due)
    assert fetcher.asked == [PAGE_URL, SNAPSHOT_URL]
    assert check.verdicts == {LOST: "PASS"}


async def test_an_outage_night_writes_nothing_for_a_source_with_a_snapshot(
    recorded: Recorded, monkeypatch: pytest.MonkeyPatch
) -> None:
    urls = [PAGE_URL, GONE_URL, ROBOTS_URL]
    nightly(
        monkeypatch,
        [DueSource(uuid.UUID(int=n), url, (OUTSIDE,), snapshot=SNAPSHOT_URL) for n, url in enumerate(urls)],
    )
    fetcher = ScriptedFetcher(dict.fromkeys([*urls, SNAPSHOT_URL], fetcher_away()))
    report = await recheck_quotes(recorded, fetcher, now=NIGHT)  # type: ignore[arg-type]
    assert report.fetcher_unavailable is True
    assert (recorded.fetches, recorded.verdicts, recorded.commits) == ([], {}, 0)
