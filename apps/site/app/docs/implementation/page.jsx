// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Implementation guide',
  description: 'Step-by-step guidance for operators and developers who set up a LOOP lab node. A living draft; there are no public deployments.',
  path: '/docs/implementation',
});

const FILE = 'projects/loop-protocol/docs/implementation-guide.md';

export default function ImplementationPage() {
  return (
    <div className="mk">
      <DocOpening
        actions={[['Summary for decision-makers', '#executive-summary-for-city-decision-makers'], ['Run the lab demo', '/docs/lab-demo/']]}
        status={<StatusLine tag="Draft">Expectations for a LOOP node, not a description of what the lab node does today.</StatusLine>}
        title="Implementation guide"
      >
        <p>A summary for decision-makers, then the checklist for a node. There are no public deployments yet.</p>
      </DocOpening>

      <DocBody contents={documentHeadings(FILE)}>
        <MarkdownDoc filePath={FILE} />
      </DocBody>

      <ReadOn
        links={[
          ['Lab demo', 'Run the whole flow on your own machine.', '/docs/lab-demo/', 'ph-flask'],
          ['Security guide', 'Keep a lab node safe.', '/docs/security/', 'ph-lock-key'],
          ['Specification', 'The draft rules, record types and endpoints.', '/protocol/spec/', 'ph-file-text'],
        ]}
      />
    </div>
  );
}
