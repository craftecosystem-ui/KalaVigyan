import os

os.environ.setdefault("DATABASE_URL", "postgresql://kalavigyan:kalavigyan@localhost:5432/kalavigyan_test")
os.environ.setdefault("JWT_SECRET", "test-only-signing-key-" + "k" * 40)
os.environ.setdefault("MASTER_ADMIN_EMAIL", "owner@example.com")
os.environ.setdefault("APP_ENV", "test")
os.environ.setdefault("SECRETS_ENCRYPTION_KEY", "")
os.environ.setdefault("TWO_FACTOR_ENCRYPTION_KEY", "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=")
os.environ.setdefault("BACKEND_CORS_ORIGINS", "http://localhost:3000")

import math
from pathlib import Path

import pytest

from app.core import allowances, daily_allowances
from app.services import malware_scan

from .ai_caps import ALLOWANCES_AN_OWNER_MIGHT_SET
from .allowance_counter import MemoryCounter
from .shards import SHARD_VARIABLE, UNRECORDED_SECONDS, dealt, parse_shard, recorded_seconds
from .upload_scanners import ScriptedScanner

DB_TESTS = Path(__file__).resolve().parent / "db"
FIRST_DATABASE_SHARD_SECONDS = 55.0


def pytest_collection_modifyitems(config: pytest.Config, items: list[pytest.Item]) -> None:
    unmarked = [
        item.nodeid
        for item in items
        if item.path.resolve().is_relative_to(DB_TESTS) and item.get_closest_marker("db") is None
    ]
    if unmarked:
        raise pytest.UsageError(
            "every test under tests/db carries the db marker, or it runs in neither job: "
            + ", ".join(unmarked)
        )
    keep_shard(config, items)
    if os.environ.get("RUN_DB_TESTS") == "1":
        return
    skip = pytest.mark.skip(reason="needs Postgres with pgvector and PostGIS; set RUN_DB_TESTS=1")
    for item in items:
        if item.get_closest_marker("db") is not None:
            item.add_marker(skip)


def keep_shard(config: pytest.Config, items: list[pytest.Item]) -> None:
    value = os.environ.get(SHARD_VARIABLE)
    if not value:
        return
    on_postgres = os.environ.get("RUN_DB_TESTS") == "1"
    recorded = recorded_seconds()

    def seconds(item: pytest.Item) -> float:
        if not on_postgres and item.get_closest_marker("db") is not None:
            return 0.0
        return recorded.get(item.nodeid, UNRECORDED_SECONDS)

    kept = dealt(items, parse_shard(value), seconds, FIRST_DATABASE_SHARD_SECONDS if on_postgres else 0.0)
    kept_ids = {item.nodeid for item in kept}
    dropped = [item for item in items if item.nodeid not in kept_ids]
    items[:] = kept
    if dropped:
        config.hook.pytest_deselected(items=dropped)


@pytest.fixture(autouse=True)
def allowance_counter(monkeypatch: pytest.MonkeyPatch) -> MemoryCounter:
    counter = MemoryCounter()
    monkeypatch.setattr(allowances, "counter", counter)
    return counter


@pytest.fixture(autouse=True)
def upload_scanner(monkeypatch: pytest.MonkeyPatch) -> ScriptedScanner:
    scanner = ScriptedScanner()
    monkeypatch.setattr(malware_scan, "upload_scanner", lambda: scanner)
    return scanner


@pytest.fixture(autouse=True)
def allowance_cache(monkeypatch: pytest.MonkeyPatch) -> daily_allowances.AllowanceCache:
    cache = daily_allowances.AllowanceCache()
    monkeypatch.setattr(daily_allowances, "allowances", cache)
    return cache


@pytest.fixture
def allowances_an_owner_might_set(monkeypatch: pytest.MonkeyPatch) -> dict[str, dict[str, int | None]]:
    cache = daily_allowances.AllowanceCache(ttl_seconds=math.inf)
    cache.hold(daily_allowances.DailyAllowances(ALLOWANCES_AN_OWNER_MIGHT_SET))
    monkeypatch.setattr(daily_allowances, "allowances", cache)
    return ALLOWANCES_AN_OWNER_MIGHT_SET
