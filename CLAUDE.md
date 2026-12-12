# Prelegal Project

## Overview

This is a SaaS product to allow users to draft legal agreements based on templates in the templates directory.
The user can carry out AI chat in order to establish what document they want and how to fill in the fields.
The available documents are covered in the catalog.json file in the project root, included here:

@catalog.json

The current implementation is the V1 technical foundation (PREL-4): a FastAPI backend serving the static Next.js frontend from one Docker container, a temporary SQLite database and a stand-in login. The only document so far is the Mutual NDA, drafted with a manual form. AI chat, real authentication and the other document types are still to come.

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
The database should use SQLLite and be created from scratch each time the Docker container is brought up, allowing for a users table with sign up and sign in.  
Consider statically building the frontend and serving it via FastAPI, if that will work.  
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

Backend available at http://localhost:8000

## Color Scheme

- Accent Yellow: `#ecad0a`
- Blue Primary: `#209dd7`
- Purple Secondary: `#753991` (submit buttons)
- Dark Navy: `#032147` (headings)
- Gray Text: `#888888`

## Implementation Status

### Completed (PREL-2)

- Common Paper legal templates in `templates/`, listed in `catalog.json`

### Completed (PREL-3)

- Mutual NDA creator prototype: manual form with live preview and PDF download (Next.js, `frontend/`)

### Completed (PREL-4)

- Docker multi-stage build: Node 24 builds the static frontend, Python 3.12 + uv runs the backend
- FastAPI backend in `backend/` (uv project) with an app factory (`create_app`), settings from environment variables and API routes under `/api`
- Next.js static export (`output: "export"`, `trailingSlash: true`) served by FastAPI at http://localhost:8000
- SQLite database recreated from `backend/app/schema.sql` at every start, with a `users` table ready for sign up and sign in
- Stand-in login at `/login/`: any email and password enter the app. A browser `sessionStorage` flag, checked by `AuthGate`, keeps the user signed in until they sign out or close the tab. Nothing is checked on the server yet.
- Start/stop scripts for Mac, Linux and Windows
- Tests: frontend (vitest) and backend (pytest)

### Not built yet

- Real authentication (sign up, sign in, sessions)
- AI chat for drafting documents
- Document types other than the Mutual NDA
- Saving documents

### Current API Endpoints

- `GET /api/health` - Health check

Unknown `/api/*` paths return a JSON 404. Every other path is served from the exported frontend.

## Running locally

```bash
scripts/start-mac.sh                     # Docker: build and run at http://localhost:8000

# Without Docker
cd frontend && npm ci && npm run build   # writes frontend/out
cd backend && uv run uvicorn app.main:app --reload --port 8000

# Tests
cd frontend && npm test && npm run lint
cd backend && uv run pytest
```
