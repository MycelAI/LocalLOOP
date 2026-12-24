// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Documentation',
  description: 'Operator and developer guides for building with the LOOP protocol in a lab: implementation, security, API and reference pages.',
  path: '/docs',
});

const GROUPS = [
  ['For cities', 'No technical background needed.', [
    ['Regulatory alignment', 'EU product passports, batteries, packaging and waste shipments: what applies when.', '/docs/regulatory-alignment/', 'ph-scales'],
    ['Implementation guide', 'A summary for decision-makers, then the full checklist for a node.', '/docs/implementation/', 'ph-gear'],
    ['FAQ', 'Cost, GDPR, governance and timelines.', '/docs/faq/', 'ph-question'],
    ['Glossary', 'The words we use, explained.', '/docs/glossary/', 'ph-book-open-text'],
  ]],
  ['For developers', 'Run it, call it, connect it.', [
    ['Lab demo', 'Run the smallest complete flow on your own machine.', '/docs/lab-demo/', 'ph-activity'],
    ['API reference', 'Every endpoint of the public lab API.', '/docs/api/', 'ph-file-doc'],
    ['Federation handshake', 'How two lab nodes introduce themselves.', '/docs/federation/', 'ph-shuffle'],
    ['Metrics', 'Live counters of the lab node.', '/docs/metrics/', 'ph-gauge'],
    ['Secure coding', 'Guardrails for building LOOP services.', '/docs/secure-coding/', 'ph-lock'],
  ]],
  ['For operators', 'Keep a lab node safe.', [
    ['Security guide', 'Operational security, step by step.', '/docs/security/', 'ph-shield-check'],
    ['Incident response', 'Containment, recovery and the review afterwards.', '/docs/incident-response/', 'ph-siren'],
    ['Threat model', 'What could go wrong in a lab environment (STRIDE-lite).', '/docs/threat-model/', 'ph-warning-circle'],
    ['DPIA Lite', 'Baseline data protection assessment for lab demos.', '/docs/dpia-lite/', 'ph-clipboard-text'],
    ['Licences', 'Terms for code, specification and brand assets.', '/docs/licenses/', 'ph-scroll'],
  ]],
];

export default function DocsPage() {
  return (
    <div className="mk">
      <PageOpening
        actions={[['Run the lab demo', '/docs/lab-demo/'], ['Read the FAQ', '/docs/faq/']]}
        alt="Model of a brewery with a tractor in the yard and houses around it."
        picture="docs"
        status={<StatusLine tag="Lab demo only">The guides cover lab setups and change as the protocol matures.</StatusLine>}
        tagline="Guides for cities, developers and operators"
        title="Documentation"
      >
        <p>Pick the group that fits you. Each guide says what works in the lab today and what does not.</p>
      </PageOpening>

      {GROUPS.map(([title, intro, links]) => (
        <Section intro={intro} key={title} title={title}><LinkRows links={links} /></Section>
      ))}
    </div>
  );
}
