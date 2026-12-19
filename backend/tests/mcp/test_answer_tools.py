from typing import Any

import pytest

from app.api import mcp_tools
from app.api.mcp_answer_tools import AnswerRoutes, answer_tools, check_scope
from app.core.mcp_scopes import CONTRIBUTE_SCOPE, READ_SCOPE
from app.core.roles import RESEARCHER
from app.services.source_lookup_calls import LookupDeps
from app.services.source_lookup_sources import LookupSources

from .lookup_fakes import PAGE_LINES, PAGE_URL, FakeFetcher, call, deps, page, person, tool_context

QUESTION = "How long is the indigo vat kept for Ajrakh?"
SENTENCE = "Ajrakh cloth is dyed in an indigo vat kept with lime and jaggery for several days."
NOT_ON_THE_PAGE = "The cloth is dyed in an indigo vat kept with lime and sugar for nine days."
SIGN_IN = "This tool needs a signed-in connection."


def serve(monkeypatch: pytest.MonkeyPatch, fetcher: FakeFetcher) -> None:
    routes = AnswerRoutes(lookup=deps(LookupSources(fetcher=fetcher)))
    tools = {tool.name: tool for tool in answer_tools(routes)}
    monkeypatch.setattr(mcp_tools, "TOOLS", {**mcp_tools.TOOLS, **tools})


def read_from_the_page(quote: str) -> dict[str, Any]:
    return {
        "question": QUESTION,
        "sentences": [{"text": SENTENCE, "citations": [{"url": PAGE_URL, "quote": quote}]}],
    }


async def checked(monkeypatch: pytest.MonkeyPatch, quote: str) -> dict[str, Any]:
    fetcher = FakeFetcher({PAGE_URL: page()})
    serve(monkeypatch, fetcher)
    result = await call("check_answer", read_from_the_page(quote), tool_context(person(RESEARCHER)))
    assert result["isError"] is False, result
    assert fetcher.asked == [PAGE_URL]
    return result["structuredContent"]


async def test_a_sentence_resting_on_a_document_read_passes_when_its_span_is_in_the_text(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    reply = await checked(monkeypatch, PAGE_LINES[1])
    (sentence,) = reply["sentences"]
    assert (sentence["passed"], sentence["failures"], sentence["level"], sentence["openQuestion"]) == (
        True,
        [],
        "PROVISIONAL",
        False,
    )
    assert reply["documents"] == [
        {
            "ref": PAGE_URL,
            "url": PAGE_URL,
            "doi": None,
            "title": "Indigo in Ajrakh",
            "read": True,
            "problem": None,
        }
    ]
    assert (reply["passed"], reply["hiddenFacts"]) == (True, [])


async def test_a_span_the_document_does_not_hold_fails_as_not_in_its_source(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    reply = await checked(monkeypatch, NOT_ON_THE_PAGE)
    (sentence,) = reply["sentences"]
    assert sentence["failures"] == [{"code": "SPAN_NOT_IN_SOURCE", "message": PAGE_URL}]
    assert (sentence["passed"], reply["passed"]) == (False, False)


@pytest.mark.parametrize("name", ["retrieve_facts", "check_answer"])
async def test_both_tools_refuse_a_signed_out_connection(name: str) -> None:
    arguments = {"question": QUESTION}
    if name == "check_answer":
        arguments |= {"sentences": [{"text": SENTENCE}]}
    result = await call(name, arguments, tool_context(None))
    assert (result["isError"], result["content"][0]["text"]) == (True, SIGN_IN)


def test_citing_a_document_needs_the_contribute_scope_that_reading_one_needs() -> None:
    stored = {"sentences": [{"text": SENTENCE, "citations": [{"claim_id": "x", "quote": "q"}]}]}
    assert check_scope(stored) == READ_SCOPE
    assert check_scope(read_from_the_page(PAGE_LINES[1])) == CONTRIBUTE_SCOPE
    doi = {"sentences": [{"text": SENTENCE, "citations": [{"doi": "10.1000/xyz", "quote": "q"}]}]}
    assert check_scope(doi) == CONTRIBUTE_SCOPE


def test_documents_are_read_through_the_source_tools_own_store_and_its_page_cache() -> None:
    assert AnswerRoutes().lookup == LookupDeps()


async def test_a_citation_names_one_fact_or_one_document() -> None:
    both = {"claim_id": "a7c1e000-0000-4000-8000-000000000001", "url": PAGE_URL, "quote": PAGE_LINES[1]}
    arguments = {"question": QUESTION, "sentences": [{"text": SENTENCE, "citations": [both]}]}
    result = await call("check_answer", arguments, tool_context(person(RESEARCHER)))
    assert result["isError"] is True and "one of them" in result["content"][0]["text"]


async def test_retrieve_facts_spends_the_hourly_search_allowance_and_is_refused_when_it_is_spent(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    spent = {"source searches": {"NEW": 0, "ESTABLISHED": 0, "PROVEN": 0}}
    monkeypatch.setattr("app.services.source_lookup_allowance.LOOKUP_LIMITS", spent)
    result = await call("retrieve_facts", {"question": QUESTION}, tool_context(person(RESEARCHER)))
    assert result["isError"] is True and "0 source searches this hour" in result["content"][0]["text"]
