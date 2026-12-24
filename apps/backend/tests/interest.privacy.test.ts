// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { afterAll, describe, expect, it } from 'bun:test';
import { probeDatabase } from './dbReady';
import { countInterests, insertInterest, listInterests, purgeExpiredInterests } from '../src/db/interest';
import { pool } from '../src/db/pool';

const dbReady = await probeDatabase('interest.privacy');
const createdIds: number[] = [];

afterAll(async () => {
  if (!dbReady) return;
  for (const id of createdIds) {
    await pool.query('DELETE FROM interests WHERE id = $1', [id]).catch(() => undefined);
  }
});

describe('interest list email privacy', () => {
  it.skipIf(!dbReady)('hides the email in list and search as soon as shareEmail is revoked', async () => {

    const marker = `privacy-${Date.now()}`;
    const created = await insertInterest({
      name: marker,
      organization: 'Privacy Lab',
      role: undefined,
      country: 'DE',
      city: 'Berlin',
      website: undefined,
      email: `${marker}@example.com`,
      message: `searchable-${marker}`,
      shareEmail: true,
      consentPublic: true,
    });
    createdIds.push(created.id);

    await pool.query('UPDATE interests SET share_email = FALSE WHERE id = $1', [created.id]);

    const results = await listInterests(50, marker);
    const hit = results.find((row) => row.id === created.id);
    expect(hit).toBeDefined();
    expect(hit?.email).toBeNull();

    const unscoped = await listInterests(50);
    const hit2 = unscoped.find((row) => row.id === created.id);
    expect(hit2?.email).toBeNull();
  });

  it.skipIf(!dbReady)('search follows the row: found at once, gone when unlisted or deleted', async () => {
    const marker = `live${Date.now()}`;
    const created = await insertInterest({ name: marker, shareEmail: false, consentPublic: true });
    createdIds.push(created.id);
    expect((await listInterests(50, marker)).map((row) => row.id)).toEqual([created.id]);
    expect(await countInterests(marker)).toBe(1);

    await pool.query('UPDATE interests SET public_listing = FALSE WHERE id = $1', [created.id]);
    expect(await listInterests(50, marker)).toEqual([]);
    expect(await countInterests(marker)).toBe(0);

    await pool.query('UPDATE interests SET public_listing = TRUE WHERE id = $1', [created.id]);
    await pool.query('DELETE FROM interests WHERE id = $1', [created.id]);
    expect(await countInterests(marker)).toBe(0);
  });

  it.skipIf(!dbReady)('stores a private submission without listing it', async () => {
    const marker = `private${Date.now()}`;
    const before = await countInterests();
    const created = await insertInterest({ name: marker, shareEmail: true, consentPublic: false });
    createdIds.push(created.id);
    expect(await countInterests()).toBe(before);
    expect(await listInterests(50, marker)).toEqual([]);
    expect((await listInterests(100)).some((row) => row.id === created.id)).toBe(false);
  });

  it.skipIf(!dbReady)('deletes entries older than 24 months and keeps younger and demo ones', async () => {
    const now = new Date('2020-06-15T12:00:00Z');
    const insertAt = async (createdAt: string, isDemo = false) => {
      const { rows } = await pool.query(
        'INSERT INTO interests (name, is_demo, created_at, public_listing, consent_public) VALUES ($1, $2, $3, FALSE, FALSE) RETURNING id',
        ['retention', isDemo, createdAt],
      );
      createdIds.push(Number(rows[0].id));
      return Number(rows[0].id);
    };
    const expired = await insertAt('2018-06-15T11:59:59Z');
    const atLimit = await insertAt('2018-06-15T12:00:00Z');
    const demo = await insertAt('2017-01-01T00:00:00Z', true);

    expect(await purgeExpiredInterests(now)).toBe(1);
    const { rows } = await pool.query('SELECT id FROM interests WHERE id = ANY($1::bigint[]) ORDER BY id', [[expired, atLimit, demo]]);
    expect(rows.map((row) => Number(row.id))).toEqual([atLimit, demo]);
  });
});
