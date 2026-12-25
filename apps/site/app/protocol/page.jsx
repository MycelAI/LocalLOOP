// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { Fragment } from 'react';
import { LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { RecordExample } from '@/app/components/marketing/RecordExample';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Protocol',
  description: 'Start here for the LOOP protocol: introduction, draft specification, changelog and security policy.',
  path: '/protocol',
});

const flow = [
  { icon: 'ph-fingerprint', title: 'Register', desc: 'Give the batch an identity' },
  { icon: 'ph-tag', title: 'Offer', desc: 'Publish what is surplus' },
  { icon: 'ph-handshake', title: 'Match', desc: 'Agree who receives it' },
  { icon: 'ph-recycle', title: 'Transfer', desc: 'Record the movement' },
];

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

      <Section title="The four steps">
        <div className="flow-explainer">
          {flow.map((step, index) => (
            <Fragment key={step.title}>
              {index > 0 ? (
                <span className="flow-arrow" aria-hidden="true">
                  <i className="ph-bold ph-arrow-right" />
                </span>
              ) : null}
              <div className="flow-step">
                <div className="flow-step-icon">
                  <i className={`ph-bold ${step.icon}`} aria-hidden="true" />
                </div>
                <span className="flow-step-title">{step.title}</span>
                <span className="flow-step-desc">{step.desc}</span>
              </div>
            </Fragment>
          ))}
        </div>
      </Section>

      <Section intro="For people and for software." title="What a record looks like">
        <RecordExample />
      </Section>

      <Section title="Read and follow">
        <LinkRows
          links={[
            ['What is LOOP?', 'Plain-language introduction for city leaders and stakeholders.', '/protocol/what-is-loop/', 'ph-lightbulb'],
            ['Specification', 'Normative requirements, API endpoints, and federation flows.', '/protocol/spec/', 'ph-file-text'],
            ['Schemas', 'Which fields a record must have.', '/library/schemas/', 'ph-tree-structure'],
            ['Changelog', 'Released changes and planned updates.', '/protocol/changelog/', 'ph-clock-countdown'],
            ['Security policy', 'Disclosure process, cryptography, and operator requirements.', '/protocol/security/', 'ph-shield-check'],
            ['Regulatory alignment', 'EU rules on product passports, waste, packaging and batteries, and where LOOP stands.', '/docs/regulatory-alignment/', 'ph-scales'],
          ]}
        />
      </Section>
    </div>
  );
}
