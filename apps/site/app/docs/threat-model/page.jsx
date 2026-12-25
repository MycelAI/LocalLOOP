// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import MarkdownDoc from '@/app/components/docs/MarkdownDoc'
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Threat model',
  description: 'STRIDE-lite threat assessment for the localLOOP lab: node communication, data handling and API exposure.',
  path: '/docs/threat-model',
});

export default function ThreatModelPage() {
  return (
    <div className="content-stack">
      <div className="content-panel">
        <h1 className="hub-heading">Threat model</h1>
        <p>
          STRIDE-lite threat assessment for the localLOOP lab infrastructure. Covers the key
          threat categories relevant to federated node communication, material data handling,
          and API exposure in a controlled lab environment.
        </p>
        <div className="cta-row">
          <a className="button secondary" href="/docs/security/">Security overview</a>
          <a className="button secondary" href="/docs/">Back to docs</a>
        </div>
      </div>
      <div className="content-panel">
        <h2>Scope</h2>
        <div className="table-list">
          <div><span>Environment</span><div>Lab-only infrastructure — not a production deployment assessment</div></div>
          <div><span>Method</span><div>STRIDE-lite: Spoofing, Tampering, Repudiation, Information Disclosure, DoS, Elevation of Privilege</div></div>
          <div><span>Status</span><div>Reviewed periodically; the last completed review date and any overdue notice are at the top of the document below.</div></div>
        </div>
      </div>
      <div className="content-panel">
        <MarkdownDoc filePath="projects/loop-protocol/docs/compliance/threat-model.md" />
      </div>
    </div>
  )
}
