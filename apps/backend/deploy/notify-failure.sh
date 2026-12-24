#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
# SPDX-License-Identifier: MIT

# Reports a failed systemd unit to ALERT_WEBHOOK_URL (Slack/Discord/generic
# JSON). Started by localloop-backend-alert@.service through OnFailure=.
# NOTIFY_DRY_RUN=1 prints the message instead of sending it.
set -euo pipefail

unit="${1:?usage: notify-failure.sh <unit>}"
payload="$(jq -cRn --arg t "localLOOP: unit $unit failed on $(hostname)" '{text: $t}')"

if [[ "${NOTIFY_DRY_RUN:-}" == 1 ]]; then
  echo "$payload"
  exit 0
fi
if [[ -z "${ALERT_WEBHOOK_URL:-}" ]]; then
  echo "ALERT_WEBHOOK_URL is not set; nobody was told that $unit failed" >&2
  exit 1
fi
# The address is a secret: pass it on stdin, not in the process list.
printf 'url = "%s"\n' "$ALERT_WEBHOOK_URL" |
  curl -fsS -m 10 --retry 2 -K - -H 'Content-Type: application/json' -d "$payload" -o /dev/null
echo "Reported the failure of $unit"
