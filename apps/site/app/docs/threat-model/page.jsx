// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { Facts, Section } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Threat model',
  description: 'STRIDE-lite threat assessment for the localLOOP lab: node communication, data handling and API exposure.',
  path: '/docs/threat-model',
});

const FILE = 'projects/loop-protocol/docs/compliance/threat-model.md';

export default function ThreatModelPage() {
  return (
    <div className="mk">
      <DocOpening title="Threat model">
        <p>
          STRIDE-lite threat assessment for the localLOOP lab infrastructure. Covers the key
          threat categories relevant to federated node communication, material data handling,
          and API exposure in a controlled lab environment.
        </p>
      </DocOpening>

      <DocBody contents={[{ id: 'scope', text: 'Scope' }, ...documentHeadings(FILE)]}>
        <Section id="scope" title="Scope">
          <Facts
            rows={[
              ['Environment', 'Lab-only infrastructure — not a production deployment assessment'],
              ['Method', 'STRIDE-lite: Spoofing, Tampering, Repudiation, Information Disclosure, DoS, Elevation of Privilege'],
              ['Status', 'Reviewed periodically; the last completed review date and any overdue notice are at the top of the document below.'],
            ]}
          />
        </Section>
        <MarkdownDoc filePath={FILE} keepTitle />
      </DocBody>

      <ReadOn
        links={[
          ['DPIA lite', 'A first look at data protection in the lab demo.', '/docs/dpia-lite/', 'ph-identification-card'],
          ['Security guide', 'Keep a lab node safe.', '/docs/security/', 'ph-lock-key'],
        ]}
      />
    </div>
  );
}
