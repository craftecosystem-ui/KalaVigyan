import re
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from pathlib import Path

from plain_check.words import NUMBER_WORDS, TAG, spoken, telling

CODE_SCRIPT = re.compile(r"<script(?![^>]*json)[^>]*>(.*?)</script>", re.S)
SCRIPT_OR_STYLE = re.compile(r"<(script|style)[^>]*>.*?</\1>", re.S)
REFERENCE_MARK = re.compile(r'<(sup|button)[^>]*class="[^"]*(cite|ref|fn|src|kv-c)[^"]*"[^>]*>.*?</\1>', re.S)
SPOKEN_ATTRIBUTE = re.compile(r'(?:alt|aria-label|title|data-[a-z-]*)="([^"]{4,})"')
ESCAPED = re.compile(r"\\u([0-9a-fA-F]{4})")
BLOCK_TAGS = r"(?:p|li|h\d|figcaption|tr|section|dt|dd|blockquote|button|text|figure|summary|article)\b"
BLOCK = re.compile(rf"</?{BLOCK_TAGS}[^>]*>([^<]*(?:<(?!/?{BLOCK_TAGS})[^>]*>[^<]*)*)")
CELL = re.compile(rf"</?(?:td|th|div|g|svg|label|{BLOCK_TAGS[3:-3]})\b[^>]*>|<[^>]+>")
BLOCK_LETTERS_LEAST = 13
BLOCK_WORDS_LEAST = 3
SAME_SHARE = 0.75


def unescaped(code: str) -> str:
    return ESCAPED.sub(lambda found: chr(int(found[1], 16)), code.replace('\\"', '"').replace("\\n", " "))


@dataclass(frozen=True)
class Page:
    read: str
    drawn: str
    blocks: list[tuple[frozenset[str], str]]
    held: dict[str, list[int]] = field(repr=False)
    cells: frozenset[str] = field(repr=False)
    words: frozenset[str] = field(repr=False)

    def tells(self, sentence: str) -> bool:
        said = f" {spoken(sentence)} "
        return said in self.read or said in self.drawn

    def holds_the_words(self, label: str) -> bool:
        return telling(label) <= self.words

    def closest(self, sentence: str) -> tuple[float, frozenset[str], str]:
        wanted = telling(sentence)
        counted = Counter(index for word in wanted for index in self.held.get(word, ()))
        if not counted:
            return 0.0, wanted, ""
        index, shared = min(counted.items(), key=lambda held: (-held[1], held[0]))
        words, text = self.blocks[index]
        return shared / len(wanted), wanted - words, text

    def says_the_same(self, sentence: str) -> bool:
        share, missing, _ = self.closest(sentence)
        return share >= SAME_SHARE and not any(word[0].isdigit() or word in NUMBER_WORDS for word in missing)


def page_of(source: str, scripts: str = "") -> Page:
    visible = REFERENCE_MARK.sub(" ", SCRIPT_OR_STYLE.sub(" ", source))
    drawn = " ".join(CODE_SCRIPT.findall(source)) + " . ".join(SPOKEN_ATTRIBUTE.findall(visible)) + scripts
    texts = [
        found[1]
        for found in BLOCK.finditer(SCRIPT_OR_STYLE.sub(" ", source))
        if len(found[1]) >= BLOCK_LETTERS_LEAST
    ]
    blocks = [(telling(text), " ".join(TAG.sub("", text).split())) for text in texts]
    blocks = [block for block in blocks if len(block[0]) >= BLOCK_WORDS_LEAST]
    held: dict[str, list[int]] = defaultdict(list)
    for index, (words, _) in enumerate(blocks):
        for word in words:
            held[word].append(index)
    read = f" {spoken(visible)} "
    said = f" {spoken(unescaped(drawn))} "
    cells = frozenset(spoken(part) for part in CELL.split(SCRIPT_OR_STYLE.sub(" ", source)))
    return Page(read, said, blocks, dict(held), cells, telling(visible) | telling(unescaped(drawn)))


def page_in(folder: Path) -> Page:
    scripts = "\n".join(path.read_text(encoding="utf-8") for path in sorted(folder.rglob("*.js")))
    return page_of((folder / "index.html").read_text(encoding="utf-8"), scripts)
