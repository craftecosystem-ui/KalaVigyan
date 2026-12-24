import os
import re
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path

import pytest

from .fake_box import REPO
from .git_history import GIT_ENV, History, committed, git, made_history

pytestmark = pytest.mark.skipif(
    sys.platform == "win32", reason="the release order runs under Linux bash on the runner"
)

ORDER = REPO / ".github" / "scripts" / "release_order.sh"
REWRITTEN = REPO / ".github" / "scripts" / "rewritten-commits.txt"
NOT_HELD = "d" * 40
ALSO_NOT_HELD = "e" * 40
ROLLBACK = "sudo kv-blue-green rollback <release>"


@dataclass(frozen=True)
class Said:
    code: int
    out: str
    err: str


@pytest.fixture
def history(tmp_path: Path) -> History:
    return made_history(tmp_path)


def order(history: History, live: str, *arguments: str) -> Said:
    env = {
        **os.environ,
        **GIT_ENV,
        "PATH": f"{history.root / 'bin'}{os.pathsep}{os.environ['PATH']}",
        "API_BASE_URL": "https://api.example.org",
        "LIVE_RELEASE": live,
    }
    done = subprocess.run(
        ["bash", str(ORDER), *arguments],
        cwd=history.checkout,
        env=env,
        capture_output=True,
        text=True,
        timeout=60,
        check=False,
    )
    return Said(done.returncode, done.stdout, done.stderr)


def beside(history: History) -> str:
    git(history.work, "checkout", "-q", "-b", "beside", history.first)
    side = committed(history.work, {"backend/app/kilns.py": "KILNS = ('updraft',)\n"})
    git(history.work, "push", "-q", history.origin, "beside")
    git(history.checkout, "fetch", "-q", "origin", "beside")
    return side


def test_a_deploy_goes_on_for_the_release_production_serves_or_a_commit_after_it(history: History) -> None:
    assert order(history, history.first, "descends", history.web).code == 0
    assert order(history, history.api, "descends", history.web).code == 0
    again = order(history, history.api, "descends", history.api)
    assert again.code == 0, again.err
    assert "serves" in again.err


def test_a_deploy_of_a_commit_before_the_release_production_serves_is_refused(history: History) -> None:
    for older in (history.first, history.api):
        refused = order(history, history.web, "descends", older)
        assert refused.code == 1, older
        assert f"::error::{older} does not come after {history.web}" in refused.err
        assert ROLLBACK in refused.err


def test_a_deploy_of_a_commit_beside_the_release_production_serves_is_refused(history: History) -> None:
    side = beside(history)
    assert order(history, history.web, "descends", side).code == 1
    assert order(history, side, "descends", history.web).code == 1
    assert order(history, history.first, "descends", side).code == 0


def test_a_deploy_is_refused_when_production_serves_a_commit_the_repository_lacks(history: History) -> None:
    refused = order(history, NOT_HELD, "descends", history.web)
    assert refused.code == 1
    assert f"production serves {NOT_HELD}, which this repository does not hold" in refused.err


def test_a_deploy_goes_on_with_a_warning_when_the_api_names_no_release(history: History) -> None:
    for live in ("dev", "unreachable", ""):
        said = order(history, live, "descends", history.first)
        assert said.code == 0, live
        assert "::warning::" in said.err, live


def test_the_releases_before_are_the_one_production_serves_and_the_base(history: History) -> None:
    assert order(history, history.first, "before", "main").out.split() == [history.first, history.web]
    assert order(history, history.first, "before", history.api).out.split() == [history.first, history.api]


def test_a_base_production_already_serves_is_read_once(history: History) -> None:
    assert order(history, history.web, "before", "main").out.split() == [history.web]
    assert order(history, history.api, "before", history.api).out.split() == [history.api]


def test_only_the_base_is_read_when_the_api_names_no_release(history: History) -> None:
    for live in ("dev", "unreachable"):
        said = order(history, live, "before", "main")
        assert said.code == 0, said.err
        assert said.out.split() == [history.web], live
        assert "::warning::" in said.err, live


def test_a_base_origin_lacks_stops_the_check(history: History) -> None:
    said = order(history, history.first, "before", "round99")
    assert said.code == 1
    assert "origin has no branch 'round99'" in said.err


def rewritten(history: History, *pairs: tuple[str, str]) -> None:
    lines = ["# ids before and after a rewrite", *(f"{before} {after}" for before, after in pairs)]
    (history.checkout / ".github" / "scripts").mkdir(parents=True, exist_ok=True)
    (history.checkout / ".github" / "scripts" / "rewritten-commits.txt").write_text(
        "\n".join(lines) + "\n", encoding="utf-8"
    )


def test_a_deploy_goes_on_after_the_rewritten_id_of_the_release_production_serves(history: History) -> None:
    rewritten(history, (NOT_HELD, history.api))
    said = order(history, NOT_HELD, "descends", history.web)
    assert said.code == 0, said.err
    assert f"{NOT_HELD} was rewritten as {history.api}" in said.err
    assert f"{history.web} comes after {history.api}" in said.err
    again = order(history, NOT_HELD, "descends", history.api)
    assert again.code == 0, again.err
    assert f"production serves {history.api} already" in again.err


def test_a_rewritten_release_still_refuses_a_deploy_that_does_not_come_after_it(history: History) -> None:
    rewritten(history, (NOT_HELD, history.web))
    refused = order(history, NOT_HELD, "descends", history.api)
    assert refused.code == 1
    assert f"::error::{history.api} does not come after {history.web}" in refused.err


def test_the_releases_before_are_named_by_their_rewritten_ids(history: History) -> None:
    rewritten(history, (NOT_HELD, history.first), (ALSO_NOT_HELD, history.web))
    assert order(history, NOT_HELD, "before", ALSO_NOT_HELD).out.split() == [history.first, history.web]
    assert order(history, ALSO_NOT_HELD, "before", ALSO_NOT_HELD).out.split() == [history.web]


def test_a_commit_the_map_does_not_list_keeps_its_id(history: History) -> None:
    rewritten(history, (NOT_HELD, history.first))
    assert order(history, "", "current", NOT_HELD).out.split() == [history.first]
    kept = order(history, "", "current", history.web)
    assert (kept.code, kept.out.split(), kept.err) == (0, [history.web], "")
    assert order(history, "", "current", history.web[:8]).code == 1


def test_without_a_map_every_commit_keeps_its_id(history: History) -> None:
    assert order(history, "", "current", NOT_HELD).out.split() == [NOT_HELD]


def test_the_committed_map_pairs_full_ids_and_names_each_old_id_once() -> None:
    lines = REWRITTEN.read_text(encoding="utf-8").splitlines()
    rows = [line.split() for line in lines if not line.startswith("#")]
    assert all(len(row) == 2 and all(re.fullmatch(r"[0-9a-f]{40}", c) for c in row) for row in rows)
    befores = [before for before, _ in rows]
    assert len(befores) == len(set(befores)) == 1548
    assert not set(befores) & {after for _, after in rows}
    served_at_the_rewrite = "4de0bd3c6704b2d323ad0032ef067776bacf9404"
    assert dict(rows)[served_at_the_rewrite] == "fde932a74c6ba6246b355d54232c69a517930211"
