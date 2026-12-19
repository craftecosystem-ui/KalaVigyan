from __future__ import annotations

from collections.abc import Mapping, Sequence
from typing import Any

from pydantic import Field

from app.core.errors import ExternalFailure

from .base import ContractModel
from .candidate_judge import DATA_RULE, JudgeRequest, validated_reply
from .fact_support import CLAIM_STATUSES, JudgedClaim, SupportAsk, SupportQuote
from .structured import MODEL_SERVICE, schema_object
from .untrusted import untrusted_block

__all__ = ["SUPPORT_SYSTEM_PROMPT", "parsed_support", "support_request"]

TITLE_SHOWN_CHARS = 160
SUPPORT_SYSTEM_PROMPT = (
    "You check whether the quotes cited for a fact proposed to a reference on Indian crafts and the science "
    "behind them state what the fact says. Each candidate comes as a subject block (the craft or category and "
    "the concept the fact is filed under), its quotes, each numbered and labelled with its source's number, "
    "its first line giving the source's title and, where known, its authors and publisher, and its statement. The subject is context: a quote "
    "need not name the craft when its source is about it. Reply with one JSON object that matches the schema: "
    "verdicts holds exactly one entry for every candidate. Whether the fact passes is worked out from your "
    "answers, never from a verdict of yours.\n"
    "- claims: the statement split into its separate claims, each a subject with one property, action, part, "
    "cause, quantity, place or time, in the statement's own words; together they say all the statement says. "
    "Who says it is no claim when the statement names a quote's own source as its sayer (its title, "
    "or an author or the publisher its source line names, as in 'Karolia and Buch found' or 'Mongabay India "
    "reports'): the citation records that. A person or body no source line names, said to say or do something, "
    "is a claim like any other.\n"
    "- status: STATED when a quote says it, in any words; NOT_STATED when no quote says it, though none denies "
    "it (a quote that says less, says it more weakly or more narrowly, or says it of something or someone else, "
    "or a claim made by joining words from quotes of different sources into what neither says). A claim that "
    "drops or widens a limit its quote sets (a place, a period, a group, a share such as 'some' or 'most') "
    "is NOT_STATED. CONTRADICTED when a quote says otherwise.\n"
    "- evidence: for a STATED claim, give the words of one source that states it whole: each quote of that "
    "source that states it, by its number, with the words copied exactly from that quote, contiguous and "
    "unchanged; when several sources state it, cite one of them; never join words from two sources to make "
    "a claim. Empty for any other status.\n"
    "- reason: one sentence saying why.\n"
    "Judge only what the quotes say, never what you know of the craft.\n" + DATA_RULE
)


class _SupportVerdict(ContractModel):
    candidate: str
    claims: list[JudgedClaim] = Field(default_factory=list)


class _SupportVerdicts(ContractModel):
    verdicts: list[_SupportVerdict]


def support_request(asks: Sequence[SupportAsk]) -> JudgeRequest:
    evidence = schema_object(quote={"type": "integer"}, words={"type": "string"})
    claim = schema_object(
        claim={"type": "string"},
        status={"type": "string", "enum": list(CLAIM_STATUSES)},
        evidence={"type": "array", "items": evidence},
        reason={"type": "string"},
    )
    entry = schema_object(
        candidate={"type": "string", "enum": [ask.ref for ask in asks]},
        claims={"type": "array", "items": claim},
    )
    schema = schema_object(verdicts={"type": "array", "items": entry})
    return JudgeRequest(SUPPORT_SYSTEM_PROMPT, _message(asks), schema)


def parsed_support(reply: Mapping[str, Any], asks: Sequence[SupportAsk]) -> dict[str, list[JudgedClaim]]:
    parsed = validated_reply(_SupportVerdicts, reply, "support")
    asked = {ask.ref for ask in asks}
    found: dict[str, list[JudgedClaim]] = {}
    for item in parsed.verdicts:
        if item.candidate in asked and item.candidate not in found and item.claims:
            found[item.candidate] = list(item.claims)
    missing = asked - set(found)
    if missing:
        raise ExternalFailure(
            f"the support judge left {len(missing)} candidate(s) without claims", service=MODEL_SERVICE
        )
    return found


def _message(asks: Sequence[SupportAsk]) -> str:
    blocks: list[str] = []
    for ask in asks:
        blocks.append(untrusted_block(ask.ref, f"subject of {ask.ref}", ask.subject))
        blocks += _quote_blocks(ask)
        blocks.append(untrusted_block(ask.ref, f"statement of {ask.ref}", ask.candidate.statement))
    return "\n".join(blocks)


def _quote_blocks(ask: SupportAsk) -> list[str]:
    sources = list(dict.fromkeys(quote.source for quote in ask.quotes))
    blocks: list[str] = []
    for number, quote in enumerate(ask.quotes, start=1):
        source = sources.index(quote.source) + 1
        label = f"quote {number} of {ask.ref}, source {source}"
        blocks.append(untrusted_block(ask.ref, label, f"Source: {_source_line(quote)}\n{quote.text}"))
    return blocks


def _source_line(quote: SupportQuote) -> str:
    title = quote.title[:TITLE_SHOWN_CHARS]
    return f"{title}, by {quote.by[:TITLE_SHOWN_CHARS]}" if quote.by else title
