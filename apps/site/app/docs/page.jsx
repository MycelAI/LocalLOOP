// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Documentation',
  description: 'Operator and developer guides for building with the LOOP protocol in a lab: implementation, security, API and reference pages.',
  path: '/docs',
});

// In the order and with the names of the header menu (navigation.json).
const GROUPS = [
  ['For cities', 'Rules, costs and data protection.', [
    ['Regulatory alignment', 'EU product passports, batteries, packaging and waste shipments: what applies when.', '/docs/regulatory-alignment/', 'ph-scales'],
    ['Implementation guide', 'A summary for decision-makers, then the full checklist for a node.', '/docs/implementation/#executive-summary-for-city-decision-makers', 'ph-hammer'],
    ['FAQ', 'Cost, GDPR, governance and EU rules.', '/docs/faq/', 'ph-chat-circle-dots'],
    ['DPIA lite', 'A first look at data protection in the lab demo.', '/docs/dpia-lite/', 'ph-identification-card'],
    ['Glossary', 'The words we use, explained.', '/docs/glossary/', 'ph-book-open-text'],
  ]],
  ['For developers', 'Run it, call it, connect it.', [
    ['Lab demo', 'Run the smallest complete flow on your own machine.', '/docs/lab-demo/', 'ph-flask'],
    ['API docs', 'The endpoints of the protocol and of the lab API.', '/docs/api/', 'ph-plugs-connected'],
    ['Federation handshake', 'How two lab nodes introduce themselves.', '/docs/federation/', 'ph-handshake'],
    ['Metrics', 'Live counters of the lab node.', '/docs/metrics/', 'ph-chart-line-up'],
    ['Secure coding', 'Rules for writing LOOP services.', '/docs/secure-coding/', 'ph-code'],
  ]],
  ['For operators', 'Keep a lab node safe.', [
    ['Security guide', 'What to secure on a node, from transport to backups.', '/docs/security/', 'ph-lock-key'],
    ['Incident response', 'Containment, recovery and the review afterwards.', '/docs/incident-response/', 'ph-siren'],
    ['Threat model', 'What could go wrong in a lab environment.', '/docs/threat-model/', 'ph-detective'],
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
        <p>Pick the group that fits you. The guides are drafts for lab setups.</p>
      </PageOpening>

      {GROUPS.map(([title, intro, links]) => (
        <Section intro={intro} key={title} title={title}><LinkRows links={links} /></Section>
      ))}
    </div>
  );
}
