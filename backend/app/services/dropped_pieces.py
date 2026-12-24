from __future__ import annotations

import uuid
from collections import defaultdict
from dataclasses import asdict, dataclass
from typing import Any

from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Craft, CraftCategory, CuratedCategory, CuratedCraft, KnowledgePiece as PieceRow

from .chapter_records import ENGLISH, SIMULATION
from .curated_category_index import stored_category_page
from .curated_index import stored_curated_page
from .document_learning import EXPERT_KIND
from .piece_lookup import contract_refusal

__all__ = [
    "CATEGORY",
    "CRAFT",
    "DROPPED_WARNING",
    "MISSING",
    "DroppedPiece",
    "DroppedPieces",
    "dropped_pieces",
]

CRAFT = "craft"
CATEGORY = "category"
MISSING = "no stored piece has this id"
PAGE_READ_KINDS = (SIMULATION, EXPERT_KIND)
NAMED_PAGES_MAX = 20
DROPPED_WARNING = "::warning::published pages drop pieces: "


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
        named = ", ".join(pages[:NAMED_PAGES_MAX]) + (
            f" and {len(pages) - NAMED_PAGES_MAX} more" if len(pages) > NAMED_PAGES_MAX else ""
        )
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
    shown: dict[uuid.UUID, list[tuple[str, str, str]]] = defaultdict(list)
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
    rows = await session.execute(
        select(PieceRow, Craft.slug)
        .outerjoin(Craft, Craft.id == PieceRow.craftId)
        .where(
            or_(
                PieceRow.id.in_(list(shown)),
                and_(
                    PieceRow.craftId.is_not(None),
                    PieceRow.kind.in_(PAGE_READ_KINDS),
                    PieceRow.language == ENGLISH,
                    PieceRow.readingStyle.is_(None),
                    PieceRow.staleSince.is_(None),
                    PieceRow.supersededById.is_(None),
                    PieceRow.hiddenAt.is_(None),
                ),
            )
        )
        .order_by(PieceRow.id)
    )
    dropped: list[DroppedPiece] = []
    found: set[uuid.UUID] = set()
    checked = 0
    for row, craft_slug in rows:
        found.add(row.id)
        checked += 1
        problem = contract_refusal(row)
        if problem is None:
            continue
        places = shown.get(row.id) or [(CRAFT, craft_slug or str(row.craftId), row.facet)]
        dropped.extend(
            DroppedPiece(page, slug, section, str(row.id), problem) for page, slug, section in places
        )
    for piece_id in sorted(shown.keys() - found):
        dropped.extend(
            DroppedPiece(page, slug, section, str(piece_id), MISSING)
            for page, slug, section in shown[piece_id]
        )
    return DroppedPieces(
        checked,
        tuple(sorted(dropped, key=lambda piece: (piece.page, piece.slug, piece.section, piece.piece))),
    )
