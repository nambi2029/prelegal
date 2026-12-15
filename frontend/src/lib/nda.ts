/**
 * Mutual NDA cover page model.
 *
 * The cover page structure and wording mirror `templates/Mutual-NDA-coverpage.md`
 * (Common Paper Mutual NDA v1.0). `buildCoverPage` turns the user's form input
 * into a renderer-agnostic description that both the HTML preview and the PDF
 * document consume, so the two outputs always agree.
 */

import { parseInline, type Segment } from "@/lib/standardTerms";

export interface PartyInfo {
  name: string;
  title: string;
  company: string;
  noticeAddress: string;
}

export type MndaTermType = "expires" | "untilTerminated";
export type ConfidentialityTermType = "years" | "perpetual";

export interface NdaFormData {
  purpose: string;
  /** ISO date (YYYY-MM-DD), as produced by `<input type="date">`. */
  effectiveDate: string;
  mndaTermType: MndaTermType;
  /** Kept as the raw input string so the field can be cleared while typing. */
  mndaTermYears: string;
  confidentialityTermType: ConfidentialityTermType;
  confidentialityYears: string;
  governingLaw: string;
  jurisdiction: string;
  modifications: string;
  party1: PartyInfo;
  party2: PartyInfo;
}

const emptyParty: PartyInfo = {
  name: "",
  title: "",
  company: "",
  noticeAddress: "",
};

export const defaultNdaFormData: NdaFormData = {
  purpose:
    "Evaluating whether to enter into a business relationship with the other party.",
  effectiveDate: "",
  mndaTermType: "expires",
  mndaTermYears: "1",
  confidentialityTermType: "years",
  confidentialityYears: "1",
  governingLaw: "",
  jurisdiction: "",
  modifications: "",
  party1: emptyParty,
  party2: emptyParty,
};

/**
 * A value shown in the document: user input, or a placeholder when missing.
 * An unfilled field with empty `text` is a blank to complete by hand.
 */
export interface Field {
  text: string;
  filled: boolean;
}

export interface CoverPageSection {
  heading: string;
  /** Short explanatory label shown under the heading. */
  label?: string;
  value: Field;
}

export interface PartyRow {
  label: string;
  hint?: string;
  /** `null` marks a row that is completed by hand when signing. */
  values: [Field, Field] | null;
}

export interface CoverPage {
  sections: CoverPageSection[];
  parties: PartyRow[];
}

/** Fixed cover page wording, shared by the HTML preview and the PDF. */
export const COVER_PAGE_TEXT: {
  title: string;
  intro: Segment[];
  signingStatement: string;
  partyColumns: [string, string];
  footer: Segment[];
} = {
  title: "Mutual Non-Disclosure Agreement",
  intro: parseInline(
    "This Mutual Non-Disclosure Agreement (the “MNDA”) consists of: (1) this Cover Page (“**Cover Page**”) and (2) the Common Paper Mutual NDA Standard Terms Version 1.0 (“**Standard Terms**”) identical to those posted at [commonpaper.com/standards/mutual-nda/1.0](https://commonpaper.com/standards/mutual-nda/1.0). Any modifications of the Standard Terms should be made on the Cover Page, which will control over conflicts with the Standard Terms.",
  ),
  signingStatement:
    "By signing this Cover Page, each party agrees to enter into this MNDA as of the Effective Date.",
  partyColumns: ["Party 1", "Party 2"],
  footer: parseInline(
    "Common Paper Mutual Non-Disclosure Agreement (Version 1.0) free to use under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).",
  ),
};

export function field(value: string, placeholder: string): Field {
  const text = value.trim();
  return text ? { text, filled: true } : { text: placeholder, filled: false };
}

/** Matches MAX_YEARS in backend/app/nda_chat.py. */
const MAX_YEARS = 999;

/** Parses a whole number of years from 1 to `MAX_YEARS`; returns `null` otherwise. */
export function parseYears(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d{1,3}$/.test(trimmed)) return null;
  const years = Number(trimmed);
  return years > 0 && years <= MAX_YEARS ? years : null;
}

export function formatYears(years: number): string {
  return `${years} ${years === 1 ? "year" : "years"}`;
}

/** Formats an ISO date as e.g. "December 11, 2026", independent of time zone. */
export function formatDate(isoDate: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1) return null;
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(date);
}

/** Today's date in the user's local time zone, as YYYY-MM-DD. */
export function todayIsoDate(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const YEARS_PLACEHOLDER = "[number of years]";

export function describeMndaTerm(data: NdaFormData): Field {
  if (data.mndaTermType === "untilTerminated") {
    return {
      text: "Continues until terminated in accordance with the terms of the MNDA.",
      filled: true,
    };
  }
  const years = parseYears(data.mndaTermYears);
  return {
    text: `Expires ${years ? formatYears(years) : YEARS_PLACEHOLDER} from Effective Date.`,
    filled: years !== null,
  };
}

export function describeConfidentialityTerm(data: NdaFormData): Field {
  if (data.confidentialityTermType === "perpetual") {
    return { text: "In perpetuity.", filled: true };
  }
  const years = parseYears(data.confidentialityYears);
  return {
    text: `${years ? formatYears(years) : YEARS_PLACEHOLDER} from Effective Date, but in the case of trade secrets until Confidential Information is no longer considered a trade secret under applicable laws.`,
    filled: years !== null,
  };
}

function partyValues(
  data: NdaFormData,
  key: keyof PartyInfo,
): [Field, Field] {
  return [field(data.party1[key], ""), field(data.party2[key], "")];
}

export function buildCoverPage(data: NdaFormData): CoverPage {
  return {
    sections: [
      {
        heading: "Purpose",
        label: "How Confidential Information may be used",
        value: field(data.purpose, "[Purpose]"),
      },
      {
        heading: "Effective Date",
        value: field(formatDate(data.effectiveDate) ?? "", "[Effective date]"),
      },
      {
        heading: "MNDA Term",
        label: "The length of this MNDA",
        value: describeMndaTerm(data),
      },
      {
        heading: "Term of Confidentiality",
        label: "How long Confidential Information is protected",
        value: describeConfidentialityTerm(data),
      },
      {
        heading: "Governing Law",
        value: field(data.governingLaw, "[State]"),
      },
      {
        heading: "Jurisdiction",
        value: field(data.jurisdiction, "[City or county and state]"),
      },
      {
        heading: "MNDA Modifications",
        label: "List any modifications to the MNDA",
        // Modifications are optional, so an empty value is a complete answer.
        value: { text: data.modifications.trim() || "None.", filled: true },
      },
    ],
    parties: [
      { label: "Signature", values: null },
      { label: "Print Name", values: partyValues(data, "name") },
      { label: "Title", values: partyValues(data, "title") },
      { label: "Company", values: partyValues(data, "company") },
      {
        label: "Notice Address",
        hint: "Email or postal address",
        values: partyValues(data, "noticeAddress"),
      },
      { label: "Date", values: null },
    ],
  };
}

function slugify(value: string): string {
  return value
    .trim()
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** e.g. "Mutual-NDA_Acme-Inc_Globex.pdf"; parties are omitted when blank. */
export function pdfFileName(data: NdaFormData): string {
  const parts = [data.party1.company, data.party2.company]
    .map(slugify)
    .filter(Boolean);
  return `${["Mutual-NDA", ...parts].join("_")}.pdf`;
}
