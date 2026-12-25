// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage'
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc'
import { createMetadata } from '@/app/config/metadata'

export const metadata = createMetadata({
  title: 'Security policy',
  description: 'Read the localLOOP security policy, disclosure guidance, and evolving operator guardrails.',
  path: '/protocol/security',
});

export default function ProtocolSecurityPage() {
  return (
    <div className="mk">
      <DocOpening
        actions={[['Report a weakness', '#-reporting-security-vulnerabilities'], ['Security guide', '/docs/security/']]}
        title="Security policy"
      >
        <p>
          How to report a weakness, and what the draft expects of people who run a node.
          Implementation guidance will evolve as the protocol matures.
        </p>
      </DocOpening>

      <DocBody contents={documentHeadings('projects/loop-protocol/SECURITY.md')}>
        <MarkdownDoc filePath="projects/loop-protocol/SECURITY.md" />
      </DocBody>

      <ReadOn
        links={[
          ['Security guide', 'Keep a lab node safe.', '/docs/security/', 'ph-lock-key'],
          ['Secure coding', 'Rules for writing LOOP services.', '/docs/secure-coding/', 'ph-code'],
          ['Incident response', 'What to do when something goes wrong.', '/docs/incident-response/', 'ph-siren'],
          ['Threat model', 'What could go wrong in a lab.', '/docs/threat-model/', 'ph-detective'],
        ]}
      />
    </div>
  )
}
