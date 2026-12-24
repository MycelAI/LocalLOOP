#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
# SPDX-License-Identifier: MIT

# Basic health-check alerting: polls the local API's /health endpoint, then the
# public addresses in PUBLIC_URLS (Traefik, certificate, site container), and
# reports failure two ways — (1) a non-zero exit, so the systemd service
# that runs this script is marked failed and shows up in `systemctl
# --failed` / `journalctl -u localloop-backend-healthcheck`, and (2) an
# optional webhook POST (Slack/Discord/generic-JSON compatible) if
# ALERT_WEBHOOK_URL is set. Deliberately not a metrics/alerting stack —
# this is a lab-stage solo-operator project; a systemd timer plus a
# reachable failure signal is the appropriate scope, matching the existing
# backup.sh automation pattern.

set -euo pipefail

HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:8088/health}"
TIMEOUT_SECONDS="${TIMEOUT_SECONDS:-5}"
ALERT_WEBHOOK_URL="${ALERT_WEBHOOK_URL:-}"
# Space-separated; set it empty to check only the local API.
PUBLIC_URLS="${PUBLIC_URLS-https://loop.urbnia.com/ https://loop.urbnia.com/api/health}"

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Missing required command: $1" >&2
    exit 1
  fi
}

require_command curl
require_command jq

send_alert() {
  local message="$1"
  echo "ALERT: $message" >&2
  if [[ -n "$ALERT_WEBHOOK_URL" ]]; then
    # Build the payload with jq so a message containing quotes (the /health JSON
    # body is embedded verbatim on the degraded path) stays valid JSON.
    local payload
    payload="$(jq -Rn --arg t "localLOOP backend health check failed: $message" '{text: $t}')"
    curl -fsS -m "$TIMEOUT_SECONDS" -X POST "$ALERT_WEBHOOK_URL" \
      -H 'Content-Type: application/json' \
      -d "$payload" \
      >/dev/null 2>&1 || echo "ALERT: failed to deliver webhook notification" >&2
  fi
}

# No -f: /health answers 503 with a JSON body when degraded, and that body
# (status/db/redis) is the useful part of the alert. Only a transport failure
# is reported as "could not reach".
response="$(curl -sS -m "$TIMEOUT_SECONDS" -w $'\n%{http_code}' "$HEALTH_URL" 2>&1)" || {
  send_alert "could not reach $HEALTH_URL: $response"
  exit 1
}
http_code="${response##*$'\n'}"
body="${response%$'\n'*}"

# Read the fields with jq, tolerating a body that is not JSON at all (a proxy's
# HTML 502, a 404 page): under `set -euo pipefail` a failed extraction used to
# end the script before send_alert ran, so exactly those outages went silent.
field() {
  jq -r --arg k "$1" 'if type == "object" then (.[$k] // empty) | tostring else empty end' <<<"$body" 2>/dev/null || true
}
status="$(field status)"
db="$(field db)"
redis="$(field redis)"

if [[ "$http_code" != "200" || "$status" != "ok" ]]; then
  send_alert "http=$http_code status=${status:-unknown} db=${db:-unknown} redis=${redis:-unknown} (full body: $body)"
  exit 1
fi

for url in $PUBLIC_URLS; do
  if ! error="$(curl -fsS -m "$TIMEOUT_SECONDS" --retry 2 --retry-delay 3 --retry-all-errors -o /dev/null "$url" 2>&1)"; then
    send_alert "public address $url: ${error##*$'\n'}"
    exit 1
  fi
done

echo "localLOOP backend healthy: status=$status db=$db redis=$redis"
