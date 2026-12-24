import uuid
from dataclasses import replace
from types import SimpleNamespace
from typing import Any

import pytest
from pydantic import ValidationError

from app.api import mcp_review_tools
from app.api.mcp_review_arguments import StagedChoice
from app.api.mcp_review_tools import staged_decision
from app.api.mcp_tools import TOOLS, ToolContext, answer
from app.research.page_refresh import PageRefreshState
from app.services.craft_resolver import CraftIndexStore

SITE = "https://kalavigyan.example"
DECISION = {"kind": "FACTS", "id": str(uuid.uuid4()), "action": "approve", "reason": "Both quotes say this."}


class FakeSession:
    def __init__(self) -> None:
        self.commits = self.rollbacks = 0

    async def commit(self) -> None:
        self.commits += 1

    async def rollback(self) -> None:
        self.rollbacks += 1


def context(role: str | None, *scopes: str) -> ToolContext:
    user = None if role is None else SimpleNamespace(id=uuid.uuid4(), role=role, twoFactorEnabled=True)
    return ToolContext(
        session=FakeSession(),  # type: ignore[arg-type]
        index=CraftIndexStore(),
        site=SITE,
        user=user,  # type: ignore[arg-type]
        scopes=frozenset(scopes),
    )


async def called(tool: str, arguments: dict[str, Any], where: ToolContext) -> dict[str, Any]:
    message = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/call",
        "params": {"name": tool, "arguments": arguments},
    }
    reply = await answer(message, where)
    assert reply is not None
    return reply["result"]


def said(result: dict[str, Any]) -> str:
    return str(result["content"][0]["text"])


@pytest.mark.parametrize("tool", ["review_queue", "stage_reviews", "refresh_pages"])
async def test_a_review_tool_needs_the_review_scope_and_a_reviewer_and_refresh_an_admin(tool: str) -> None:
    arguments = {"decisions": [DECISION]} if tool == "stage_reviews" else {}
    unscoped = await called(tool, arguments, context("ADMIN", "read", "contribute"))
    assert unscoped["isError"] is True and "review scope" in said(unscoped)
    researcher = await called(tool, arguments, context("RESEARCHER", "read", "review"))
    assert researcher["isError"] is True and "review scope" in said(researcher)
    professor = context("PROFESSOR", "read", "review")
    if tool == "refresh_pages":
        refused = await called(tool, arguments, professor)
        assert refused["isError"] is True and "Admin and Master Admin" in said(refused)
    else:
        assert mcp_review_tools._reviewer(professor, tool) is professor.user


async def test_staging_takes_at_most_twenty_decisions_each_with_a_reason() -> None:
    admin = context("ADMIN", "read", "review")
    many = await called("stage_reviews", {"decisions": [DECISION] * 21}, admin)
    assert many["isError"] is True
    short = await called("stage_reviews", {"decisions": [DECISION | {"reason": "Fine."}]}, admin)
    assert short["isError"] is True and "reason" in said(short)


def test_the_staging_tool_says_plainly_that_nothing_is_published_until_a_person_confirms() -> None:
    description = TOOLS["stage_reviews"].description
    assert "Nothing is published" in description and "never applies what an app proposes" in description
    assert TOOLS["stage_reviews"].annotations["destructiveHint"] is False
    assert TOOLS["review_queue"].annotations["readOnlyHint"] is True


def test_a_staged_edit_carries_its_fields_and_a_structure_entry_its_kind() -> None:
    choice = StagedChoice.model_validate(
        DECISION
        | {
            "kind": "STRUCTURE",
            "action": "edit",
            "entry": "NATIVE_NAME",
            "edit": {"text": "Ajrakh", "script": None},
        }
    )
    staged = staged_decision(choice)
    assert staged.entry == "NATIVE_NAME" and staged.edit is not None
    assert (staged.edit.fields, staged.edit.before) == ({"text": "Ajrakh", "script": None}, None)
    with pytest.raises(ValidationError):
        StagedChoice.model_validate(DECISION | {"action": "edit", "edit": {}})


async def test_a_master_admin_refreshes_every_page_over_mcp_and_an_admin_only_what_changed(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    asked: list[str] = []

    async def launched(session: Any, ask: Any, background: Any, *, now: Any) -> None:
        asked.append(ask.scope)

    async def state(session: Any, user: Any, *, now: Any) -> PageRefreshState:
        return PageRefreshState(
            configured=True,
            running=None,
            last=None,
            next_allowed_at=None,
            every_allowed_at=None,
            may_refresh_every=True,
        )

    monkeypatch.setattr(mcp_review_tools, "launch_refresh", launched)
    monkeypatch.setattr(mcp_review_tools, "refresh_state", state)
    for role, every, said_started in (
        ("MASTER_ADMIN", True, "A refresh of every page has started"),
        ("ADMIN", False, "A refresh of what changed has started"),
    ):
        where = context(role, "read", "review")
        caller = SimpleNamespace(user=where.user, client_name="Claude", grant_id=None, token_id=None)
        ready = replace(where, caller=caller, background=object())
        reply = await called("refresh_pages", {"start": True, "every": every}, ready)
        assert reply["isError"] is False and said_started in reply["structuredContent"]["message"]
    assert asked == ["EVERY", "CHANGED"]
