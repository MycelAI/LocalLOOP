// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Protocol',
  description: 'Start here for the LOOP protocol: introduction, draft specification, changelog and security policy.',
  path: '/protocol',
});

export default function ProtocolPage() {
  return (
    <div className="mk">
      <PageOpening
        actions={[['What is LOOP?', '/protocol/what-is-loop/'], ['Read the specification', '/protocol/spec/']]}
        alt="Model landscape with bids from a farm, Berlin and Vienna meeting above Munich."
        picture="protocol"
        status={<StatusLine tag="Draft v0.3.0">An early concept with no public pilots yet.</StatusLine>}
        tagline="The shared rules"
        title="Protocol"
      >
        <p>
          A protocol is an agreement on how to talk. This one is about surplus material: what a
          record contains, who sends it to whom, and what may happen next.
        </p>
      </PageOpening>

      <Section title="Start here">
        <LinkRows
          links={[
            ['What is LOOP?', 'Plain-language introduction for city leaders and stakeholders.', '/protocol/what-is-loop/', 'ph-lightbulb'],
            ['Specification v0.3.0', 'Normative requirements, API endpoints, and federation flows.', '/protocol/spec/', 'ph-scroll'],
          ]}
        />
      </Section>

      <Section title="Keep track">
        <LinkRows
          links={[
            ['Changelog', 'Released changes and planned updates.', '/protocol/changelog/', 'ph-archive-box'],
            ['Security policy', 'Disclosure process, cryptography, and operator requirements.', '/protocol/security/', 'ph-shield-check'],
            ['Compatibility roadmap', 'EU rules on product passports, waste, packaging and batteries, and where LOOP stands.', '/docs/regulatory-alignment/', 'ph-scales'],
          ]}
        />
      </Section>
    </div>
  );
}
