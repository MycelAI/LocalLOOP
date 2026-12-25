// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { Facts, Section } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'DPIA lite',
  description: 'Draft data protection screening for localLOOP lab deployments: which personal data is processed, why, and for how long.',
  path: '/docs/dpia-lite',
});

const FILE = 'projects/loop-protocol/docs/compliance/dpia-lite.md';

export default function DpiaLitePage() {
  return (
    <div className="mk">
      <DocOpening title="DPIA lite">
        <p>Data Protection Impact Assessment (DPIA) lite screening for localLOOP lab deployments.</p>
        <p>
          Covers the personal data minimisation approach and risk assessment applicable to
          controlled lab-scale operations; it is a draft discussion aid, not an independently
          assessed or certified claim of GDPR alignment. Cities and operators running a LOOP node
          should review this document alongside their own DPA requirements.
        </p>
      </DocOpening>

      <DocBody contents={[{ id: 'scope', text: 'Scope' }, ...documentHeadings(FILE)]}>
        <Section id="scope" title="Scope">
          <Facts
            rows={[
              ['Framework', 'GDPR Art. 35 — Data Protection Impact Assessment screening'],
              ['Environment', 'Lab-only; no personal data in protocol payloads by design'],
              ['Applicability', 'City nodes, operators, and any party processing interest-form submissions'],
            ]}
          />
        </Section>
        <MarkdownDoc filePath={FILE} keepTitle />
      </DocBody>

      <ReadOn
        links={[
          ['Privacy notice', 'What happens to personal data on this site.', '/privacy/', 'ph-shield-check'],
          ['Threat model', 'What could go wrong in a lab.', '/docs/threat-model/', 'ph-detective'],
          ['Regulatory alignment', 'EU rules on passports, batteries and waste: what applies when.', '/docs/regulatory-alignment/', 'ph-scales'],
        ]}
      />
    </div>
  );
}
