# localLOOP Backend

Backend service for the localLOOP lab demo — interest registry, city data, and minimal LOOP protocol interop flows.

> This project is an early, low-TRL concept. There are no public pilots or deployments. Lab demo only.

## At a glance
| Item | Details |
| --- | --- |
| Runtime | Bun + Fastify |
| Data | PostgreSQL (PostGIS), Valkey 9 (Redis-compatible, via BullMQ/ioredis), SeaweedFS (S3-compatible, configured via `STORAGE_*`; not yet used by any route) |
| API base | https://loop.urbnia.com/api/ (same-origin behind the site; the former API hostname redirects here, see [DOMAIN-POLICY.md](DOMAIN-POLICY.md)) |
| Docs | Live OpenAPI at `/openapi.json`, Redoc at `/docs` (also `/api/openapi.json`, `/api/docs`, `/api/health`) |

## Quickstart (local)
```bash
bun install
cp .env.example .env                  # development machines only
cp .env.docker.example .env.docker    # compose needs the file to exist
docker network create --subnet 10.250.250.0/29 localloop-edge   # once per machine
docker compose up -d postgres redis seaweedfs
bun run lab:demo                      # migrate, seed and simulate the lab flow
bun run dev                           # API on :8088
bun run test                          # all tests (--isolate; see CONTRIBUTING.md)
bun run typecheck && bun run lint
```

To run the `api` container as well, set the passwords in `.env.docker` to the
values in `.env`. Never run
these steps on the production host.

> **Caution:** DB-backed tests apply migrations to whatever `DATABASE_URL`
> points at. On a host whose `.env` targets a real database, point
> `DATABASE_URL` at a scratch database (e.g. `localloop_test`) and set an
> explicit `REDIS_URL` with the password before running `bun run test`.

`.env.example` holds host-reachable addresses for running the API on the host;
`.env.docker.example` holds the in-network service names (`postgres`, `redis`,
`seaweedfs`) the compose `api` container uses. DB-backed tests apply
migrations to whatever `DATABASE_URL` points at and report as *skipped* when no
database is reachable.

## API

### Health
| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Service + DB + Redis status (`db`, `redis`). Returns `503` if either probe fails. `Cache-Control: no-store`. |

### Interest
| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/interest` | Submit an Expression of Interest |
| `GET` | `/api/interest` | List Expressions of Interest |
| `GET` | `/api/interest/stream` | SSE stream for new interest events |

### Loop demo (MaterialDNA → Offer → Match → Transfer)
| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/v1/material` | Register a MaterialDNA record |
| `GET` | `/api/v1/material/:id` | Retrieve a material by ID |
| `GET` | `/api/v1/material` | List materials (`limit`, `category`) |
| `POST` | `/api/v1/material/search` | Spec §8.1 protocol search (`category` glob, `radius_km`, `min_quantity`) and additive Core-DP contract (`limit` + filters + cursor). Read-rate-limited |
| `GET` | `/api/v1/node/info` | NodeInfo JSON-LD (validates against canonical node-info schema) |
| `GET` | `/api/v1/signals` | LoopSignalConfig JSON-LD published by this node (spec §8.1) |
| `POST` | `/api/v1/transaction` | Record a transaction (canonical transaction schema); responds TransactionStatus |
| `GET` | `/api/v1/transaction/:id` | Resolve a transaction's `settlement_url` |
| `POST` | `/api/v1/product` | Register a ProductDNA record |
| `GET` | `/api/v1/product/:id` | Retrieve a product by ID |
| `GET` | `/api/v1/product` | List products (`limit`, `category`) |
| `POST` | `/api/v1/product/search` | Core-DP search (additive lab profile) |
| `POST` | `/api/v1/offer` | Create an Offer (spec §8.1; `Idempotency-Key` honoured) |
| `GET` | `/api/v1/offer/:id` | Retrieve an offer by ID |
| `GET` | `/api/v1/offer` | List offers (`limit`, `status`) |
| `POST` | `/api/v1/match` | Record a Match (spec §8.1; reserves the offer; `409` if already reserved) |
| `GET` | `/api/v1/match/:id` | Retrieve a match by ID |
| `GET` | `/api/v1/match` | List matches (`limit`) |
| `POST` | `/api/v1/transfer` | Record a Transfer (spec §8.1; `409` if the match already has an active transfer) |
| `GET` | `/api/v1/transfer/:id` | Retrieve a transfer by ID |
| `GET` | `/api/v1/transfer` | List transfers (`limit`) |
| `POST` | `/api/v1/material-status` | Record a material status update (`Idempotency-Key` honoured) |
| `GET` | `/api/v1/events` | List loop events (`limit`) |
| `GET` | `/api/v1/stream` | SSE stream for loop events |
| `POST` | `/api/v1/relay` | Relay a supported lab loop event from another node |

### Federation
| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/v1/federation/nodes` | List known federation nodes |
| `POST` | `/api/v1/federation/handshake` | Register a federation node (lab-only handshake) |
| `POST` | `/api/v1/federate/announce` | Spec §8.2 MaterialAnnouncement (requires §9.2 node headers **and** the API key) |
| `POST` | `/api/v1/federate/offer` | Spec §8.2 inbound MaterialOffer for a locally hosted material (node headers **and** the API key) |

### Evidence (Core-DP append-only log)
| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/v1/evidence` | List evidence entries (cursor-paginated, oldest first) |
| `GET` | `/api/v1/evidence/:event_id` | Fetch one evidence entry |
| `POST` | `/api/v1/evidence/search` | Filtered evidence search (Core-DP contract) |

### Cities
| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/cities` | List demo cities |
| `GET` | `/api/cities/:slug` | City detail |
| `GET` | `/api/cities/geojson` | GeoJSON FeatureCollection |

### Payments (only when `PAYMENTS_ENABLED=true`; otherwise `503`)
| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/payments/intent` | Record a payment intent (lab intake, no processor wired) |
| `POST` | `/api/payments/webhook` | Record an inbound payment webhook payload |

### Auth
| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/auth/status` | Whether better-auth is enabled/active |
| `ALL` | `/api/auth/*` | better-auth handler (only when `AUTH_ENABLED=true`; otherwise `503`) |

### Other
| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/metrics` | In-memory service metrics snapshot |
| `GET` | `/api/privacy` | Privacy notice |
| `GET` | `/openapi.json` | OpenAPI spec (auto-generated; `info.version` is the package version, `info.x-protocol-version` the LOOP spec baseline) |
| `GET` | `/docs` | Redoc UI |

LOOP write routes accept both `application/json` and `application/ld+json`.
Protocol GET endpoints (`/api/v1/node/info`, `/api/v1/signals`, `/api/v1/transaction/:id`) respond with `application/ld+json`.
Node-to-node routes (`/api/v1/federate/*`) require the spec §9.2 headers
`X-Node-ID`, `X-Node-Signature`, and `X-Timestamp` (±5 minutes). Signature
presence and timestamp freshness are enforced; cryptographic verification is
not implemented in this lab preview.

## Spec conformance

This service aims to be the reference implementation of the LOOP protocol
([`protocol/`](../../protocol/README.md) in this monorepo) v0.2.0: every
endpoint required by SPECIFICATION.md §8 and `openapi.json` is implemented and
validated against the canonical JSON schemas (synced byte-identical into
`src/schemas/`).

Required components outside §8 (LoopCost routing, LoopCoin engine, signal voting,
announcement propagation) are not implemented; see the boundaries in the
compliance matrix.

- Compliance matrix: [docs/SPEC-COMPLIANCE.md](docs/SPEC-COMPLIANCE.md)
- `bun run check:conformance` — three-way drift gate (backend ↔ `protocol/`
  ↔ docs-hub mirror at `apps/site/public/projects/loop-protocol/`):
  schema copies, mirrored artifacts, and the implemented route surface must
  not drift. Runs in tests (`tests/conformance.test.ts`), in
  `scripts/ci-local.sh conformance` at the repository root, and in the root
  `.github/workflows/conformance.yml` workflow. The required `gate` check runs
  `scripts/ci-local.sh` on every pull request.
- `tests/specResponses.test.ts` validates live route responses against the
  canonical JSON schemas.

## Environment variables

See `.env.example` for the full list with descriptions. Key variables:

| Variable | Default | Description |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql://localloop:localloop_dev@localhost:55432/localloop` | Postgres connection string (dev default; must be set explicitly in production) |
| `DATABASE_SSL` | `false` | Enable TLS for Postgres |
| `DB_POOL_SIZE` | `10` | Max pool connections |
| `DB_IDLE_TIMEOUT_MS` | `30000` | Close idle connections after ms |
| `DB_CONNECTION_TIMEOUT_MS` | `5000` | Fail if no pool slot in ms |
| `REDIS_URL` | `redis://localhost:6381` | Valkey/Redis connection string (must embed a password in production; the compose service always requires one) |
| `REDIS_PASSWORD` | — | Redis password for the compose redis service |
| `STORAGE_SECRET_KEY` | `localloop_dev_secret` | SeaweedFS S3 secret (must be set and non-weak in production even though no route uses the store yet). `STORAGE_ENDPOINT`/`STORAGE_PORT`/`STORAGE_ACCESS_KEY`/`STORAGE_BUCKET`/`STORAGE_USE_SSL` complete the set; the former `MINIO_*` names are still read as a deprecated fallback |
| `ALLOWED_ORIGINS` | `https://loop.urbnia.com` | CORS allowlist (comma-separated) |
| `NODE_ID` | `lab-hub.loop` | Node identifier (pattern: `*.loop`) |
| `NODE_CAPABILITIES` | `material-registry,loopsignal` | Advertised capabilities; canonical enum only |
| `NODE_LAT` / `NODE_LON` | `48.1351` / `11.582` | Node location (required by canonical node-info schema; powers `radius_km` search) |
| `NODE_CITY` / `NODE_COUNTRY` | — | Optional node location metadata |
| `RATE_LIMIT_MAX` | `600` | Global read-route limit per window; write routes use `RATE_LIMIT_WRITE_MAX` |
| `RATE_LIMIT_WRITE_MAX` | `20` | Write route rate limit per window |
| `REQUEST_TIMEOUT_MS` | `30000` | Server connection timeout |
| `AUTH_ENABLED` | `false` | Enable BetterAuth |
| `API_KEY_ENABLED` | `false` (`.env.docker.example`: `true`) | Require `X-API-Key` (or `Authorization: Bearer`) on the lab write routes and on `/api/v1/evidence*`. `POST /api/interest` is always public |
| `API_KEY` | — | The key. `POST /api/v1/relay`, `POST /api/v1/federate/*`, `POST /api/v1/federation/handshake` and `/api/payments/*` **always** require it, whatever `API_KEY_ENABLED` says, and answer `503` when it is unset; in production it must be non-weak whenever set |
| `SSE_MAX_CLIENTS` / `SSE_MAX_CLIENTS_PER_IP` | `200` / `5` | Open streams per SSE endpoint, in total and per client IP |
| `TRUSTED_PROXY_CIDRS` | `10.250.250.0/29` | Peers whose `X-Forwarded-For` is trusted for `request.ip` (and so for the per-IP limits): the `localloop-edge` network that only Traefik and the API join |
| `RUN_MIGRATIONS` | `true` | Auto-run DB migrations on startup |
| `WORKER_ENABLED` | `false` | Queue a job for each `POST /api/interest` and consume it. A job carries only the entry's id and timestamp. With the default `false` nothing is queued. |
| `ALERT_WEBHOOK_URL` | — | Optional, read by the scripts in `deploy/`, not by the API. The health check (local API, then the public addresses in `PUBLIC_URLS`) and failed backup or restore-drill units post a JSON `{text: ...}` here (Slack/Discord/generic webhook). Without it, failures are visible only in `systemctl --failed` and the journal |

In `NODE_ENV=production` the server refuses to start with missing or weak secrets.

## Edge network and limits

The shared Traefik reaches the API over a dedicated Docker network,
`localloop-edge` (`10.250.250.0/29`), that nothing else joins; the API is not on
the shared `proxy` network. Create it once per host and attach Traefik
(`/root/traefik/docker-compose.yml` lists it under `networks`):

```bash
docker network create --subnet 10.250.250.0/29 localloop-edge
docker network connect localloop-edge traefik   # live; or recreate Traefik
```

Limits, outermost first:

- Traefik `localloop-api-ratelimit`: 20 requests/s per client IP, burst 60.
- The API: 600 reads and 20 writes per route per 15 minutes per client IP
  (`RATE_LIMIT_*`); 5 open streams per IP and 200 in total per SSE endpoint;
  64 KiB bodies (`BODY_LIMIT`).
- `X-Forwarded-For` counts only from `TRUSTED_PROXY_CIDRS`, so no container
  or client can choose its own address.

The container runs as a non-root user with no capabilities, a read-only root
filesystem (`/tmp` is a tmpfs), and CPU, memory and process limits.

## Deleting an interest entry

Entries are deleted automatically after 24 months (`src/cleanup.ts`, at start and
once a day). To delete one earlier, for example on request:

```bash
bun run interest:delete -- <id>      # uses DATABASE_URL and REDIS_URL
```

It removes the entry, its events and any queued job, and prints the date by which
the last nightly dump containing it is gone. Confirm with
`SELECT count(*) FROM interests WHERE id = <id>`. After restoring an older dump,
run it again for every entry deleted since that dump.

## Repo layout
```
src/
  config.ts        env validation (Zod)
  server.ts        Fastify app setup
  routes/          one file per route group
  db/
    pool.ts        pg connection pool
    migrations/    numbered .sql files
    loop.ts        loop entity queries
  realtime/        SSE stream handlers
  security/        API key middleware
scripts/           lab demo + federation scripts
deploy/            backup, restore-drill, health-check and alert scripts, systemd units
vendor/redoc/      pinned Redoc bundle served by /api/docs
tests/             Bun test suite
```

## Database layer
One access pattern: parameterized SQL through the shared `pg` pool
(`src/db/pool.ts`; `withTransaction` for multi-statement writes), one query
module per area in `src/db/` (`interest.ts`, `cities.ts`, `loop.ts`,
`evidence.ts`, `payments.ts`, `federationNodes.ts`, `interestEvents.ts`).
The schema is owned by the SQL files in `src/db/migrations/`, applied in order
by `src/db/migrate.ts` (on start when `RUN_MIGRATIONS=true`, or
`bun run migrate`). better-auth (when enabled) uses its own small pool against
the same database. There is no ORM and no generate step; Prisma was removed in
0.9.0.

## Notes
- Lab demo only. No public pilots or deployments.
- The normative protocol reference is [`protocol/SPECIFICATION.md`](../../protocol/SPECIFICATION.md)
  (rendered at https://loop.urbnia.com/protocol/spec/).
- This tree was the standalone `local-loop-io/localloop-backend` repository
  (now archived); it lives at `apps/backend/` in the localLOOP monorepo.

## Links
- Protocol source: [`protocol/`](../../protocol/README.md)
- Protocol spec (rendered): https://loop.urbnia.com/protocol/spec/
- Live API docs: https://loop.urbnia.com/api/docs
- Docs hub: https://loop.urbnia.com
- Monorepo overview: [`README.md`](../../README.md)

## License
The backend source code is released under the [MIT License](LICENSE).
Canonical schema copies in `src/schemas/` come from `protocol/` and keep its
licensing (MIT). The localLOOP and LOOP names and logos are reserved brand
assets and are not covered by the MIT License. Per-file details are recorded
with SPDX headers and the repository's `REUSE.toml`. Contributing:
[`CONTRIBUTING.md`](CONTRIBUTING.md); security reports:
[`SECURITY.md`](SECURITY.md).
