from typing import Any

import pytest

from app.research.evidence import (
    PERSONAL_DATA,
    PERSONAL_DATA_PLACEHOLDERS,
    SPEECH_PERSONAL_DATA,
    without_personal_data,
)
from app.services.field_voices_screen import field_personal_data_in, without_field_personal_data
from tests.field_voices.fixtures import recorded

CASES = recorded("field-voices-scrub-wider-forms")["scrub"]


@pytest.mark.parametrize("case", CASES, ids=lambda case: case["name"])
def test_the_field_scrub_takes_the_wider_forms(case: dict[str, Any]) -> None:
    assert without_field_personal_data(case["text"]) == case["expected"]
    assert field_personal_data_in(case["expected"]) == []


SHARED = [
    case
    for case in CASES
    if not any(kind in case["name"] for kind in ("PAN", "voter", "IFSC", "dot", "slash"))
]


@pytest.mark.parametrize("case", SHARED, ids=lambda case: case["name"])
def test_the_shared_scrub_takes_the_wider_number_and_email_forms(case: dict[str, Any]) -> None:
    assert without_personal_data(case["text"]) == case["expected"]


PROSE = [
    "Since 1995 I have printed here",
    "about 2010 a flood came",
    "until 2004 a boy helped",
    "the 1500000 rupees",
    "from 0123456",
    "Since 1995 i have printed here",
]


@pytest.mark.parametrize("text", PROSE)
def test_ordinary_prose_with_a_year_or_a_figure_is_left_alone(text: str) -> None:
    assert without_field_personal_data(text) == text
    assert field_personal_data_in(text) == []


def test_the_shared_research_scrub_leaves_dotted_and_slashed_figures_alone() -> None:
    for text in ("98290.12345", "982.901.2345", "98290/12345", "2345/6789/0123", "2345.6789.0123"):
        assert without_personal_data(text) == text


def test_every_kind_of_personal_data_has_a_placeholder() -> None:
    assert set(PERSONAL_DATA) == set(PERSONAL_DATA_PLACEHOLDERS)
    assert set(SPEECH_PERSONAL_DATA) == set(PERSONAL_DATA_PLACEHOLDERS)


def test_a_masked_number_in_the_shared_scrub_is_replaced_not_raised_on() -> None:
    assert without_personal_data("aadhaar XXXX XXXX 0123 ok") == "aadhaar [number] ok"
