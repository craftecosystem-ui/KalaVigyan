from __future__ import annotations

from collections.abc import Iterator, Mapping
from dataclasses import dataclass
from typing import Any

from pydantic import ValidationError
from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import KnowledgePiece as PieceRow
from app.research.knowledge_pieces import BLOCKS, KnowledgePiece, piece_footing

from .piece_lookup import piece_fields

__all__ = [
    "CITED_CLAIM",
    "CITED_SOURCE",
    "Rewritten",
    "cited_strings",
    "repointed",
    "rewritten",
    "unlinked",
    "write_rewritten",
]

CITED_CLAIM = "claimId"
CITED_SOURCE = "sourceId"


@dataclass(frozen=True)
class Rewritten:
    fields: dict[str, Any]
    problem: str | None = None


def cited_strings(node: Any) -> Iterator[str]:
    if isinstance(node, dict):
        for value in node.values():
            yield from cited_strings(value)
    elif isinstance(node, list):
        for value in node:
            yield from cited_strings(value)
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


def unlinked(node: Any, source_id: str) -> Any:
    if isinstance(node, dict):
        return {key: unlinked(value, source_id) for key, value in node.items()}
    if isinstance(node, list):
        return [unlinked(value, source_id) for value in node if not _citation_of(value, source_id)]
    return node


def _citation_of(node: Any, source_id: str) -> bool:
    return isinstance(node, dict) and CITED_CLAIM in node and node.get(CITED_SOURCE) == source_id


def rewritten(row: PieceRow, payload: Any) -> Rewritten:
    fields = piece_fields(row) | {"payload": payload}
    try:
        block = BLOCKS.validate_python(payload)
    except ValidationError as broken:
        return Rewritten(fields, f"its block no longer validates: {broken.errors()[0]['msg']}")
    footing = piece_footing(block)
    fields |= {
        "claimIds": footing.claim_ids,
        "sourceIds": footing.source_ids,
        "contentHash": footing.content_hash,
    }
    try:
        KnowledgePiece.model_validate(fields)
    except ValidationError as refused:
        return Rewritten(fields, f"it fails the piece contract: {refused.errors()[0]['msg']}")
    return Rewritten(fields)


async def write_rewritten(session: AsyncSession, row: PieceRow, fields: Mapping[str, Any]) -> int:
    result = await session.execute(
        update(PieceRow)
        .where(PieceRow.id == row.id, PieceRow.contentHash == row.contentHash)
        .values(
            payload=fields["payload"],
            claimIds=fields["claimIds"],
            sourceIds=fields["sourceIds"],
            contentHash=fields["contentHash"],
        )
    )
    return max(result.rowcount or 0, 0)
