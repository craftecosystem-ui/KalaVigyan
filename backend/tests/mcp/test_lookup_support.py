from typing import Any

import pytest

from app.api import mcp_tools
from app.api.mcp_lookup_tools import lookup_tools
from app.core.roles import RESEARCHER
from app.services.source_lookup_calls import LookupDeps
from app.services.source_lookup_sources import LookupSources

from ..knowledge_writes.fakes import JUDGE_MODEL, FakeJudge
from ..knowledge_writes.judge_replies import claimed, support_reply
from .lookup_fakes import PAGE_LINES, PAGE_URL, FakeFetcher, call, page, person, tool_context

STATEMENT = "Ajrakh cloth is dyed in an indigo vat kept with lime and jaggery."
WORDS = "cloth is dyed in an indigo vat kept with lime and jaggery"


def served(monkeypatch: pytest.MonkeyPatch, judge: FakeJudge) -> None:
    async def given() -> LookupSources:
        return LookupSources(fetcher=FakeFetcher({PAGE_URL: page()}))

    async def tier_of(session: Any, user: Any) -> str:
        return "NEW"

    deps = LookupDeps(sources=given, tier=tier_of, judges=lambda user: (judge,))
    tools = {tool.name: tool for tool in lookup_tools(deps)}
    monkeypatch.setattr(mcp_tools, "TOOLS", {**mcp_tools.TOOLS, **tools})


async def read(arguments: dict[str, Any]) -> dict[str, Any]:
    return await call("read_source", {"url": PAGE_URL, **arguments}, tool_context(person(RESEARCHER)))


async def test_a_statement_is_tested_against_the_quotes_that_pass_as_the_support_gate_will(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    judge = FakeJudge(support_reply(("statement", [claimed(STATEMENT.rstrip("."), evidence=[(1, WORDS)])])))
    served(monkeypatch, judge)
    result = await read(
        {
            "quotes": [{"text": PAGE_LINES[1]}, {"text": "lime and gum tragacanth in the vat"}],
            "statement": STATEMENT,
        }
    )
    assert result["isError"] is False, result
    support = result["structuredContent"]["support"]
    assert (support["verdict"], support["passed"], support["model"]) == ("STATED", True, JUDGE_MODEL)
    assert support["quotes"] == [PAGE_LINES[1]]
    assert support["claims"] == [
        {
            "claim": STATEMENT.rstrip("."),
            "status": "STATED",
            "quotes": [1],
            "words": [WORDS],
            "reason": "Said so.",
        }
    ]
    assert f'label="quote 1 of statement, source 1">\nSource: {PAGE_URL}\n' in judge.calls[0]["user"]


async def test_an_unstated_claim_is_named_with_the_judge_s_reason(monkeypatch: pytest.MonkeyPatch) -> None:
    unstated = claimed("the vat is kept for a month", "NOT_STATED", reason="The quote says several days.")
    served(monkeypatch, FakeJudge(support_reply(("statement", [unstated]))))
    result = await read(
        {
            "quotes": [{"text": PAGE_LINES[1]}],
            "statement": "The indigo vat is kept with lime and jaggery for a month.",
        }
    )
    support = result["structuredContent"]["support"]
    assert (support["verdict"], support["passed"]) == ("NOT_STATED", False)
    assert support["reasons"][1] == 'not stated: "the vat is kept for a month" (The quote says several days.)'


async def test_no_passing_quote_tests_nothing_and_a_statement_needs_quotes(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    judge = FakeJudge()
    served(monkeypatch, judge)
    failed = await read({"quotes": [{"text": "lime and gum tragacanth in the vat"}], "statement": STATEMENT})
    content = failed["structuredContent"]
    assert content["support"] is None
    assert content["notices"] == ["No quote passed, so the statement was not tested; fix the quotes first."]
    assert judge.calls == []
    alone = await read({"statement": STATEMENT})
    assert alone["isError"] is True
    assert "statement is tested against the quotes that pass" in alone["content"][0]["text"]
