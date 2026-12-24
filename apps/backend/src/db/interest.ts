// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import type { InterestInput } from '../validation';
import { pool } from './pool';

export type InterestRecord = {
  id: number;
  name: string;
  organization: string | null;
  role: string | null;
  country: string | null;
  city: string | null;
  website: string | null;
  email: string | null;
  message: string | null;
  is_demo: boolean;
  created_at: string;
};

type InterestRow = {
  // pg returns BIGINT/BIGSERIAL as a string to avoid precision loss.
  id: number | string;
  name: string;
  organization: string | null;
  role: string | null;
  country: string | null;
  city: string | null;
  website: string | null;
  email: string | null;
  message: string | null;
  is_demo: boolean;
  created_at: string | Date;
};

const mapInterestRow = (row: InterestRow): InterestRecord => ({
  id: Number(row.id),
  name: row.name,
  organization: row.organization,
  role: row.role,
  country: row.country,
  city: row.city,
  website: row.website,
  email: row.email,
  message: row.message,
  is_demo: Boolean(row.is_demo),
  created_at: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
});

export async function insertInterest(input: InterestInput) {
  const { rows } = await pool.query(
    `INSERT INTO interests
       (name, organization, role, country, city, website, email, message,
        share_email, public_listing, consent_public)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $10)
     RETURNING id, created_at`,
    [
      input.name,
      input.organization ?? null,
      input.role ?? null,
      input.country ?? null,
      input.city ?? null,
      input.website ?? null,
      input.email ?? null,
      input.message ?? null,
      Boolean(input.shareEmail),
      Boolean(input.consentPublic),
    ],
  );
  const created = rows[0] as { id: string; created_at: Date };

  return { id: Number(created.id), created_at: created.created_at.toISOString() };
}

export async function listInterests(limit: number, search?: string) {
  // CASE … share_email: public listings never leak an unshared address.
  if (search) {
    const { rows } = await pool.query(
      `SELECT id, name, organization, role, country, city, website,
              CASE WHEN share_email THEN email ELSE NULL END AS email,
              message, is_demo, created_at
       FROM interests
       WHERE public_listing AND search_document @@ plainto_tsquery('simple', $1)
       ORDER BY ts_rank(search_document, plainto_tsquery('simple', $1)) DESC, created_at DESC
       LIMIT $2`,
      [search, limit],
    );
    return (rows as InterestRow[]).map(mapInterestRow);
  }

  const { rows } = await pool.query(
    `SELECT id, name, organization, role, country, city, website,
            CASE WHEN share_email THEN email ELSE NULL END AS email,
            message, is_demo, created_at
     FROM interests
     WHERE public_listing
     ORDER BY created_at DESC
     LIMIT $1`,
    [limit],
  );
  return (rows as InterestRow[]).map(mapInterestRow);
}

export async function countInterests(search?: string) {
  const { rows } = search
    ? await pool.query(
        `SELECT COUNT(*)::int AS total
         FROM interests
         WHERE public_listing AND search_document @@ plainto_tsquery('simple', $1)`,
        [search],
      )
    : await pool.query('SELECT COUNT(*)::int AS total FROM interests WHERE public_listing');
  return Number(rows[0]?.total ?? 0);
}

/** How long an interest entry is kept. The privacy texts state this period. */
export const INTEREST_RETENTION_MONTHS = 24;

/** Deletes entries past the retention period; the fictional demo rows stay. */
export async function purgeExpiredInterests(now = new Date()) {
  const { rowCount } = await pool.query(
    'DELETE FROM interests WHERE NOT is_demo AND created_at < $1::timestamptz - make_interval(months => $2)',
    [now, INTEREST_RETENTION_MONTHS],
  );
  return rowCount ?? 0;
}
