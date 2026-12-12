"use client";

import { useState } from "react";

import { type NdaFormData, pdfFileName } from "@/lib/nda";
import type { StandardTerms } from "@/lib/standardTerms";

interface DownloadButtonProps {
  data: NdaFormData;
  standardTerms: StandardTerms;
}

type Status = "idle" | "generating" | "error";

export function DownloadButton({ data, standardTerms }: DownloadButtonProps) {
  const [status, setStatus] = useState<Status>("idle");

  async function download() {
    setStatus("generating");
    try {
      // The PDF renderer is large, so it is only loaded when first needed.
      const [{ pdf }, { NdaPdfDocument }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/NdaPdfDocument"),
      ]);
      const blob = await pdf(
        <NdaPdfDocument data={data} standardTerms={standardTerms} />,
      ).toBlob();

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = pdfFileName(data);
      link.click();
      // Give the browser a moment to start the download before releasing it.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus("idle");
    } catch (error) {
      console.error("PDF generation failed", error);
      setStatus("error");
    }
  }

  return (
    <div className="flex items-center gap-3">
      {status === "error" && (
        <p role="alert" className="text-sm text-red-700">
          The PDF couldn’t be created. Try again.
        </p>
      )}
      <button
        type="button"
        onClick={download}
        disabled={status === "generating"}
        className="rounded-md bg-pen px-4 py-2 text-sm font-medium text-white hover:bg-[#173f74] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pen disabled:cursor-wait disabled:opacity-70"
      >
        {status === "generating" ? "Creating PDF…" : "Download PDF"}
      </button>
    </div>
  );
}
