# Prelegal frontend

A Next.js app for drafting a Common Paper Mutual NDA. Chat with an AI assistant about the agreement (Jira PREL-5), watch the agreement fill in beside the chat, then download the completed agreement as a PDF.

It is exported as static files to `out/`, which the FastAPI backend in `../backend` serves (Jira PREL-4). To run the whole app, use the scripts in `../scripts`; see the [root README](../README.md).

## Getting started

Requires Node.js 24.

```bash
npm install
npm run dev        # http://localhost:3000
```

The chat calls the backend's `POST /api/chat`, which `npm run dev` doesn't serve. To try the chat, build (`npm run build`) and run the backend, which serves `out/` at http://localhost:8000.

| Command              | What it does                                |
| -------------------- | ------------------------------------------- |
| `npm run dev`        | Start the development server                |
| `npm run build`      | Export the static site to `out/`            |
| `npm test`           | Run the Vitest suite once                   |
| `npm run test:watch` | Run Vitest in watch mode                    |
| `npm run lint`       | Lint with ESLint                            |

## How it works

- **Sign-in is a placeholder.** `/login/` accepts any email and password. `src/lib/session.ts` keeps a flag in `sessionStorage`, and `AuthGate` sends anyone without it back to `/login/`. This runs in the browser only, so it is not security; real authentication comes in a later ticket and will replace `session.ts`.
- **Legal text comes from the repository.** `src/app/page.tsx` reads `../templates/Mutual-NDA.md` at build time, and `src/lib/standardTerms.ts` parses it into numbered clauses. The page is prerendered, so the app has to be built from inside this repository.
- **The AI chat fills in the document.** `NdaChat` sends the whole conversation and the current `NdaFormData` to `POST /api/chat` (`src/lib/chat.ts`) and replaces the document with the one the backend returns. The opening greeting is built in, so loading the page doesn't call the AI.
- **One model, two renderers.** `src/lib/nda.ts` turns the document data into a cover page description, with placeholders for anything missing. `NdaPreview` renders it as HTML and `NdaPdfDocument` renders it as a PDF with `@react-pdf/renderer`.
- **PDFs are generated in the browser.** The PDF renderer loads only when someone clicks **Download PDF**, so the first page load stays small.

Key files:

```
src/
  app/page.tsx                   Loads and parses the Standard Terms
  app/login/page.tsx             The sign-in page
  app/layout.tsx, globals.css    Fonts and colour tokens
  components/NdaCreator.tsx      Document state and page layout
  components/NdaChat.tsx         The AI chat
  components/NdaPreview.tsx      HTML preview of the agreement
  components/NdaPdfDocument.tsx  PDF version of the agreement
  components/DownloadButton.tsx  Generates and downloads the PDF
  components/AuthGate.tsx        Sends signed-out users to /login/
  components/LoginForm.tsx       The sign-in form
  components/SignOutButton.tsx   Signs out
  lib/session.ts                 Placeholder sign-in state
  lib/nda.ts                     Document model, formatting and cover page builder
  lib/chat.ts                    Calls POST /api/chat
  lib/standardTerms.ts           Markdown template parser
  test/fixtures.ts, router.ts,   Shared test helpers (chat.ts mocks fetch)
    chat.ts
```

Tests sit next to the code they cover (`*.test.ts` / `*.test.tsx`).

## Known limitations

- The PDF uses the built-in Times font, so characters outside Western European scripts (for example CJK, Cyrillic or emoji) don't render in the PDF.
- The build reads `../templates`, so it can't run from a copy of `frontend/` on its own.
