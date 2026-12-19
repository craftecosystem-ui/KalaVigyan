from __future__ import annotations

from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import datetime
from math import ceil

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.allowances import ALLOWANCE_UNREAD, HOUR_SECONDS, give_back
from app.core.errors import InvalidInput
from app.core.rate_limit import (
    ANONYMOUS_ADDRESS_LOOKUP_LIMITS,
    ANONYMOUS_HOLDER,
    ANONYMOUS_LOOKUP_LIMITS,
    LOOKUP_LIMITS,
    lookup_attempt,
)
from app.core.roles import PROFESSOR, Capability, can, has_rank
from app.models import User
from app.research.trust_tiers import PROVEN

from . import trust_tiers

__all__ = [
    "LookupCaller",
    "TierOf",
    "account_tier",
    "anonymous_caller",
    "contributor_caller",
    "lookup_caller",
    "spend",
    "spent_wait",
    "wait_words",
]

SPENT = (
    "This account made {limit} {noun} this hour, the most its trust tier ({tier}) allows. "
    "Try again in {wait}."
)
SPENT_SIGNED_OUT = (
    "Signed-out callers made {limit} {noun} together this hour, the most KalaVigyan allows them. "
    "Sign in, or try again in {wait}."
)
SPENT_THIS_ADDRESS = (
    "This address made {limit} {noun} this hour while signed out, the most KalaVigyan allows one address. "
    "Sign in, or try again in {wait}."
)
NOT_A_CONTRIBUTOR = "{tool} needs a signed-in account, the accounts that contribute to KalaVigyan."
MINUTE = 60

TierOf = Callable[[AsyncSession, User], Awaitable[str]]


@dataclass(frozen=True)
class LookupCaller:
    holder: str
    tier: str | None = None
    address: str | None = None

    def limit(self, kind: str) -> int:
        if self.tier is None:
            return ANONYMOUS_LOOKUP_LIMITS[kind]
        return LOOKUP_LIMITS[kind][self.tier]


async def account_tier(session: AsyncSession, user: User) -> str:
    if has_rank(user.role, PROFESSOR):
        return PROVEN
    return (await trust_tiers.account_standing(session, user.id)).tier


def anonymous_caller(address: str | None = None) -> LookupCaller:
    return LookupCaller(holder=ANONYMOUS_HOLDER, address=address)


async def lookup_caller(
    session: AsyncSession, user: User | None, tier_of: TierOf, *, address: str | None = None
) -> LookupCaller:
    if user is None:
        return anonymous_caller(address)
    return LookupCaller(holder=str(user.id), tier=await tier_of(session, user))


async def contributor_caller(
    session: AsyncSession, user: User | None, tool: str, tier_of: TierOf
) -> LookupCaller:
    if user is None or not can(user, Capability.PROPOSE_KNOWLEDGE):
        raise InvalidInput(NOT_A_CONTRIBUTOR.format(tool=tool))
    return await lookup_caller(session, user, tier_of)


async def spent_wait(kind: str, caller: LookupCaller) -> float | None:
    taken = await lookup_attempt(kind, caller.holder, caller.limit(kind))
    waits = [] if taken.granted else [taken.wait_seconds]
    if caller.tier is None and caller.address is not None and kind in ANONYMOUS_ADDRESS_LOOKUP_LIMITS:
        shared = await lookup_attempt(
            kind, _address_holder(caller.address), ANONYMOUS_ADDRESS_LOOKUP_LIMITS[kind]
        )
        if not shared.granted:
            waits.append(shared.wait_seconds)
    return max(waits) if waits else None


async def spend(kind: str, caller: LookupCaller, *, now: datetime | None = None) -> None:
    taken = await lookup_attempt(kind, caller.holder, caller.limit(kind), now=now)
    if not taken.granted:
        if taken.unread:
            raise InvalidInput(ALLOWANCE_UNREAD)
        words = SPENT if caller.tier is not None else SPENT_SIGNED_OUT
        tier = (caller.tier or "").lower()
        wait = wait_words(taken.wait_seconds)
        raise InvalidInput(words.format(limit=caller.limit(kind), noun=kind, tier=tier, wait=wait))
    if caller.tier is None and caller.address is not None:
        await _spend_address(kind, caller, now)


async def _spend_address(kind: str, caller: LookupCaller, now: datetime | None) -> None:
    limit = ANONYMOUS_ADDRESS_LOOKUP_LIMITS[kind]
    taken = await lookup_attempt(kind, _address_holder(caller.address or ""), limit, now=now)
    if taken.granted:
        return
    await give_back(caller.holder, kind, seconds=HOUR_SECONDS, now=now)
    if taken.unread:
        raise InvalidInput(ALLOWANCE_UNREAD)
    raise InvalidInput(SPENT_THIS_ADDRESS.format(limit=limit, noun=kind, wait=wait_words(taken.wait_seconds)))


def _address_holder(address: str) -> str:
    return f"{ANONYMOUS_HOLDER}:{address}"


def wait_words(seconds: float) -> str:
    minutes = max(1, ceil(seconds / MINUTE))
    return "1 minute" if minutes == 1 else f"{minutes} minutes"
