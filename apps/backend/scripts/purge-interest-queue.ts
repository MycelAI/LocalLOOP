// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT
//
// Empties the interest queue. Without --purge it only counts. Prints no personal data.
import { Queue } from 'bullmq';
import { pool } from '../src/db/pool';
import { closeQueue, getConnection } from '../src/queue';

const queue = new Queue('interest', { connection: getConnection() as never });
try {
  const jobs = await queue.getJobs(['waiting', 'delayed', 'active', 'completed', 'failed', 'prioritized']);
  const ids = [...new Set(jobs.map((job) => Number(job?.data?.id)).filter(Number.isSafeInteger))];
  const { rows } = await pool.query('SELECT id FROM interests WHERE id = ANY($1::bigint[])', [ids]);
  console.log(`jobs=${jobs.length} ids=${ids.length} missing_in_database=${ids.length - rows.length}`);
  if (process.argv.includes('--purge')) {
    await queue.obliterate({ force: true });
    console.log('remaining', await queue.getJobCounts());
  }
} finally {
  await queue.close();
  await closeQueue();
  await pool.end();
}
