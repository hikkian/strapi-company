#!/usr/bin/env bash

set -euo pipefail

BASE_URL="${1:-http://localhost}"
MAX_ATTEMPTS="${MAX_ATTEMPTS:-30}"
SLEEP_SECONDS="${SLEEP_SECONDS:-2}"

wait_for_url() {
	local label="$1"
	local url="$2"

	echo "Checking $label: $url"

	for ((attempt = 1; attempt <= MAX_ATTEMPTS; attempt++)); do
		if curl -fsS "$url" >/dev/null; then
			return 0
		fi

		sleep "$SLEEP_SECONDS"
	done

	echo "$label is not ready: $url"
	return 1
}

wait_for_url "frontend" "$BASE_URL"
wait_for_url "admin" "$BASE_URL/admin/"
wait_for_url "API" "$BASE_URL/api/i18n/locales"

echo "OK"
