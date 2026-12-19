import json
import re
from collections.abc import Iterator
from pathlib import Path
from typing import Any

import pytest

from app.research.evidence import personal_data_in

CURATION = Path(__file__).resolve().parents[2] / "app" / "data" / "curation"
WAS = {
    "Aadhaar-like number": re.compile(r"(?<!\d)\d{4}[ -]?\d{4}[ -]?\d{4}(?!\d)"),
    "phone-like number": re.compile(r"(?<!\d)(?:\+?\d[ -]?){10,}(?!\d)"),
}


def strings(node: Any) -> Iterator[str]:
    if isinstance(node, str):
        if not node.startswith(("http://", "https://")):
            yield node
    elif isinstance(node, list):
        for item in node:
            yield from strings(item)
    elif isinstance(node, dict):
        for item in node.values():
            yield from strings(item)


def newly_refused(text: str) -> list[str]:
    return [label for label in personal_data_in(text) if label not in WAS or not WAS[label].search(text)]


@pytest.mark.parametrize(
    "text",
    [
        "64.73 32.47 97.20",
        "91.681 6.110 1.046 0.676 0.478 0.009",
        "10.1080/00404969.2016.1211436",
        "1622-1628/1035-37",
        "150-163 (2025)",
        "pp. 1234/5678/9012",
        "0.123 4.567 8.901 2.345",
    ],
)
def test_a_figure_table_doi_or_range_is_not_read_as_a_number_to_hide(text: str) -> None:
    assert personal_data_in(text) == []


def test_no_published_dossier_text_is_newly_refused() -> None:
    refused = [
        (path.name, text[:60])
        for path in sorted(CURATION.glob("*.json"))
        for text in strings(json.loads(path.read_text(encoding="utf-8")))
        if newly_refused(text)
    ]
    assert refused == []
