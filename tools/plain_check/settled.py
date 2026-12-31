from dataclasses import dataclass
from pathlib import Path

from plain_check.page import Page
from plain_check.words import spoken

VERDICTS = ("here", "back", "out")
PARTS = 3
BETWEEN_PARTS = " / "
PROOF_PARTS_MOST = 4
PART_WORDS_LEAST = 3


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


def stands_alone(part: str, page: Page) -> bool:
    return page.tells(part) and (len(spoken(part).split()) >= PART_WORDS_LEAST or spoken(part) in page.cells)


def proved(one: Settled, page: Page) -> bool:
    if one.verdict == "out" or page.tells(one.proof):
        return True
    parts = one.proof.split(BETWEEN_PARTS)
    return 1 < len(parts) <= PROOF_PARTS_MOST and all(stands_alone(part, page) for part in parts)
