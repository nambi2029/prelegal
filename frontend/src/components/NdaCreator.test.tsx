import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { NdaCreator } from "@/components/NdaCreator";
import { loadStandardTerms } from "@/test/fixtures";

const standardTerms = loadStandardTerms();

afterEach(cleanup);

function preview() {
  return within(screen.getByRole("region", { name: "Agreement preview" }));
}

describe("NdaCreator", () => {
  it("defaults the effective date to today", async () => {
    render(<NdaCreator standardTerms={standardTerms} />);
    const today = new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(new Date());
    expect(await preview().findByText(today)).toBeTruthy();
  });

  it("shows typed values in the agreement preview", async () => {
    const user = userEvent.setup();
    render(<NdaCreator standardTerms={standardTerms} />);

    expect(preview().getByText("[State]")).toBeTruthy();

    await user.type(screen.getByLabelText("Governing law"), "Delaware");
    const [party1Company] = screen.getAllByLabelText("Company");
    await user.type(party1Company, "Acme Inc.");

    expect(preview().getByText("Delaware")).toBeTruthy();
    expect(preview().queryByText("[State]")).toBeNull();
    expect(preview().getByText("Acme Inc.")).toBeTruthy();
  });

  it("switches the MNDA term between fixed and open-ended", async () => {
    const user = userEvent.setup();
    render(<NdaCreator standardTerms={standardTerms} />);

    const years = screen.getByLabelText("MNDA term: number of years");
    await user.clear(years);
    await user.type(years, "3");
    expect(preview().getByText("Expires 3 years from Effective Date.")).toBeTruthy();

    await user.click(screen.getByLabelText("Continues until terminated"));
    expect(
      preview().getByText("Continues until terminated in accordance with the terms of the MNDA."),
    ).toBeTruthy();
    expect(years).toHaveProperty("disabled", true);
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
