import json
import re
from pathlib import Path
from typing import Any

from fastapi.routing import iter_route_contexts

from app.main import create_app

REPO = Path(__file__).resolve().parents[2]
DEPLOY = REPO / "infra" / "deploy"
LOGS = DEPLOY / "logs"
LINK_TOKEN = "Qx7_r2-LmP9sTu4VwXy8Za1Bc3De5Fg6"


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def agent_files() -> list[dict[str, Any]]:
    config = json.loads(read(LOGS / "cloudwatch-agent.json"))
    return config["logs"]["logs_collected"]["files"]["collect_list"]


def token_paths() -> list[str]:
    templates = {route.path for route in iter_route_contexts(create_app().routes) if "{token}" in route.path}
    assert templates, "the app serves no capability-token route"
    return [re.sub(r"\{[^}]+\}", "csl", path.replace("{token}", LINK_TOKEN)) for path in sorted(templates)]


def nginx_logged(path: str) -> str:
    found = re.search(r'"~(.+?)" "(.+?)";', read(LOGS / "nginx.conf"))
    assert found is not None
    pattern = found.group(1).replace("(?<", "(?P<")
    value = re.sub(r"\$\{(\w+)\}", r"\\g<\1>", found.group(2))
    return re.sub(pattern, value, path) if re.match(pattern, path) else path


def test_the_nginx_access_log_masks_every_capability_token_and_keeps_other_paths() -> None:
    for path in token_paths():
        logged = nginx_logged(path)
        assert LINK_TOKEN not in logged, path
        assert "[redacted]" in logged, path
    assert nginx_logged("/api/crafts/Kutch-Ajrakh/page") == "/api/crafts/Kutch-Ajrakh/page"
    assert nginx_logged("/api/upload-links/abc/picture") == "/api/upload-links/[redacted]/picture"


def test_the_shipped_nginx_lines_carry_no_query_string_address_referrer_or_body() -> None:
    form = re.search(r"log_format kalavigyan escape=json '(.+)';", read(LOGS / "nginx.conf"))
    assert form is not None
    assert "$kv_logged_path" in form.group(1)
    for leak in (
        '$request"',
        "$request_uri",
        "$args",
        "$query_string",
        "$remote_addr",
        "$http_referer",
        "$http_x_forwarded_for",
        "$request_body",
        "$http_authorization",
        "$http_cookie",
    ):
        assert leak not in form.group(1), leak
    [errors] = [item for item in agent_files() if item["file_path"] == "/var/log/nginx/error.log"]
    [dropped] = errors["filters"]
    assert dropped["type"] == "exclude"
    for path in token_paths():
        assert re.search(dropped["expression"], f'request: "GET {path} HTTP/1.1"'), path
