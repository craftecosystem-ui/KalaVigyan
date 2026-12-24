import pytest

from tests.shards import Shard, dealt, parse_shard


def test_every_test_lands_in_exactly_one_shard() -> None:
    collected = [f"tests/test_{index:02d}.py::test_case" for index in range(40)]
    placed = [test for index in (1, 2, 3, 4) for test in dealt(collected, Shard(index, 4))]
    assert sorted(placed) == sorted(collected)
    assert len(placed) == len(set(placed))


@pytest.mark.parametrize("value", ["0/3", "4/3", "a/3"])
def test_a_shard_outside_the_split_is_refused(value: str) -> None:
    with pytest.raises(ValueError, match="TEST_SHARD"):
        parse_shard(value)
