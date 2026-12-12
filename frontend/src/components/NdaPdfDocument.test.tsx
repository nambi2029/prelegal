// @vitest-environment node
import { renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";

import { NdaPdfDocument } from "@/components/NdaPdfDocument";
import { defaultNdaFormData } from "@/lib/nda";
import { loadStandardTerms } from "@/test/fixtures";

const standardTerms = loadStandardTerms();

describe("NdaPdfDocument", () => {
  it("renders a multi-page PDF, including very long free text", async () => {
    const buffer = await renderToBuffer(
      <NdaPdfDocument
        data={{
          ...defaultNdaFormData,
          effectiveDate: "2026-12-11",
          governingLaw: "Delaware",
          modifications: "Section 8 is deleted.\n".repeat(80),
          party1: { name: "Ada", title: "CEO", company: "Acme", noticeAddress: "ada@acme.test" },
        }}
        standardTerms={standardTerms}
      />,
    );

    const pdf = buffer.toString("latin1");
    expect(pdf.startsWith("%PDF-")).toBe(true);
    expect(pdf.match(/\/Type \/Page\b/g)?.length).toBeGreaterThanOrEqual(2);
  }, 30_000);
});
