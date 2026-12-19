from __future__ import annotations

import uuid
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
from typing import Any, Self

from pydantic import Field, model_validator

from app.core.mcp_scopes import CONTRIBUTE_SCOPE, READ_SCOPE
from app.core.rate_limit import SOURCE_SEARCHES
from app.models import User
from app.providers.embedding import router_embedder
from app.providers.rerank_router import router_reranker
from app.providers.router import Principal
from app.research.base import HttpsUrl
from app.research.crafts import QUESTION_MAX_CHARS, SLUG_MAX_CHARS
from app.research.embedding import TextEmbedder
from app.research.evidence import DOI_PATTERN
from app.research.fact_retrieval import RETRIEVED_FACTS_DEFAULT, RETRIEVED_FACTS_MAX, RetrievedFacts
from app.research.reranking import Reranker
from app.research.sentence_checks import (
    CHECKED_CITATIONS_MAX,
    CHECKED_SENTENCES_MAX,
    CHECKED_TEXT_MAX_CHARS,
    AnswerCheck,
    CitedDocument,
    CitedQuote,
    SentenceToCheck,
)
from app.research.vocabulary import Discipline
from app.services.answer_checks import answer_check
from app.services.fact_retrieval import retrieved_facts
from app.services.source_lookup_allowance import lookup_caller, spend
from app.services.source_lookup_calls import LookupAsk, LookupDeps

from .mcp_tool_base import LOOKS, Arguments, Tool, ToolContext, signed_in

__all__ = [
    "ANSWER_TOOLS",
    "ANSWER_TOOL_NAMES",
    "AnswerRoutes",
    "AnswerSentence",
    "CheckAnswer",
    "Citation",
    "RetrieveFacts",
    "answer_tools",
    "check_scope",
    "check_tool",
    "retrieve_tool",
]

RETRIEVE_FACTS, CHECK_ANSWER = ANSWER_TOOL_NAMES = ("retrieve_facts", "check_answer")
ONE_SOURCE = "a citation names a stored fact by claim_id or a read document by url or doi, one of them"
RETRIEVE_DESCRIPTION = (
    "The stored facts a question is answered from, ranked as KalaVigyan's answer pipeline ranks them for its "
    "composer: the full-text, vector and named-concept rankings of the facts a signed-out reader can see, "
    "fused by reciprocal rank fusion and reranked, a fact's restatements kept as one. Each fact comes whole, "
    "with its field, evidence level and verified quotes with their locators, its fused score, its place in "
    "each ranking and its rerank score; the sources cited come with their titles and addresses. A craft's "
    "slug keeps the search to that craft and its family's science, and a field to one section's facts, as "
    "the pipeline does; the question is searched as given, in English. Up to 40 facts, 20 by default; when "
    "the rerank route fails the fused order stands and the reply says so. Needs a signed-in account; each "
    "call embeds the question once and reranks up to 60 facts through KalaVigyan's model routes, counted "
    "against the account's AI use as on the site."
)
CHECK_DESCRIPTION = (
    "Runs, on sentences composed elsewhere, the checks KalaVigyan's composer runs on every sentence it writes: "
    "each sentence cites stored facts by claim_id, or documents read for the answer by their url or doi, each "
    "with the verbatim span it rests on, and is checked as the composer checks its own, a fact's span against "
    "its stored verified quotes and a document's against its text, read again through the quote gate's reader "
    "and matcher (a page read in the last ten minutes is not fetched again). The composer's codes are UNCITED, "
    "UNKNOWN_ID, UNQUOTED, SPAN_NOT_CITED, TRIVIAL_QUOTE, SPAN_NOT_IN_SOURCE, UNSUPPORTED_FIGURE, "
    "UNRELATED_QUOTE, UNRELATED_SPAN, NEGATION_CHANGED, NUMBER_WORD, UNIT_CHANGED, DROPPED_HEDGE, "
    "LINK_OR_MARKUP, PERSONAL_DATA, INTERNAL_WORDS and MALFORMED; the after-check that follows drops a "
    "sentence naming a month, season, state, district or river no cited fact or span states (UNSTATED_NAME), "
    "and one citing no visible fact (NO_STORED_CLAIM), whose level is no fact's (NOT_A_FACT) or stating a "
    "figure no cited fact or quote holds (UNSTATED_FIGURE). Returns for each sentence whether it passed, each "
    "failing code with its message and the evidence level the server would give it, the weakest it cites (a "
    "document counting as live evidence does), a hypothesis-level sentence being an open question; the cited "
    "facts a signed-out reader cannot see, which no sentence may cite; and each document as it was read. "
    "Nothing is stored. Up to 100 sentences. Needs a signed-in account, and the contribute scope when a "
    "document is cited; no model call, each document counting as one source read."
)


def _principal(user: User) -> Principal:
    return Principal(user_id=user.id, role=user.role)


def account_embedder(user: User) -> TextEmbedder:
    return router_embedder(_principal(user))


def account_reranker(user: User) -> Reranker:
    return router_reranker(_principal(user))


@dataclass(frozen=True)
class AnswerRoutes:
    embedder: Callable[[User], TextEmbedder] = account_embedder
    reranker: Callable[[User], Reranker] = account_reranker
    lookup: LookupDeps = field(default_factory=LookupDeps)


class RetrieveFacts(Arguments):
    question: str = Field(
        min_length=2,
        max_length=QUESTION_MAX_CHARS,
        description="The question, in English, as a reader puts it",
    )
    craft_slug: str | None = Field(
        default=None,
        min_length=1,
        max_length=SLUG_MAX_CHARS,
        description="The slug of the craft the question is about; every craft when absent",
    )
    field: Discipline | None = Field(
        default=None,
        description="One of the sixteen fields, for one section's facts; every field when absent",
    )
    limit: int = Field(
        default=RETRIEVED_FACTS_DEFAULT, ge=1, le=RETRIEVED_FACTS_MAX, description="How many facts to return"
    )


class Citation(Arguments):
    claim_id: uuid.UUID | None = Field(
        default=None, description="The id of a stored fact the sentence rests on"
    )
    url: HttpsUrl | None = Field(
        default=None, description="Or the https address of a document read for the answer, as it was read"
    )
    doi: str | None = Field(
        default=None,
        pattern=DOI_PATTERN,
        max_length=255,
        description="Or that document's DOI, as it was read",
    )
    quote: str = Field(
        min_length=1,
        max_length=CHECKED_TEXT_MAX_CHARS,
        description="The verbatim span the sentence rests on, 20 to 300 characters: from the fact's verified "
        "quotes, or from the document's text",
    )

    @model_validator(mode="after")
    def _one_source(self) -> Self:
        if sum(named is not None for named in (self.claim_id, self.url, self.doi)) != 1:
            raise ValueError(ONE_SOURCE)
        return self

    def cited(self) -> CitedQuote:
        if self.claim_id is not None:
            return CitedQuote(quote=self.quote, claim_id=self.claim_id)
        return CitedQuote(quote=self.quote, document=CitedDocument(url=self.url, doi=self.doi))


class AnswerSentence(Arguments):
    text: str = Field(min_length=1, max_length=CHECKED_TEXT_MAX_CHARS, description="The sentence")
    citations: list[Citation] = Field(
        default_factory=list,
        max_length=CHECKED_CITATIONS_MAX,
        description="Each fact or document the sentence rests on, with the span it rests on",
    )

    def to_check(self) -> SentenceToCheck:
        return SentenceToCheck(
            text=self.text, citations=tuple(citation.cited() for citation in self.citations)
        )


class CheckAnswer(Arguments):
    question: str = Field(
        min_length=2, max_length=QUESTION_MAX_CHARS, description="The question the sentences answer"
    )
    craft_slug: str | None = Field(
        default=None,
        min_length=1,
        max_length=SLUG_MAX_CHARS,
        description="The slug of the craft the question is about",
    )
    sentences: list[AnswerSentence] = Field(
        min_length=1,
        max_length=CHECKED_SENTENCES_MAX,
        description="The answer's sentences in order, each {text, citations [{claim_id or url or doi, quote}]}",
    )


def answer_tools(routes: AnswerRoutes) -> tuple[Tool, ...]:
    return (retrieve_tool(routes), check_tool(routes))


def retrieve_tool(routes: AnswerRoutes) -> Tool:
    async def retrieve(context: ToolContext, arguments: RetrieveFacts) -> RetrievedFacts:
        user = signed_in(context)
        await spend(SOURCE_SEARCHES, await lookup_caller(context.session, user, routes.lookup.tier))
        return await retrieved_facts(
            context.session,
            arguments.question,
            craft_slug=arguments.craft_slug,
            field=arguments.field,
            limit=arguments.limit,
            embed=routes.embedder(user),
            rerank=routes.reranker(user),
        )

    title = "Retrieve the facts an answer rests on"
    return Tool(RETRIEVE_FACTS, title, RETRIEVE_DESCRIPTION, RetrieveFacts, RetrievedFacts, retrieve)


def check_tool(routes: AnswerRoutes) -> Tool:
    async def check(context: ToolContext, arguments: CheckAnswer) -> AnswerCheck:
        user = signed_in(context)
        return await answer_check(
            LookupAsk(session=context.session, user=user, tool=CHECK_ANSWER, deps=routes.lookup),
            [sentence.to_check() for sentence in arguments.sentences],
            question=arguments.question,
            craft_slug=arguments.craft_slug,
        )

    return Tool(
        CHECK_ANSWER,
        "Check an answer's sentences",
        CHECK_DESCRIPTION,
        CheckAnswer,
        AnswerCheck,
        check,
        annotations=LOOKS,
        scope_of=check_scope,
    )


def check_scope(arguments: Mapping[str, Any]) -> str:
    sentences = arguments.get("sentences")
    given = sentences if isinstance(sentences, list) else []
    cited = [cite for one in given if isinstance(one, Mapping) for cite in _citations(one)]
    return CONTRIBUTE_SCOPE if any(_names_a_document(cite) for cite in cited) else READ_SCOPE


def _citations(sentence: Mapping[str, Any]) -> list[Mapping[str, Any]]:
    given = sentence.get("citations")
    return [cite for cite in given if isinstance(cite, Mapping)] if isinstance(given, list) else []


def _names_a_document(cite: Mapping[str, Any]) -> bool:
    return cite.get("url") is not None or cite.get("doi") is not None


ANSWER_TOOLS = answer_tools(AnswerRoutes())
