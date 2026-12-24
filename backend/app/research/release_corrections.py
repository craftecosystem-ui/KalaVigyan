from __future__ import annotations

import uuid
from typing import Literal, Self

from pydantic import AwareDatetime, Field, model_validator

from .article_sections import SectionSentence
from .base import ContractModel
from .review_queue import REASON_MAX_CHARS
from .staged_reviews import AUTHORS_MAX, STAGED_REASON_MIN_CHARS
from .vocabulary import Discipline

__all__ = [
    "CorrectionList",
    "QuoteCorrection",
    "RecitedSentence",
    "RecordCorrection",
    "RecordValues",
    "SectionCorrection",
]


class RecordValues(ContractModel):
    title: str | None = Field(default=None, min_length=1)
    authors: list[str] | None = Field(default=None, max_length=AUTHORS_MAX)


class RecordCorrection(ContractModel):
    key: str
    source: uuid.UUID
    url: str
    before: RecordValues
    after: RecordValues

    @model_validator(mode="after")
    def _same_fields(self) -> Self:
        named = self.after.model_dump(exclude_none=True)
        if not named or named.keys() != self.before.model_dump(exclude_none=True).keys():
            raise ValueError(f"{self.key}: before and after name the same fields, at least one")
        return self


class RecitedSentence(ContractModel):
    text: str
    before: list[uuid.UUID] = Field(min_length=1)
    after: list[uuid.UUID] = Field(min_length=1)


class SectionCorrection(ContractModel):
    key: str
    craft: str
    field: Discipline
    version: int = Field(ge=1)
    dropped: list[SectionSentence] = Field(default_factory=list)
    recited: list[RecitedSentence] = Field(default_factory=list)
    reviewed_at: AwareDatetime

    @model_validator(mode="after")
    def _changes_something(self) -> Self:
        if not self.dropped and not self.recited:
            raise ValueError(f"{self.key}: nothing to change")
        return self


class QuoteCorrection(ContractModel):
    key: str
    claim_source: uuid.UUID
    before: str
    after: str


class CorrectionList(ContractModel):
    schema_version: Literal[1]
    decision: str
    reason: str = Field(min_length=STAGED_REASON_MIN_CHARS, max_length=REASON_MAX_CHARS)
    records: list[RecordCorrection]
    sections: list[SectionCorrection]
    quotes: list[QuoteCorrection]
