import { describe, expect, it } from "vitest";

import {
  buildCoverPage,
  defaultNdaFormData,
  describeConfidentialityTerm,
  describeMndaTerm,
  field,
  formatDate,
  formatYears,
  type NdaFormData,
  parseYears,
  pdfFileName,
  todayIsoDate,
} from "./nda";

function formData(overrides: Partial<NdaFormData> = {}): NdaFormData {
  return { ...defaultNdaFormData, ...overrides };
}

describe("field", () => {
  it("uses the trimmed value when present", () => {
    expect(field("  Delaware ", "[State]")).toEqual({ text: "Delaware", filled: true });
  });

  it("falls back to the placeholder when blank", () => {
    expect(field("   ", "[State]")).toEqual({ text: "[State]", filled: false });
  });
});

describe("parseYears", () => {
  it.each([
    ["1", 1],
    [" 3 ", 3],
    ["10", 10],
  ])("parses %j as %d", (input, expected) => {
    expect(parseYears(input)).toBe(expected);
  });

  it.each(["", "0", "-1", "1.5", "two", "2y", "1000", "1".repeat(25)])("rejects %j", (input) => {
    expect(parseYears(input)).toBeNull();
  });
});

describe("formatYears", () => {
  it("pluralises correctly", () => {
    expect(formatYears(1)).toBe("1 year");
    expect(formatYears(2)).toBe("2 years");
  });
});

describe("formatDate", () => {
  it("formats an ISO date in long form", () => {
    expect(formatDate("2026-12-11")).toBe("December 11, 2026");
  });

  it.each(["", "2026-13-01", "2026-02-30", "11/12/2026"])("rejects %j", (input) => {
    expect(formatDate(input)).toBeNull();
  });
});

describe("todayIsoDate", () => {
  it("uses the local calendar date with zero padding", () => {
    expect(todayIsoDate(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
});

describe("describeMndaTerm", () => {
  it("describes a fixed term", () => {
    expect(describeMndaTerm(formData({ mndaTermYears: "2" }))).toEqual({
      text: "Expires 2 years from Effective Date.",
      filled: true,
    });
  });

  it("flags a missing number of years", () => {
    const result = describeMndaTerm(formData({ mndaTermYears: "" }));
    expect(result.filled).toBe(false);
    expect(result.text).toBe("Expires [number of years] from Effective Date.");
  });

  it("describes an open-ended term regardless of years", () => {
    expect(
      describeMndaTerm(formData({ mndaTermType: "untilTerminated", mndaTermYears: "" })),
    ).toEqual({
      text: "Continues until terminated in accordance with the terms of the MNDA.",
      filled: true,
    });
  });
});

describe("describeConfidentialityTerm", () => {
  it("describes a fixed term with the trade secret carve-out", () => {
    const result = describeConfidentialityTerm(formData({ confidentialityYears: "1" }));
    expect(result.filled).toBe(true);
    expect(result.text).toMatch(/^1 year from Effective Date, but in the case of trade secrets/);
  });

  it("describes perpetual confidentiality", () => {
    expect(
      describeConfidentialityTerm(formData({ confidentialityTermType: "perpetual" })),
    ).toEqual({ text: "In perpetuity.", filled: true });
  });
});

describe("buildCoverPage", () => {
  function sectionValue(data: NdaFormData, heading: string) {
    const section = buildCoverPage(data).sections.find((s) => s.heading === heading);
    if (!section) throw new Error(`No cover page section named "${heading}"`);
    return section.value;
  }

  it("fills sections from the form", () => {
    const data = formData({
      effectiveDate: "2026-12-11",
      governingLaw: "Delaware",
      jurisdiction: "courts located in New Castle, DE",
    });
    expect(sectionValue(data, "Effective Date")).toEqual({
      text: "December 11, 2026",
      filled: true,
    });
    expect(sectionValue(data, "Governing Law")).toEqual({ text: "Delaware", filled: true });
    expect(sectionValue(data, "Jurisdiction").text).toBe("courts located in New Castle, DE");
  });

  it("uses placeholders for missing required values", () => {
    const data = formData();
    expect(sectionValue(data, "Effective Date")).toEqual({
      text: "[Effective date]",
      filled: false,
    });
    expect(sectionValue(data, "Governing Law").filled).toBe(false);
  });

  it("treats empty modifications as none", () => {
    expect(sectionValue(formData(), "MNDA Modifications")).toEqual({
      text: "None.",
      filled: true,
    });
  });

  it("places each party's details in its own column and leaves signing rows blank", () => {
    const { parties } = buildCoverPage(
      formData({
        party1: { name: "Ada", title: "CEO", company: "Acme", noticeAddress: "ada@acme.test" },
        party2: { name: "", title: "", company: "Globex", noticeAddress: "" },
      }),
    );
    const row = (label: string) => parties.find((p) => p.label === label);

    expect(row("Company")?.values).toEqual([
      { text: "Acme", filled: true },
      { text: "Globex", filled: true },
    ]);
    expect(row("Print Name")?.values?.[1]).toEqual({ text: "", filled: false });
    expect(row("Signature")?.values).toBeNull();
    expect(row("Date")?.values).toBeNull();
  });
});

describe("pdfFileName", () => {
  it("includes both company names", () => {
    const data = formData({
      party1: { ...defaultNdaFormData.party1, company: "Acme, Inc." },
      party2: { ...defaultNdaFormData.party2, company: "Globex" },
    });
    expect(pdfFileName(data)).toBe("Mutual-NDA_Acme-Inc_Globex.pdf");
  });

  it("falls back to a generic name", () => {
    expect(pdfFileName(formData())).toBe("Mutual-NDA.pdf");
  });
});
