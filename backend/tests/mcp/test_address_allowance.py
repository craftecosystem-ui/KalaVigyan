import pytest

from app.core.errors import InvalidInput
from app.core.rate_limit import SOURCE_READS, SOURCE_SEARCHES
from app.services import source_lookup_allowance
from app.services.source_lookup_allowance import anonymous_caller, spend, spent_wait

SHARED_REFUSAL = "Signed-out callers made 3 source searches together this hour"
ADDRESS_REFUSAL = "This address made 2 source searches this hour while signed out"


@pytest.fixture
def small_limits(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(
        source_lookup_allowance, "ANONYMOUS_LOOKUP_LIMITS", {SOURCE_SEARCHES: 3, SOURCE_READS: 3}
    )
    monkeypatch.setattr(
        source_lookup_allowance, "ANONYMOUS_ADDRESS_LOOKUP_LIMITS", {SOURCE_SEARCHES: 2, SOURCE_READS: 2}
    )


@pytest.mark.usefixtures("small_limits")
async def test_one_address_is_refused_at_its_own_limit_while_another_is_still_granted() -> None:
    first = anonymous_caller("address-one")
    await spend(SOURCE_SEARCHES, first)
    await spend(SOURCE_SEARCHES, first)
    with pytest.raises(InvalidInput) as refused:
        await spend(SOURCE_SEARCHES, first)
    assert ADDRESS_REFUSAL in str(refused.value)
    await spend(SOURCE_SEARCHES, anonymous_caller("address-two"))


@pytest.mark.usefixtures("small_limits")
async def test_a_refusal_by_the_shared_bucket_does_not_spend_the_address_share() -> None:
    for number in range(3):
        await spend(SOURCE_SEARCHES, anonymous_caller(f"other-{number}"))
    caller = anonymous_caller("patient")
    for _ in range(5):
        with pytest.raises(InvalidInput) as refused:
            await spend(SOURCE_SEARCHES, caller)
        assert SHARED_REFUSAL in str(refused.value)


@pytest.mark.usefixtures("small_limits")
async def test_a_wait_is_reported_when_only_the_address_share_is_spent() -> None:
    caller = anonymous_caller("busy")
    await spend(SOURCE_SEARCHES, caller)
    await spend(SOURCE_SEARCHES, caller)
    assert await spent_wait(SOURCE_SEARCHES, caller) is not None
