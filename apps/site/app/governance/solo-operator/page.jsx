// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import MarkdownDoc from '@/app/components/docs/MarkdownDoc'
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Solo operator RFC',
  description: 'RFC-0005: how protocol changes are reviewed and recorded while the project has a single maintainer.',
  path: '/governance/solo-operator',
});

export default function SoloOperatorPage() {
  return (
    <div className="content-stack">
      <div className="content-panel">
        <h1 className="hub-heading">Solo operator RFC</h1>
        <p>RFC-0005: how protocol changes are reviewed and recorded while the project has a single maintainer.</p>
        <div className="cta-row">
          <a className="button secondary" href="/governance/">Back to governance</a>
        </div>
      </div>
      <div className="content-panel">
        <MarkdownDoc filePath="projects/loop-protocol/rfcs/0005-solo-operator-governance-override.md" />
      </div>
    </div>
  );
}
