# Security Policy

The reporting process, response targets, supported versions and scope for all
of localLOOP are in the [root security policy](../../SECURITY.md).

## Reporting a vulnerability

Please report security issues through
[GitHub private vulnerability reporting](https://github.com/MycelAI/LocalLOOP/security/advisories/new)
or by emailing **dev@mycel-ai.de** (GitHub: @alpha912).
Do not open public issues for security-sensitive reports.

## Scope

This tree contains the localLOOP backend API (lab demo only), served at
`https://loop.urbnia.com/api/`. Its code, configuration, container setup and
dependencies are in scope.

## Response timeline

- Initial response: within 48 hours
- Status update: within 5 business days

## Secure deployment notes

- Keep the API off the public internet. Compose publishes it only on
  `127.0.0.1:8088`; the only public path is the shared Traefik's
  `localloop-api` router (`https://loop.urbnia.com/api/*`, TLS terminated at
  Traefik), over the dedicated `localloop-edge` network that only Traefik and
  the API join. `X-Forwarded-For` is trusted only from that subnet
  (`TRUSTED_PROXY_CIDRS`), so neither clients nor other containers can pick
  their own address for the per-IP limits.
- Rate limits: Traefik per client IP (20/s, burst 60), then 600 reads and 20
  writes per route per 15 minutes per IP, 5 streams per IP per SSE endpoint.
- `POST /api/v1/relay`, `POST /api/v1/federate/*`, `POST /api/v1/federation/handshake`
  and `/api/payments/*` always require `API_KEY` (header `X-API-Key` or
  `Authorization: Bearer`). The other lab writes and `/api/v1/evidence*` need it
  with `API_KEY_ENABLED=true`, which `.env.docker.example` sets. The interest form
  (`POST /api/interest`) is always public.
- Containers: the API runs as uid 10001 with no capabilities, a read-only root
  filesystem and CPU/memory/process limits; the site runs unprivileged nginx
  with the same restrictions; images are pinned by digest. Backups are written
  owner-only (`umask 077`).
- Keep `ALLOWED_ORIGINS` limited to the site origin, which by default is
  `https://loop.urbnia.com`.
- Run with `NODE_ENV=production`. The config then refuses missing or weak
  secrets (`DATABASE_URL` password, `STORAGE_SECRET_KEY`, `BETTER_AUTH_SECRET`
  and `API_KEY` whenever set) and a `REDIS_URL` without a password.
- PostgreSQL, Valkey and SeaweedFS listen on loopback ports only. Keep their
  data directories (`data/`) and nightly dumps (`backups/`) out of version
  control and readable only by the service owner.
- Keep `.env` and `.env.docker` git-ignored and never commit them.
- Never run the test suite against the production database. See the root
  [CONTRIBUTING.md](../../CONTRIBUTING.md#backend-tests-need-a-scratch-database).

*Last reviewed: 2026-10-14*
