import re

from app.core.config import get_settings
from app.renderer.browser import BROWSER_FLAGS
from app.renderer.settings import BROWSER_PATH, RENDERER_PORT, RENDERS_AT_ONCE

from .test_release_wiring import DEPLOY, UNITS, read, service

UNIT = UNITS / "kv-renderer.service"
INSTALL = DEPLOY / "install_renderer.sh"
PRIVATE_RANGES = {"169.254.0.0/16", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "100.64.0.0/10"}
PAGE_HEAP = re.compile(r"--max-old-space-size=(\d+)")
BESIDE_EACH_PAGE_MB = 256
RENDERER_AT_REST_MB = 121
BOX_MB = 7800
BOX_IN_USE_MB = 2300
CLAMD_MB = 1400
SECOND_COLOUR_MB = 559
BUILD_ROOM_MB = 1024


def megabytes(value: list[str]) -> int:
    assert len(value) == 1 and value[0].endswith("M"), value
    return int(value[0][:-1])


def test_the_memory_ceiling_holds_every_render_at_once_and_leaves_the_box_room_for_a_release() -> None:
    unit = service(UNIT)
    heap = PAGE_HEAP.search(" ".join(BROWSER_FLAGS))
    assert heap is not None
    each = int(heap.group(1)) + BESIDE_EACH_PAGE_MB
    high, most = megabytes(unit["MemoryHigh"]), megabytes(unit["MemoryMax"])
    assert RENDERER_AT_REST_MB + RENDERS_AT_ONCE * each <= most
    assert RENDERER_AT_REST_MB + (RENDERS_AT_ONCE + 1) * each > most
    assert high < most
    others = BOX_IN_USE_MB - RENDERER_AT_REST_MB + CLAMD_MB + SECOND_COLOUR_MB
    assert others + most + BUILD_ROOM_MB <= BOX_MB


def test_the_renderer_is_sandboxed_as_the_fetcher_is_and_never_reads_the_api_s_secrets() -> None:
    unit = service(UNIT)
    assert (unit["DynamicUser"], unit["ProtectProc"], unit["ProtectSystem"]) == (
        ["yes"],
        ["invisible"],
        ["strict"],
    )
    for shared in ("User", "Group", "SupplementaryGroups"):
        assert shared not in unit, shared
    assert unit["EnvironmentFile"] == ["/opt/kalavigyan/renderer.env"]
    assert {"-/opt/kalavigyan/.env", "-/opt/kalavigyan/fetcher.env"} <= set(
        unit["InaccessiblePaths"][0].split()
    )
    assert set(unit["IPAddressDeny"][0].split()) >= PRIVATE_RANGES
    assert set(service(UNITS / "kv-fetcher.service")["IPAddressDeny"][0].split()) >= PRIVATE_RANGES
    assert unit["NoNewPrivileges"] == ["yes"] and unit["RestrictNamespaces"] == ["yes"]


def test_the_api_the_unit_and_the_renderer_agree_on_its_address_and_its_browser() -> None:
    unit = read(UNIT)
    assert (
        f"Environment=RENDERER_PORT={RENDERER_PORT}\n" in unit
        and "Environment=RENDERER_HOST=127.0.0.1\n" in unit
    )
    assert get_settings().renderer_url == f"http://127.0.0.1:{RENDERER_PORT}"
    assert f"Environment=RENDERER_BROWSER={BROWSER_PATH}\n" in unit
    assert BROWSER_PATH == "/opt/chrome-headless-shell/current/chrome-headless-shell"
    assert 'ln -sfn "$TARGET" "$BROWSERS/current.tmp"' in read(INSTALL)
