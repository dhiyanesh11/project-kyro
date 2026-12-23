#!/usr/bin/env bash
# Puts a new API image live, waits until it answers, and goes back to the old one if it doesn't.
#   bash server/release.sh ghcr.io/you/ark100k-api:abc123      (run from the infra folder)
set -euo pipefail
cd "$(dirname "$0")/.."

NEW="${1:?give the image to release}"
dc() { docker compose -f docker-compose.prod.yml --env-file .env "$@"; }
use() { sed -i "s|^API_IMAGE=.*|API_IMAGE=$1|" .env; }

grep -q '^API_IMAGE=' .env || echo "API_IMAGE=$NEW" >> .env
OLD="$(sed -n 's/^API_IMAGE=//p' .env | tail -1)"

use "$NEW"
if [ "${SKIP_PULL:-}" != 1 ]; then dc pull --quiet api || { use "$OLD"; echo "Could not download $NEW. Nothing changed." >&2; exit 1; }; fi

if dc up -d --wait --wait-timeout 90 api && dc up -d; then
  echo "Live: $NEW"
  docker image prune -f >/dev/null
  exit 0
fi

echo "The new version did not start. Its last log lines:" >&2
dc logs --tail=60 --no-log-prefix api >&2 || true
if [ "$OLD" != "$NEW" ] && docker image inspect "$OLD" >/dev/null 2>&1; then
  use "$OLD"
  dc up -d --wait --wait-timeout 90 api && dc up -d && echo "Went back to $OLD" >&2
fi
exit 1
