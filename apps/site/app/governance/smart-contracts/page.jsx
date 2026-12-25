// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Smart contracts',
  description: 'Review the draft localLOOP RFC exploring optional smart-contract integration.',
  path: '/governance/smart-contracts',
});

const FILE = 'projects/loop-protocol/rfcs/0004-smart-contract-integration.md';

export default function SmartContractsPage() {
  return (
    <div className="mk">
      <DocOpening
        actions={[['See all proposals', '/governance/rfcs/']]}
        status={<StatusLine tag="Draft">The proposal itself is still to be written. No node operator has requested it, and nothing in the lab demo depends on it.</StatusLine>}
        title="Smart contracts"
      >
        <p>RFC-0004 is a placeholder for the question whether smart contracts could settle transfers.</p>
      </DocOpening>

      <DocBody contents={documentHeadings(FILE)}>
        <MarkdownDoc filePath={FILE} />
      </DocBody>

      <ReadOn
        links={[
          ['Proposals (RFCs)', 'How the protocol changes, in public.', '/governance/rfcs/', 'ph-notebook'],
          ['Governance charter', 'Who decides on LOOP changes, and how.', '/governance/charter/', 'ph-scales'],
        ]}
      />
    </div>
  );
}
