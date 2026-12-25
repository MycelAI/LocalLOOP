// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Security guide',
  description: 'Practical guidance for securing localLOOP lab nodes and the integrations that talk to them.',
  path: '/docs/security',
});

const FILE = 'projects/loop-protocol/docs/security-guide.md';

export default function SecurityGuidePage() {
  return (
    <div className="mk">
      <DocOpening title="Security guide">
        <p>Practical guidance on securing localLOOP nodes and integrations.</p>
      </DocOpening>

      <DocBody contents={documentHeadings(FILE)}>
        <MarkdownDoc filePath={FILE} />
      </DocBody>

      <ReadOn
        links={[
          ['Threat model', 'What could go wrong in a lab.', '/docs/threat-model/', 'ph-detective'],
          ['Incident response', 'What to do when something goes wrong.', '/docs/incident-response/', 'ph-siren'],
          ['Secure coding', 'Rules for writing LOOP services.', '/docs/secure-coding/', 'ph-code'],
        ]}
      />
    </div>
  );
}
