import pytest

from tests.shards import Shard, dealt, parse_shard


def test_every_test_lands_in_exactly_one_shard_and_the_slow_ones_spread() -> None:
    collected = [f"tests/test_{index:02d}.py::test_case" for index in range(40)]
    slow = set(collected[:4])

    def seconds(test: str) -> float:
        return 60.0 if test in slow else 0.1

    shards = [dealt(collected, Shard(index, 4), seconds, head_start=5.0) for index in (1, 2, 3, 4)]
    placed = [test for shard in shards for test in shard]
    assert sorted(placed) == sorted(collected)
    assert len(placed) == len(set(placed))
    assert [len(slow.intersection(shard)) for shard in shards] == [1, 1, 1, 1]
    assert all(shard == sorted(shard) for shard in shards)


@pytest.mark.parametrize("value", ["0/3", "4/3", "a/3"])
def test_a_shard_outside_the_split_is_refused(value: str) -> None:
    with pytest.raises(ValueError, match="TEST_SHARD"):
        parse_shard(value)
