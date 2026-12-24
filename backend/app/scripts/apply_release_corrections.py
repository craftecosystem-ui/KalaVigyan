import argparse
import asyncio
import json
import logging
from datetime import UTC, datetime

from app.core.config import get_settings
from app.core.db import dispose_engine, session_scope
from app.core.logging import configure_logging
from app.research.release_corrections import CorrectionList
from app.services.candidate_sources import proposal_fetcher, proposal_registries
from app.services.page_revalidation import refresh_in_batches
from app.services.release_corrections import (
    CorrectionRun,
    CorrectionTools,
    apply_corrections,
    correction_list,
)

logger = logging.getLogger(__name__)
UNAPPLIED_EXIT = 3


async def run(*, write: bool) -> CorrectionRun:
    listed = correction_list()
    try:
        planned = await _pass(listed, write=False)
        print(json.dumps({"plan": planned.as_dict()}, ensure_ascii=False), flush=True)
        applied = await _pass(listed, write=True) if write else planned
    finally:
        await dispose_engine()
    if write:
        print(json.dumps({"applied": applied.as_dict()}, ensure_ascii=False), flush=True)
    if write and not applied.owners.empty:
        refreshed = await refresh_in_batches(applied.owners)
        if not refreshed.unrefreshed.empty:
            logger.warning("some corrected pages were not refreshed; the next release refreshes what changed")
    return applied


async def _pass(listed: CorrectionList, *, write: bool) -> CorrectionRun:
    async with (
        session_scope() as session,
        proposal_fetcher() as fetcher,
        proposal_registries(session) as registries,
    ):
        tools = CorrectionTools(fetcher=fetcher, registries=registries, now=datetime.now(UTC))
        return await apply_corrections(session, listed, tools, write=write)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="apply_release_corrections")
    parser.add_argument(
        "--write", action="store_true", help="apply the listed corrections; a dry run without it"
    )
    args = parser.parse_args(argv)
    configure_logging(get_settings().log_level)
    applied = asyncio.run(run(write=args.write))
    return UNAPPLIED_EXIT if applied.unapplied else 0


if __name__ == "__main__":
    raise SystemExit(main())
