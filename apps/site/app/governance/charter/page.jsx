// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { Facts, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Governance charter',
  description: 'How decisions about the LOOP protocol are made, who makes them and how the roles may change.',
  path: '/governance/charter',
});

const FILE = 'projects/loop-protocol/docs/governance/GOVERNANCE.md';

export default function GovernanceCharterPage() {
  return (
    <div className="mk">
      <DocOpening
        actions={[['Propose a change', '/governance/rfcs/#propose'], ['Rules for one maintainer', '/governance/solo-operator/']]}
        status={<StatusLine tag="One maintainer" tone="pending">The charter is written for a project of 3 to 5 people. Today it has one.</StatusLine>}
        title="Governance charter"
      >
        <p>How decisions about the LOOP protocol are made, who makes them and how the roles may change.</p>
      </DocOpening>

      <DocBody contents={[{ id: 'in-short', text: 'In short', level: 2 }, ...documentHeadings(FILE)]}>
        <Section id="in-short" title="In short">
          <Facts
            rows={[
              ['Who decides today', 'One person, the project steward. The other three roles are not filled.'],
              ['What the charter asks for', 'Two people approve every decision that touches several areas, compatibility, a release, governance or a high-risk claim.'],
              ['Until then', <><a href="/governance/solo-operator/">RFC-0005 and RFC-0006</a> say what replaces the second person.</>],
              ['If you disagree', 'Any contributor can appeal an accepted or rejected proposal within 7 days, with new evidence or a concern about the process.'],
            ]}
          />
        </Section>
        <MarkdownDoc filePath={FILE} />
      </DocBody>

      <ReadOn
        links={[
          ['Rules for one maintainer', 'What applies while one person maintains LOOP.', '/governance/solo-operator/', 'ph-identification-card'],
          ['Proposals (RFCs)', 'How the protocol changes, in public.', '/governance/rfcs/', 'ph-notebook'],
          ['Claims policy', 'What the project may say about itself.', '/governance/claims-policy/', 'ph-check-circle'],
        ]}
      />
    </div>
  );
}
