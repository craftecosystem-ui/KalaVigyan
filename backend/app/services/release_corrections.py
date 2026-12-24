from __future__ import annotations

import logging
from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import datetime
from itertools import batched
from pathlib import Path
from typing import Any

from pydantic import ValidationError
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError, ExternalFailure
from app.core.system_actor import RELEASE_CORRECTION
from app.models import Source
from app.research.fetcher import Fetcher
from app.research.page_revalidation import PageOwners
from app.research.release_corrections import CorrectionList, RecordCorrection
from app.research.staged_reviews import (
    APPLIED,
    CORRECT,
    DECISIONS_PER_CALL_MAX,
    SOURCES,
    SourceFix,
    StagedDecision,
)

from .oauth_bearer import McpCaller
from .page_revalidation import merged_owners
from .release_correction_steps import Already, CheckRefused, Differs, StepTools, quote_step, section_step
from .staged_review_confirm import confirm_as_staged
from .staged_reviews import stage_decisions
from .work_grades import DoiRegistries

__all__ = ["CORRECTIONS_FILE", "CorrectionRun", "CorrectionTools", "apply_corrections", "correction_list"]

logger = logging.getLogger(__name__)

CORRECTIONS_FILE = Path(__file__).resolve().parents[1] / "data" / "release_corrections.json"
OUTCOMES = ("APPLIED", "ALREADY", "DIFFERS", "REFUSED", "NOT_RUN", "FAILED")
_, ALREADY, DIFFERS, REFUSED, NOT_RUN, FAILED = OUTCOMES
UNAPPLIED = (DIFFERS, REFUSED, NOT_RUN, FAILED)
CLIENT_NAME = "release corrections, decision 0308"


@dataclass(frozen=True)
class CorrectionTools:
    fetcher: Fetcher
    registries: DoiRegistries
    now: datetime


@dataclass
class CorrectionRun:
    write: bool
    entries: list[dict[str, str]] = field(default_factory=list)
    owners: PageOwners = field(default_factory=PageOwners)

    def add(self, key: str, outcome: str, detail: str = "") -> None:
        self.entries.append({"key": key, "outcome": outcome, "detail": detail})
        level = logging.WARNING if outcome in UNAPPLIED else logging.INFO
        logger.log(level, "release correction %s: %s %s", key, outcome, detail)

    def counted(self, outcome: str) -> int:
        return sum(1 for entry in self.entries if entry["outcome"] == outcome)

    @property
    def unapplied(self) -> int:
        return sum(self.counted(outcome) for outcome in UNAPPLIED)

    def as_dict(self) -> dict[str, Any]:
        return {
            "write": self.write,
            "counts": {outcome: self.counted(outcome) for outcome in OUTCOMES},
            "entries": self.entries,
        }


def correction_list(path: Path = CORRECTIONS_FILE) -> CorrectionList:
    return CorrectionList.model_validate_json(path.read_text(encoding="utf-8"))


async def apply_corrections(
    session: AsyncSession, listed: CorrectionList, tools: CorrectionTools, *, write: bool
) -> CorrectionRun:
    run = CorrectionRun(write=write)
    trial = None if write else await session.begin_nested()
    steps = StepTools(tools.fetcher, tools.registries, tools.now, listed.reason)
    pending = [(entry, fix) for entry in listed.records if (fix := await _record_fix(session, run, entry))]
    for chunk in batched(pending, DECISIONS_PER_CALL_MAX, strict=False):
        await _staged(session, run, chunk, tools.now, listed.reason)
    for section in listed.sections:
        await _one(session, run, section.key, section_step(session, section, steps))
    for quote in listed.quotes:
        await _one(session, run, quote.key, quote_step(session, quote, steps))
    if trial is not None:
        await trial.rollback()
    return run


async def _record_fix(session: AsyncSession, run: CorrectionRun, entry: RecordCorrection) -> SourceFix | None:
    source = await session.get(Source, entry.source, populate_existing=True)
    if source is None or source.url != entry.url:
        run.add(entry.key, DIFFERS, f"no source {entry.source} at {entry.url}")
        return None
    before, after = entry.before.model_dump(exclude_none=True), entry.after.model_dump(exclude_none=True)
    present = {name: getattr(source, name) for name in after}
    if present == after:
        run.add(entry.key, ALREADY, "the record already says this")
        return None
    unexpected = {name: value for name, value in present.items() if value not in (before[name], after[name])}
    if unexpected:
        run.add(entry.key, DIFFERS, f"the record says {unexpected}")
        return None
    return SourceFix(**{name: after[name] for name in after if present[name] != after[name]})


async def _staged(
    session: AsyncSession,
    run: CorrectionRun,
    chunk: Sequence[tuple[RecordCorrection, SourceFix]],
    now: datetime,
    reason: str,
) -> None:
    asked = [
        StagedDecision(kind=SOURCES, id=entry.source, action=CORRECT, reason=reason, source=fix)
        for entry, fix in chunk
    ]
    caller = McpCaller(
        user=RELEASE_CORRECTION, scopes=frozenset(), grant_id=None, token_id=None, client_name=CLIENT_NAME
    )
    try:
        async with session.begin_nested():
            staged = await stage_decisions(session, asked, caller, now=now)
            refused = {refusal.index: refusal.reason for refusal in staged.refused}
            kept = [entry for index, (entry, _) in enumerate(chunk) if index not in refused]
            if staged.batch is not None:
                positions = [item.position for item in staged.items]
                confirmed = await confirm_as_staged(
                    session, staged.batch.id, positions, RELEASE_CORRECTION, now=now
                )
                run.owners = merged_owners(run.owners, confirmed.owners)
    except (AppError, SQLAlchemyError, ValidationError) as stopped:
        logger.exception("release corrections: a staged batch failed")
        for entry, _ in chunk:
            run.add(entry.key, FAILED, str(stopped) or type(stopped).__name__)
        return
    for index, (entry, _) in enumerate(chunk):
        if index in refused:
            run.add(entry.key, REFUSED, refused[index])
    for entry, item in zip(kept, staged.items, strict=True):
        run.add(entry.key, item.state if item.state == APPLIED else REFUSED, item.outcome or "")
    if run.write:
        await session.commit()


async def _one(session: AsyncSession, run: CorrectionRun, key: str, step: Any) -> None:
    try:
        async with session.begin_nested():
            owners = await step
    except Exception as stopped:
        outcome = _outcome(stopped)
        if outcome == FAILED:
            logger.exception("release correction %s failed", key)
        run.add(key, outcome, str(stopped) or type(stopped).__name__)
    else:
        run.add(key, APPLIED)
        run.owners = merged_owners(run.owners, owners)
    if run.write:
        await session.commit()


def _outcome(stopped: Exception) -> str:
    if isinstance(stopped, ExternalFailure):
        return NOT_RUN
    if isinstance(stopped, ValidationError | SQLAlchemyError):
        return FAILED
    if isinstance(stopped, AppError | CheckRefused):
        return REFUSED
    return {Already: ALREADY, Differs: DIFFERS}.get(type(stopped), FAILED)
