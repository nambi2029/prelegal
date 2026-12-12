#!/usr/bin/env bash
# Stop Prelegal and remove its container (and with it, the database).
set -euo pipefail

CONTAINER=prelegal

if [ -n "$(docker ps -aq --filter "name=^${CONTAINER}$")" ]; then
  docker rm -f "$CONTAINER" >/dev/null
  echo "Prelegal stopped."
else
  echo "Prelegal was not running."
fi
