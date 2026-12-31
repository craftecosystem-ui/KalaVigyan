import argparse
import gzip
import json
import re
import sys
from pathlib import Path

from plain_check.page import REFERENCE_MARK, SCRIPT_OR_STYLE, Page, page_in
from plain_check.settled import proved, settled_in
from plain_check.words import sentences, spoken, telling

HERE = Path(__file__).resolve().parent
PAGES = HERE.parents[1] / "frontend" / "public" / "monographs"
OLD = HERE / "old"
SETTLED = HERE / "settled"
TELLING_WORDS_LEAST = 3
SHOWN_MOST = 40
SENTENCE, WORD_FOR_WORD, LABEL = 0, 1, 2
LIKE_WORDS = {
    SENTENCE: Page.says_the_same,
    WORD_FOR_WORD: lambda page, old: False,
    LABEL: Page.holds_the_words,
}
OPENED_OR_CLOSED = re.compile(
    r"</?(?:p|li|h\d|figcaption|td|th|div|section|dt|dd|blockquote|button|text|figure|ol|ul|tr|summary|label)\b[^>]*>"
)


def old_file(slug: str) -> Path:
    return OLD / f"{slug}.json.gz"


def old_sentences(slug: str) -> list[list[str]]:
    if not old_file(slug).exists():
        return []
    return json.loads(gzip.decompress(old_file(slug).read_bytes()))


def write_old(slug: str, rows: list[list[str]]) -> None:
    body = json.dumps(rows, ensure_ascii=False, separators=(",", ":")).encode()
    old_file(slug).write_bytes(gzip.compress(body, mtime=0))


def collected(slug: str, source: str, version: str) -> int:
    rows = old_sentences(slug)
    held = {spoken(row[0]) for row in rows}
    visible = REFERENCE_MARK.sub(" ", SCRIPT_OR_STYLE.sub(" ", source))
    for block in OPENED_OR_CLOSED.split(visible):
        for sentence in sentences(block):
            if spoken(sentence) not in held and len(telling(sentence)) >= TELLING_WORDS_LEAST:
                held.add(spoken(sentence))
                rows.append([sentence, version])
    write_old(slug, rows)
    return len(rows)


def unsettled(slug: str, page: Page) -> list[str]:
    known = settled_in(SETTLED / f"{slug}.tsv")
    left = []
    for sentence, version, *asked in old_sentences(slug):
        if page.tells(sentence) or LIKE_WORDS[asked[0] if asked else SENTENCE](page, sentence):
            continue
        one = known.get(" ".join(sentence.split()))
        if one is None:
            left.append(f"[{version}] {sentence}")
        elif not proved(one, page):
            left.append(
                f"[{version}] {sentence} | settled as '{one.verdict}', but these words are not on the page: {one.proof}"
            )
    return left


def told(slug: str) -> int:
    left = unsettled(slug, page_in(PAGES / slug))
    print(f"{slug}: {len(old_sentences(slug))} old sentences, STILL TO SETTLE {len(left)}")
    for line in left[:SHOWN_MOST]:
        print(f"  {line}")
    if len(left) > SHOWN_MOST:
        print(f"  and {len(left) - SHOWN_MOST} more")
    return len(left)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Every sentence an older version of a page told is still told, or settled by hand"
    )
    parser.add_argument("slugs", nargs="*")
    parser.add_argument(
        "--collect",
        metavar="VERSION",
        help="add what the pages tell today to the old sentences, under this name",
    )
    asked = parser.parse_args()
    slugs = asked.slugs or sorted(path.name.removesuffix(".json.gz") for path in OLD.glob("*.json.gz"))
    if asked.collect:
        for slug in slugs:
            source = (PAGES / slug / "index.html").read_text(encoding="utf-8")
            print(f"{slug}: {collected(slug, source, asked.collect)} old sentences")
        return 0
    if not slugs:
        print("no old sentences are kept in tools/plain_check/old")
        return 1
    return 1 if sum(told(slug) for slug in slugs) else 0


if __name__ == "__main__":
    sys.exit(main())
