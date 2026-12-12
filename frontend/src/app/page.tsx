import { readFileSync } from "node:fs";
import { join } from "node:path";

import { AuthGate } from "@/components/AuthGate";
import { NdaCreator } from "@/components/NdaCreator";
import { SignOutButton } from "@/components/SignOutButton";
import { parseStandardTerms } from "@/lib/standardTerms";

// The repository's template is the single source of the legal text. It is read
// once at module scope, so the page is fully prerendered at build time.
const TEMPLATE_PATH = join(process.cwd(), "..", "templates", "Mutual-NDA.md");

function readTemplate(): string {
  try {
    return readFileSync(TEMPLATE_PATH, "utf-8");
  } catch (error) {
    throw new Error(
      `Could not read the Mutual NDA template at ${TEMPLATE_PATH}. ` +
        "Run Next.js from the frontend/ folder of a full prelegal checkout.",
      { cause: error },
    );
  }
}

const standardTerms = parseStandardTerms(readTemplate());

export default function Home() {
  return (
    <AuthGate>
      <NdaCreator standardTerms={standardTerms} headerActions={<SignOutButton />} />
    </AuthGate>
  );
}
