from dataclasses import dataclass
from pathlib import Path

from plain_check.page import Page

VERDICTS = ("here", "back", "out")
PARTS = 3


@dataclass(frozen=True)
class Settled:
    verdict: str
    old: str
    proof: str


def settled_in(path: Path) -> dict[str, Settled]:
    if not path.exists():
        return {}
    rows = (line.split("\t") for line in path.read_text(encoding="utf-8").splitlines())
    good = (row for row in rows if len(row) >= PARTS and row[0] in VERDICTS and row[2].strip())
    return {" ".join(row[1].split()): Settled(row[0], row[1], row[2].strip()) for row in good}


def proved(one: Settled, page: Page) -> bool:
    return one.verdict == "out" or page.tells(one.proof)
