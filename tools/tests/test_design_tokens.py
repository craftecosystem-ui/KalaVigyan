from __future__ import annotations

from design.build import render
from design.colour import contrast, delta_e, from_oklch
from design.system import load_system
from design_tokens import REPO_ROOT, stale_outputs

SYSTEM = load_system()
OUTPUTS, VIOLATIONS = render(SYSTEM)


def test_the_written_tokens_are_what_the_generator_writes() -> None:
    assert stale_outputs(REPO_ROOT, OUTPUTS) == []


def test_the_approved_token_set_breaks_no_check() -> None:
    assert VIOLATIONS == []


def test_wcag_contrast_and_oklab_distance_match_their_definitions() -> None:
    assert round(contrast("#000000", "#FFFFFF"), 2) == 21.0
    assert round(contrast("#767676", "#FFFFFF"), 2) == 4.54
    assert delta_e("#243B9C", "#243B9C") == 0
    assert from_oklch(1.0, 0.0, 0.0) == "#FFFFFF"
