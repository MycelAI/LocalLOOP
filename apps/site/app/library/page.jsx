// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Library',
  description: 'JSON Schemas and validated example payloads for people who implement the LOOP protocol.',
  path: '/library',
});

export default function LibraryPage() {
  return (
    <div className="content-stack">
      <div className="content-panel">
        <h1 className="hub-heading">Library</h1>
        <p>
          Browse the schema library and validated example payloads used by implementers
          and node operators. Early concept stage.
        </p>
      </div>

      <div className="content-panel">
        <h2 className="visually-hidden">Library sections</h2>
        <div className="grid">
          <a className="card has-icon" href="/library/schemas/">
            <span className="card-icon" aria-hidden="true">
              <i className="ph-bold ph-brackets-curly"></i>
            </span>
            <h3>Schemas</h3>
            <p>MaterialDNA, ProductDNA, Offer, Match, Transfer, and more.</p>
          </a>
          <a className="card has-icon" href="/library/examples/">
            <span className="card-icon" aria-hidden="true">
              <i className="ph-bold ph-file-code"></i>
            </span>
            <h3>Examples</h3>
            <p>Validated payload flows and transactions.</p>
          </a>
        </div>
      </div>
    </div>
  );
}
