from __future__ import annotations

import uuid
from collections import Counter
from collections.abc import Iterator, Mapping
from dataclasses import asdict, dataclass, field
from typing import Any

from pydantic import ValidationError
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Craft, KnowledgePiece as PieceRow, Source, SourceMerge
from app.research.knowledge_pieces import BLOCKS, KnowledgePiece, piece_content_hash

from .piece_lookup import piece_fields

__all__ = [
    "LEFT",
    "REPOINTED",
    "SUPERSEDED",
    "PieceSourcesPlan",
    "PlannedPiece",
    "repoint_piece_sources",
    "repointed",
]

REPOINTED = "REPOINTED"
SUPERSEDED = "SUPERSEDED"
LEFT = "LEFT"
NO_MERGE = "its block cites no merged record, so a merge does not explain it"

Repaired = tuple[dict[str, Any], dict[str, str], str | None]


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


def _strings(node: Any) -> Iterator[str]:
    if isinstance(node, dict):
        for value in node.values():
            yield from _strings(value)
    elif isinstance(node, list):
        for value in node:
            yield from _strings(value)
    elif isinstance(node, str):
        yield node


def repointed(node: Any, survivors: Mapping[str, str]) -> Any:
    if isinstance(node, dict):
        return {key: repointed(value, survivors) for key, value in node.items()}
    if isinstance(node, list):
        return [repointed(value, survivors) for value in node]
    if isinstance(node, str):
        return survivors.get(node, node)
    return node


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
    found: list[tuple[PieceRow, str | None, Repaired]] = []
    for row, slug in (await session.execute(statement)).tuples().all():
        plan.checked += 1
        if _meets(piece_fields(row)):
            continue
        found.append((row, slug, _repaired(row, survivors)))
    held = await _held(session, {source for _, _, (fields, _, _) in found for source in fields["sourceIds"]})
    for row, slug, (fields, moved, refused) in found:
        unheld = sorted(set(fields["sourceIds"]) - held)
        problem = refused or (
            f"its block would cite sources no record holds: {', '.join(unheld)}" if unheld else None
        )
        outcome = LEFT if problem else SUPERSEDED if row.supersededById is not None else REPOINTED
        plan.pieces.append(PlannedPiece(str(row.id), slug, row.kind, row.facet, outcome, moved, problem))
        if write and outcome == REPOINTED:
            plan.written += await _write(session, row, fields)
    return plan


async def _survivors(session: AsyncSession) -> dict[str, str]:
    rows = (await session.execute(select(SourceMerge.fromId, SourceMerge.intoId))).tuples().all()
    into = {str(merged): str(kept) for merged, kept in rows}
    return {merged: _last(into, merged) for merged in into}


def _last(into: Mapping[str, str], merged: str) -> str:
    seen = {merged}
    kept = into[merged]
    while kept in into and kept not in seen:
        seen.add(kept)
        kept = into[kept]
    return kept


def _meets(fields: Mapping[str, Any]) -> bool:
    try:
        KnowledgePiece.model_validate(fields)
    except ValidationError:
        return False
    return True


def _repaired(row: PieceRow, survivors: Mapping[str, str]) -> Repaired:
    moved = {merged: survivors[merged] for merged in sorted(set(_strings(row.payload)) & survivors.keys())}
    payload = repointed(row.payload, survivors)
    fields = piece_fields(row) | {"payload": payload}
    if not moved:
        return fields, moved, NO_MERGE
    try:
        block = BLOCKS.validate_python(payload)
    except ValidationError as broken:
        return fields, moved, f"repointed, its block no longer validates: {broken.errors()[0]['msg']}"
    fields |= {"sourceIds": sorted(block.cited_source_ids()), "contentHash": piece_content_hash(block)}
    try:
        KnowledgePiece.model_validate(fields)
    except ValidationError as refused:
        return fields, moved, f"repointed, it still fails the piece contract: {refused.errors()[0]['msg']}"
    return fields, moved, None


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


async def _write(session: AsyncSession, row: PieceRow, fields: Mapping[str, Any]) -> int:
    result = await session.execute(
        update(PieceRow)
        .where(PieceRow.id == row.id, PieceRow.contentHash == row.contentHash)
        .values(payload=fields["payload"], sourceIds=fields["sourceIds"], contentHash=fields["contentHash"])
    )
    return max(result.rowcount or 0, 0)
