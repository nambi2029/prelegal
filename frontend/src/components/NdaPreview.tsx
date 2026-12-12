import { buildCoverPage, COVER_PAGE_TEXT, type Field, type NdaFormData } from "@/lib/nda";
import type { Segment, StandardTerms } from "@/lib/standardTerms";

interface NdaPreviewProps {
  data: NdaFormData;
  standardTerms: StandardTerms;
}

/** The completed agreement as HTML. Mirrors `NdaPdfDocument`. */
export function NdaPreview({ data, standardTerms }: NdaPreviewProps) {
  const coverPage = buildCoverPage(data);

  return (
    <article className="mx-auto max-w-[8.5in] bg-paper wrap-break-word px-6 py-10 font-serif text-[15px] leading-7 shadow-[0_1px_2px_rgb(28_42_58/0.12),0_8px_24px_-12px_rgb(28_42_58/0.25)] sm:px-14 sm:py-16">
      <h2 className="text-center text-[28px] leading-tight font-semibold">
        {COVER_PAGE_TEXT.title}
      </h2>
      <p className="mt-6">
        <Segments segments={COVER_PAGE_TEXT.intro} />
      </p>

      <dl className="mt-8 divide-y divide-rule border-y border-rule">
        {coverPage.sections.map((section) => (
          <div key={section.heading} className="grid gap-x-6 py-3 sm:grid-cols-[11rem_1fr]">
            <dt>
              <span className="font-semibold">{section.heading}</span>
              {section.label && (
                <span className="block text-[13px] leading-5 text-ink-muted">
                  {section.label}
                </span>
              )}
            </dt>
            <dd className="mt-1 whitespace-pre-wrap sm:mt-0">
              <Value field={section.value} />
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-8">{COVER_PAGE_TEXT.signingStatement}</p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[28rem] border-collapse text-left">
          <thead>
            <tr>
              <th scope="col" className="w-[28%]">
                <span className="sr-only">Detail</span>
              </th>
              {COVER_PAGE_TEXT.partyColumns.map((party) => (
                <th key={party} scope="col" className="px-3 pb-2 font-semibold">
                  {party}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {coverPage.parties.map((row) => (
              <tr key={row.label} className="border-t border-rule align-top">
                <th scope="row" className="py-3 pr-3 font-normal">
                  {row.label}
                  {row.hint && (
                    <span className="block text-[13px] leading-5 text-ink-muted">{row.hint}</span>
                  )}
                </th>
                {row.values ? (
                  row.values.map((value, index) => (
                    <td key={index} className="px-3 py-3 break-words">
                      <Value field={value} />
                    </td>
                  ))
                ) : (
                  <>
                    <td className="h-14 px-3 py-3" />
                    <td className="h-14 px-3 py-3" />
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-6 text-[13px] text-ink-muted">
        <Segments segments={COVER_PAGE_TEXT.footer} />
      </p>

      <h2 className="mt-16 border-t border-rule pt-12 text-center text-2xl font-semibold">
        {standardTerms.title}
      </h2>
      <ol className="mt-6 space-y-4">
        {standardTerms.clauses.map((clause) => (
          <li key={clause.number}>
            {clause.number}. <strong>{clause.title}</strong>.{" "}
            <Segments segments={clause.body} />
          </li>
        ))}
      </ol>
      <p className="mt-6 text-[13px] text-ink-muted">
        <Segments segments={standardTerms.footer} />
      </p>
    </article>
  );
}

/** User input is shown in pen blue; missing values are highlighted. */
function Value({ field }: { field: Field }) {
  if (field.filled) return <span className="text-pen">{field.text}</span>;
  if (!field.text) {
    return (
      <mark className="inline-block h-5 w-20 rounded-sm bg-highlighter align-middle">
        <span className="sr-only">Not filled in</span>
      </mark>
    );
  }
  return <mark className="rounded-sm bg-highlighter px-1 text-ink-muted">{field.text}</mark>;
}

function Segments({ segments }: { segments: Segment[] }) {
  return segments.map((segment, index) => {
    switch (segment.type) {
      case "bold":
        return <strong key={index}>{segment.text}</strong>;
      case "term":
        return (
          <span key={index} className="underline decoration-rule decoration-1 underline-offset-[3px]">
            {segment.text}
          </span>
        );
      case "link":
        return (
          <a
            key={index}
            href={segment.href}
            target="_blank"
            rel="noreferrer"
            className="text-pen underline underline-offset-2"
          >
            {segment.text}
          </a>
        );
      default:
        return <span key={index}>{segment.text}</span>;
    }
  });
}
