// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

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
        actions={[['Open an issue', `${REPOSITORY_URL}/issues/new/choose`], ['View the repository', REPOSITORY_URL]]}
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

      <Section title="Ways to help">
        <LinkRows
          links={[
            ['Tell us what is wrong', 'A missing category, an unclear rule, a broken page: open an issue.', `${REPOSITORY_URL}/issues/new/choose`, 'ph-warning-circle'],
            ['Propose a change to the protocol', 'Write a short RFC. The template asks the right questions.', '/governance/template/', 'ph-file-text'],
            ['Send a fix', 'Specs, schemas, docs and tooling all take pull requests.', `${REPOSITORY_URL}/pulls`, 'ph-git-pull-request'],
            ['Check the terms', 'Code MIT, specification prose CC BY-SA 4.0, brand assets reserved.', '/docs/licenses/', 'ph-scales'],
          ]}
        />
      </Section>

      <Section intro="In full, as they are in the repository." title="The rules">
        <More title="How to contribute: setup, checks and the RFC process">
          <MarkdownDoc filePath="projects/loop-protocol/CONTRIBUTING.md" />
        </More>
        <div id="code-of-conduct">
          <More title="Code of conduct">
            <MarkdownDoc filePath="projects/loop-protocol/CODE_OF_CONDUCT.md" />
          </More>
        </div>
      </Section>
    </div>
  );
}
