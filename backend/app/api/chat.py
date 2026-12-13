"""POST /api/chat: one turn of the Mutual NDA drafting conversation."""

import logging
from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from app.llm import ChatMessage, ChatModel, ChatModelError
from app.nda_chat import NdaDocument, apply_updates, build_system_prompt

logger = logging.getLogger(__name__)

router = APIRouter()

MAX_MESSAGES = 100
MAX_MESSAGE_LENGTH = 4000  # Matches frontend/src/lib/chat.ts


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=MAX_MESSAGE_LENGTH)


class ChatRequest(BaseModel):
    messages: list[Message] = Field(min_length=1, max_length=MAX_MESSAGES)
    document: NdaDocument


class ChatResponse(BaseModel):
    reply: str
    document: NdaDocument


def get_chat_model(request: Request) -> ChatModel:
    chat_model: ChatModel | None = request.app.state.chat_model
    if chat_model is None:
        raise HTTPException(
            status_code=503,
            detail="The AI assistant isn't set up: ANTHROPIC_API_KEY is missing.",
        )
    return chat_model


def _conversation(messages: list[Message]) -> list[ChatMessage]:
    """The messages to send: the conversation must start with the user.

    There is always a user message, because `chat` checks the last one first.
    """
    start = next(i for i, message in enumerate(messages) if message.role == "user")
    return [{"role": m.role, "content": m.content} for m in messages[start:]]


@router.post("/chat")
def chat(body: ChatRequest, chat_model: ChatModel = Depends(get_chat_model)) -> ChatResponse:
    if body.messages[-1].role != "user":
        raise HTTPException(status_code=422, detail="The last message must be from the user.")

    system = build_system_prompt(body.document, date.today())
    try:
        turn = chat_model.respond(system, _conversation(body.messages))
    except ChatModelError:
        logger.exception("The chat model failed")
        raise HTTPException(
            status_code=502,
            detail="The AI assistant couldn't answer just now. Please try again.",
        ) from None

    return ChatResponse(reply=turn.reply, document=apply_updates(body.document, turn.updates))
