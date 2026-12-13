"""The chat model behind /api/chat, kept behind a small interface for testing."""

from typing import Literal, Protocol, TypedDict

import anthropic

from app.nda_chat import ChatTurn


class ChatMessage(TypedDict):
    role: Literal["user", "assistant"]
    content: str


class ChatModelError(Exception):
    """The model could not produce a usable reply."""


class ChatModel(Protocol):
    def respond(self, system: str, messages: list[ChatMessage]) -> ChatTurn: ...


class AnthropicChatModel:
    """Claude, answering with a `ChatTurn` through Structured Outputs."""

    def __init__(self, api_key: str, model: str) -> None:
        # A chat turn should take seconds: fail fast rather than leave the user
        # watching "typing…" for the SDK's default 10 minutes.
        self._client = anthropic.Anthropic(api_key=api_key, timeout=60, max_retries=1)
        self._model = model

    def respond(self, system: str, messages: list[ChatMessage]) -> ChatTurn:
        try:
            response = self._client.beta.messages.parse(
                model=self._model,
                max_tokens=16000,
                system=system,
                messages=messages,
                output_format=ChatTurn,
                # A chat turn is simple; low effort keeps replies quick.
                output_config={"effort": "low"},
                # If a safety classifier declines, the API retries on a fallback model.
                betas=["server-side-fallback-2026-07-01"],
                fallbacks="default",
            )
        except anthropic.APIError as error:
            raise ChatModelError(f"The model request failed: {error}") from error

        if response.stop_reason == "refusal":
            raise ChatModelError("The model declined to answer.")
        if response.parsed_output is None:
            raise ChatModelError(f"The model gave no reply (stop reason: {response.stop_reason}).")
        return response.parsed_output
