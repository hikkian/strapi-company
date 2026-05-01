#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$ROOT_DIR/.env"
PUBLIC_URL_VALUE="${1:-}"

if [[ -f "$ENV_FILE" ]]; then
  echo "$ENV_FILE already exists"
  exit 1
fi

random_hex() {
  openssl rand -hex "$1"
}

cat > "$ENV_FILE" <<EOF
POSTGRES_DB=company
POSTGRES_USER=company
POSTGRES_PASSWORD=$(random_hex 16)

# Leave empty for portable setup across any host/port.
# Set explicitly only when you need a fixed canonical URL.
PUBLIC_URL=$PUBLIC_URL_VALUE
STRAPI_PUBLIC_URL=

APP_KEYS=$(random_hex 16),$(random_hex 16),$(random_hex 16),$(random_hex 16)
API_TOKEN_SALT=$(random_hex 32)
ADMIN_JWT_SECRET=$(random_hex 32)
TRANSFER_TOKEN_SALT=$(random_hex 32)
JWT_SECRET=$(random_hex 32)
ENCRYPTION_KEY=$(random_hex 16)

BODY_FORM_LIMIT=256mb
BODY_JSON_LIMIT=10mb
BODY_TEXT_LIMIT=10mb
BODY_MAX_FILE_SIZE=268435456
UPLOAD_SIZE_LIMIT=268435456

CHAT_WEBHOOK_URL=
CHAT_WEBHOOK_BEARER_TOKEN=
CHAT_WEBHOOK_TIMEOUT_MS=25000

BITRIX_LEAD_URL=
BITRIX_API_KEY=
ALLOW_INSECURE_OUTBOUND_TLS=false

STRAPI_ADMIN_EMAIL=
STRAPI_ADMIN_PASSWORD=

MICROSOFT_CLIENT_ID=
MICROSOFT_CLIENT_SECRET=
MICROSOFT_TENANT_ID=
MICROSOFT_ALLOWED_DOMAIN=
EOF

chmod 600 "$ENV_FILE"
echo "Created $ENV_FILE"
if [[ -z "$PUBLIC_URL_VALUE" ]]; then
  echo "PUBLIC_URL is empty (portable mode)."
  echo "If needed, set it later in .env to an exact external URL, e.g. http://localhost:8080"
fi
