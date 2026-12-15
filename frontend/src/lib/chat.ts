/**
 * The AI drafting chat: one call to the backend's `POST /api/chat` per turn.
 *
 * The backend is stateless: each call sends the whole conversation and the
 * document so far, and returns the assistant's reply with the updated document.
 */

import type { NdaFormData } from "@/lib/nda";

export const CHAT_PATH = "/api/chat";

/** Matches the backend's limit on a single message. */
export const MAX_MESSAGE_LENGTH = 4000;

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatResult {
  reply: string;
  document: NdaFormData;
}

/** The opening message. It is shown without calling the backend. */
export const CHAT_GREETING: ChatMessage = {
  role: "assistant",
  content:
    "Hi! I’ll help you draft a Mutual NDA. To start, who are the two companies " +
    "signing it, and why are you sharing confidential information?",
};

/** A failed turn, with a message that can be shown to the user. */
export class ChatError extends Error {}

const FALLBACK_ERROR = "The assistant couldn’t answer just now. Please try again.";

async function errorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (body && typeof body === "object" && "detail" in body && typeof body.detail === "string") {
      return body.detail;
    }
  } catch {
    // Not JSON (e.g. a proxy error page): fall through to the generic message.
  }
  return FALLBACK_ERROR;
}

export async function sendChat(
  messages: ChatMessage[],
  document: NdaFormData,
): Promise<ChatResult> {
  let response: Response;
  try {
    response = await fetch(CHAT_PATH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, document }),
    });
  } catch {
    throw new ChatError("Couldn’t reach the server. Check your connection and try again.");
  }

  if (!response.ok) throw new ChatError(await errorMessage(response));
  return (await response.json()) as ChatResult;
}
