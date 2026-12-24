import re

from app.core.config import get_settings

from .test_release_wiring import DEPLOY, read

INSTALL = DEPLOY / "install_scanner.sh"


def shell_value(name: str) -> str:
    found = re.search(rf"^{name}=(.+)$", read(INSTALL), re.MULTILINE)
    assert found is not None, name
    return found.group(1).strip("'\"")


def test_the_scanner_is_clamd_from_ubuntu_s_packages_at_the_socket_the_api_reads() -> None:
    script = read(INSTALL)
    assert shell_value("PACKAGES") == "(clamav-daemon clamav-freshclam clamdscan)"
    assert shell_value("SOCKET") == get_settings().malware_scan_socket == "/var/run/clamav/clamd.ctl"
    assert 'grep -q "^LocalSocket ${SOCKET}\\$" "$CONF"' in script
    assert "apt-get install -y --no-install-recommends" in script
