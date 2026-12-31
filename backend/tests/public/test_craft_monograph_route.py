import hashlib
import json
from collections.abc import Mapping
from dataclasses import dataclass, field
from types import SimpleNamespace
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.api import document_reads
from app.api.routes import craft_monograph as route
from app.core.db import get_session
from app.main import create_app
from app.research.document_parts import compact_json, document_parts
from app.research.monograph_document import MonographDocument, served_language
from app.services.answering import NOT_FOUND_DETAIL
from app.services.monograph_document import document_body, document_hash
from app.services.page_translation_serving import ServedPage, ShownPage
from app.services.stored_documents import GeneratedRead, StoredCopy

from ..geo.ground_fixtures import fixture_ground

PATH = "/api/crafts/kutch-ajrakh/monograph"
DIGEST = "a" * 64
VARIANT_DIGEST = "b" * 16
AJRAKH = SimpleNamespace(slug="Kutch-Ajrakh", isCatchAll=False, stateOfPractice=["Gujarat"])
STORED = {
    "schemaVersion": 1,
    "subjectKind": "craft",
    "subjectSlug": "Kutch-Ajrakh",
    "language": "en",
    "version": 3,
    "title": "Kutch Ajrakh",
}
GENERATED = MonographDocument.model_validate(
    {
        "subjectKind": "craft",
        "subjectSlug": "Kutch-Ajrakh",
        "title": "Kutch Ajrakh",
        "version": 1,
        "content": {
            "craftSlug": "Kutch-Ajrakh",
            "sources": {},
            "citations": {},
            "citationClaims": {},
            "data": {},
            "units": {},
            "components": [],
            "layout": [],
        },
        "pageUrl": "https://kalavigyan.example/crafts/Kutch-Ajrakh",
    }
)


def in_hindi(body: Mapping[str, Any]) -> dict[str, Any]:
    shown = {**body, "language": "hi"}
    if isinstance(body.get("shell"), str):
        shown["shell"] = body["shell"].replace("sss", "ससस")
    return shown


@dataclass
class Calls:
    made: list[str] = field(default_factory=list)
    queued: list[tuple[str, str]] = field(default_factory=list)
    steps: list[str] = field(default_factory=list)
    languages: list[tuple[tuple[str, str], str, str]] = field(default_factory=list)
    kept: dict[int, StoredCopy] = field(default_factory=dict)
    translated: list[tuple[tuple[str, str], str, str]] = field(default_factory=list)

    async def superseded(self, session: Any, subject: Any, version: int) -> StoredCopy | None:
        self.made.append(f"superseded {subject.kind} {subject.slug} {version}")
        return self.kept.get(version)

    async def in_language(
        self, session: Any, page: tuple[str, str], english: ServedPage, *, tag: str, language: str
    ) -> ShownPage:
        self.languages.append((page, tag, language))
        if language != "hi":
            return ShownPage(english, wrote=False)
        variant = ServedPage(f"{english.etag}-hi-{VARIANT_DIGEST}", "hi", in_hindi(english.body))
        return ShownPage(variant, wrote=False)

    async def kept_in_language(
        self, session: Any, page: tuple[str, str], english: ServedPage, *, language: str
    ) -> ServedPage:
        self.translated.append((page, english.etag, language))
        if language != "hi":
            return english
        return ServedPage(f"{english.etag}-hi-{VARIANT_DIGEST}", "hi", in_hindi(english.body))


def stored_copy(document: MonographDocument, *, current: bool = True) -> StoredCopy:
    text = compact_json(document_body(document))
    return StoredCopy(text, document.version, document_hash(document), document.language, current)


def generated_digest() -> str:
    body = GENERATED.model_dump(mode="json", by_alias=True)
    hashed = json.dumps(
        {k: v for k, v in body.items() if k not in {"version", "language"}},
        sort_keys=True,
        separators=(",", ":"),
    )
    return hashlib.sha256(hashed.encode("utf-8")).hexdigest()


class HeldSession:
    def __init__(self, steps: list[str]) -> None:
        self.steps = steps

    async def commit(self) -> None:
        self.steps.append("connection released")


def watch_calls(monkeypatch: pytest.MonkeyPatch, calls: Calls) -> None:
    async def rebuild_wanted(kind: str, slug: str) -> None:
        calls.queued.append((kind, slug))
        calls.steps.append("rebuild started")

    monkeypatch.setattr(document_reads, "rebuild_wanted", rebuild_wanted)
    monkeypatch.setattr(document_reads, "page_in_language", calls.in_language)
    monkeypatch.setattr(document_reads, "translated_page", calls.kept_in_language)
    monkeypatch.setattr(document_reads, "superseded_fallback", calls.superseded)


def served(
    monkeypatch: pytest.MonkeyPatch,
    *,
    known: bool = True,
    stored: bool = True,
    generated: bool = False,
    body: dict[str, Any] | None = None,
    ground: Any = None,
    stale: bool = False,
) -> tuple[TestClient, Calls]:
    calls = Calls()
    document = STORED if body is None else body

    async def resolve_craft(session: Any, slug: str) -> Any:
        calls.made.append(f"resolve {slug}")
        return AJRAKH if known else None

    async def document_row(session: Any, subject_kind: str, slug: str, *, language: str, version: Any) -> Any:
        calls.made.append(f"stored {subject_kind} {slug} {language} {version}")
        if not stored or version not in (None, 3):
            return None
        return SimpleNamespace(version=3, language="en", contentHash=DIGEST, document=document)

    async def generated_fallback(session: Any, craft: Any) -> GeneratedRead:
        calls.made.append(f"generated {craft.slug}")
        copy = stored_copy(GENERATED, current=not stale) if generated else None
        return GeneratedRead(SimpleNamespace(kind="craft", slug=craft.slug), copy, rebuild=stale)  # type: ignore[arg-type]

    async def stored_ground(session: Any, craft: Any) -> Any:
        return ground

    monkeypatch.setattr(route.knowledge_view, "resolve_craft", resolve_craft)
    monkeypatch.setattr(route, "document_row", document_row)
    monkeypatch.setattr(route, "generated_fallback", generated_fallback)
    monkeypatch.setattr(route, "stored_ground", stored_ground)
    watch_calls(monkeypatch, calls)
    app = create_app()
    app.dependency_overrides[get_session] = lambda: HeldSession(calls.steps)
    return TestClient(app), calls


def test_the_latest_stored_document_is_served_with_its_version_tag_and_the_public_cache(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    http, calls = served(monkeypatch)
    answer = http.get(PATH)
    assert answer.status_code == 200
    assert answer.json() == STORED
    assert answer.headers["etag"] == f'"v3-{DIGEST}"'
    assert answer.headers["cache-control"] == "public, max-age=300"
    assert answer.headers["content-language"] == "en"
    assert "Authorization" in answer.headers["vary"]
    assert calls.made == ["resolve kutch-ajrakh", "stored craft Kutch-Ajrakh en None"]


def test_a_document_stored_without_its_language_is_served_with_its_rows_language(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    older = {key: value for key, value in STORED.items() if key != "language"}
    http, _ = served(monkeypatch, body=older)
    assert http.get(PATH).json() == {**older, "language": "en"}


@pytest.mark.parametrize(("asked", "named"), [("ur", "ur"), ("EN", "en"), ("kn-Knda", "en"), ("xx", "en")])
def test_a_language_without_a_translation_gets_the_english_document_said_to_be_english(
    monkeypatch: pytest.MonkeyPatch, asked: str, named: str
) -> None:
    http, calls = served(monkeypatch)
    answer = http.get(PATH, params={"lang": asked})
    assert answer.status_code == 200
    assert answer.headers["content-language"] == "en"
    assert answer.json()["language"] == "en"
    assert calls.made[-1] == "stored craft Kutch-Ajrakh en None"
    assert calls.languages == [(("craft", "Kutch-Ajrakh"), f"v3-{DIGEST}", named)]
    assert served_language(asked) == named


def test_a_translated_page_is_served_in_its_language_under_its_own_tag(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    http, calls = served(monkeypatch)
    answer = http.get(PATH, params={"lang": "hi"})
    assert answer.status_code == 200
    assert answer.headers["content-language"] == "hi"
    assert answer.json()["language"] == "hi"
    assert answer.headers["etag"] == f'"v3-{DIGEST}-hi-{VARIANT_DIGEST}"'
    assert calls.made[-1] == "stored craft Kutch-Ajrakh en None"
    english = http.get(PATH)
    assert english.headers["etag"] == f'"v3-{DIGEST}"'


def test_a_versioned_request_reads_that_version_and_an_unknown_one_is_not_found(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    http, calls = served(monkeypatch)
    assert http.get(PATH, params={"version": 3}).status_code == 200
    assert calls.made[-1] == "stored craft Kutch-Ajrakh en 3"
    missing = http.get(PATH, params={"version": 9})
    assert missing.status_code == 404
    assert missing.json()["detail"] == route.NO_VERSION_DETAIL
    assert http.get(PATH, params={"version": 0}).status_code == 422


def test_a_reader_holding_the_document_is_told_it_is_unchanged(monkeypatch: pytest.MonkeyPatch) -> None:
    http, _ = served(monkeypatch)
    answer = http.get(PATH, headers={"If-None-Match": f'"v3-{DIGEST}"'})
    assert answer.status_code == 304
    assert answer.content == b""
    assert answer.headers["content-language"] == "en"


def test_without_a_stored_document_the_generated_one_is_served(monkeypatch: pytest.MonkeyPatch) -> None:
    http, calls = served(monkeypatch, stored=False, generated=True)
    answer = http.get(PATH)
    body = GENERATED.model_dump(mode="json", by_alias=True)
    assert answer.status_code == 200 and answer.json() == body
    assert body["language"] == "en"
    assert answer.headers["etag"] == f'"v1-{generated_digest()}"'
    assert calls.made[-1] == "generated Kutch-Ajrakh"
    assert http.get(PATH, params={"version": 1}).status_code == 200
    assert http.get(PATH, params={"version": 2}).status_code == 404
    assert calls.queued == []


def test_a_generated_document_in_a_translated_language_is_its_variant_and_the_english_its_stored_text(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    http, calls = served(monkeypatch, stored=False, generated=True)
    english = http.get(PATH)
    assert english.content == stored_copy(GENERATED).text.encode("utf-8")
    hindi = http.get(PATH, params={"lang": "hi"})
    assert hindi.status_code == 200
    assert hindi.headers["content-language"] == "hi"
    assert hindi.headers["etag"] == f'"v1-{generated_digest()}-hi-{VARIANT_DIGEST}"'
    assert hindi.json() == {**GENERATED.model_dump(mode="json", by_alias=True), "language": "hi"}
    assert calls.languages[-1] == (("craft", "Kutch-Ajrakh"), f"v1-{generated_digest()}", "hi")


def test_a_stale_generated_document_is_served_as_it_was_and_its_rebuild_queued(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    http, calls = served(monkeypatch, stored=False, generated=True, stale=True)
    answer = http.get(PATH)
    assert answer.status_code == 200
    assert answer.json() == GENERATED.model_dump(mode="json", by_alias=True)
    assert calls.queued == [("craft", "Kutch-Ajrakh")]
    assert calls.steps == ["connection released", "rebuild started"]
    assert http.get(PATH, params={"lang": "hi"}).json()["language"] == "hi"
    assert calls.queued == [("craft", "Kutch-Ajrakh")] * 2


def parted(monkeypatch: pytest.MonkeyPatch) -> tuple[TestClient, dict[str, Any]]:
    whole = {
        **STORED,
        "shell": "<section>" + "s" * 120 + "</section>",
        "specs": {"a": {"text": "a" * 120}, "b": {"text": "b" * 120}},
        "fragments": {},
    }
    http, _ = served(monkeypatch, body=whole)
    monkeypatch.setattr(document_reads, "document_parts", lambda body: document_parts(body, most=200))
    return http, whole


def rejoined_parts(http: TestClient, asked: dict[str, Any], first: dict[str, Any]) -> dict[str, Any]:
    rejoined = dict(first["body"])
    rejoined.update(shell=None, specs={}, fragments={})
    for part in range(1, first["parts"]):
        answer = http.get(
            PATH, params={**asked, "version": first["version"], "tag": first["tag"], "part": part}
        )
        assert answer.headers["etag"] == f'"{first["tag"]}-p{part}"'
        assert answer.json()["tag"] == first["tag"]
        later = answer.json()["body"]
        rejoined["shell"] = later.get("shell", rejoined["shell"])
        rejoined["specs"].update(later["specs"])
        rejoined["fragments"].update(later["fragments"])
    return rejoined


def test_a_document_larger_than_a_part_is_read_part_by_part_and_rejoins_whole(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    http, whole = parted(monkeypatch)
    first = http.get(PATH, params={"part": 0}).json()
    assert (first["schemaVersion"], first["version"], first["part"], first["parts"]) == (1, 3, 0, 4)
    assert first["tag"] == f"v3-{DIGEST}"
    rejoined = rejoined_parts(http, {}, first)
    assert rejoined == whole
    assert list(rejoined["specs"]) == ["a", "b"]
    assert http.get(PATH, params={"part": 4}).status_code == 404
    assert http.get(PATH, params={"part": 1}).headers["etag"] == f'"v3-{DIGEST}-p1"'


def test_a_translated_document_is_read_in_its_own_parts_and_never_joined_with_an_english_part(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    http, whole = parted(monkeypatch)
    variant_tag = f"v3-{DIGEST}-hi-{VARIANT_DIGEST}"
    opened = http.get(PATH, params={"lang": "hi", "part": 0})
    assert opened.headers["content-language"] == "hi"
    first = opened.json()
    assert (first["tag"], first["body"]["language"]) == (variant_tag, "hi")
    rejoined = rejoined_parts(http, {"lang": "hi"}, first)
    assert rejoined == {**whole, "language": "hi", "shell": "<section>" + "स" * 120 + "</section>"}
    english_part = {"lang": "hi", "version": 3, "tag": f"v3-{DIGEST}", "part": 1}
    moved = http.get(PATH, params=english_part)
    assert moved.status_code == 404
    assert moved.json()["detail"] == document_reads.READING_MOVED_DETAIL
    assert http.get(PATH, params={"version": 3, "tag": variant_tag, "part": 1}).status_code == 404
    assert http.get(PATH, params={"tag": "v3 nope", "part": 1}).status_code == 422


@pytest.mark.parametrize(
    ("changes", "detail", "asked"),
    [
        ({"known": False}, NOT_FOUND_DETAIL, ["resolve kutch-ajrakh"]),
        (
            {"stored": False},
            route.NO_DOCUMENT_DETAIL,
            ["resolve kutch-ajrakh", "stored craft Kutch-Ajrakh en None", "generated Kutch-Ajrakh"],
        ),
    ],
    ids=["an unknown craft", "a craft with no document stored or generated"],
)
def test_a_craft_without_a_document_is_not_found(
    monkeypatch: pytest.MonkeyPatch, changes: dict[str, bool], detail: str, asked: list[str]
) -> None:
    http, calls = served(monkeypatch, **changes)
    answer = http.get(PATH)
    assert answer.status_code == 404
    assert answer.json()["detail"] == detail
    assert calls.made == asked


async def test_the_fallback_asks_for_a_craft_or_a_family_document_by_the_craft_list_row(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    asked: list[tuple[str, str]] = []

    async def generated_read(session: Any, subject_kind: str, slug: str) -> GeneratedRead:
        asked.append((subject_kind, slug))
        return GeneratedRead(SimpleNamespace(kind=subject_kind, slug=slug), None)  # type: ignore[arg-type]

    monkeypatch.setattr(route, "generated_read", generated_read)
    craft = SimpleNamespace(slug="Bagh-Print", isCatchAll=False, stateOfPractice=["Madhya Pradesh"])
    catch_all = SimpleNamespace(slug="Applique", isCatchAll=True, stateOfPractice=[])
    all_india = SimpleNamespace(slug="Tie-Dye", isCatchAll=False, stateOfPractice=["All India"])
    for row in (craft, catch_all, all_india):
        assert (await route.generated_fallback(object(), row)).copy is None
    assert asked == [("craft", "Bagh-Print"), ("family", "Applique"), ("family", "Tie-Dye")]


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
    monkeypatch.setattr(f"{__name__}.GENERATED", with_place_chapter())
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
    monkeypatch.setattr(f"{__name__}.GENERATED", with_place_chapter())
    ground_asked(monkeypatch, None)
    assert http.get(PATH).headers["etag"] == f'"v1-{document_hash(with_place_chapter())}"'
