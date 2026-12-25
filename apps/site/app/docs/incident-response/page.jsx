// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Incident response',
  description: 'Response workflows for people who operate a localLOOP lab node: detection, containment, recovery and review.',
  path: '/docs/incident-response',
});

const FILE = 'projects/loop-protocol/docs/incident-response.md';

export default function IncidentResponsePage() {
  return (
    <div className="mk">
      <DocOpening title="Incident response">
        <p>Response workflows for localLOOP operators and infrastructure teams.</p>
      </DocOpening>

      <DocBody contents={documentHeadings(FILE)}>
        <MarkdownDoc filePath={FILE} />
      </DocBody>

      <ReadOn
        links={[
          ['Security policy', 'How to report a weakness.', '/protocol/security/', 'ph-shield-check'],
          ['Security guide', 'Keep a lab node safe.', '/docs/security/', 'ph-lock-key'],
        ]}
      />
    </div>
  );
}
