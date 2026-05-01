#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$ROOT_DIR/.env"
SQL_DUMP="${1:-}"
UPLOADS_TAR="${2:-}"

if [[ -z "$SQL_DUMP" ]]; then
  echo "Usage: bash scripts/restore-postgres.sh backups/postgres-YYYYMMDD-HHMMSS.sql [backups/uploads-YYYYMMDD-HHMMSS.tar]"
  exit 1
fi

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing $ENV_FILE"
  exit 1
fi

if [[ ! -f "$SQL_DUMP" ]]; then
  echo "SQL dump not found: $SQL_DUMP"
  exit 1
fi

set -a
source "$ENV_FILE"
set +a

cd "$ROOT_DIR"

cat "$SQL_DUMP" | docker compose --env-file "$ENV_FILE" exec -T postgres \
  psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"

if [[ -n "$UPLOADS_TAR" ]]; then
  if [[ ! -f "$UPLOADS_TAR" ]]; then
    echo "Uploads archive not found: $UPLOADS_TAR"
    exit 1
  fi

  cat "$UPLOADS_TAR" | docker compose --env-file "$ENV_FILE" exec -T strapi \
    tar -C /app/public -xf -
fi

echo "Restore completed"
