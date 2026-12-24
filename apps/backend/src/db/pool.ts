// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { Pool, type PoolClient } from 'pg';
import { config } from '../config';

export const pool = new Pool({
  connectionString: config.databaseUrl,
  max: config.dbPoolSize,
  idleTimeoutMillis: config.dbIdleTimeoutMs,
  connectionTimeoutMillis: config.dbConnectionTimeoutMs,
  ssl: config.databaseSsl ? { rejectUnauthorized: true } : undefined,
});

pool.on('error', (err: Error) => {
  console.error('Postgres pool error', err);
});

/**
 * Minimal structural type satisfied by both `pool` and a checked-out `PoolClient`,
 * so query helpers can run either against the pool directly or inside a transaction.
 */
export interface Queryable {
  query(text: string, values?: unknown[]): Promise<{ rows: any[] }>;
}

/**
 * Run `fn` inside a single transaction.
 * Commits on success, rolls back on any throw. With `existing`, the caller
 * already has a transaction open on that client (e.g. `withIdempotency`) and
 * owns its COMMIT or ROLLBACK, so `fn` just joins it. That also means a single
 * request never needs two pool slots: with `DB_POOL_SIZE` concurrent keyed
 * writes, holding one while waiting for a second would exhaust the pool.
 */
export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
  existing?: PoolClient,
): Promise<T> {
  if (existing) {
    return fn(existing);
  }

  const client = await pool.connect();
  let broken: Error | undefined;
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    broken = await rollback(client);
    throw error;
  } finally {
    client.release(broken);
  }
}

/**
 * Roll back without masking the error that caused it. Returns the failure when
 * the connection is unusable, so the caller can drop it from the pool.
 */
export async function rollback(client: PoolClient): Promise<Error | undefined> {
  try {
    await client.query('ROLLBACK');
    return undefined;
  } catch (error) {
    return error as Error;
  }
}
