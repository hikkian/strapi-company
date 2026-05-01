#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$ROOT_DIR/.env"

source "$ROOT_DIR/scripts/docker-common.sh"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing $ENV_FILE"
  echo "Run: bash scripts/generate-env.sh"
  echo "Optional: bash scripts/generate-env.sh https://your-domain.com"
  exit 1
fi

cd "$ROOT_DIR"
compose_cmd --env-file "$ENV_FILE" up -d --build
