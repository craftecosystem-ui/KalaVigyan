import json
import re
from collections.abc import Collection
from functools import cache
from pathlib import Path

from app.curation.files import CATEGORIES_DIR_NAME, CURATION_DIR
from app.data.contributor_kit import CONTRIBUTOR_SKILL_PATH
from app.data.monograph_files import MONOGRAPHS_DIR
from app.data.skill_library import REFERENCES_DIR
from app.models.component_kinds import PIECE_KINDS
from app.models.enums import DISCIPLINES
from app.services.document_components_homes import authored_homes
from app.services.monograph_document import component_facts, has_authored_content, monograph_content
from app.services.monograph_load import CROSS_REFERENCE, component_refs

REPOSITORY = Path(__file__).resolve().parents[3]
CRAFT_PAGES_REFERENCES = REPOSITORY / ".claude" / "skills" / "kalavigyan-craft-pages" / "references"
FIELDS = "|".join(field.lower() for field in DISCIPLINES)
NAMED = re.compile(
    rf"`(?P<label>[a-z0-9][a-z0-9-]*/(?:{FIELDS})/[a-z0-9][a-z0-9-]*)`(?P<note>\s*\([^()]*\))?"
)
PAGE_ONLY = "page only"
UNKNOWN = "{label} is neither registered by the library's seed nor drawn by an authored page's component home"
UNMARKED = "{label} is drawn only by an authored page, so it is marked page only where it is named"


def reference_files() -> list[Path]:
    references = sorted(REFERENCES_DIR.glob("*.md")) + sorted(CRAFT_PAGES_REFERENCES.glob("*.md"))
    return [*references, CONTRIBUTOR_SKILL_PATH]


@cache
def dossier_claims(slug: str, folder: Path = CURATION_DIR) -> frozenset[str]:
    path = folder / f"{slug}.json"
    if not path.is_file():
        return frozenset()
    return frozenset(claim["id"] for claim in json.loads(path.read_text(encoding="utf-8"))["claims"])


def held(slug: str, ref: str) -> bool:
    crossed = CROSS_REFERENCE.match(ref)
    if crossed is None:
        return ref in dossier_claims(slug)
    folder = CURATION_DIR / CATEGORIES_DIR_NAME if crossed.group(1) == "category" else CURATION_DIR
    return crossed.group(3) in dossier_claims(crossed.group(2), folder)


@cache
def library_labels() -> frozenset[str]:
    labels: set[str] = set()
    for folder in sorted(MONOGRAPHS_DIR.iterdir()):
        if not folder.is_dir() or not has_authored_content(folder.name):
            continue
        content = monograph_content(folder.name)
        facts = component_facts(folder.name)
        for component in content.components:
            refs = component_refs(content, component.label, facts)
            if any(held(content.craft_slug, ref) for ref in refs):
                labels.add(component.label)
    return frozenset(labels)


@cache
def drawn_labels() -> frozenset[str]:
    return frozenset(authored_homes()["homes"])


def label_problems(text: str, library: Collection[str], drawn: Collection[str]) -> list[str]:
    problems = []
    for named in NAMED.finditer(text):
        label, note = named.group("label"), named.group("note") or ""
        if label in library:
            continue
        if label not in drawn:
            problems.append(UNKNOWN.format(label=label))
        elif PAGE_ONLY not in note:
            problems.append(UNMARKED.format(label=label))
    return problems


def test_every_label_the_references_name_is_in_the_library_or_marked_as_an_authored_page_s_own() -> None:
    found = {
        str(path.relative_to(REPOSITORY)): label_problems(
            path.read_text(encoding="utf-8"), library_labels(), drawn_labels()
        )
        for path in reference_files()
    }
    assert {path: problems for path, problems in found.items() if problems} == {}


def test_the_library_s_seed_registers_what_cites_a_stored_fact_and_leaves_out_what_cites_none() -> None:
    assert "shared/climate/kachchh-annual-rainfall-chart" in library_labels()
    assert "shared/climate/kachchh-annual-temperature-chart" not in library_labels()
    assert "shared/climate/kachchh-annual-temperature-chart" in drawn_labels()


def test_ajrakh_s_figures_whose_units_cite_nothing_are_registered_by_the_facts_they_show() -> None:
    facts = component_facts("Kutch-Ajrakh")
    for label in (
        "kutch-ajrakh/process/kut-fermenting-days-range",
        "kutch-ajrakh/geography/suran-flowing-north-map",
        "shared/chemistry/alizarin-aluminium-ring-structures",
        "kutch-ajrakh/chemistry/what-if-lab",
        "kutch-ajrakh/overview/check-yourself-quiz",
    ):
        assert facts[label] and label in library_labels(), label
    assert facts["kutch-ajrakh/process/kut-fermenting-days-range"] == ("C076", "C077")
    content = monograph_content("Kutch-Ajrakh")
    kinds = {component.label: component.kind for component in content.components}
    assert set(facts) <= set(kinds)
    assert all(held("Kutch-Ajrakh", ref) for refs in facts.values() for ref in refs)
    assert all(kind in PIECE_KINDS for label, kind in kinds.items() if label in facts)
    assert "kutch-ajrakh/chemistry/indoxyl-to-indigo-hypothesis" in library_labels()
    unregistered = sorted(set(kinds) - library_labels())
    assert unregistered == [
        "kutch-ajrakh/geography/why-here",
        "kutch-ajrakh/overview/cite-this-page",
        "kutch-ajrakh/overview/picture-and-data-credits",
        "shared/climate/kachchh-annual-temperature-chart",
        "shared/process/printing-block-carving-photo",
    ]
