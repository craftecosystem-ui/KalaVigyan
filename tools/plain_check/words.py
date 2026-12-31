import html
import re

STOP_WORDS = """
the a an of and or in on at to for from by with as is are was were be been it its that this these those which who whose their they them there than
then into over under also not no but if so such has have had can may will would one says said say writes wrote per about more most some any all each
other his her he she our we you your what when where how
"""
STOP = frozenset(STOP_WORDS.split())
NUMBER_WORDS = frozenset(
    [
        "two",
        "three",
        "four",
        "five",
        "six",
        "seven",
        "eight",
        "nine",
        "ten",
        "eleven",
        "twelve",
        "twenty",
        "thirty",
        "forty",
        "fifty",
        "sixty",
        "hundred",
        "thousand",
        "half",
    ]
)
ENDINGS = ("ations", "ation", "ings", "ing", "edly", "ed", "ies", "es", "s", "ly")
STEM_LEAST = 4
TAG = re.compile(r"</?[A-Za-z][^<>]*>|<![^<>]*>")
SENTENCE_END = re.compile(r"(?<=[.!?\u0964])\s+(?=[^a-z])|\n+")
SENTENCE_WORDS_LEAST = 4


def plain(text: str) -> str:
    return html.unescape(TAG.sub(" ", text)).lower().replace("\u2019", "").replace("'", "")


def spoken(text: str) -> str:
    return " ".join(re.findall(r"[^\W_]+", plain(text)))


def stem(word: str) -> str:
    ending = next((end for end in ENDINGS if word.endswith(end) and len(word) - len(end) >= STEM_LEAST), "")
    return word[: len(word) - len(ending)]


def telling(text: str) -> frozenset[str]:
    whole = re.sub(r"(?<=\d),(?=\d)", "", plain(text))
    words = re.findall(r"\d+(?:\.\d+)?|[^\W\d_]+", whole)
    return frozenset(stem(word) for word in words if word not in STOP and (len(word) > 1 or word.isdigit()))


def sentences(text: str) -> list[str]:
    parts = (part.strip() for part in SENTENCE_END.split(html.unescape(TAG.sub(" ", text))))
    return [
        part for part in parts if len(spoken(part).split()) >= SENTENCE_WORDS_LEAST and re.search(r"\s", part)
    ]
