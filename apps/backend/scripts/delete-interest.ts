// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

// Deletes one interest entry on request: bun run interest:delete -- <id>
// Prints no personal data. See "Deleting an interest entry" in the README.
import { Queue } from 'bullmq';
import { pool } from '../src/db/pool';
import { closeQueue, getConnection } from '../src/queue';

const id = Number(process.argv[2]);
if (!Number.isSafeInteger(id) || id <= 0) {
  console.error('Usage: bun run interest:delete -- <id>');
  process.exit(1);
}

const queue = new Queue('interest', { connection: getConnection() as never });
try {
  // interest_events rows go with the entry (ON DELETE CASCADE).
  const { rowCount } = await pool.query('DELETE FROM interests WHERE id = $1', [id]);

  const jobs = await queue.getJobs(['waiting', 'delayed', 'active', 'completed', 'failed', 'prioritized']);
  const own = jobs.filter((job) => Number(job?.data?.id) === id);
  for (const job of own) await job.remove();

  const retentionDays = Number(process.env.RETENTION_DAYS ?? 14) || 14;
  const lastCopy = new Date(Date.now() + (retentionDays + 2) * 24 * 60 * 60 * 1000);
  console.log(`Deleted ${rowCount} entry and ${own.length} queued job(s) for id ${id}.`);
  console.log(`Nightly dumps that contain it are gone by ${lastCopy.toISOString().slice(0, 10)}. After restoring an older dump, run this again.`);
} finally {
  await queue.close();
  await closeQueue();
  await pool.end();
}
