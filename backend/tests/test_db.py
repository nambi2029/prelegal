import sqlite3
from contextlib import closing
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.db import connect, init_db
from app.main import create_app
from app.settings import Settings, load_settings


def user_columns(db_path: Path) -> list[str]:
    with closing(connect(db_path)) as connection:
        return [row["name"] for row in connection.execute("PRAGMA table_info(users)")]


def add_user(db_path: Path, email: str) -> None:
    with closing(connect(db_path)) as connection:
        connection.execute(
            "INSERT INTO users (email, password_hash) VALUES (?, ?)", (email, "x")
        )
        connection.commit()


def count_users(db_path: Path) -> int:
    with closing(connect(db_path)) as connection:
        return connection.execute("SELECT COUNT(*) FROM users").fetchone()[0]


def test_startup_creates_the_users_table(client: TestClient, settings: Settings) -> None:
    assert settings.db_path.exists()
    assert user_columns(settings.db_path) == ["id", "email", "password_hash", "created_at"]


def test_new_user_gets_a_created_at_time(client: TestClient, settings: Settings) -> None:
    add_user(settings.db_path, "ada@example.com")
    with closing(connect(settings.db_path)) as connection:
        row = connection.execute("SELECT * FROM users").fetchone()
    assert row["id"] == 1
    assert row["created_at"]


def test_emails_are_unique(client: TestClient, settings: Settings) -> None:
    add_user(settings.db_path, "ada@example.com")
    with pytest.raises(sqlite3.IntegrityError):
        add_user(settings.db_path, "ada@example.com")


def test_every_start_begins_with_an_empty_database(settings: Settings) -> None:
    with TestClient(create_app(settings)):
        add_user(settings.db_path, "ada@example.com")
        assert count_users(settings.db_path) == 1

    with TestClient(create_app(settings)):
        assert count_users(settings.db_path) == 0


def test_init_db_replaces_a_database_that_is_not_ours(tmp_path: Path) -> None:
    db_path = tmp_path / "prelegal.db"
    db_path.write_bytes(b"not a database")
    init_db(db_path)
    assert user_columns(db_path) == ["id", "email", "password_hash", "created_at"]


def test_settings_come_from_the_environment(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("PRELEGAL_DB_PATH", str(tmp_path / "x.db"))
    monkeypatch.setenv("PRELEGAL_STATIC_DIR", str(tmp_path / "static"))
    settings = load_settings()
    assert settings.db_path == tmp_path / "x.db"
    assert settings.static_dir == tmp_path / "static"
