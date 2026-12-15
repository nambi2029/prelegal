"use client";

import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";

import {
  CHAT_GREETING,
  ChatError,
  type ChatMessage,
  MAX_MESSAGE_LENGTH,
  sendChat,
} from "@/lib/chat";
import type { NdaFormData } from "@/lib/nda";

interface NdaChatProps {
  data: NdaFormData;
  onChange: (data: NdaFormData) => void;
}

/** A freeform chat with the AI, which fills in the NDA from the user's answers. */
export function NdaChat({ data, onChange }: NdaChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([CHAT_GREETING]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Keep the latest message in view.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, pending]);

  async function send() {
    const content = draft.trim();
    if (!content || pending) return;

    const conversation: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(conversation);
    setDraft("");
    setError(null);
    setPending(true);

    try {
      const result = await sendChat(conversation, data);
      setMessages([...conversation, { role: "assistant", content: result.reply }]);
      onChange(result.document);
    } catch (caught) {
      // Take the message back out of the conversation, so it can be resent.
      setMessages(messages);
      setDraft(content);
      if (caught instanceof ChatError) {
        setError(caught.message);
      } else {
        console.error("Chat failed", caught);
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setPending(false);
      inputRef.current?.focus();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send();
  }

  // Enter sends; Shift+Enter starts a new line.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={logRef}
        role="log"
        aria-label="Conversation"
        aria-busy={pending}
        className="min-h-64 flex-1 space-y-3 overflow-y-auto py-4"
      >
        {messages.map((message, index) => (
          <Bubble key={index} message={message} />
        ))}
        {pending && (
          <p className="text-sm text-ink-muted" role="status">
            Assistant is typing…
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="flex items-end gap-2 border-t border-rule pt-4">
        <label htmlFor="chat-input" className="sr-only">
          Message
        </label>
        <textarea
          id="chat-input"
          ref={inputRef}
          rows={2}
          maxLength={MAX_MESSAGE_LENGTH}
          value={draft}
          placeholder="Type your answer…"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          className="block w-full resize-none rounded-md border border-rule bg-paper px-3 py-2 text-[15px] text-ink placeholder:text-ink-muted focus:border-brand-blue focus:outline-2 focus:outline-offset-1 focus:outline-brand-blue/30"
        />
        <button
          type="submit"
          disabled={pending || !draft.trim()}
          className="rounded-md bg-brand-purple px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-purple/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple disabled:cursor-not-allowed disabled:opacity-60"
        >
          Send
        </button>
      </form>
    </div>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  const fromUser = message.role === "user";
  return (
    <div className={`flex ${fromUser ? "justify-end" : "justify-start"}`}>
      <p
        className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-[15px] leading-6 whitespace-pre-wrap ${
          fromUser ? "bg-brand-blue/10 text-ink" : "bg-blotter text-ink"
        }`}
      >
        <span className="sr-only">{fromUser ? "You: " : "Assistant: "}</span>
        {message.content}
      </p>
    </div>
  );
}
