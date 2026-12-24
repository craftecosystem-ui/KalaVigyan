import shutil
from pathlib import Path
from typing import Any

import pytest
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.curation.dossier import parse_dossier
from app.curation.files import CURATION_DIR, check_path
from app.models import Claim, ReviewEvent
from app.services.category_import import import_categories
from app.services.curation_claims import UNREVIEWED_RETRACTION
from app.services.curation_import import REFUSED, import_curation
from app.services.curation_keys import curated_id
from app.services.dossier_export import CHANGED, CURRENT, LAYOUT, SAME, export_dossier, export_dossiers

from ..curation.import_support import AJRAKH
from .shared_works import imported_only

pytestmark = pytest.mark.db

RETRACTED = "RETRACTED"
CATEGORY_PREFIX = "categories/"


async def _events(session: AsyncSession) -> int:
    return (await session.execute(select(func.count()).select_from(ReviewEvent))).scalar_one()


async def _import_all(session: AsyncSession, directory: Path = CURATION_DIR) -> dict[str, Any]:
    crafts = await import_curation(session, directory=directory)
    categories = await import_categories(session, directory=directory)
    assert crafts.refused == [] and categories.refused == []
    changed = {outcome.file: outcome.changed for outcome in crafts.dossiers if outcome.status == "IMPORTED"}
    return changed | {outcome.file: outcome.changed for outcome in categories.outcomes}


def _left_on_a_fresh_import(file: str) -> tuple[str, ...]:
    dossier = parse_dossier((CURATION_DIR / file).read_text(encoding="utf-8"))
    shown = {curated_id(dossier.slug, claim.id) for claim in dossier.claims if not claim.retracted}
    left = [section.field for section in dossier.sections if not set(section.claim_ids()) <= shown]
    return (f"sections: removed {', '.join(left)}",) if left else ()


async def test_every_dossier_imports_and_exporting_then_importing_it_again_changes_nothing(
    session: AsyncSession, tmp_path: Path
) -> None:
    first = await _import_all(session)
    ajrakh = await export_dossier(session, AJRAKH)
    assert ajrakh.text == (CURATION_DIR / f"{AJRAKH}.json").read_text(encoding="utf-8")
    assert (ajrakh.status, ajrakh.check, ajrakh.changes, ajrakh.reviewed) == (SAME, CURRENT, (), ())
    run = await export_dossiers(session, [])
    assert run.refused == ()
    assert {export.file for export in run.exports} == set(first)
    for export in run.exports:
        target = tmp_path / export.file
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(export.text, encoding="utf-8", newline="\n")
        shutil.copy(check_path(CURATION_DIR / export.file, export.slug), check_path(target, export.slug))
    events = await _events(session)
    again = await _import_all(session, tmp_path)
    for export in run.exports:
        page = "curatedCategory" if export.file.startswith(CATEGORY_PREFIX) else "curatedCraft"
        left = _left_on_a_fresh_import(export.file)
        expected = {page: 1} if export.status == LAYOUT or left else {}
        assert export.status in (SAME, LAYOUT) or export.changes == left, (export.file, export.changes)
        assert again[export.file] == expected, export.file
    assert await _events(session) == events


async def test_a_claim_a_review_retracted_is_reported_and_kept(session: AsyncSession, tmp_path: Path) -> None:
    await imported_only(session, tmp_path, AJRAKH)
    claim_id = curated_id(AJRAKH, "C001")
    await session.execute(update(Claim).where(Claim.id == claim_id).values(status=RETRACTED))
    found = await export_dossier(session, AJRAKH)
    assert found.reviewed == (f"C001: {RETRACTED}",)
    assert found.exported.dossier.claim("C001").retracted
    assert found.status == CHANGED
    marked = found.text.replace('"id": "C002",', '"id": "C002",\n      "retracted": true,', 1)
    (tmp_path / found.file).write_text(marked, encoding="utf-8")
    (outcome,) = (await import_curation(session, directory=tmp_path)).dossiers
    assert (outcome.status, outcome.problems) == (
        REFUSED,
        (UNREVIEWED_RETRACTION.format(claim="C002", held="holds it APPROVED"),),
    )
