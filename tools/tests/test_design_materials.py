from __future__ import annotations

import json
from typing import Any

import pytest

from design.build import build, render
from design.checks import validate
from design.material_lists import python_list, typescript_list
from design.materials import Material, load_materials, material_names, materials_from
from design.system import System, load_system
from design_tokens import REPO_ROOT

SYSTEM = load_system()
OUTPUTS = render(SYSTEM)[0]
DOSSIERS = REPO_ROOT / "backend" / "app" / "data" / "curation"
KUTCH = "Kutch-Ajrakh"
RECORD = {
    "token": "dye-test",
    "craft": "Bidriware",
    "material": "M01",
    "claims": ["C070"],
    "hex": "#D6D5CE",
    "shows": "A test swatch.",
}


def _dossier(slug: str) -> dict[str, Any]:
    return json.loads((DOSSIERS / f"{slug}.json").read_text(encoding="utf-8"))


def _with(material: Material) -> System:
    return System(SYSTEM.data, (material,))


def test_each_record_names_a_material_and_facts_of_its_craft_s_dossier() -> None:
    for material in load_materials():
        dossier = _dossier(material.craft)
        assert dossier["craftSlug"] == material.craft
        assert material.material in {row["id"] for row in dossier["materials"]}, material.token
        assert set(material.claims) <= {row["id"] for row in dossier["claims"]}, material.token


def test_a_material_as_close_as_a_reserved_colour_other_than_the_control_is_drawn() -> None:
    turmeric = SYSTEM.sem("turmeric", "light")
    near = Material("dye-test", "Bidriware", "M01", ("C070",), "A test swatch.", turmeric, True)
    assert validate(build(_with(near)), _with(near)) == []


def test_a_material_in_the_interactive_indigo_of_a_theme_is_refused() -> None:
    for theme in ("light", "hcLight"):
        indigo = SYSTEM.sem("indigo", theme)
        blue = Material("dye-test", "Bidriware", "M01", ("C070",), "A test swatch.", indigo, True)
        violations = validate(build(_with(blue)), _with(blue))
        assert f"specimen dye-test {theme} 0.0 from the interactive indigo" in violations


def test_a_blue_as_saturated_as_the_interactive_indigo_but_not_its_colour_is_drawn() -> None:
    strong = Material("dye-test", "Bidriware", "M01", ("C070",), "A test swatch.", "#1C2CB0", True)
    assert validate(build(_with(strong)), _with(strong)) == []


@pytest.mark.parametrize(
    ("changes", "says"),
    [
        ({"oklch": [0.5, 0.05, 40]}, "once"),
        ({"claims": []}, "facts"),
        ({"material": "zinc"}, "dossier"),
        ({"token": "bidri-black"}, "depicted-material token"),
        ({"hex": "#d6d5ce"}, "capitals"),
        ({"colour": "black"}, "no field"),
    ],
)
def test_a_record_off_its_rules_is_refused(changes: dict[str, Any], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        materials_from({"schemaVersion": 1, "materials": [{**RECORD, **changes}]})


def test_a_token_is_recorded_once_and_the_file_has_its_schema_version() -> None:
    with pytest.raises(ValueError, match="once"):
        materials_from({"schemaVersion": 1, "materials": [RECORD, RECORD]})
    with pytest.raises(ValueError, match="schema version"):
        materials_from({"schemaVersion": 2, "materials": [RECORD]})


def test_the_lists_name_each_dye_record_without_its_prefix_and_leave_the_dips_out() -> None:
    dip = Material("dip-1", KUTCH, "M16", ("C087",), "One dip.", "#5D7698", True)
    cloth = Material("dye-cloth", KUTCH, "M01", ("C064",), "Cloth.", "#F4F2EA", True)
    assert material_names([cloth, dip]) == ("cloth",)
    assert python_list(["cloth", "bidri-black"]) == (
        '__all__ = ["DEPICTED_MATERIALS"]\n\nDEPICTED_MATERIALS = (\n    "cloth",\n    "bidri-black",\n)\n'
    )
    assert typescript_list(["cloth"]) == 'export const DEPICTED_MATERIALS = ["cloth"] as const;\n'


LANE_RECORDS = {
    "dye-turmeric": ("Bagru-Hand-Block-Print", "M16", ("C088",), "yellow"),
    "dye-pomegranate": ("Bagru-Hand-Block-Print", "M17", ("C088",), "light yellow"),
    "dye-kali-mitti": ("Dabu-Hand-Block-Printing", "M01", ("C007", "C077"), "black"),
    "dye-cinnabar": ("Orissa-Pattachitra", "M05", ("C083",), "vermillion red"),
    "dye-red-ochre": ("Orissa-Pattachitra", "M06", ("C083",), "brick red"),
    "dye-orpiment": ("Orissa-Pattachitra", "M07", ("C085", "C095"), "vivid yellow"),
    "dye-lamp-black": ("Orissa-Pattachitra", "M08", ("C055",), "black"),
    "dye-conch-white": ("Orissa-Pattachitra", "M04", ("C081",), "white"),
}


@pytest.mark.parametrize("token", sorted(LANE_RECORDS))
def test_each_dye_and_pigment_the_crafts_name_is_recorded_with_the_quote_that_states_its_colour(
    token: str,
) -> None:
    craft, material, claims, words = LANE_RECORDS[token]
    (record,) = [found for found in SYSTEM.materials if found.token == token]
    assert (record.craft, record.material, record.claims, record.stated) == (craft, material, claims, True)
    quotes = [
        quote["quote"].casefold()
        for row in _dossier(craft)["claims"]
        if row["id"] in claims
        for quote in row["quotes"]
    ]
    assert any(words in quote for quote in quotes), token
    assert f"--{token}: {record.hex};" in OUTPUTS["tokens.css"]
    assert f'"{token.removeprefix("dye-")}"' in OUTPUTS["depicted_materials.py"]


def test_the_second_round_and_the_bare_cotton_say_that_no_source_states_their_shade() -> None:
    records = {material.token: material for material in SYSTEM.materials}
    for token in ("dye-cotton-bare", "dye-indigo-second", "dye-madder-second"):
        assert "No source states" in records[token].shows
    assert not records["dye-cotton-bare"].stated
