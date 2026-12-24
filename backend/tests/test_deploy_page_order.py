import re
from pathlib import Path

from app.services.served_pages import BUILD_READ_SECONDS

REPO = Path(__file__).resolve().parents[2]


def test_a_build_time_read_waits_as_long_as_the_slowest_document_the_release_warns_about() -> None:
    source = (REPO / "frontend" / "lib" / "server" / "readingPages.ts").read_text(encoding="utf-8")
    found = re.search(r"export const STATIC_FETCH_TIMEOUT_MS = ([\d_]+);", source)
    assert found is not None
    assert int(found.group(1).replace("_", "")) == BUILD_READ_SECONDS * 1000 == 30_000
