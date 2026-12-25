// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Regulatory alignment',
  description: 'EU and German circular-economy law, act by act: legal status, dates, sources, and what LOOP does and does not do.',
  path: '/docs/regulatory-alignment',
});

const TIMELINE = 'city-action-timeline';

export default function RegulatoryAlignmentPage() {
  const headings = documentHeadings('projects/loop-protocol/docs/regulatory-alignment-roadmap.md');
  return (
    <div className="mk">
      <DocOpening
        actions={[['See the dates for cities', `#${TIMELINE}`], ['DPIA lite', '/docs/dpia-lite/']]}
        status={(
          <p className="status-notice">
            This roadmap does not claim legal compliance, certification, or product-group
            coverage for delegated acts that are still emerging. There are no public pilots or deployments.
          </p>
        )}
        title="Regulatory alignment"
      >
        <p>EU rules on passports, batteries and waste: what applies when.</p>
        <p>
          localLOOP is still lab-demo infrastructure, but the protocol now documents how
          it can be evaluated against DPP, battery, packaging, waste-traceability, and German
          circular-economy data expectations. The v0.3.0 draft includes product-passport-style fields
          for research discussion; it does not claim DPP or ESPR alignment. These fields are drafts, not
          readiness or an upgrade guarantee. Last verified: 23 December 2026.
        </p>
      </DocOpening>

      <DocBody contents={[...headings.filter(({ id }) => id === TIMELINE), ...headings.filter(({ id }) => id !== TIMELINE)]}>
        <MarkdownDoc filePath="projects/loop-protocol/docs/regulatory-alignment-roadmap.md" only={[TIMELINE]} />
        <MarkdownDoc filePath="projects/loop-protocol/docs/regulatory-alignment-roadmap.md" skip={[TIMELINE]} />
      </DocBody>

      <ReadOn
        links={[
          ['What is LOOP?', 'The guide for cities, from the part on EU rules.', '/protocol/what-is-loop/#regulation', 'ph-lightbulb'],
          ['DPIA lite', 'A first look at data protection in the lab demo.', '/docs/dpia-lite/', 'ph-identification-card'],
          ['FAQ', 'Cost, GDPR, governance and EU rules.', '/docs/faq/', 'ph-chat-circle-dots'],
        ]}
      />
    </div>
  );
}
