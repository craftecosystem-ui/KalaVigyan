from __future__ import annotations

import uuid
from collections import Counter
from collections.abc import Mapping
from dataclasses import asdict, dataclass, field
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Craft, KnowledgePiece as PieceRow, Source, SourceMerge

from .piece_lookup import contract_refusal
from .piece_rewrite import Rewritten, cited_strings, repointed, rewritten, write_rewritten

__all__ = [
    "LEFT",
    "REPOINTED",
    "SUPERSEDED",
    "PieceSourcesPlan",
    "PlannedPiece",
    "repoint_piece_sources",
]

REPOINTED = "REPOINTED"
SUPERSEDED = "SUPERSEDED"
LEFT = "LEFT"
NO_MERGE = "its block cites no merged record, so a merge does not explain it"


@dataclass(frozen=True)
class PlannedPiece:
    id: str
    craft: str | None
    kind: str
    facet: str
    outcome: str
    moved: dict[str, str]
    problem: str | None = None


@dataclass
class PieceSourcesPlan:
    write: bool
    checked: int = 0
    pieces: list[PlannedPiece] = field(default_factory=list)
    written: int = 0

    def as_dict(self) -> dict[str, Any]:
        outcomes = Counter(piece.outcome for piece in self.pieces)
        crafts = Counter(piece.craft for piece in self.pieces if piece.outcome == REPOINTED)
        return {
            "write": self.write,
            "checked": self.checked,
            "failing": len(self.pieces),
            "repointed": outcomes[REPOINTED],
            "superseded": outcomes[SUPERSEDED],
            "left": outcomes[LEFT],
            "written": self.written,
            "byCraft": dict(sorted(crafts.items(), key=lambda item: str(item[0]))),
            "pieces": [asdict(piece) for piece in self.pieces if piece.outcome != SUPERSEDED],
        }


@dataclass(frozen=True)
class _Found:
    row: PieceRow
    slug: str | None
    moved: dict[str, str]
    result: Rewritten


async def repoint_piece_sources(session: AsyncSession, *, write: bool) -> PieceSourcesPlan:
    survivors = await _survivors(session)
    statement = (
        select(PieceRow, Craft.slug)
        .outerjoin(Craft, Craft.id == PieceRow.craftId)
        .where(PieceRow.label.is_(None))
        .order_by(PieceRow.id)
    )
    if write:
        statement = statement.with_for_update(of=PieceRow)
    plan = PieceSourcesPlan(write=write)
    found: list[_Found] = []
    for row, slug in (await session.execute(statement)).all():
        plan.checked += 1
        if contract_refusal(row) is None:
            continue
        moved = {
            merged: survivors[merged] for merged in sorted(set(cited_strings(row.payload)) & survivors.keys())
        }
        result = rewritten(row, repointed(row.payload, survivors)) if moved else Rewritten({}, NO_MERGE)
        found.append(_Found(row, slug, moved, result))
    held = await _held(
        session, {source for item in found for source in item.result.fields.get("sourceIds", [])}
    )
    for item in found:
        unheld = sorted(set(item.result.fields.get("sourceIds", [])) - held)
        problem = item.result.problem or (
            f"its block would cite sources no record holds: {', '.join(unheld)}" if unheld else None
        )
        outcome = LEFT if problem else SUPERSEDED if item.row.supersededById is not None else REPOINTED
        plan.pieces.append(
            PlannedPiece(
                str(item.row.id), item.slug, item.row.kind, item.row.facet, outcome, item.moved, problem
            )
        )
        if write and outcome == REPOINTED:
            plan.written += await write_rewritten(session, item.row, item.result.fields)
    return plan


async def _survivors(session: AsyncSession) -> dict[str, str]:
    rows = (await session.execute(select(SourceMerge.fromId, SourceMerge.intoId))).all()
    into = {str(merged): str(kept) for merged, kept in rows}
    return {merged: _last(into, merged) for merged in into}


def _last(into: Mapping[str, str], merged: str) -> str:
    seen = {merged}
    kept = into[merged]
    while kept in into and kept not in seen:
        seen.add(kept)
        kept = into[kept]
    return kept


async def _held(session: AsyncSession, source_ids: set[str]) -> set[str]:
    ids = sorted(parsed for source_id in source_ids if (parsed := _uuid(source_id)) is not None)
    if not ids:
        return set()
    rows = await session.scalars(select(Source.id).where(Source.id.in_(ids)))
    return {str(source_id) for source_id in rows}


def _uuid(value: str) -> uuid.UUID | None:
    try:
        return uuid.UUID(value)
    except ValueError:
        return None
