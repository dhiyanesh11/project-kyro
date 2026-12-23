#!/usr/bin/env bash
# Brings the database back from the R2 backup. Run from the infra folder.
#   bash server/restore.sh --test                      check the backup without touching the live database
#   bash server/restore.sh                             replace the live database with the latest backup
#   bash server/restore.sh 2026-12-24T18:30:00Z        ...or with how it was at that moment (UTC)
set -euo pipefail
cd "$(dirname "$0")/.."

dc() { docker compose -f docker-compose.prod.yml --env-file .env "$@"; }

if [ "${1:-}" = "--test" ]; then
  dc run --rm --no-deps backup restore -integrity-check quick -o /tmp/check.db /data/ark.db
  echo "The backup can be restored."
  exit 0
fi

AT=()
[ -n "${1:-}" ] && AT=(-timestamp "$1")
STAMP="$(date -u +%Y%m%d-%H%M%S)"

# Prove the backup works before stopping anything.
dc run --rm --no-deps backup restore "${AT[@]}" -integrity-check quick -o "/data/restored-$STAMP.db" /data/ark.db
dc stop tunnel backup api
# The old database is kept beside the new one, never deleted.
dc run --rm --no-deps --entrypoint node api -e "
  const fs = require('node:fs');
  for (const s of ['', '-wal', '-shm']) if (fs.existsSync('/data/ark.db' + s)) fs.renameSync('/data/ark.db' + s, '/data/before-$STAMP.db' + s);
  fs.rmSync('/data/.ark.db-litestream', { recursive: true, force: true });
  fs.renameSync('/data/restored-$STAMP.db', '/data/ark.db');
"
dc up -d --wait --wait-timeout 90
echo "Restored. The database from before is /data/before-$STAMP.db"
