// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc from '@/app/components/docs/MarkdownDoc';
import { LinkRows, More, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { REPOSITORY_URL, createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Contribute',
  description: 'Find localLOOP contribution guidance, collaboration standards, and draft project resources.',
  path: '/contribute',
});

export default function ContributePage() {
  return (
    <div className="mk">
      <PageOpening
        actions={[['Write to us', 'mailto:dev@mycel-ai.de'], ['Open an issue', `${REPOSITORY_URL}/issues/new/choose`]]}
        alt="Model farm with a red barn, a field and two cows."
        picture="contribute"
        status={<StatusLine tag="Early stage">One person maintains the project today, so answers can take a while.</StatusLine>}
        tagline="Shape it while it is still easy to change"
        title="Contribute"
      >
        <p>
          You do not have to write code. If you know how material moves in a city, your objection to
          a field name is worth more to us than a patch.
        </p>
      </PageOpening>

      <Section title="Without an account">
        <LinkRows
          links={[
            ['Write to us', 'A missing category, an unclear rule, a word your city uses differently.', 'mailto:dev@mycel-ai.de', 'ph-chat-circle-dots'],
            ['Express interest', 'Tell us what your city would need.', '/interest/', 'ph-hand-waving'],
          ]}
        />
      </Section>

      <Section title="On GitHub">
        <LinkRows
          links={[
            ['Tell us what is wrong', 'A missing category, an unclear rule, a broken page: open an issue.', `${REPOSITORY_URL}/issues/new/choose`, 'ph-warning-circle'],
            ['Propose a change to the protocol', 'Write a short RFC. The template asks the right questions.', '/governance/rfcs/#propose', 'ph-file-text'],
            ['Send a fix', 'Specs, schemas, docs and tooling all take pull requests.', `${REPOSITORY_URL}/pulls`, 'ph-git-pull-request'],
            ['View the repository', 'The protocol, this website, the lab API and the models behind the scenarios.', REPOSITORY_URL, 'ph-squares-four'],
          ]}
        />
      </Section>

      <Section intro="In full, as they are in the repository." title="The rules">
        <More title="How to contribute: setup, checks and the RFC process">
          <MarkdownDoc filePath="projects/loop-protocol/CONTRIBUTING.md" keepTitle />
        </More>
        <More id="code-of-conduct" title="Code of conduct">
          <MarkdownDoc filePath="projects/loop-protocol/CODE_OF_CONDUCT.md" keepTitle />
        </More>
      </Section>

      <ReadOn
        links={[
          ['Check the terms', 'Code MIT, specification prose CC BY-SA 4.0, brand assets reserved.', '/docs/licenses/', 'ph-scroll'],
          ['Source code', 'The open repository and what is in it.', '/projects/', 'ph-squares-four'],
          ['Governance charter', 'Who decides on LOOP changes, and how.', '/governance/charter/', 'ph-scales'],
        ]}
      />
    </div>
  );
}
