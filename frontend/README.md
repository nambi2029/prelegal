# Prelegal frontend

A Next.js app for drafting a Common Paper Mutual NDA (Jira PREL-3). Fill in the key terms in the form, watch the agreement update beside it, then download the completed agreement as a PDF.

## Getting started

Requires Node.js 24.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command              | What it does                                |
| -------------------- | ------------------------------------------- |
| `npm run dev`        | Start the development server                |
| `npm run build`      | Create a production build (prerendered)     |
| `npm start`          | Serve the production build                  |
| `npm test`           | Run the Vitest suite once                   |
| `npm run test:watch` | Run Vitest in watch mode                    |
| `npm run lint`       | Lint with ESLint                            |

## How it works

- **Legal text comes from the repository.** `src/app/page.tsx` reads `../templates/Mutual-NDA.md` at build time, and `src/lib/standardTerms.ts` parses it into numbered clauses. The page is prerendered, so the app has to be built from inside this repository.
- **One model, two renderers.** `src/lib/nda.ts` turns the form data into a cover page description, with placeholders for anything missing. `NdaPreview` renders it as HTML and `NdaPdfDocument` renders it as a PDF with `@react-pdf/renderer`.
- **PDFs are generated in the browser.** The PDF renderer loads only when someone clicks **Download PDF**, so the first page load stays small. No data leaves the browser.

Key files:

```
src/
  app/page.tsx                   Loads and parses the Standard Terms
  app/layout.tsx, globals.css    Fonts and colour tokens
  components/NdaCreator.tsx      Form state and page layout
  components/NdaForm.tsx         The form
  components/NdaPreview.tsx      HTML preview of the agreement
  components/NdaPdfDocument.tsx  PDF version of the agreement
  components/DownloadButton.tsx  Generates and downloads the PDF
  lib/nda.ts                     Form model, formatting and cover page builder
  lib/standardTerms.ts           Markdown template parser
  test/fixtures.ts               Shared test helpers
```

Tests sit next to the code they cover (`*.test.ts` / `*.test.tsx`).

## Known limitations

- The PDF uses the built-in Times font, so characters outside Western European scripts (for example CJK, Cyrillic or emoji) don't render in the PDF.
- The build reads `../templates`, so it can't run from a copy of `frontend/` on its own.
