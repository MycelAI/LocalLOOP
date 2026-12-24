// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Governance',
  description: 'How changes to the LOOP protocol are proposed, reviewed and decided: charter, claims policy and RFCs.',
  path: '/governance',
});

export default function GovernancePage() {
  return (
    <div className="mk">
      <PageOpening
        actions={[['How proposals work', '/governance/rfcs/'], ['Read the charter', '/governance/charter/']]}
        alt="Model landscape with rings spreading from Munich and Vienna and touching each other."
        picture="governance"
        status={<StatusLine tag="One maintainer" tone="pending">One person maintains the protocol today and decides. <a href="/governance/solo-operator/">The rules for this phase</a> are public.</StatusLine>}
        tagline="Who decides, and how"
        title="Governance"
      >
        <p>
          Anyone can propose a change. Proposals, comments and decisions stay public, so you can see
          later why a rule is the way it is.
        </p>
      </PageOpening>

      <Section title="Change the protocol">
        <LinkRows
          links={[
            ['RFC guide', 'How protocol changes are proposed and reviewed.', '/governance/rfcs/', 'ph-scroll'],
            ['RFC template', 'The form for a new proposal.', '/governance/template/', 'ph-file-text'],
            ['Smart contract integration', 'Draft RFC for optional settlement automation.', '/governance/smart-contracts/', 'ph-atom'],
          ]}
        />
      </Section>

      <Section title="The rules we follow">
        <LinkRows
          links={[
            ['Governance charter', 'Who decides on LOOP changes, and how.', '/governance/charter/', 'ph-scales'],
            ['Claims policy', 'What the project may say about its maturity.', '/governance/claims-policy/', 'ph-check-circle'],
            ['Solo operator RFC', 'Rules while one person maintains the protocol.', '/governance/solo-operator/', 'ph-users'],
          ]}
        />
      </Section>
    </div>
  );
}
