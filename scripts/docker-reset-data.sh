#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$ROOT_DIR/.env"

source "$ROOT_DIR/scripts/docker-common.sh"

cd "$ROOT_DIR"

if [[ -f "$ENV_FILE" ]]; then
  compose_cmd --env-file "$ENV_FILE" down -v
else
  compose_cmd down -v
fi

echo "Removed containers and named volumes"
