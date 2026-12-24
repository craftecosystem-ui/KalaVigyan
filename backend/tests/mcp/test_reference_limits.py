import ast
import importlib.util
import re
from pathlib import Path
from types import ModuleType

from app.curation.limits import (
    CLAIM_WORDS_MAX,
    CLAIM_WORDS_MIN,
    DISCIPLINE_CLAIMS_MIN,
    PICTURES_MAX,
)
from app.data.skill_library import reference_text
from app.models.component_kinds import (
    AUTHORED_ART_KINDS,
    AUTHORED_SCRIPT_KINDS,
    GENERAL_KINDS,
    PAGE_TOOL_KINDS,
    TEAM_ART_KINDS,
)
from app.models.enums import DISCIPLINES
from app.models.knowledge import QUOTE_MAX_CHARS
from app.models.knowledge_pieces import DESCRIPTION_MAX_CHARS
from app.research import component_specs_general as general
from app.research.component_proposals import DESCRIPTION_MIN_CHARS, SUBJECTS_MAX
from app.research.component_specs import CONTRIBUTABLE_KINDS
from app.research.component_specs_general_delivery import (
    CLAIMS_PER_UNIT_MAX,
    LABEL_MAX_CHARS,
    UNIT_TEXT_MAX,
    UNITS_MAX,
)
from app.research.component_specs_general_svg import DRAWING_MAX_CHARS
from app.research.knowledge_writes import PROPOSAL_FIELDS_MAX, PROPOSAL_QUOTES_MAX, PROPOSAL_SOURCES_MAX
from app.research.licences import open_licence, shown_licence
from app.research.page_holds import HOLD_DAYS
from app.research.page_proposals import (
    PAGE_BYTES_MAX,
)
from app.research.quotes import FACT_QUOTE_MIN_CHARS

REPOSITORY = Path(__file__).resolve().parents[3]
CRAFT_PAGES = REPOSITORY / ".claude" / "skills" / "kalavigyan-craft-pages"
INDIA_BOUNDS = REPOSITORY / "frontend" / "components" / "map" / "indiaBounds.ts"
NUMBER_WORDS = {1: "one", 2: "two", 3: "three", 4: "four", 5: "five"}
KIND_GROUPS = {
    "Figures from data": ("drawing", "chart", "fact_table", "timeline", "map_layer"),
    "Data and place": ("stat_tiles", "map_sequence", "source_disagreements", "timeline_map"),
    "Plates and voices": (
        "label_card",
        "swatch_cards",
        "swatch_pair",
        "voice",
        "picture_plate",
        "specimen_plate",
    ),
    "Science": (
        "reaction_player",
        "dip_player",
        "stage_player",
        "diagram",
        "molecule_3d",
        "structure_diagram",
        "equation_card",
        "material_cards",
        "experiment_lab",
        "choice_toggle",
        "coded_figure",
    ),
    "Reading": ("reading_level", "quiz"),
    "Built by the site for every page": PAGE_TOOL_KINDS,
    "The authored page's own": (*AUTHORED_ART_KINDS, *TEAM_ART_KINDS, *AUTHORED_SCRIPT_KINDS),
}
DELIVERED_GROUPS = ("Figures from data", "Data and place", "Plates and voices", "Science", "Reading")
GROUP = re.compile(
    r"^- \*\*(?P<group>[^*]+)\*\* \((?P<count>\d+)\): (?P<kinds>.+?)(?=\n- |\n\n)", re.M | re.S
)
CODE_NAME = re.compile(r"`([a-z0-9_]+)`")
TABLE_ROW = re.compile(r"^\| (?P<layer>[^|]+) \| (?P<tolerance>[^|]+) \|$", re.MULTILINE)
BOUND = re.compile(r"(?P<name>m(?:in|ax)L(?:ong|at)itude): (?P<value>-?[0-9.]+)")
TOLERANCES = {
    "rivers and their centre lines": (("tools/maplayers/rivers.py", "TOLERANCE"),),
    "lakes": (
        ("tools/maplayers/rivers.py", "LAKE_TOLERANCE"),
        ("tools/maplayers/rivers.py", "LAKE_MIN_AREA"),
    ),
    "country outlines, simplified together so neighbours still meet": (
        ("tools/basemap/build.py", "TOLERANCE"),
    ),
    "relief bands": (("tools/maplayers/relief.py", "BAND_TOLERANCE"),),
    "a river basin's reaches, each with its ends kept so junctions stay joined": (
        ("etl/geo/geo_etl/topology.py", "SIMPLIFY_DEGREES"),
    ),
    "small rivers, streams and dams from OpenStreetMap, in tiles of two degrees": (
        ("tools/maplayers/waters.py", "WATERS_TOLERANCE"),
    ),
}


def flat(text: str) -> str:
    return " ".join(text.split())


def constant(relative: str, name: str) -> float:
    tree = ast.parse((REPOSITORY / relative).read_text(encoding="utf-8"))
    for node in tree.body:
        if isinstance(node, ast.Assign) and any(
            isinstance(t, ast.Name) and t.id == name for t in node.targets
        ):
            return float(ast.literal_eval(node.value))
    raise AssertionError(f"{relative} has no constant {name}")


def gaps_script() -> ModuleType:
    spec = importlib.util.spec_from_file_location("craft_pages_gaps", CRAFT_PAGES / "scripts" / "gaps.py")
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_the_quote_rules_state_the_limits_the_gates_and_the_checker_apply() -> None:
    quotes = flat(reference_text("quotes"))
    assert f"{FACT_QUOTE_MIN_CHARS} to {QUOTE_MAX_CHARS} characters" in quotes
    assert f"{CLAIM_WORDS_MIN} to {CLAIM_WORDS_MAX} words" in quotes
    assert f"up to {PROPOSAL_SOURCES_MAX} sources, each with up to {PROPOSAL_QUOTES_MAX} quotes" in quotes
    assert f"up to {NUMBER_WORDS[PROPOSAL_FIELDS_MAX]} further fields" in flat(reference_text("fields"))


def test_a_picture_from_elsewhere_needs_a_licence_the_server_reads_as_one_it_shows() -> None:
    sources = flat(reference_text("sources"))
    bullet = sources.split("**A picture from elsewhere**")[1].split("**A picture a person gives**")[0]
    for licence in ("CC0", "PDDL", "CC BY", "CC BY-SA", "public domain"):
        assert licence in bullet and open_licence(licence), licence
    for licence in ("CC BY-NC", "CC BY-NC-SA", "CC BY-ND", "CC BY-NC-ND"):
        assert licence in bullet and shown_licence(licence) and not open_licence(licence), licence
    assert "all rights reserved" in bullet and not shown_licence("All rights reserved")
    assert "non-commercial (NC)" in bullet and "no-derivatives (ND)" in bullet


def test_the_component_guide_lists_the_kinds_a_contributor_delivers_and_those_the_site_keeps() -> None:
    components = reference_text("components")
    groups = {match["group"]: match for match in GROUP.finditer(components)}
    assert set(groups) == set(KIND_GROUPS)
    for name, kinds in KIND_GROUPS.items():
        assert sorted(CODE_NAME.findall(groups[name]["kinds"].split(". ")[0])) == sorted(kinds), name
        assert int(groups[name]["count"]) == len(kinds), name
    delivered = [kind for name in DELIVERED_GROUPS for kind in KIND_GROUPS[name]]
    assert sorted(delivered) == sorted(CONTRIBUTABLE_KINDS)
    assert f"The {len(CONTRIBUTABLE_KINDS)} kinds a contributor delivers" in components
    named = (
        flat(components).split("use one of the five kinds that also take a declared spec: ")[1].split(". ")[0]
    )
    assert tuple(CODE_NAME.findall(named)) == GENERAL_KINDS
    assert "general_" not in components


def test_the_component_guide_states_the_delivery_limits() -> None:
    components = flat(reference_text("components"))
    bounds = general.BOUNDS
    for stated in (
        f"a text of 1 to {UNIT_TEXT_MAX} characters and up to {CLAIMS_PER_UNIT_MAX} ids",
        f"up to {UNITS_MAX} units",
        f"a label of at most {LABEL_MAX_CHARS} characters",
        f"at most {DRAWING_MAX_CHARS:,} characters of SVG",
        f"`series`, 1 to {general.SERIES_MAX}",
        f"1 to {general.POINTS_MAX} points",
        f"`columns`, 1 to {general.COLUMNS_MAX}",
        f"`rows`, 1 to {general.ROWS_MAX}",
        f"`events`, {general.EVENTS_MIN} to {general.EVENTS_MAX}",
        f"from {general.YEAR_MIN} to {general.YEAR_MAX}",
        f"`places`, 1 to {general.PLACES_MAX}",
        f"longitude {bounds['west']:g} to {bounds['east']:g} and latitude {bounds['south']:g} to "
        f"{bounds['north']:g}",
        f"{DESCRIPTION_MIN_CHARS} to {DESCRIPTION_MAX_CHARS} characters",
        f"**subjects**, 1 to {SUBJECTS_MAX}",
    ):
        assert stated in components, stated


def test_the_component_guide_states_how_many_withdrawals_a_bundle_holds_and_how_long_a_page_waits() -> None:
    components = flat(reference_text("components"))
    assert (PAGE_BYTES_MAX, HOLD_DAYS) == (4_000_000, 3)
    assert "`withdrawals` (any number, within the draft's 4 MB)" in components
    assert f"opens it within {HOLD_DAYS} days and presses Confirm once" in components


def test_the_dataset_guide_states_the_map_s_frame_and_the_layers_tolerances() -> None:
    datasets = flat(reference_text("datasets"))
    bounds = {
        match["name"]: float(match["value"]) for match in BOUND.finditer(INDIA_BOUNDS.read_text("utf-8"))
    }
    middle = (bounds["minLatitude"] + bounds["maxLatitude"]) / 2
    assert f"the cosine of {middle:.3f} degrees" in datasets
    assert (
        f"({bounds['minLatitude']:g} to {bounds['maxLatitude']:g} degrees north, "
        f"{bounds['minLongitude']:g} to {bounds['maxLongitude']:g} east)"
    ) in datasets
    rows = {row["layer"]: row["tolerance"] for row in TABLE_ROW.finditer(reference_text("datasets"))}
    for layer, constants in TOLERANCES.items():
        for relative, name in constants:
            assert f"{constant(relative, name):g} " in rows[layer], (layer, name)
    assert "A draft holds as many facts as its 4 MB hold, an add any number" in datasets


def test_the_gaps_script_and_the_curation_bar_count_by_the_server_s_limits() -> None:
    gaps = gaps_script()
    assert gaps.fields() == list(DISCIPLINES)
    assert gaps.FIELD_CLAIMS == DISCIPLINE_CLAIMS_MIN
    assert gaps.BAR["pictures"] <= PICTURES_MAX
    bar = flat((CRAFT_PAGES / "SKILL.md").read_text(encoding="utf-8"))
    assert f"{gaps.BAR['pictures']} or more where open-licence pictures exist, at most {PICTURES_MAX}" in bar
    assert f"{gaps.CURATED_FIELDS} or more for a curated craft" in bar
    assert f"{DISCIPLINE_CLAIMS_MIN} or more cited claims in each covered field" in bar
    checklist = flat(reference_text("page-checklist"))
    assert f"{NUMBER_WORDS[DISCIPLINE_CLAIMS_MIN]} or more cited sentences" in checklist
