#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
# SPDX-License-Identifier: MIT

# Restores a backup into its own short-lived container and compares the row
# counts with those taken at backup time. It never touches the live database:
# the container has no network and its data volume is deleted when it stops.
# Usage: restore-drill.sh [backup directory]   (default: backups/latest)
set -euo pipefail
umask 077

PROJECT_DIR="${PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
COMPOSE_FILE="${COMPOSE_FILE:-$PROJECT_DIR/docker-compose.yml}"
BACKUP_ROOT="${BACKUP_ROOT:-$PROJECT_DIR/backups}"
RUN_DIR="$(readlink -f "${1:-$BACKUP_ROOT/latest}")"
# Rows written between the dump and the count may differ.
TOLERANCE="${DRILL_TOLERANCE:-5}"
NAME=ll-drill-pg

fail() { echo "RESTORE DRILL FAILED: $*" >&2; exit 1; }

[[ -s "$RUN_DIR/manifests/row-counts.txt" && -s "$RUN_DIR/manifests/SHA256SUMS" ]] ||
  fail "$RUN_DIR has no manifests/row-counts.txt or SHA256SUMS"
(cd "$RUN_DIR" && sha256sum --quiet -c manifests/SHA256SUMS) || fail "checksum mismatch"

image="$(awk '$1 == "image:" && $2 ~ /^postgis\/postgis/ { print $2; exit }' "$COMPOSE_FILE")"
[[ -n "$image" ]] || fail "no PostGIS image in $COMPOSE_FILE"

tmp="$(mktemp -d)"
cleanup() {
  docker stop -t 5 "$NAME" >/dev/null 2>&1 || true
  rm -rf "$tmp"
}
trap cleanup EXIT

printf 'POSTGRES_USER=drill\nPOSTGRES_PASSWORD=%s\n' "$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')" > "$tmp/env"
docker run -d --rm --name "$NAME" --network none --memory 512m --env-file "$tmp/env" "$image" >/dev/null

# The image starts a socket-only server first, for its init scripts; only the
# final server listens on TCP.
for _ in $(seq 90); do
  docker exec "$NAME" pg_isready -q -h 127.0.0.1 -U drill && break
  sleep 1
done
docker exec "$NAME" pg_isready -q -h 127.0.0.1 -U drill || fail "the drill database did not start"

docker exec "$NAME" createdb -U drill -T template0 localloop_drill
docker exec -i "$NAME" pg_restore -U drill -d localloop_drill --no-owner --no-acl --exit-on-error \
  < "$RUN_DIR/postgres/localloop.dump"
docker exec -i "$NAME" psql -X -q -At -F ' ' -v ON_ERROR_STOP=1 -U drill -d localloop_drill \
  < "$PROJECT_DIR/deploy/row-counts.sql" > "$tmp/restored.txt"

awk -v tolerance="$TOLERANCE" '
  NR == FNR { restored[$1] = $2; next }
  {
    tables++; rows += $2
    if (!($1 in restored)) { print "missing table: " $1; bad = 1; next }
    diff = restored[$1] - $2; if (diff < 0) diff = -diff
    if (diff > tolerance) { print $1 ": " $2 " at backup, " restored[$1] " restored"; bad = 1 }
  }
  END { if (bad || !tables) exit 1; print tables " tables, " rows " rows" }
' "$tmp/restored.txt" "$RUN_DIR/manifests/row-counts.txt" > "$tmp/result.txt" ||
  fail "$(cat "$tmp/result.txt")"

echo "RESTORE DRILL PASSED $(date -u +%FT%TZ): backup $(basename "$RUN_DIR"), $(cat "$tmp/result.txt")"
