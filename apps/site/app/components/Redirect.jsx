// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

'use client';

import { useEffect } from 'react';
import { DocOpening } from './docs/DocPage';

/**
 * Client-side redirect for static export (no server redirects).
 * Redirects to the canonical URL, with or without an #anchor, and shows a
 * fallback link for no-JS/crawlers.
 */
export function Redirect({ to }) {
  useEffect(() => {
    const target = to.startsWith('/') ? `${window.location.origin}${to}` : to;
    window.location.replace(target);
  }, [to]);

  return (
    <div className="mk">
      <DocOpening actions={[['Go there now', to]]} title="This page has moved">
        <p>You are being taken to the new address.</p>
      </DocOpening>
    </div>
  );
}
