#!/bin/bash
# SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
# SPDX-License-Identifier: MIT

# localLOOP Backend Deployment Setup Script
# This script provisions the non-root user and sets up the deployment environment.
# Run as root: sudo bash deploy/setup.sh

set -euo pipefail

INSTALL_DIR="${INSTALL_DIR:-/opt/localloop-backend}"
SERVICE_USER="${SERVICE_USER:-localloop}"
SERVICE_GROUP="${SERVICE_GROUP:-localloop}"

echo "=== localLOOP Backend Deployment Setup ==="
echo "Install directory: $INSTALL_DIR"
echo "Service user: $SERVICE_USER"
echo ""

# Check if running as root
if [[ $EUID -ne 0 ]]; then
   echo "Error: This script must be run as root (sudo)"
   exit 1
fi

# Create system user if it doesn't exist
if ! id "$SERVICE_USER" &>/dev/null; then
    echo "Creating system user: $SERVICE_USER"
    useradd -r -s /usr/sbin/nologin -d "$INSTALL_DIR" -m "$SERVICE_USER"
else
    echo "User $SERVICE_USER already exists"
fi

# Create installation directory
echo "Setting up installation directory..."
mkdir -p "$INSTALL_DIR"
# data/ (Postgres/Valkey/SeaweedFS state, owned by the containers' users) and
# backups/ (written by the root backup unit) get an owner only when created
# here; re-running setup on a live checkout must not re-own their contents.
for dir in data backups; do
    [[ -d "$INSTALL_DIR/$dir" ]] || install -d -o "$SERVICE_USER" -g "$SERVICE_GROUP" "$INSTALL_DIR/$dir"
done

# Copy application files (if running from source directory)
if [[ -f "src/index.ts" && "$(cd . && pwd -P)" == "$(cd "$INSTALL_DIR" && pwd -P)" ]]; then
    echo "Running from $INSTALL_DIR itself; skipping file copy."
elif [[ -f "src/index.ts" ]]; then
    echo "Copying application files..."
    # Everything `docker compose up -d --build` needs (the Dockerfile COPYs the
    # licence files) plus the tooling configs, so the copy can build and check.
    cp -r src deploy scripts vendor package.json bun.lock tsconfig.json biome.json \
        Dockerfile docker-compose.yml LICENSE NOTICE THIRD_PARTY_NOTICES.md \
        .env.example .env.docker.example "$INSTALL_DIR/"
    chmod +x "$INSTALL_DIR"/deploy/*.sh

    # Copy .env.example if .env doesn't exist
    if [[ ! -f "$INSTALL_DIR/.env" ]]; then
        cp .env.example "$INSTALL_DIR/.env"
        echo ""
        echo "IMPORTANT: Edit $INSTALL_DIR/.env with your production configuration!"
        echo "Required: DATABASE_URL, STORAGE_SECRET_KEY, BETTER_AUTH_SECRET (if auth enabled)"
    fi

    if [[ ! -f "$INSTALL_DIR/.env.docker" ]]; then
        cp .env.docker.example "$INSTALL_DIR/.env.docker"
        echo ""
        echo "IMPORTANT: Edit $INSTALL_DIR/.env.docker before enabling Docker-based operations!"
        echo "Required: POSTGRES_PASSWORD, STORAGE_SECRET_KEY, DATABASE_URL"
    fi
fi

# Skipped when the script runs from INSTALL_DIR itself: a live checkout and its
# .env files keep their owners.
if [[ "$(pwd -P)" != "$(cd "$INSTALL_DIR" && pwd -P)" ]]; then
    # Set ownership of the application files only: not data/ and backups/ (see
    # above), and not the secrets, which the service user may read but not change.
    echo "Setting ownership to $SERVICE_USER:$SERVICE_GROUP..."
    chown "$SERVICE_USER:$SERVICE_GROUP" "$INSTALL_DIR"
    find "$INSTALL_DIR" -mindepth 1 -maxdepth 1 \
        ! -name data ! -name backups ! -name .env ! -name .env.docker \
        -exec chown -R "$SERVICE_USER:$SERVICE_GROUP" {} +
    for secrets in "$INSTALL_DIR/.env" "$INSTALL_DIR/.env.docker"; do
        if [[ -f "$secrets" ]]; then
            chown "root:$SERVICE_GROUP" "$secrets"
            chmod 640 "$secrets"
        fi
    done
fi

# Install systemd units. The unit files in deploy/ use the placeholder path
# /opt/localloop-backend; rewrite it to INSTALL_DIR.
units=(localloop-backend-backup.service localloop-backend-backup.timer
       localloop-backend-restore-drill.service localloop-backend-restore-drill.timer
       localloop-backend-healthcheck.service localloop-backend-healthcheck.timer
       localloop-backend-alert@.service)
if [[ -f "deploy/localloop-backend-backup.service" ]]; then
    installed="$(sed -n 's/^WorkingDirectory=//p' /etc/systemd/system/localloop-backend-backup.service 2>/dev/null || true)"
    if [[ -n "$installed" && "$installed" != "$INSTALL_DIR" && "${FORCE_UNITS:-}" != 1 ]]; then
        echo "Error: the installed units run from $installed. Set FORCE_UNITS=1 to replace them." >&2
        exit 1
    fi
    echo "Installing systemd units for $INSTALL_DIR..."
    for unit in "${units[@]}"; do
        sed "s#/opt/localloop-backend#$INSTALL_DIR#g" "deploy/$unit" > "/etc/systemd/system/$unit"
    done
    systemctl daemon-reload
    echo "Units installed (backup, restore drill, health check, failure alert)."
fi

echo ""
echo "=== Setup Complete ==="
echo ""
echo "Next steps:"
echo "1. Edit $INSTALL_DIR/.env and .env.docker with production credentials"
echo "2. Create the edge network: docker network create --subnet 10.250.250.0/29 localloop-edge"
echo "3. Start the stack: cd $INSTALL_DIR && docker compose up -d --build"
echo "4. Check it: curl -sf http://127.0.0.1:8088/health"
echo "5. Enable the timers: systemctl enable --now localloop-backend-{backup,restore-drill,healthcheck}.timer"
echo "   (set ALERT_WEBHOOK_URL in $INSTALL_DIR/.env to be told about failures; otherwise see systemctl --failed)"
