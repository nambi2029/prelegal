#!/usr/bin/env bash
# Build and start Prelegal in Docker at http://localhost:8000.
# Every start uses a new container, so the database begins empty.
set -euo pipefail

IMAGE=prelegal
CONTAINER=prelegal
PORT=8000

cd "$(dirname "$0")/.."

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is not installed. Install Docker Engine, then try again." >&2
  exit 1
fi
if ! docker info >/dev/null 2>&1; then
  echo "Docker is not running. Start the Docker service (e.g. sudo systemctl start docker), then try again." >&2
  exit 1
fi

docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
docker build -t "$IMAGE" .

# The AI chat needs ANTHROPIC_API_KEY, read from .env (see .env.example).
ENV_ARGS=()
if [ -f .env ]; then
  ENV_ARGS=(--env-file .env)
else
  echo "No .env file: the AI chat won't work until you add ANTHROPIC_API_KEY (see .env.example)." >&2
fi
docker run -d --name "$CONTAINER" -p "$PORT:8000" ${ENV_ARGS[@]+"${ENV_ARGS[@]}"} "$IMAGE" >/dev/null

echo "Prelegal is starting at http://localhost:$PORT"
echo "Stop it with scripts/stop-linux.sh"
