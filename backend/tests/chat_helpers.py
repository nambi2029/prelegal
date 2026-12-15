"""Stand-ins for the chat model, and sample chat data."""

from typing import Any

from app.llm import ChatMessage
from app.nda_chat import ChatTurn, NdaUpdates, PartyUpdate


def party_update(**changes: str) -> PartyUpdate:
    """A `PartyUpdate` with every field null, apart from `changes`."""
    fields: dict[str, str | None] = {name: None for name in PartyUpdate.model_fields}
    fields.update(changes)
    return PartyUpdate(**fields)


def no_updates(**changes: Any) -> NdaUpdates:
    """`NdaUpdates` with every field null, apart from `changes`."""
    fields: dict[str, Any] = {name: None for name in NdaUpdates.model_fields}
    fields.update(changes)
    return NdaUpdates(**fields)


def document_json(**changes: Any) -> dict[str, Any]:
    """A request `document`, as the frontend sends it (camelCase)."""
    party = {"name": "", "title": "", "company": "", "noticeAddress": ""}
    document: dict[str, Any] = {
        "purpose": "Evaluating whether to enter into a business relationship with the other party.",
        "effectiveDate": "2026-12-12",
        "mndaTermType": "expires",
        "mndaTermYears": "1",
        "confidentialityTermType": "years",
        "confidentialityYears": "1",
        "governingLaw": "",
        "jurisdiction": "",
        "modifications": "",
        "party1": dict(party),
        "party2": dict(party),
    }
    document.update(changes)
    return document


class FakeChatModel:
    """Returns a fixed turn (or raises) and records what it was asked."""

    def __init__(self, turn: ChatTurn | None = None, error: Exception | None = None) -> None:
        self.turn = turn or ChatTurn(reply="Hello!", updates=no_updates())
        self.error = error
        self.calls: list[tuple[str, list[ChatMessage]]] = []

    def respond(self, system: str, messages: list[ChatMessage]) -> ChatTurn:
        self.calls.append((system, messages))
        if self.error:
            raise self.error
        return self.turn
