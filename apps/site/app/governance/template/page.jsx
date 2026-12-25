// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'RFC template',
  description: 'Use the localLOOP draft RFC template to frame a protocol or governance proposal.',
  path: '/governance/template',
});

const FILE = 'projects/loop-protocol/rfcs/0000-template.md';

export default function RfcTemplatePage() {
  return (
    <div className="mk">
      <DocOpening
        actions={[['Download the template', `/${FILE}`, { download: true }], ['How proposals work', '/governance/rfcs/']]}
        title="RFC template"
      >
        <p>The form for a new proposal. Copy it, fill in every section and open a pull request.</p>
      </DocOpening>

      <DocBody contents={documentHeadings(FILE)}>
        <MarkdownDoc filePath={FILE} />
      </DocBody>

      <ReadOn
        links={[
          ['Proposals (RFCs)', 'How the protocol changes, in public.', '/governance/rfcs/', 'ph-notebook'],
          ['Contribute', 'Report, suggest or send a fix.', '/contribute/', 'ph-git-pull-request'],
        ]}
      />
    </div>
  );
}
