// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import MarkdownDoc from '@/app/components/docs/MarkdownDoc'
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'DPIA lite',
  description: 'Draft data protection screening for localLOOP lab deployments: which personal data is processed, why, and for how long.',
  path: '/docs/dpia-lite',
});

export default function DpiaLitePage() {
  return (
    <div className="content-stack">
      <div className="content-panel">
        <h1 className="hub-heading">DPIA Lite</h1>
        <p>
          Data Protection Impact Assessment (DPIA) lite screening for localLOOP lab deployments.
          Covers the personal data minimisation approach and risk assessment applicable to
          controlled lab-scale operations; it is a draft discussion aid, not an independently
          assessed or certified claim of GDPR alignment. Cities and operators running a LOOP node
          should review this document alongside their own DPA requirements.
        </p>
        <div className="cta-row">
          <a className="button secondary" href="/docs/regulatory-alignment/">Regulatory alignment</a>
          <a className="button secondary" href="/docs/">Back to docs</a>
        </div>
      </div>
      <div className="content-panel">
        <h2>Scope</h2>
        <div className="table-list">
          <div><span>Framework</span><div>GDPR Art. 35 — Data Protection Impact Assessment screening</div></div>
          <div><span>Environment</span><div>Lab-only; no personal data in protocol payloads by design</div></div>
          <div><span>Applicability</span><div>City nodes, operators, and any party processing interest-form submissions</div></div>
        </div>
      </div>
      <div className="content-panel">
        <MarkdownDoc filePath="projects/loop-protocol/docs/compliance/dpia-lite.md" />
      </div>
    </div>
  )
}
