from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.settings import Settings


def test_health(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


@pytest.mark.parametrize("method", ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
@pytest.mark.parametrize("path", ["/api", "/api/", "/api/does-not-exist", "/api/a/b"])
def test_unknown_api_paths_are_json_404s(client: TestClient, method: str, path: str) -> None:
    response = client.request(method, path)
    assert response.status_code == 404
    assert response.json() == {"detail": "Not found"}


def test_head_on_unknown_api_path_is_a_404(client: TestClient) -> None:
    response = client.head("/api/does-not-exist")
    assert response.status_code == 404
    assert response.headers["content-type"] == "application/json"


def test_health_still_wins_over_the_catch_all(client: TestClient) -> None:
    assert client.get("/api/health").json() == {"status": "ok"}


def test_api_works_without_a_frontend_build(tmp_path: Path) -> None:
    settings = Settings(db_path=tmp_path / "prelegal.db", static_dir=tmp_path / "missing")
    with TestClient(create_app(settings)) as client:
        assert client.get("/api/health").json() == {"status": "ok"}
        assert client.get("/").status_code == 404
