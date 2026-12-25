// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc from '@/app/components/docs/MarkdownDoc';
import { LinkRows, More, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata, REPOSITORY_URL } from '@/app/config/metadata';
import { rfcs } from '@/app/config/rfcs';
import '../governance.css';

export const metadata = createMetadata({
  title: 'Proposals (RFCs)',
  description: 'Every proposal for the LOOP protocol with its state, and how to add one.',
  path: '/governance/rfcs',
});

export default function ProposalsPage() {
  return (
    <div className="mk">
      <DocOpening
        actions={[['Propose a change', '#propose'], ['Get the template', '/governance/template/']]}
        status={<StatusLine tag="One maintainer" tone="pending">One person maintains the protocol today and decides. <a href="/governance/solo-operator/">The rules for this phase</a> are public.</StatusLine>}
        title="Proposals (RFCs)"
      >
        <p>
          A change to the protocol should start as a written proposal, called an RFC (request for
          comments). Here are all of them, and how to add one.
        </p>
      </DocOpening>

      <Section
        intro="“Self-enacted” means: put into force by the one maintainer, because no second person was there to approve it."
        title="All proposals"
      >
        <div className="rfc-list">
          <LinkRows
            links={rfcs.map(({ number, title, text, status, tone, href }) => [
              `RFC-${number}: ${title}`,
              <>{text} <span className={`wil-tag wil-tag--${tone}`}>{status}</span></>,
              href,
              'ph-scroll',
            ])}
          />
        </div>
      </Section>

      <Section id="propose" title="Propose a change">
        <ol className="rfc-steps">
          <li>Copy <a href="/governance/template/">the template</a> and fill in every section.</li>
          <li>Open a pull request.</li>
          <li>
            The review should stay open for at least 5 calendar days, or 48 hours in an urgent
            security or privacy case. Today the one maintainer decides, and the decision stays public.
          </li>
        </ol>
        <p>
          Not sure yet? <a href={`${REPOSITORY_URL}/issues`}>Open an issue</a> and say what should change.
          No GitHub account? Write to us at <a href="mailto:dev@mycel-ai.de">dev@mycel-ai.de</a>.
        </p>
        <More title="The index in the protocol files">
          <MarkdownDoc filePath="projects/loop-protocol/rfcs/README.md" keepTitle />
        </More>
      </Section>

      <ReadOn
        links={[
          ['Governance charter', 'Who decides on LOOP changes, and how.', '/governance/charter/', 'ph-scales'],
          ['Rules for one maintainer', 'What applies while one person maintains LOOP.', '/governance/solo-operator/', 'ph-identification-card'],
        ]}
      />
    </div>
  );
}
