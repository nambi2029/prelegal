# Prelegal Project

## Overview

This is a SaaS product to allow users to draft legal agreements based on templates in the templates directory.
The goal is for the user to carry out AI chat in order to establish what document they want and how to fill in the fields. So far the chat drafts the Mutual NDA only.
The available documents are covered in the catalog.json file in the project root, included here:

@catalog.json

The current implementation is the V1 technical foundation (PREL-4) plus the AI chat (PREL-5): a FastAPI backend serving the static Next.js frontend from one Docker container, a temporary SQLite database and a stand-in login. The only document so far is the Mutual NDA, drafted through a freeform chat with Claude. Real authentication and the other document types are still to come.

## Development process

When instructed to build a feature:

1. Use your Atlassian tools to read the feature instructions from Jira
2. Develop the feature - do not skip any step from the feature-dev 7 step process
3. Thoroughly test the feature with unit tests and integration tests and fix any issues
4. Submit a PR using your github tools

## AI design

When writing code to make calls to LLMs. You should use Structured Outputs so that you can interpret the results and populate fields in the legal document.

## Technical design

The entire project should be packaged into a Docker container.  
The backend should be in backend/ and be a uv project, using FastAPI.  
The frontend should be in frontend/  
The database should use SQLite and be created from scratch each time the Docker container is brought up, allowing for a users table with sign up and sign in.  
The frontend is statically exported (`frontend/out`) and served by FastAPI.  
There should be scripts in scripts/ for:

```bash
# Mac
scripts/start-mac.sh    # Start
scripts/stop-mac.sh     # Stop

# Linux
scripts/start-linux.sh
scripts/stop-linux.sh

# Windows
scripts/start-windows.ps1
scripts/stop-windows.ps1
```

The app (API and frontend) is available at http://localhost:8000

## Color Scheme

- Accent Yellow: `#ecad0a`
- Blue Primary: `#209dd7`
- Purple Secondary: `#753991` (submit buttons)
- Dark Navy: `#032147` (headings)
- Gray Text: `#888888`

These are Tailwind tokens in `frontend/src/app/globals.css` (`brand-accent`, `brand-blue`, `brand-purple`, `brand-navy`, `brand-gray`). `#888888` is below WCAG AA contrast for small text on white, so small gray text uses `ink-muted` (`#5a6878`) instead.

## Implementation Status

### Completed (PREL-2)

- Common Paper legal templates in `templates/`, listed in `catalog.json`

### Completed (PREL-3)

- Mutual NDA creator prototype: manual form with live preview and PDF download (Next.js, `frontend/`). The form was replaced by the AI chat in PREL-5.

### Completed (PREL-4)

- Docker multi-stage build: Node 24 builds the static frontend, Python 3.12 + uv runs the backend
- FastAPI backend in `backend/` (uv project) with an app factory (`create_app`), settings from environment variables and API routes under `/api`
- Next.js static export (`output: "export"`, `trailingSlash: true`) served by FastAPI at http://localhost:8000
- SQLite database recreated from `backend/app/schema.sql` at every start, with a `users` table ready for sign up and sign in
- Stand-in login at `/login/`: any email and password enter the app. A browser `sessionStorage` flag, checked by `AuthGate`, keeps the user signed in until they sign out or close the tab. Nothing is checked on the server yet.
- Start/stop scripts for Mac, Linux and Windows
- Tests: frontend (vitest) and backend (pytest)

### Completed (PREL-5)

Jira PREL-5, "Add AI chat bot still just Mutual NDA": instead of a form of questions, the user has a freeform chat with an AI, which asks about the document and its fields and fills in the document from the answers.

- Freeform AI chat replaces the manual NDA form (`NdaForm` removed). The live preview and PDF download are unchanged.
- `POST /api/chat`: the frontend sends the whole conversation and the current document each turn (the backend is stateless), and gets back the assistant's reply and the updated document
- Claude (`claude-opus-5-5`, low effort, server-side refusal fallback, 60s timeout) answers with Structured Outputs: a `reply` plus `updates` for the fields the user gave, where null means unchanged
- The backend merges the updates and drops invalid values (bad dates, years outside 1-999, blank text); request size is capped (100 messages, 4,000 characters each)
- Chat UI: greeting built in (no API call on page load), Enter sends and Shift+Enter adds a line, typing indicator, and on failure the message goes back into the input to resend
- Errors: 503 when `ANTHROPIC_API_KEY` is missing, 502 when the model fails (the cause, such as low credit balance, is in the server logs: `docker logs prelegal`)
- `ANTHROPIC_API_KEY` (and optional `PRELEGAL_LLM_MODEL`) from a repo-root `.env` (see `.env.example`), passed to Docker by the start scripts
- Tests use a stand-in model, so they never call the API
- Known limitations: the chat can set or change fields but not clear them, and `npm run dev` doesn't serve `/api`, so the chat needs the backend

### Not built yet

- Real authentication (sign up, sign in, sessions)
- Document types other than the Mutual NDA
- Saving documents

### Current API Endpoints

- `GET /api/health` - Health check
- `POST /api/chat` - One turn of the NDA chat: `{messages, document}` in, `{reply, document}` out. 503 without `ANTHROPIC_API_KEY`, 502 if the model fails.

Unknown `/api/*` paths return a JSON 404. Every other path is served from the exported frontend.

## Running locally

Run these from the repository root. The AI chat needs an API key: `cp .env.example .env`, then set `ANTHROPIC_API_KEY` (no quotes). `.env` is ignored by git and Docker; never put a real key in `.env.example`.

```bash
scripts/start-mac.sh                     # Docker: build and run at http://localhost:8000
scripts/stop-mac.sh                      # stop and remove the container (and the database)

# Without Docker
(cd frontend && npm ci && npm run build)                        # writes frontend/out
(cd backend && uv run --env-file ../.env uvicorn app.main:app --reload --port 8000)

# Tests
(cd frontend && npm test && npm run lint && npx tsc --noEmit)
(cd backend && uv run pytest)
```

## Implementation notes (as of PREL-5)

PREL-4 is Done in Jira; its code is merged (PR #4). PREL-5 is Done in Jira; its code is in PR #5 (`feature/PREL-5-ai-chat`), not merged yet. The chat has not yet been verified end-to-end against the live Claude API.

### Foundation (PREL-4)

- **Backend layout:** `app/main.py` (`create_app`; static files mounted last), `app/settings.py` (env: `PRELEGAL_DB_PATH`, `PRELEGAL_STATIC_DIR`, `ANTHROPIC_API_KEY`, `PRELEGAL_LLM_MODEL`), `app/db.py` (`init_db` runs in the lifespan), `app/schema.sql`, `app/api/router.py`.
- **Adding an API route:** create a router in `app/api/` and include it in `app/api/router.py` above the catch-all, which must stay last (it returns the JSON 404).
- **Database:** no migrations. Edit `schema.sql`; the database is rebuilt at every start.
- **Login:** `frontend/src/lib/session.ts` is the only place sign-in state lives. Its functions are async, so real auth (`/api/auth/*`) can replace it without changing `AuthGate`, `LoginForm`, `SignOutButton` or `useSignedIn`.
- **Routes:** paths live in `frontend/src/lib/routes.ts` and end in `/` (`trailingSlash: true`). Static export rules out middleware, route handlers and server actions, so auth checks in the frontend run in the browser.
- **Frontend tests:** `src/test/setup.ts` mocks `next/navigation` (`mockRouter` in `src/test/router.ts`) and clears `sessionStorage` before each test.
- **Docker:** the build context is the repository root, because the frontend build reads `../templates`.
- **Windows scripts:** check `$LASTEXITCODE`; don't use `$ErrorActionPreference = "Stop"` (Windows PowerShell 5.1 treats docker's stderr as fatal).

### AI chat (PREL-5)

- **Files:**
  - Backend: `app/api/chat.py` (the `POST /api/chat` route and request limits), `app/nda_chat.py` (document model, `ChatTurn` reply schema, `apply_updates`, system prompt) and `app/llm.py` (`AnthropicChatModel` and the `ChatModel` protocol).
  - Frontend: `src/components/NdaChat.tsx` (the chat UI), `src/lib/chat.ts` (`sendChat`, the greeting and `ChatError`) and `src/components/NdaCreator.tsx` (holds the document state and passes it to the chat and the preview).
- **Data flow:** `NdaChat` sends `{messages, document}`. The backend builds the system prompt from the current document and today's date, calls Claude, merges `ChatTurn.updates` into the document with `apply_updates`, and returns `{reply, document}`. `NdaCreator` replaces its state with the returned document, and the preview and PDF follow.
- **Wire format:** the document is camelCase on the wire (`NdaDocument` uses a camelCase alias generator) so it matches the frontend's `NdaFormData`. The model's `updates` use snake_case field names, and the system prompt names the fields that way.
- **Structured Outputs:** `AnthropicChatModel` calls `client.beta.messages.parse(output_format=ChatTurn)`. Every update field is required but nullable, and null means "the user didn't say". A refusal or a missing `parsed_output` raises `ChatModelError`, which the route turns into a 502.
- **Adding or changing an NDA field:** update `NdaFormData` in `frontend/src/lib/nda.ts`, `NdaDocument` and `NdaUpdates` in `app/nda_chat.py`, the merge in `apply_updates`, the field list in the system prompt, and `document_json` in `tests/chat_helpers.py`.
- **Conversation rules:** the greeting is added in the frontend, so the backend drops leading assistant messages before calling Claude, and the last message must be from the user. Limits live in `app/api/chat.py` (`MAX_MESSAGES`, `MAX_MESSAGE_LENGTH`) and `app/nda_chat.py` (`MAX_YEARS`, `MAX_FIELD_LENGTH`). `MAX_MESSAGE_LENGTH` and `MAX_YEARS` have frontend copies in `src/lib/chat.ts` and `src/lib/nda.ts`, so change them together.
- **Model settings:** the model is `claude-opus-5-5` by default (override with `PRELEGAL_LLM_MODEL`), at `effort: low` with server-side refusal fallback (`fallbacks: "default"`), a 60s timeout and 1 retry. Without `ANTHROPIC_API_KEY`, `app.state.chat_model` is `None` and the route returns 503.
- **Debugging:** the user only sees a generic "try again" for a 502. The real cause (bad key, low credit balance, refusal) is logged by `chat.py`; read it with `docker logs prelegal`.
- **Tests:** pass a stand-in to `create_app(settings, chat_model=FakeChatModel(...))` (`tests/chat_helpers.py`), so backend tests never call the API. In the frontend, `src/test/chat.ts` mocks `fetch` (`mockFetch`, `jsonResponse`, `requestBody`).
