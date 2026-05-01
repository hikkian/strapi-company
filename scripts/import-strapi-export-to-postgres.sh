#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/strapi-backend"
ENV_FILE="$ROOT_DIR/.env"
MIGRATION_DIR="$ROOT_DIR/strapi-backend/.tmp/migration"
SOURCE_EXPORT_FILE="${SOURCE_EXPORT_FILE:-$MIGRATION_DIR/strapi-export.tar.gz}"
UNPACKED_DIR="$MIGRATION_DIR/unpacked"
CLEAN_EXPORT_FILE="$MIGRATION_DIR/strapi-export-clean.tar.gz"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing $ENV_FILE"
  echo "Copy .env.example to .env and fill in the PostgreSQL secrets first."
  exit 1
fi

if [[ ! -f "$SOURCE_EXPORT_FILE" ]]; then
  echo "Strapi export archive not found at $SOURCE_EXPORT_FILE"
  echo "Provide SOURCE_EXPORT_FILE=/path/to/strapi-export.tar.gz if your archive is elsewhere."
  exit 1
fi

set -a
source "$ENV_FILE"
set +a

: "${POSTGRES_DB:?POSTGRES_DB is required}"
: "${POSTGRES_USER:?POSTGRES_USER is required}"
: "${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}"
: "${APP_KEYS:?APP_KEYS is required}"
: "${API_TOKEN_SALT:?API_TOKEN_SALT is required}"
: "${ADMIN_JWT_SECRET:?ADMIN_JWT_SECRET is required}"
: "${TRANSFER_TOKEN_SALT:?TRANSFER_TOKEN_SALT is required}"
: "${JWT_SECRET:?JWT_SECRET is required}"
: "${ENCRYPTION_KEY:?ENCRYPTION_KEY is required}"

mkdir -p "$MIGRATION_DIR"
rm -rf "$UNPACKED_DIR"

echo "Cleaning export archive..."
mkdir -p "$UNPACKED_DIR"
tar -xzf "$SOURCE_EXPORT_FILE" -C "$UNPACKED_DIR"

export ROOT_DIR BACKEND_DIR UNPACKED_DIR
python <<'PY'
import json
import os
from pathlib import Path

root = Path(os.environ['ROOT_DIR'])
backend_dir = Path(os.environ['BACKEND_DIR'])
unpacked_dir = Path(os.environ['UNPACKED_DIR'])
entities_path = unpacked_dir / 'entities' / 'entities_00001.jsonl'
links_path = unpacked_dir / 'links' / 'links_00001.jsonl'

component_schemas = {}
for path in (backend_dir / 'src' / 'components').rglob('*.json'):
  data = json.loads(path.read_text())
  component_schemas[f'{path.parent.name}.{path.stem}'] = data

content_schemas = {}
for path in (backend_dir / 'src' / 'api').rglob('schema.json'):
  data = json.loads(path.read_text())
  api_name = path.parts[path.parts.index('api') + 1]
  content_schemas[f'api::{api_name}.{api_name}'] = data

entity_ids = {}
seen_components = {}

def collect_from_value(schema_uid, value):
  schema = component_schemas.get(schema_uid) or content_schemas.get(schema_uid)
  if not schema or not isinstance(value, dict):
    return
  attrs = schema.get('attributes', {})
  for attr_name, attr in attrs.items():
    attr_type = attr.get('type')
    if attr_type == 'component':
      comp_uid = attr['component']
      field_val = value.get(attr_name)
      if field_val is None:
        continue
      items = field_val if isinstance(field_val, list) else [field_val]
      for item in items:
        if isinstance(item, dict) and 'id' in item:
          seen_components.setdefault(comp_uid, set()).add(item['id'])
          collect_from_value(comp_uid, item)
    elif attr_type == 'dynamiczone':
      field_val = value.get(attr_name) or []
      if not isinstance(field_val, list):
        continue
      for item in field_val:
        if not isinstance(item, dict):
          continue
        comp_uid = item.get('__component')
        if comp_uid and 'id' in item:
          seen_components.setdefault(comp_uid, set()).add(item['id'])
          collect_from_value(comp_uid, item)

with entities_path.open() as file_obj:
  for line in file_obj:
    obj = json.loads(line)
    entity_ids.setdefault(obj['type'], set()).add(obj['id'])
    collect_from_value(obj['type'], obj.get('data', {}))

cleaned_links = []
removed = []
with links_path.open() as file_obj:
  for line_no, line in enumerate(file_obj, 1):
    obj = json.loads(line)
    drop = False
    for side in ('left', 'right'):
      node = obj[side]
      node_type = node.get('type')
      node_ref = node.get('ref')
      if node_type in entity_ids and isinstance(node_ref, int) and node_ref not in entity_ids[node_type]:
        drop = True
        removed.append((line_no, 'missing-entity', node_type, node_ref))
        break
      if node_type in component_schemas and isinstance(node_ref, int) and node_ref not in seen_components.get(node_type, set()):
        drop = True
        removed.append((line_no, 'missing-component', node_type, node_ref))
        break
    if not drop:
      cleaned_links.append(line)

links_path.write_text(''.join(cleaned_links))
config_dir = unpacked_dir / 'configuration'
if config_dir.exists():
  for child in config_dir.iterdir():
    child.unlink()
  config_dir.rmdir()

print(f'Removed {len(removed)} invalid link rows from export archive')
for item in removed[:20]:
  print(item)
PY

rm -f "$CLEAN_EXPORT_FILE"
tar -czf "$CLEAN_EXPORT_FILE" -C "$UNPACKED_DIR" metadata.json schemas entities links

echo "Starting PostgreSQL container..."
cd "$ROOT_DIR"
docker compose --env-file "$ENV_FILE" up -d postgres

until docker compose --env-file "$ENV_FILE" exec -T postgres pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB" >/dev/null 2>&1; do
  echo "Waiting for PostgreSQL..."
  sleep 2
done

echo "Importing data into PostgreSQL..."
cd "$BACKEND_DIR"
DATABASE_CLIENT=postgres \
DATABASE_HOST=127.0.0.1 \
DATABASE_PORT=5432 \
DATABASE_NAME="$POSTGRES_DB" \
DATABASE_USERNAME="$POSTGRES_USER" \
DATABASE_PASSWORD="$POSTGRES_PASSWORD" \
DATABASE_SSL=false \
HOST=0.0.0.0 \
PORT=1337 \
PUBLIC_URL="${PUBLIC_URL:-http://localhost}" \
IS_PROXIED=true \
APP_KEYS="$APP_KEYS" \
API_TOKEN_SALT="$API_TOKEN_SALT" \
ADMIN_JWT_SECRET="$ADMIN_JWT_SECRET" \
TRANSFER_TOKEN_SALT="$TRANSFER_TOKEN_SALT" \
JWT_SECRET="$JWT_SECRET" \
ENCRYPTION_KEY="$ENCRYPTION_KEY" \
npm run strapi import -- --force -f "$CLEAN_EXPORT_FILE"

echo "Starting Strapi stack..."
cd "$ROOT_DIR"
docker compose --env-file "$ENV_FILE" up -d strapi frontend

echo "Copying uploads into Docker volume..."
tar -C "$BACKEND_DIR/public" -cf - uploads | docker compose --env-file "$ENV_FILE" exec -T strapi tar -C /app/public -xf -

echo "Migration completed."
echo "Next step: bash scripts/healthcheck.sh ${PUBLIC_URL:-http://localhost}"