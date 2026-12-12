import { describe, expect, it } from "vitest";

import { loadStandardTerms } from "@/test/fixtures";

import { parseInline, parseStandardTerms } from "./standardTerms";

describe("parseInline", () => {
  it("returns plain text as a single segment", () => {
    expect(parseInline("Hello world.")).toEqual([{ type: "text", text: "Hello world." }]);
  });

  it("splits bold text, cover page terms and links", () => {
    expect(
      parseInline(
        'A (“**MNDA**”) for the <span class="coverpage_link">Purpose</span>, see [site](https://example.com).',
      ),
    ).toEqual([
      { type: "text", text: "A (“" },
      { type: "bold", text: "MNDA" },
      { type: "text", text: "”) for the " },
      { type: "term", text: "Purpose" },
      { type: "text", text: ", see " },
      { type: "link", text: "site", href: "https://example.com" },
      { type: "text", text: "." },
    ]);
  });
});

describe("parseStandardTerms", () => {
  it("parses headings, numbered clauses and the footer", () => {
    const terms = parseStandardTerms(
      [
        "# Standard Terms",
        "",
        "1. **Introduction**. Uses the <span class=\"coverpage_link\">Purpose</span>.",
        "",
        "2. **Disclaimer**. AS IS.",
        "",
        "Free to use under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).",
      ].join("\n"),
    );

    expect(terms.title).toBe("Standard Terms");
    expect(terms.clauses).toEqual([
      {
        number: 1,
        title: "Introduction",
        body: [
          { type: "text", text: "Uses the " },
          { type: "term", text: "Purpose" },
          { type: "text", text: "." },
        ],
      },
      { number: 2, title: "Disclaimer", body: [{ type: "text", text: "AS IS." }] },
    ]);
    expect(terms.footer).toContainEqual({
      type: "link",
      text: "CC BY 4.0",
      href: "https://creativecommons.org/licenses/by/4.0/",
    });
  });

  it("throws when the document has no clauses", () => {
    expect(() => parseStandardTerms("# Standard Terms\n\nNothing here.")).toThrow(
      /Could not parse/,
    );
  });

  it("parses the repository's Mutual NDA template", () => {
    const terms = loadStandardTerms();

    expect(terms.clauses).toHaveLength(11);
    expect(terms.clauses.map((c) => c.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(terms.clauses[8].title).toBe("Governing Law and Jurisdiction");
    expect(terms.clauses[8].body).toContainEqual({ type: "term", text: "Governing Law" });

    const allText = JSON.stringify(terms);
    expect(allText).not.toContain("<span");
    expect(allText).not.toContain("**");
  });
});
