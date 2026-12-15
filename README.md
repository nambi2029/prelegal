# prelegal
A platform for drafting common legal documents

> **🚧 Status: In progress**
>
> This project is under active development and is expected to be completed by **December 18, 2026**.

## Running it

The AI chat uses Claude, so it needs an Anthropic API key. Copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`; the start scripts pass `.env` to the container. Without a key the app still runs, but the chat replies with an error.

With Docker running, start Prelegal and open http://localhost:8000:

```bash
scripts/start-mac.sh        # or scripts/start-linux.sh, scripts\start-windows.ps1
scripts/stop-mac.sh         # or scripts/stop-linux.sh,  scripts\stop-windows.ps1
```

The login screen is a placeholder for now: any email and password let you in. The database is temporary and starts empty every time the app starts.

## Repository layout

- `templates/`: Common Paper legal templates (Markdown), listed in `catalog.json`
- `frontend/`: Next.js app, exported as static files. It currently contains the login screen and the Mutual NDA creator, drafted through an AI chat. See [frontend/README.md](frontend/README.md).
- `backend/`: FastAPI app (a uv project). It serves the API under `/api` (including the AI chat) and the exported frontend.
- `scripts/`: start and stop scripts for Mac, Linux and Windows
- `Dockerfile`: builds the frontend and the backend into one image
