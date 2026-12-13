"""The FastAPI app: the API under /api, and the exported frontend at /."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.api.router import api_router
from app.db import init_db
from app.llm import AnthropicChatModel, ChatModel
from app.settings import Settings, load_settings


def create_app(settings: Settings | None = None, chat_model: ChatModel | None = None) -> FastAPI:
    """Builds the app. Tests pass a stand-in `chat_model` instead of Claude."""
    settings = settings or load_settings()
    if chat_model is None and settings.anthropic_api_key:
        chat_model = AnthropicChatModel(settings.anthropic_api_key, settings.llm_model)

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        init_db(settings.db_path)
        yield

    app = FastAPI(title="Prelegal", lifespan=lifespan)
    app.state.settings = settings
    app.state.chat_model = chat_model
    app.include_router(api_router)

    # Mounted last, so the /api routes above always take precedence.
    if settings.static_dir.is_dir():
        app.mount("/", StaticFiles(directory=settings.static_dir, html=True), name="frontend")

    return app


app = create_app()
