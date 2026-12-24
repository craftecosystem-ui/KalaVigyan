from __future__ import annotations

import uuid
from collections import defaultdict
from dataclasses import asdict, dataclass
from typing import Any

from sqlalchemy import ColumnElement, and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Craft, CraftCategory, CuratedCategory, CuratedCraft, KnowledgePiece as PieceRow

from .curated_category_index import stored_category_page
from .curated_index import stored_curated_page
from .piece_lookup import contract_refusal

__all__ = [
    "CATEGORY",
    "CRAFT",
    "DROPPED_WARNING",
    "MISSING",
    "TOPIC",
    "DroppedPiece",
    "DroppedPieces",
    "dropped_pieces",
]

CRAFT = "craft"
CATEGORY = "category"
TOPIC = "topic"
MISSING = "no stored piece has this id"
NAMED_PAGES_MAX = 20
DROPPED_WARNING = "::warning::published pages drop pieces: "

Place = tuple[str, str, str]


@dataclass(frozen=True)
class DroppedPiece:
    page: str
    slug: str
    section: str
    piece: str
    problem: str


@dataclass(frozen=True)
class DroppedPieces:
    checked: int
    pieces: tuple[DroppedPiece, ...]

    def pages(self) -> list[str]:
        return sorted({f"{piece.page} {piece.slug}" for piece in self.pieces})

    def summary(self) -> str:
        if not self.pieces:
            return f"no published page drops a piece: {self.checked} pieces they show meet the piece contract"
        pages = self.pages()
        more = len(pages) - NAMED_PAGES_MAX
        named = ", ".join(pages[:NAMED_PAGES_MAX]) + (f" and {more} more" if more > 0 else "")
        return f"{len(self.pieces)} pieces are dropped from {len(pages)} published pages for failing the piece contract: {named}"

    def line(self) -> str:
        return f"{DROPPED_WARNING}{self.summary()}" if self.pieces else self.summary()

    def as_dict(self) -> dict[str, Any]:
        return {
            "checked": self.checked,
            "dropped": len(self.pieces),
            "pages": self.pages(),
            "summary": self.summary(),
            "line": self.line(),
            "pieces": [asdict(piece) for piece in self.pieces],
        }


async def dropped_pieces(session: AsyncSession) -> DroppedPieces:
    shown = await _indexed(session)
    rows = await session.execute(
        select(PieceRow, Craft.slug)
        .outerjoin(Craft, Craft.id == PieceRow.craftId)
        .where(or_(PieceRow.id.in_(list(shown)), _live()))
        .order_by(PieceRow.id)
    )
    dropped: list[DroppedPiece] = []
    found: set[uuid.UUID] = set()
    for row, craft_slug in rows:
        found.add(row.id)
        problem = contract_refusal(row)
        if problem is not None:
            dropped += [
                DroppedPiece(*place, str(row.id), problem) for place in _places(shown, row, craft_slug)
            ]
    for piece_id in sorted(shown.keys() - found):
        dropped += [DroppedPiece(*place, str(piece_id), MISSING) for place in shown[piece_id]]
    ordered = sorted(dropped, key=lambda piece: (piece.page, piece.slug, piece.section, piece.piece))
    return DroppedPieces(len(found), tuple(ordered))


async def _indexed(session: AsyncSession) -> dict[uuid.UUID, list[Place]]:
    shown: dict[uuid.UUID, list[Place]] = defaultdict(list)
    crafts = await session.execute(
        select(CuratedCraft.craftId, Craft.slug, CuratedCraft.page).join(
            Craft, Craft.id == CuratedCraft.craftId
        )
    )
    for craft_id, slug, stored in crafts:
        page = stored_curated_page(craft_id, stored)
        for section, piece_id in (page.piece_ids() if page else {}).items():
            shown[piece_id].append((CRAFT, slug, section))
    categories = await session.execute(
        select(CuratedCategory.categoryId, CraftCategory.slug, CuratedCategory.page).join(
            CraftCategory, CraftCategory.id == CuratedCategory.categoryId
        )
    )
    for category_id, slug, stored in categories:
        page = stored_category_page(category_id, stored)
        for section, piece_id in (page.piece_ids() if page else {}).items():
            shown[piece_id].append((CATEGORY, slug, section))
    return shown


def _live() -> ColumnElement[bool]:
    return and_(
        PieceRow.label.is_(None),
        PieceRow.staleSince.is_(None),
        PieceRow.supersededById.is_(None),
        PieceRow.hiddenAt.is_(None),
    )


def _places(shown: dict[uuid.UUID, list[Place]], row: PieceRow, craft_slug: str | None) -> list[Place]:
    if row.id in shown:
        return shown[row.id]
    if craft_slug is not None:
        return [(CRAFT, craft_slug, row.facet)]
    return [(TOPIC, row.topicKey, row.facet)]
