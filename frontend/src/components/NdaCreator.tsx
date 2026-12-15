"use client";

import { type ReactNode, startTransition, useEffect, useState } from "react";

import { DownloadButton } from "@/components/DownloadButton";
import { NdaChat } from "@/components/NdaChat";
import { NdaPreview } from "@/components/NdaPreview";
import { defaultNdaFormData, type NdaFormData, todayIsoDate } from "@/lib/nda";
import type { StandardTerms } from "@/lib/standardTerms";

interface NdaCreatorProps {
  standardTerms: StandardTerms;
  /** Extra controls for the right of the header, such as a sign-out button. */
  headerActions?: ReactNode;
}

export function NdaCreator({ standardTerms, headerActions }: NdaCreatorProps) {
  const [data, setData] = useState<NdaFormData>(defaultNdaFormData);

  // Default the Effective Date to today in the user's own time zone. This runs
  // after mount because "today" can't be baked into the prerendered page.
  useEffect(() => {
    startTransition(() => {
      setData((current) =>
        current.effectiveDate ? current : { ...current, effectiveDate: todayIsoDate() },
      );
    });
  }, []);

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-rule bg-paper px-5 py-3 sm:px-8">
        <div className="flex items-baseline gap-3">
          <span className="text-lg font-semibold tracking-tight">Prelegal</span>
          <h1 className="text-base text-ink-muted">Mutual NDA</h1>
        </div>
        <div className="flex items-center gap-2">
          <DownloadButton data={data} standardTerms={standardTerms} />
          {headerActions}
        </div>
      </header>

      <main className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(22rem,28rem)_1fr]">
        <section
          aria-labelledby="form-heading"
          className="flex flex-col border-b border-rule bg-paper px-5 py-8 sm:px-8 lg:sticky lg:top-[57px] lg:h-[calc(100vh-57px)] lg:border-r lg:border-b-0"
        >
          <h2 id="form-heading" className="text-2xl font-semibold tracking-tight">
            Draft your NDA
          </h2>
          <p className="mt-2 max-w-prose text-sm leading-6 text-ink-muted">
            Chat with the assistant about your agreement. It fills in the NDA as
            you answer, and anything still missing is highlighted.
          </p>
          <NdaChat data={data} onChange={setData} />
        </section>

        <section aria-label="Agreement preview" className="min-w-0 px-3 py-8 sm:px-8 lg:py-12">
          <NdaPreview data={data} standardTerms={standardTerms} />
        </section>
      </main>
    </div>
  );
}
