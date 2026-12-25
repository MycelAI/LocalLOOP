// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { ReadOn } from '@/app/components/docs/DocPage';
import { LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { REPOSITORY_URL, createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Source code',
  description: 'What is in the open localLOOP repository: protocol, website, lab API and the models behind the scenarios.',
  path: '/projects',
});

export default function ProjectsPage() {
  return (
    <div className="mk">
      <PageOpening
        actions={[['Open the repository', REPOSITORY_URL], ['How to contribute', '/contribute/']]}
        alt="The model island seen from above, like a map."
        picture="projects"
        status={<StatusLine tag="Early stage">Code under MIT, specification text under CC BY-SA 4.0. Lab demo only.</StatusLine>}
        tagline="Everything in one open repository"
        title="Source code"
      >
        <p>
          The protocol, this website, the lab API and the models behind the scenarios are developed
          in public. Read them, run them, or tell us what is wrong.
        </p>
      </PageOpening>

      <Section intro="The folders on GitHub." title="What is in it">
        <LinkRows
          links={[
            ['Protocol', 'Specification, schemas, examples and proposals.', `${REPOSITORY_URL}/tree/main/protocol`, 'ph-file-text'],
            ['Lab API', 'The reference backend.', `${REPOSITORY_URL}/tree/main/apps/backend`, 'ph-plugs-connected'],
            ['This website', 'Pages, scenes and tests.', `${REPOSITORY_URL}/tree/main/apps/site`, 'ph-code'],
            ['Simulations', 'Data extracts, models and tests of the five scenarios.', `${REPOSITORY_URL}/tree/main/simulations`, 'ph-chart-bar'],
          ]}
        />
      </Section>

      <ReadOn
        links={[
          ['Lab demo', 'Run the whole flow on your own machine.', '/docs/lab-demo/', 'ph-flask'],
          ['Contribute', 'Report, suggest or send a fix.', '/contribute/', 'ph-git-pull-request'],
          ['Licences', 'Terms for code, specification and brand.', '/docs/licenses/', 'ph-scroll'],
        ]}
      />
    </div>
  );
}
