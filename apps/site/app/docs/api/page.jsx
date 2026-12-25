// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import fs from 'node:fs';
import path from 'node:path';
import { DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import { Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';
import '../docs.css';

export const metadata = createMetadata({
  title: 'API docs',
  description: 'Where to find the reference for the localLOOP lab API, live and on your own machine.',
  path: '/docs/api',
});

const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

/** Every endpoint of the protocol contract, in the order of the file. */
function endpoints() {
  const contract = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/projects/loop-protocol/openapi.json'), 'utf-8'));
  return Object.entries(contract.paths).flatMap(([address, operations]) => (
    Object.entries(operations)
      .filter(([method]) => METHODS.includes(method))
      .map(([method, { summary }]) => ({ method: method.toUpperCase(), address, summary }))
  ));
}

export default function ApiDocsPage() {
  return (
    <div className="mk docs-page">
      <DocOpening
        actions={[
          ['Open live Redoc', 'https://loop.urbnia.com/api/docs', { target: '_blank', rel: 'noopener noreferrer' }],
          ['Run it on your machine', '/docs/lab-demo/'],
        ]}
        status={<StatusLine tag="Lab demo only">The live backend is not a claim of protocol-wide conformance.</StatusLine>}
        title="API docs"
      >
        <p>The lab node publishes its own interactive reference. The contract of the protocol is a separate file.</p>
      </DocOpening>

      <Section intro="Read from the protocol contract when this site is built." title="Endpoints of the protocol">
        <div className="demo-table-wrap">
          <table className="demo-table demo-table--stack">
            <thead>
              <tr><th scope="col">Method</th><th scope="col">Address</th><th scope="col">What it does</th></tr>
            </thead>
            <tbody>
              {endpoints().map(({ method, address, summary }) => (
                <tr key={`${method} ${address}`}>
                  <td data-label="Method"><code>{method}</code></td>
                  <td data-label="Address"><code>{address}</code></td>
                  <td data-label="What it does">{summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Only in the lab">
        <p>
          The live lab backend exposes every endpoint required by the specification's §8
          (MaterialDNA and ProductDNA registration, retrieval and search, Offer, Match,
          Transfer, node info, signals, transactions, and the federated announce/offer
          routes) plus lab-only extensions (material status, event stream, relay, and the
          federation registry). The backend's compliance matrix records the status of each.
        </p>
        <div className="table-list">
          <div><span>Material status</span><div><code>POST /api/v1/material-status</code></div></div>
          <div><span>Event stream</span><div><code>GET /api/v1/stream</code> (SSE)</div></div>
          <div><span>Lab relay</span><div><code>POST /api/v1/relay</code> for supported lab event families</div></div>
          <div><span>Federation registry</span><div><code>GET /api/v1/federation/nodes</code> and <code>POST /api/v1/federation/handshake</code></div></div>
          <div><span>Compliance matrix</span><div><a href="https://github.com/MycelAI/LocalLOOP/blob/main/apps/backend/docs/SPEC-COMPLIANCE.md" target="_blank" rel="noopener noreferrer">apps/backend/docs/SPEC-COMPLIANCE.md</a></div></div>
        </div>
      </Section>

      <Section title="Files and addresses">
        <div className="table-list">
          <div><span>Lab API</span><div><code>https://loop.urbnia.com/api</code></div></div>
          <div><span>OpenAPI of the lab node</span><div><a href="https://loop.urbnia.com/api/openapi.json"><code>https://loop.urbnia.com/api/openapi.json</code></a></div></div>
          <div><span>OpenAPI of the protocol</span><div><a href="https://loop.urbnia.com/projects/loop-protocol/openapi.json"><code>https://loop.urbnia.com/projects/loop-protocol/openapi.json</code></a></div></div>
          <div><span>Media type</span><div><code>application/ld+json</code> for LOOP payloads</div></div>
          <div><span>On your machine</span><div><code>http://localhost:8088/docs</code> and <code>http://localhost:8088/openapi.json</code></div></div>
        </div>
      </Section>

      <ReadOn
        links={[
          ['Lab demo', 'Run the whole flow on your own machine.', '/docs/lab-demo/', 'ph-flask'],
          ['Schemas', 'Which fields a record must have.', '/library/schemas/', 'ph-tree-structure'],
          ['Federation handshake', 'How two lab nodes introduce themselves.', '/docs/federation/', 'ph-handshake'],
          ['Metrics', 'Live counters of the lab node.', '/docs/metrics/', 'ph-chart-line-up'],
        ]}
      />
    </div>
  );
}
