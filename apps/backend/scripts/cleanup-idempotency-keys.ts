// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { pool } from '../src/db/pool';
import { purgeExpiredIdempotencyKeys } from '../src/idempotency';

// The API does this once a day by itself (src/cleanup.ts); this is the manual run.
purgeExpiredIdempotencyKeys()
  .then((deleted) => console.log(`Deleted ${deleted} expired idempotency key(s)`))
  .catch((error) => {
    console.error('Idempotency key cleanup failed', error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
