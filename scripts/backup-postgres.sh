#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$ROOT_DIR/.env"
BACKUP_DIR="$ROOT_DIR/backups"
STAMP="$(date +%Y%m%d-%H%M%S)"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing $ENV_FILE"
  exit 1
fi

set -a
source "$ENV_FILE"
set +a

mkdir -p "$BACKUP_DIR"

cd "$ROOT_DIR"

docker compose --env-file "$ENV_FILE" exec -T postgres \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" > "$BACKUP_DIR/postgres-$STAMP.sql"

docker compose --env-file "$ENV_FILE" exec -T strapi \
  tar -C /app/public -cf - uploads > "$BACKUP_DIR/uploads-$STAMP.tar"

echo "Created:"
echo "  $BACKUP_DIR/postgres-$STAMP.sql"
echo "  $BACKUP_DIR/uploads-$STAMP.tar"
