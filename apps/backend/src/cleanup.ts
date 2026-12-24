// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { purgeExpiredInterests } from './db/interest';
import { purgeExpiredIdempotencyKeys } from './idempotency';

const DAY_MS = 24 * 60 * 60 * 1000;

type Log = {
  info: (details: object, message: string) => void;
  error: (details: object, message: string) => void;
};

const jobs = {
  'interest entries': purgeExpiredInterests,
  'idempotency keys': purgeExpiredIdempotencyKeys,
};

/** Deletes expired rows. One failing job neither stops the other nor throws. */
export async function runCleanup(log: Log) {
  for (const [what, purge] of Object.entries(jobs)) {
    try {
      const deleted = await purge();
      if (deleted > 0) log.info({ deleted }, `Deleted expired ${what}`);
    } catch (err) {
      log.error({ err }, `Deleting expired ${what} failed`);
    }
  }
}

/** Runs the cleanup now and once a day; returns a function that stops it. */
export function startDailyCleanup(log: Log) {
  void runCleanup(log);
  const timer = setInterval(() => void runCleanup(log), DAY_MS);
  timer.unref();
  return () => clearInterval(timer);
}
