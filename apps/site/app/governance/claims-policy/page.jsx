// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Claims policy',
  description: 'What localLOOP may claim about maturity, pilots and compliance, and which evidence each claim needs.',
  path: '/governance/claims-policy',
});

const FILE = 'projects/loop-protocol/docs/governance/CLAIMS-AND-MATURITY.md';

export default function ClaimsPolicyPage() {
  return (
    <div className="mk">
      <DocOpening
        actions={[['See what exists today', '/protocol/what-is-loop/#status']]}
        status={<StatusLine tag="Lab demo only">There are no public pilots or deployments.</StatusLine>}
        title="Claims policy"
      >
        <p>What localLOOP may claim about maturity, pilots and compliance, and which evidence each claim needs.</p>
      </DocOpening>

      <DocBody contents={documentHeadings(FILE)}>
        <MarkdownDoc filePath={FILE} />
      </DocBody>

      <ReadOn
        links={[
          ['Scenarios', 'Five models on public statistics, with their limits.', '/platform/scenarios/', 'ph-chart-bar'],
          ['What is LOOP?', 'What exists today, and what does not.', '/protocol/what-is-loop/#status', 'ph-lightbulb'],
          ['Governance charter', 'Who decides on LOOP changes, and how.', '/governance/charter/', 'ph-scales'],
        ]}
      />
    </div>
  );
}
