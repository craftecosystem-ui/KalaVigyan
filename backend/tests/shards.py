import json
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from pathlib import Path

__all__ = ["SHARD_VARIABLE", "UNRECORDED_SECONDS", "Shard", "dealt", "parse_shard", "recorded_seconds"]

SHARD_VARIABLE = "TEST_SHARD"
SECONDS_FILE = Path(__file__).with_name("test-seconds.json")
UNRECORDED_SECONDS = 0.15


@dataclass(frozen=True)
class Shard:
    index: int
    total: int


def parse_shard(value: str) -> Shard:
    index, separator, total = value.partition("/")
    if not separator or not index.isdigit() or not total.isdigit():
        raise ValueError(f"{SHARD_VARIABLE} must read <index>/<total>, got {value!r}")
    shard = Shard(int(index), int(total))
    if not 1 <= shard.index <= shard.total:
        raise ValueError(f"{SHARD_VARIABLE} {value!r} names no shard of {shard.total}")
    return shard


def recorded_seconds() -> dict[str, float]:
    return json.loads(SECONDS_FILE.read_text(encoding="utf-8"))


def dealt[T](
    items: Sequence[T],
    shard: Shard,
    seconds: Callable[[T], float] = lambda _: UNRECORDED_SECONDS,
    head_start: float = 0.0,
) -> list[T]:
    loads = [head_start] + [0.0] * (shard.total - 1)
    kept: set[int] = set()
    for position in sorted(range(len(items)), key=lambda at: (-seconds(items[at]), at)):
        lightest = min(range(shard.total), key=lambda part: (loads[part], part))
        loads[lightest] += seconds(items[position])
        if lightest == shard.index - 1:
            kept.add(position)
    return [item for position, item in enumerate(items) if position in kept]
