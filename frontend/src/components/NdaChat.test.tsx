import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NdaChat } from "@/components/NdaChat";
import { CHAT_GREETING } from "@/lib/chat";
import { defaultNdaFormData } from "@/lib/nda";
import { jsonResponse, mockFetch, requestBody } from "@/test/chat";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function conversation() {
  return within(screen.getByRole("log", { name: "Conversation" }));
}

const updated = { ...defaultNdaFormData, governingLaw: "Delaware" };

describe("NdaChat", () => {
  it("opens with the assistant's greeting, without calling the server", () => {
    const fetchMock = mockFetch();
    render(<NdaChat data={defaultNdaFormData} onChange={vi.fn()} />);
    expect(conversation().getByText(CHAT_GREETING.content)).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends a message, shows the reply and passes on the updated document", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const fetchMock = mockFetch(jsonResponse({ reply: "Noted: Delaware law.", document: updated }));
    render(<NdaChat data={defaultNdaFormData} onChange={onChange} />);

    await user.type(screen.getByLabelText("Message"), "Delaware law please");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await conversation().findByText("Noted: Delaware law.")).toBeTruthy();
    expect(conversation().getByText("Delaware law please")).toBeTruthy();
    expect(onChange).toHaveBeenCalledWith(updated);
    expect(screen.getByLabelText("Message")).toHaveProperty("value", "");
    expect(requestBody(fetchMock)).toEqual({
      messages: [CHAT_GREETING, { role: "user", content: "Delaware law please" }],
      document: defaultNdaFormData,
    });
  });

  it("sends with Enter, and Shift+Enter adds a new line", async () => {
    const user = userEvent.setup();
    const fetchMock = mockFetch(jsonResponse({ reply: "Got it.", document: updated }));
    render(<NdaChat data={defaultNdaFormData} onChange={vi.fn()} />);

    const input = screen.getByLabelText("Message");
    await user.type(input, "Line one{Shift>}{Enter}{/Shift}Line two");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(input).toHaveProperty("value", "Line one\nLine two");

    await user.type(input, "{Enter}");
    expect(await conversation().findByText("Got it.")).toBeTruthy();
    expect(requestBody(fetchMock).messages.at(-1)).toEqual({
      role: "user",
      content: "Line one\nLine two",
    });
  });

  it("doesn't send an empty message", async () => {
    const user = userEvent.setup();
    const fetchMock = mockFetch();
    render(<NdaChat data={defaultNdaFormData} onChange={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Send" })).toHaveProperty("disabled", true);
    await user.type(screen.getByLabelText("Message"), "   {Enter}");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows a typing indicator while waiting for the reply", async () => {
    const user = userEvent.setup();
    let respond: (response: Response) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(() => new Promise((resolve) => (respond = resolve))),
    );
    render(<NdaChat data={defaultNdaFormData} onChange={vi.fn()} />);

    await user.type(screen.getByLabelText("Message"), "Hello{Enter}");
    expect(screen.getByRole("status").textContent).toMatch(/typing/);
    expect(screen.getByRole("button", { name: "Send" })).toHaveProperty("disabled", true);

    respond(jsonResponse({ reply: "Hi there.", document: updated }));
    expect(await conversation().findByText("Hi there.")).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("on failure, shows the error and puts the message back to resend", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    mockFetch(
      jsonResponse({ detail: "The AI assistant couldn't answer just now." }, 502),
      jsonResponse({ reply: "Second time lucky.", document: updated }),
    );
    render(<NdaChat data={defaultNdaFormData} onChange={onChange} />);

    await user.type(screen.getByLabelText("Message"), "Acme and Globex{Enter}");

    expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't answer/);
    expect(conversation().queryByText("Acme and Globex")).toBeNull();
    expect(screen.getByLabelText("Message")).toHaveProperty("value", "Acme and Globex");
    expect(onChange).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(await conversation().findByText("Second time lucky.")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
