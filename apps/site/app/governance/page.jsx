// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';
import { rfcs } from '@/app/config/rfcs';

export const metadata = createMetadata({
  title: 'Governance',
  description: 'How changes to the LOOP protocol are proposed, reviewed and decided: charter, claims policy and RFCs.',
  path: '/governance',
});

export default function GovernancePage() {
  return (
    <div className="mk">
      <PageOpening
        actions={[['Propose a change', '/governance/rfcs/#propose'], ['Read the charter', '/governance/charter/']]}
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

      <Section title="The rules we follow">
        <LinkRows
          links={[
            ['Governance charter', 'Who decides on LOOP changes, and how.', '/governance/charter/', 'ph-scales'],
            ['Rules for one maintainer', 'What applies while one person maintains LOOP.', '/governance/solo-operator/', 'ph-identification-card'],
            ['Claims policy', 'What the project may say about itself.', '/governance/claims-policy/', 'ph-check-circle'],
          ]}
        />
      </Section>

      <Section title="Change the protocol">
        <LinkRows
          links={[
            ['Proposals (RFCs)', `All ${rfcs.length} proposals, and how to add one.`, '/governance/rfcs/', 'ph-notebook'],
            ['RFC template', 'The form for a new proposal.', '/governance/template/', 'ph-article'],
            ['Smart contracts', 'An open draft proposal on settlement.', '/governance/smart-contracts/', 'ph-file-dashed'],
          ]}
        />
      </Section>
    </div>
  );
}
