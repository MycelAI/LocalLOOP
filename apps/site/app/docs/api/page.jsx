// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Lab API documentation',
  description: 'Where to find the reference for the localLOOP lab API, live and on your own machine.',
  path: '/docs/api',
});

export default function ApiDocsPage() {
  return (
    <div className="content-stack">
      <div className="content-panel">
        <h1 className="hub-heading">API docs</h1>
        <p>
          The live backend serves its own Redoc reference at /api/docs; this page links to it
          directly. The normative protocol contract lives in the
          mirrored <code>loop-protocol</code> OpenAPI artifact.
        </p>
        <div className="cta-row">
          <a
            className="button primary"
            href="https://loop.urbnia.com/api/docs"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open live Redoc
          </a>
          <a
            className="button secondary"
            href="https://loop.urbnia.com/api/openapi.json"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open lab OpenAPI JSON
          </a>
          <a
            className="button secondary"
            href="https://loop.urbnia.com/projects/loop-protocol/openapi.json"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open protocol reference
          </a>
        </div>
      </div>

      <div className="content-panel">
        <h2>Local development</h2>
        <p>
          When the backend is running locally, open <code>http://localhost:8088/docs</code> or{' '}
              <code>http://localhost:8088/openapi.json</code> directly in your browser.
        </p>
        <div className="table-list">
          <div><span>Protocol reference</span><div><code>https://loop.urbnia.com/projects/loop-protocol/openapi.json</code></div></div>
          <div><span>Live lab API</span><div><code>https://loop.urbnia.com/api</code></div></div>
          <div><span>Preferred media type</span><div><code>application/ld+json</code> for LOOP payloads</div></div>
          <div><span>Scope</span><div>Lab demo only. The live backend is not a claim of protocol-wide conformance.</div></div>
        </div>
      </div>

      <div className="content-panel">
        <h2>Current lab protocol surface</h2>
        <p>
          The live lab backend exposes every endpoint required by the specification's §8
          (MaterialDNA and ProductDNA registration, retrieval and search, Offer, Match,
          Transfer, node info, signals, transactions, and the federated announce/offer
          routes) plus lab-only extensions (material status, event stream, relay, and the
          federation registry). The backend's compliance matrix records the status of each.
        </p>
        <div className="table-list">
          <div><span>Compliance matrix</span><div><a href="https://github.com/MycelAI/LocalLOOP/blob/main/apps/backend/docs/SPEC-COMPLIANCE.md" target="_blank" rel="noopener noreferrer">apps/backend/docs/SPEC-COMPLIANCE.md</a></div></div>
          <div><span>Node metadata</span><div><code>GET /api/v1/node/info</code></div></div>
          <div><span>Material status</span><div><code>POST /api/v1/material-status</code></div></div>
          <div><span>Lab relay</span><div><code>POST /api/v1/relay</code> for supported lab event families</div></div>
          <div><span>Federation registry</span><div><code>GET /api/v1/federation/nodes</code> and <code>POST /api/v1/federation/handshake</code></div></div>
        </div>
      </div>
    </div>
  );
}
