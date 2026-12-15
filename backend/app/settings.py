"""Runtime settings, read from environment variables."""

import os
from dataclasses import dataclass
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent

# Outside Docker, serve the frontend build from the same checkout.
DEFAULT_STATIC_DIR = BACKEND_DIR.parent / "frontend" / "out"
DEFAULT_DB_PATH = BACKEND_DIR / "prelegal.db"
DEFAULT_LLM_MODEL = "claude-opus-5-5"


@dataclass(frozen=True)
class Settings:
    db_path: Path
    """The SQLite database file. It is deleted and recreated at every start."""

    static_dir: Path
    """The exported frontend. If the folder is missing, only the API is served."""

    anthropic_api_key: str | None = None
    """The Anthropic API key for the AI chat. Without it, /api/chat returns 503."""

    llm_model: str = DEFAULT_LLM_MODEL
    """The Claude model the AI chat uses."""


def load_settings() -> Settings:
    return Settings(
        db_path=Path(os.environ.get("PRELEGAL_DB_PATH", DEFAULT_DB_PATH)),
        static_dir=Path(os.environ.get("PRELEGAL_STATIC_DIR", DEFAULT_STATIC_DIR)),
        anthropic_api_key=os.environ.get("ANTHROPIC_API_KEY") or None,
        llm_model=os.environ.get("PRELEGAL_LLM_MODEL") or DEFAULT_LLM_MODEL,
    )
