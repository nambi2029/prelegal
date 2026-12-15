import { afterEach, describe, expect, it, vi } from "vitest";

import { CHAT_GREETING, CHAT_PATH, ChatError, sendChat } from "@/lib/chat";
import { defaultNdaFormData } from "@/lib/nda";
import { jsonResponse, mockFetch, requestBody } from "@/test/chat";

afterEach(() => {
  vi.unstubAllGlobals();
});

const messages = [CHAT_GREETING, { role: "user" as const, content: "Acme and Globex" }];

describe("sendChat", () => {
  it("posts the conversation and document, and returns the result", async () => {
    const document = { ...defaultNdaFormData, governingLaw: "Delaware" };
    const fetchMock = mockFetch(jsonResponse({ reply: "Thanks!", document }));

    const result = await sendChat(messages, defaultNdaFormData);

    expect(result).toEqual({ reply: "Thanks!", document });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(CHAT_PATH);
    expect(fetchMock.mock.calls[0][1]?.method).toBe("POST");
    expect(requestBody(fetchMock)).toEqual({ messages, document: defaultNdaFormData });
  });

  it("uses the server's error detail when there is one", async () => {
    mockFetch(jsonResponse({ detail: "ANTHROPIC_API_KEY is missing." }, 503));
    await expect(sendChat(messages, defaultNdaFormData)).rejects.toEqual(
      new ChatError("ANTHROPIC_API_KEY is missing."),
    );
  });

  it("falls back to a generic message for errors that aren't JSON", async () => {
    mockFetch(new Response("<html>Bad gateway</html>", { status: 502 }));
    await expect(sendChat(messages, defaultNdaFormData)).rejects.toThrow(/try again/);
  });

  it("explains when the server can't be reached", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockRejectedValue(new TypeError("Failed")));
    await expect(sendChat(messages, defaultNdaFormData)).rejects.toThrow(
      /Couldn’t reach the server/,
    );
  });
});
