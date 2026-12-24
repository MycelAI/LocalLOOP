// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { REPOSITORY_URL, createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Project hub',
  description: 'Browse localLOOP project references, protocol assets, governance documents, and contribution resources.',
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
        title="Project hub"
      >
        <p>
          The protocol, this website, the lab API and the models behind the scenarios are developed
          in public. Read them, run them, or tell us what is wrong.
        </p>
      </PageOpening>

      <Section intro="What LOOP says." title="Protocol">
        <LinkRows
          links={[
            ['Specification', 'The draft rules, endpoints and flows.', '/protocol/spec/', 'ph-scroll'],
            ['Schemas and examples', 'Files to check your own records against.', '/library/', 'ph-brackets-curly'],
            ['Changelog', 'What changed in each version.', '/protocol/changelog/', 'ph-archive-box'],
          ]}
        />
      </Section>

      <Section intro="What runs." title="Code">
        <LinkRows
          links={[
            ['Lab API', 'The reference backend and its live documentation.', '/docs/api/', 'ph-file-doc'],
            ['Lab demo', 'Run the whole flow on your own machine.', '/docs/lab-demo/', 'ph-activity'],
            ['Simulations', 'Data extracts, models and tests of the five scenarios.', `${REPOSITORY_URL}/tree/main/simulations`, 'ph-chart-bar'],
          ]}
        />
      </Section>

      <Section intro="How we work." title="Rules">
        <LinkRows
          links={[
            ['Proposals (RFCs)', 'How the protocol changes, in public.', '/governance/rfcs/', 'ph-git-pull-request'],
            ['Security policy', 'How to report a weakness.', '/protocol/security/', 'ph-shield-check'],
            ['Code of conduct', 'How we treat each other.', '/contribute/#code-of-conduct', 'ph-handshake'],
          ]}
        />
      </Section>
    </div>
  );
}
