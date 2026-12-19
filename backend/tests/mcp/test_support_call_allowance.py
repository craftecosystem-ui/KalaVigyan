import pytest

from app.core.errors import InvalidInput
from app.core.rate_limit import SOURCE_READS
from app.services import source_lookup_allowance
from app.services.source_lookup_calls import LookupAsk, LookupDeps, support_call
from app.services.source_lookup_models import QuoteCheck

from ..allowance_counter import MemoryCounter
from .lookup_fakes import FakeSession, person

STATEMENT = "Ajrakh cloth is dyed in an indigo vat kept with lime and jaggery."
PASSING = QuoteCheck(
    url="https://example.org/page",
    quote="cloth is dyed in an indigo vat",
    passed=True,
    reasons=[],
    held=True,
    open_licence=True,
)
FAILING = PASSING.model_copy(update={"passed": False})


def asking() -> LookupAsk:
    return LookupAsk(session=FakeSession(), user=person("RESEARCHER"), tool="read_source", deps=LookupDeps())


async def test_a_statement_with_no_passing_quote_is_refused_and_spends_no_source_read(
    allowance_counter: MemoryCounter,
) -> None:
    with pytest.raises(InvalidInput) as refused:
        await support_call(asking(), STATEMENT, None, [FAILING])
    assert str(refused.value) == "No quote passed, so the statement was not tested; fix the quotes first."
    assert allowance_counter.used == {}


async def test_a_statement_with_a_passing_quote_is_refused_when_the_account_has_no_source_reads_left(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def new_tier(session: object, user: object) -> str:
        return "NEW"

    monkeypatch.setattr(source_lookup_allowance, "LOOKUP_LIMITS", {SOURCE_READS: {"NEW": 0}})
    ask = LookupAsk(
        session=FakeSession(), user=person("RESEARCHER"), tool="read_source", deps=LookupDeps(tier=new_tier)
    )
    with pytest.raises(InvalidInput) as refused:
        await support_call(ask, STATEMENT, None, [PASSING])
    assert str(refused.value).startswith("This account made 0 source reads this hour")
