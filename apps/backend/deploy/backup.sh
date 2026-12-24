#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
# SPDX-License-Identifier: MIT

set -euo pipefail
# Dumps contain every table, including contact details: owner-only files.
umask 077

PROJECT_DIR="${PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
COMPOSE_FILE="${COMPOSE_FILE:-$PROJECT_DIR/docker-compose.yml}"
BACKUP_ROOT="${BACKUP_ROOT:-$PROJECT_DIR/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
RUN_DIR="$BACKUP_ROOT/$STAMP"

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Missing required command: $1" >&2
    exit 1
  fi
}

require_file() {
  if [[ ! -f "$1" ]]; then
    echo "Required file not found: $1" >&2
    exit 1
  fi
}

require_command docker
require_file "$COMPOSE_FILE"

mkdir -p "$RUN_DIR/postgres" "$RUN_DIR/redis" "$RUN_DIR/seaweedfs" "$RUN_DIR/manifests"

echo "Creating backup at $RUN_DIR"

cd "$PROJECT_DIR"

dc() { docker compose -f "$COMPOSE_FILE" "$@"; }

dc exec -T postgres sh -lc \
  'PGPASSWORD="$POSTGRES_PASSWORD" pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' \
  > "$RUN_DIR/postgres/localloop.dump"
# Row counts at backup time, for restore-drill.sh.
dc exec -T postgres sh -lc \
  'PGPASSWORD="$POSTGRES_PASSWORD" psql -X -q -At -F " " -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
  < "$PROJECT_DIR/deploy/row-counts.sql" > "$RUN_DIR/manifests/row-counts.txt"

# A dump counts only if pg_restore can read it. (No pipe into `grep -q`: under
# pipefail its early exit would make a good dump look like a failure.)
dc exec -T postgres pg_restore -l < "$RUN_DIR/postgres/localloop.dump" > "$RUN_DIR/manifests/postgres-toc.txt"
if ! grep -q 'TABLE DATA' "$RUN_DIR/manifests/postgres-toc.txt"; then
  echo "The database dump contains no table data" >&2
  exit 1
fi

# The container has REDIS_PASSWORD in its environment. A failed login still
# exits with status 0, so only "OK" counts.
save_result="$(dc exec -T redis sh -c 'VALKEYCLI_AUTH="$REDIS_PASSWORD" valkey-cli SAVE')"
if [[ "$save_result" != "OK" ]]; then
  echo "Valkey SAVE failed: $save_result" >&2
  exit 1
fi
cp "$PROJECT_DIR/data/redis/dump.rdb" "$RUN_DIR/redis/dump.rdb"

tar -czf "$RUN_DIR/seaweedfs/seaweedfs-data.tar.gz" -C "$PROJECT_DIR" data/seaweedfs

printf '%s\n' \
  "timestamp=$STAMP" \
  "project_dir=$PROJECT_DIR" \
  "compose_file=$COMPOSE_FILE" \
  "retention_days=$RETENTION_DAYS" \
  > "$RUN_DIR/manifests/backup.env"

(cd "$RUN_DIR" && find postgres redis seaweedfs -type f -print0 | xargs -0 sha256sum > manifests/SHA256SUMS)

ln -sfn "$RUN_DIR" "$BACKUP_ROOT/latest"

# Optional copy to another host, e.g. an encrypted restic or rclone call that
# reads $RUN_DIR. A failing copy fails the run.
if [[ -n "${BACKUP_REMOTE_CMD:-}" ]]; then
  echo "Copying the backup off this host"
  RUN_DIR="$RUN_DIR" bash -c "$BACKUP_REMOTE_CMD"
fi

# Retention: never delete the run `latest` points at, even if it is older than
# RETENTION_DAYS (e.g. after a long gap in runs), so the symlink cannot dangle.
latest_target="$(readlink -f "$BACKUP_ROOT/latest" 2>/dev/null || true)"
find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -type d ! -name "$STAMP" -mtime +"$RETENTION_DAYS" -print0 |
  while IFS= read -r -d '' dir; do
    if [[ -n "$latest_target" && "$(readlink -f "$dir")" == "$latest_target" ]]; then
      continue
    fi
    rm -rf "$dir"
  done

echo "Backup complete: $RUN_DIR"
