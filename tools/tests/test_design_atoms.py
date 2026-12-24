from __future__ import annotations

import copy

from design.build import build
from design.checks import validate
from design.system import System, load_system

SYSTEM = load_system()


def _with_atom(symbol: str, theme: str, colour: str) -> System:
    data = copy.deepcopy(SYSTEM.data)
    column = 4 + SYSTEM.theme_index(theme)
    for row in data["molecule"]["atoms"]:
        if row[0] == symbol:
            row[column] = colour
    return System(data, SYSTEM.materials)


def _violations(system: System) -> list[str]:
    return validate(build(system), system)


def test_an_atom_as_close_as_another_atom_or_a_reserved_colour_is_refused() -> None:
    copper = SYSTEM.data["molecule"]["atoms"]
    (light_copper,) = [row[4] for row in copper if row[0] == "Cu"]
    assert "atom Fe light 0.0 from atom Cu" in _violations(_with_atom("Fe", "light", light_copper))
    terracotta = SYSTEM.sem("terracotta", "hcLight")
    assert "atom Fe hcLight 0.0 from terracotta" in _violations(_with_atom("Fe", "hcLight", terracotta))


def test_an_atom_whose_letter_or_edge_does_not_read_or_that_reads_as_indigo_is_refused() -> None:
    pale = _violations(_with_atom("Fe", "light", "#E8D9C0"))
    assert any(violation.startswith("atom Fe light letter ") for violation in pale)
    hidden = _violations(_with_atom("H", "light", "#A8A6A2"))
    assert any(violation.startswith("atom H light edge ") for violation in hidden)
    indigo = _violations(_with_atom("Cr", "light", SYSTEM.sem("indigo", "light")))
    assert "atom Cr light chroma" in " ".join(indigo) and "atom Cr light 0.0 from indigo" in indigo
