/**
 * Parses the Common Paper Mutual NDA Standard Terms (`templates/Mutual-NDA.md`)
 * into a small structured model, so the repository template stays the single
 * source of the legal text for both the HTML preview and the PDF.
 */

export type Segment =
  | { type: "text"; text: string }
  | { type: "bold"; text: string }
  /** A reference to a term defined on the Cover Page, e.g. "Purpose". */
  | { type: "term"; text: string }
  | { type: "link"; text: string; href: string };

export interface Clause {
  number: number;
  title: string;
  body: Segment[];
}

export interface StandardTerms {
  title: string;
  clauses: Clause[];
  footer: Segment[];
}

const INLINE_PATTERN =
  /\*\*(.+?)\*\*|<span class="coverpage_link">(.+?)<\/span>|\[([^\]]+)\]\(([^)]+)\)/g;

/** Splits the subset of inline Markdown/HTML used by the templates into segments. */
export function parseInline(source: string): Segment[] {
  const segments: Segment[] = [];
  let lastIndex = 0;

  for (const match of source.matchAll(INLINE_PATTERN)) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", text: source.slice(lastIndex, match.index) });
    }
    const [, bold, term, linkText, href] = match;
    if (bold !== undefined) segments.push({ type: "bold", text: bold });
    else if (term !== undefined) segments.push({ type: "term", text: term });
    else segments.push({ type: "link", text: linkText, href });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < source.length) {
    segments.push({ type: "text", text: source.slice(lastIndex) });
  }
  return segments;
}

const HEADING_PATTERN = /^#\s+(.+)$/;
/** e.g. `1. **Introduction**. This Mutual Non-Disclosure Agreement ...` */
const CLAUSE_PATTERN = /^(\d+)\.\s+\*\*(.+?)\*\*\.\s*(.*)$/;

export function parseStandardTerms(markdown: string): StandardTerms {
  let title = "";
  const clauses: Clause[] = [];
  const footerLines: string[] = [];

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    const heading = HEADING_PATTERN.exec(line);
    if (heading && !title) {
      title = heading[1];
      continue;
    }

    const clause = CLAUSE_PATTERN.exec(line);
    if (clause) {
      clauses.push({
        number: Number(clause[1]),
        title: clause[2],
        body: parseInline(clause[3]),
      });
      continue;
    }

    // Anything after the clauses is the attribution footer.
    if (clauses.length > 0) footerLines.push(line);
  }

  if (!title || clauses.length === 0) {
    throw new Error(
      "Could not parse the Mutual NDA Standard Terms: expected a heading and numbered clauses.",
    );
  }

  return { title, clauses, footer: parseInline(footerLines.join(" ")) };
}
