import argparse
import asyncio
import json
from typing import Any

from app.core.db import dispose_engine, session_scope
from app.services.piece_sources_repair import repoint_piece_sources


async def run(*, write: bool) -> dict[str, Any]:
    try:
        async with session_scope() as session:
            plan = await repoint_piece_sources(session, write=write)
    finally:
        await dispose_engine()
    return plan.as_dict()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="repoint_piece_sources")
    parser.add_argument(
        "--write",
        action="store_true",
        help="rewrite each planned piece onto the records its sources merged into; a dry run without it",
    )
    args = parser.parse_args(argv)
    print(json.dumps(asyncio.run(run(write=args.write))))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
