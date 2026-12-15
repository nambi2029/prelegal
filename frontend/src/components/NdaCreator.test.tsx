import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NdaCreator } from "@/components/NdaCreator";
import { defaultNdaFormData, todayIsoDate } from "@/lib/nda";
import { jsonResponse, mockFetch, requestBody } from "@/test/chat";
import { loadStandardTerms } from "@/test/fixtures";

const standardTerms = loadStandardTerms();

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function preview() {
  return within(screen.getByRole("region", { name: "Agreement preview" }));
}

describe("NdaCreator", () => {
  it("defaults the effective date to today", async () => {
    render(<NdaCreator standardTerms={standardTerms} />);
    const today = new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(new Date());
    expect(await preview().findByText(today)).toBeTruthy();
  });

  it("fills the agreement preview from the chat's replies", async () => {
    const user = userEvent.setup();
    const fetchMock = mockFetch(
      jsonResponse({
        reply: "Great. Which state's law should govern?",
        document: {
          ...defaultNdaFormData,
          effectiveDate: todayIsoDate(),
          mndaTermType: "untilTerminated",
          governingLaw: "Delaware",
          party1: { ...defaultNdaFormData.party1, company: "Acme Inc." },
        },
      }),
    );
    render(<NdaCreator standardTerms={standardTerms} />);
    expect(preview().getByText("[State]")).toBeTruthy();

    await user.type(screen.getByLabelText("Message"), "Acme Inc., Delaware law{Enter}");

    expect(await preview().findByText("Delaware")).toBeTruthy();
    expect(preview().queryByText("[State]")).toBeNull();
    expect(preview().getByText("Acme Inc.")).toBeTruthy();
    expect(
      preview().getByText("Continues until terminated in accordance with the terms of the MNDA."),
    ).toBeTruthy();
    // The chat sends the current document, including today's effective date.
    expect(requestBody(fetchMock).document.effectiveDate).toBe(todayIsoDate());
  });

  it("includes every Standard Terms clause", () => {
    render(<NdaCreator standardTerms={standardTerms} />);
    for (const clause of standardTerms.clauses) {
      expect(preview().getByText(clause.title)).toBeTruthy();
    }
  });

  it("shows extra header actions next to the download button", () => {
    render(
      <NdaCreator
        standardTerms={standardTerms}
        headerActions={<button type="button">Sign out</button>}
      />,
    );
    const header = within(screen.getByRole("banner"));
    expect(header.getByRole("button", { name: "Download PDF" })).toBeTruthy();
    expect(header.getByRole("button", { name: "Sign out" })).toBeTruthy();
  });
});
