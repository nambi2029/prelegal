from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.settings import Settings


@pytest.fixture
def static_dir(tmp_path: Path) -> Path:
    """A stand-in for the exported frontend (frontend/out)."""
    out = tmp_path / "out"
    (out / "login").mkdir(parents=True)
    (out / "index.html").write_text("<h1>home page</h1>")
    (out / "login" / "index.html").write_text("<h1>login page</h1>")
    (out / "404.html").write_text("<h1>not found page</h1>")
    return out


@pytest.fixture
def settings(tmp_path: Path, static_dir: Path) -> Settings:
    return Settings(db_path=tmp_path / "data" / "prelegal.db", static_dir=static_dir)


@pytest.fixture
def client(settings: Settings) -> Iterator[TestClient]:
    # Entering the client runs the app's startup, which creates the database.
    with TestClient(create_app(settings)) as test_client:
        yield test_client
