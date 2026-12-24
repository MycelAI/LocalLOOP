// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import MarkdownDoc from '@/app/components/docs/MarkdownDoc'
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Claims policy',
  description: 'What localLOOP may claim about maturity, pilots and compliance, and which evidence each claim needs.',
  path: '/governance/claims-policy',
});

export default function ClaimsPolicyPage() {
  return (
    <div className="content-stack">
      <div className="content-panel">
        <h1 className="hub-heading">Claims policy</h1>
        <p>What localLOOP may claim about maturity, pilots and compliance, and which evidence each claim needs.</p>
        <div className="cta-row">
          <a className="button secondary" href="/governance/">Back to governance</a>
        </div>
      </div>
      <div className="content-panel">
        <MarkdownDoc filePath="projects/loop-protocol/docs/governance/CLAIMS-AND-MATURITY.md" />
      </div>
    </div>
  );
}
