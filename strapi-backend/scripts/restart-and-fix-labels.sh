#!/bin/bash
set -e

echo "=== Step 1: Kill old Strapi ==="
kill $(lsof -ti :1337) 2>/dev/null || true
sleep 2

echo "=== Step 2: Start Strapi ==="
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"
npx strapi develop > /tmp/strapi-fresh.log 2>&1 &
STRAPI_PID=$!
echo "Strapi PID: $STRAPI_PID"

echo "=== Step 3: Wait for Strapi ==="
for i in $(seq 1 60); do
  sleep 2
  if curl -s -o /dev/null http://localhost:1337/_health 2>/dev/null; then
    echo "Strapi ready after $((i*2)) seconds"
    break
  fi
  if [ $i -eq 60 ]; then
    echo "Strapi failed to start. Last log:"
    tail -10 /tmp/strapi-fresh.log
    exit 1
  fi
done

echo "=== Step 4: Run label script ==="
LABELS_MODE=sync node scripts/set-admin-labels.js

echo "=== Done! ==="
