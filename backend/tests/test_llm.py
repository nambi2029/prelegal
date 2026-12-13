from types import SimpleNamespace
from typing import Any

import anthropic
import httpx2
import pytest

from app.llm import AnthropicChatModel, ChatModelError
from app.nda_chat import ChatTurn
from app.settings import Settings, load_settings
from tests.chat_helpers import no_updates

TURN = ChatTurn(reply="Hi!", updates=no_updates(governing_law="Delaware"))
MESSAGES: list[Any] = [{"role": "user", "content": "Hello"}]


class FakeMessages:
    def __init__(self, response: Any = None, error: Exception | None = None) -> None:
        self.response = response
        self.error = error
        self.kwargs: dict[str, Any] = {}

    def parse(self, **kwargs: Any) -> Any:
        self.kwargs = kwargs
        if self.error:
            raise self.error
        return self.response


def model_with(messages: FakeMessages) -> AnthropicChatModel:
    model = AnthropicChatModel(api_key="test-key", model="claude-test")
    model._client = SimpleNamespace(beta=SimpleNamespace(messages=messages))  # type: ignore[assignment]
    return model


def test_respond_uses_structured_outputs() -> None:
    messages = FakeMessages(SimpleNamespace(stop_reason="end_turn", parsed_output=TURN))
    assert model_with(messages).respond("system prompt", MESSAGES) == TURN
    assert messages.kwargs["model"] == "claude-test"
    assert messages.kwargs["system"] == "system prompt"
    assert messages.kwargs["messages"] == MESSAGES
    assert messages.kwargs["output_format"] is ChatTurn
    assert messages.kwargs["fallbacks"] == "default"


def test_refusal_is_an_error() -> None:
    messages = FakeMessages(SimpleNamespace(stop_reason="refusal", parsed_output=None))
    with pytest.raises(ChatModelError, match="declined"):
        model_with(messages).respond("s", MESSAGES)


def test_missing_output_is_an_error() -> None:
    messages = FakeMessages(SimpleNamespace(stop_reason="max_tokens", parsed_output=None))
    with pytest.raises(ChatModelError, match="max_tokens"):
        model_with(messages).respond("s", MESSAGES)


def test_api_errors_become_chat_model_errors() -> None:
    request = httpx2.Request("POST", "https://api.anthropic.com/v1/messages")
    error = anthropic.APIConnectionError(request=request)
    with pytest.raises(ChatModelError):
        model_with(FakeMessages(error=error)).respond("s", MESSAGES)


def test_settings_read_the_api_key_and_model(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ANTHROPIC_API_KEY", "sk-test")
    monkeypatch.setenv("PRELEGAL_LLM_MODEL", "claude-other")
    settings = load_settings()
    assert settings.anthropic_api_key == "sk-test"
    assert settings.llm_model == "claude-other"


def test_settings_default_to_no_key_and_opus(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ANTHROPIC_API_KEY", "")
    monkeypatch.delenv("PRELEGAL_LLM_MODEL", raising=False)
    settings = load_settings()
    assert settings.anthropic_api_key is None
    assert settings.llm_model == Settings.llm_model == "claude-opus-5-5"
