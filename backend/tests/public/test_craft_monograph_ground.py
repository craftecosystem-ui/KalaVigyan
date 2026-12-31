from typing import Any

import pytest

from app.api.routes import craft_monograph as route
from app.research.monograph_document import MonographDocument
from app.services.monograph_document import document_hash

from ..geo.ground_fixtures import fixture_ground
from . import test_craft_monograph_route as stored_pages
from .test_craft_monograph_route import GENERATED, PATH, served


def with_place_chapter() -> MonographDocument:
    body = GENERATED.model_dump(mode="json", by_alias=True)
    unit = {"chapter": "why", "tag": "p", "field": "GEOGRAPHY", "nodes": ["Printed here."], "claimIds": []}
    entry = {"chapter": "why", "kind": "unit", "ref": "u1", "within": None}
    body["content"] = {**body["content"], "units": {"u1": unit}, "layout": [entry]}
    return MonographDocument.model_validate(body)


def ground_asked(monkeypatch: pytest.MonkeyPatch, ground: Any) -> list[str]:
    asked: list[str] = []

    async def measured_ground(session: Any, craft: Any) -> Any:
        asked.append(craft.slug)
        return ground

    monkeypatch.setattr(route, "measured_ground", measured_ground)
    return asked


def test_a_generated_page_with_a_place_chapter_and_no_ground_figure_is_served_with_it(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(f"{stored_pages.__name__}.GENERATED", with_place_chapter())
    asked = ground_asked(monkeypatch, fixture_ground())
    http, _ = served(monkeypatch, stored=False, generated=True)
    answer = http.get(PATH)
    content = answer.json()["content"]
    assert [component["kind"] for component in content["components"]] == ["why_here"]
    assert [entry["ref"] for entry in content["layout"]] == ["u1", content["components"][0]["label"]]
    tag = answer.headers["etag"].strip('"')
    assert tag.startswith(f"v1-{document_hash(with_place_chapter())}-")
    assert http.get(PATH, params={"tag": tag, "part": 0}).status_code == 200
    assert asked == ["Kutch-Ajrakh", "Kutch-Ajrakh"]


def test_a_generated_page_without_a_ground_or_a_place_chapter_is_served_as_stored(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    plain = ground_asked(monkeypatch, fixture_ground())
    http, _ = served(monkeypatch, stored=False, generated=True)
    assert http.get(PATH).headers["etag"] == f'"v1-{document_hash(GENERATED)}"'
    assert plain == []
    monkeypatch.setattr(f"{stored_pages.__name__}.GENERATED", with_place_chapter())
    ground_asked(monkeypatch, None)
    assert http.get(PATH).headers["etag"] == f'"v1-{document_hash(with_place_chapter())}"'
