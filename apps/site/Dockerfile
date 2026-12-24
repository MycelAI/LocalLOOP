# SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
# SPDX-License-Identifier: MIT

FROM oven/bun:1.5.0-alpine@sha256:7e147893b5d516a55e86dddb9e2613c9ff255533f43d88ae870f5fc86e897645 AS builder
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build && bun scripts/generate-csp-hashes.mjs /app/csp-script-hashes.conf

# Non-root nginx (uid 101, listens on 8080; pid and temp paths under /tmp), so
# the container runs with no capabilities and a read-only root filesystem.
FROM nginxinc/nginx-unprivileged:1.31-alpine@sha256:b5047b9b76845eac124358373c6852377c52e4b05834a47647e955dd91cb8f1e
COPY --from=builder /app/out /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY security-headers.conf /etc/nginx/security-headers.conf
# `map` must live in the http context: conf.d/*.conf is included there, and
# 00- sorts before default.conf.
COPY --from=builder /app/csp-script-hashes.conf /etc/nginx/conf.d/00-csp-script-hashes.conf
EXPOSE 8080
