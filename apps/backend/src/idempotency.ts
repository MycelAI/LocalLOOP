// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import type { PoolClient } from 'pg';
import { pool, rollback } from './db/pool';
import { canonicalHash } from './crypto/canonical';
import { CoreDpError } from './errors';

type CachedResponse = { status: number; body: unknown };
type HandlerResult = CachedResponse & { afterCommit?: () => void };

/**
 * Request-header schema for the routes that accept an Idempotency-Key. The key
 * is part of a btree primary key, so an unbounded one could not be stored.
 */
export const idempotencyHeaderSchema = {
  type: 'object',
  properties: {
    'idempotency-key': {
      type: 'string',
      maxLength: 255,
      description: 'Optional. Repeating a request with the same key and body within 24 hours replays the first response; the same key with another body answers 409.',
    },
  },
};

/**
 * How long a cached Idempotency-Key response is honored. Past this, the key is
 * treated as if it were never used: a request bearing an expired key runs
 * `handler` fresh and overwrites the old cache row (rather than replaying stale
 * data or permanently conflicting). This bounds how long a key can be
 * "squatted" — this profile's single-shared-API-key auth model has no caller
 * identity to scope keys to, so an expiry window is the lightweight mitigation
 * available without inventing new auth infrastructure. The daily
 * cleanup (src/cleanup.ts) deletes rows past this window.
 */
export const IDEMPOTENCY_RETENTION_MS = 1000 * 60 * 60 * 24; // 24 hours

export async function purgeExpiredIdempotencyKeys() {
  const cutoff = new Date(Date.now() - IDEMPOTENCY_RETENTION_MS);
  const { rowCount } = await pool.query('DELETE FROM loop_idempotency_keys WHERE created_at < $1', [cutoff]);
  return rowCount ?? 0;
}

/**
 * REST-level idempotency keyed on the client-supplied `Idempotency-Key` header.
 * Same key + same body within the retention window replays the cached
 * response; same key + a different body within the window is a conflict.
 *
 * Concurrent first-time requests for the same new key are serialized with a
 * Postgres advisory lock scoped to the key: only the first racer runs `handler`
 * and writes the cache row, and every other racer blocks until that row exists,
 * then replays it. Without this, two truly concurrent requests could both run
 * `handler` and hit the underlying create operations' own uniqueness/state
 * invariants, producing two *different* HTTP responses (e.g. 201 for one, 409/400
 * for the other) for what the client believes is a single retried request —
 * defeating the purpose of the Idempotency-Key contract.
 *
 * The lock, the handler's own writes and the cache row share one transaction
 * on one client: either the entity and its cached response both exist or
 * neither does, and the lock ends with the transaction. The handler gets that
 * client and must run its writes on it (`withTransaction`'s `existing`).
 *
 * Side effects that must not happen before the data is durable (broadcasts,
 * metrics, log lines) go into the result's `afterCommit`. It runs once after
 * COMMIT, or after the handler resolves when there is no key, and never on a
 * replay.
 */
export async function withIdempotency(
  route: string,
  key: string | undefined,
  requestBody: unknown,
  handler: (client?: PoolClient) => Promise<HandlerResult>,
): Promise<CachedResponse> {
  if (!key) {
    const { afterCommit, ...response } = await handler();
    afterCommit?.();
    return response;
  }

  const requestHash = canonicalHash(requestBody);
  const cutoff = new Date(Date.now() - IDEMPOTENCY_RETENTION_MS);

  const client = await pool.connect();
  let broken: Error | undefined;
  let result: HandlerResult;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [key]);
    const { rows } = await client.query(
      'SELECT request_hash_sha256, response_status, response_body FROM loop_idempotency_keys WHERE key = $1 AND route = $2 AND created_at >= $3',
      [key, route, cutoff],
    );
    const existing = rows[0] as
      | { request_hash_sha256: string; response_status: number; response_body: unknown }
      | undefined;

    if (existing && existing.request_hash_sha256 !== requestHash) {
      throw new CoreDpError('conflict', `Idempotency-Key '${key}' was already used with a different request body`, {
        details: { idempotency_key: key },
      });
    }

    if (existing) {
      result = { status: existing.response_status, body: existing.response_body };
    } else {
      result = await handler(client);
      await client.query(
        `INSERT INTO loop_idempotency_keys (key, route, request_hash_sha256, response_status, response_body, created_at)
         VALUES ($1,$2,$3,$4,$5,NOW())
         ON CONFLICT (key, route) DO UPDATE SET
           request_hash_sha256 = EXCLUDED.request_hash_sha256,
           response_status = EXCLUDED.response_status,
           response_body = EXCLUDED.response_body,
           created_at = EXCLUDED.created_at`,
        [key, route, requestHash, result.status, result.body],
      );
    }
    await client.query('COMMIT');
  } catch (error) {
    broken = await rollback(client);
    throw error;
  } finally {
    client.release(broken);
  }

  const { afterCommit, ...response } = result;
  afterCommit?.();
  return response;
}
