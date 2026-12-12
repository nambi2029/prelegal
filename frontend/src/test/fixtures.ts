import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parseStandardTerms, type StandardTerms } from "@/lib/standardTerms";

export const MUTUAL_NDA_TEMPLATE_PATH = join(__dirname, "../../../templates/Mutual-NDA.md");

/** The real Standard Terms from the repository's template. */
export function loadStandardTerms(): StandardTerms {
  return parseStandardTerms(readFileSync(MUTUAL_NDA_TEMPLATE_PATH, "utf-8"));
}
