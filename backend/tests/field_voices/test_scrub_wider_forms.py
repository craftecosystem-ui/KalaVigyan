from typing import Any

import pytest

from app.research.evidence import without_personal_data
from app.services.field_voices_screen import field_personal_data_in, without_field_personal_data
from tests.field_voices.fixtures import recorded

CASES = recorded("field-voices-scrub-wider-forms")["scrub"]


@pytest.mark.parametrize("case", CASES, ids=lambda case: case["name"])
def test_the_field_scrub_takes_the_wider_forms(case: dict[str, Any]) -> None:
    assert without_field_personal_data(case["text"]) == case["expected"]
    assert field_personal_data_in(case["expected"]) == []


SHARED = [case for case in CASES if not any(kind in case["name"] for kind in ("PAN", "voter", "IFSC"))]


@pytest.mark.parametrize("case", SHARED, ids=lambda case: case["name"])
def test_the_shared_scrub_takes_the_wider_number_and_email_forms(case: dict[str, Any]) -> None:
    assert without_personal_data(case["text"]) == case["expected"]
