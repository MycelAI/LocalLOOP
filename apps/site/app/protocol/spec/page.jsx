// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { JsonLd } from '@/app/components/JsonLd'
import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage'
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc'
import { StatusLine } from '@/app/components/marketing/PageKit'
import { createMetadata, specificationJsonLd } from '@/app/config/metadata'

export const metadata = createMetadata({
  title: 'Specification',
  description: 'Read the localLOOP draft protocol specification, data contracts, and implementation requirements.',
  path: '/protocol/spec',
});

export default function ProtocolSpecPage() {
  return (
    <div className="mk">
      <JsonLd data={specificationJsonLd()} />
      <DocOpening
        actions={[['Start with the plain-language guide', '/protocol/what-is-loop/'], ['Schemas', '/library/schemas/']]}
        status={<StatusLine tag="Draft v0.3.0">No public pilots or deployments yet.</StatusLine>}
        title="Specification"
      >
        <p>
          The normative requirements and API contracts that define interoperable localLOOP
          implementations.
        </p>
      </DocOpening>

      <DocBody contents={documentHeadings('projects/loop-protocol/SPECIFICATION.md', 3)}>
        <MarkdownDoc filePath="projects/loop-protocol/SPECIFICATION.md" />
      </DocBody>

      <ReadOn
        links={[
          ['Schemas', 'Which fields a record must have.', '/library/schemas/', 'ph-tree-structure'],
          ['Examples', 'Records that are filled in.', '/library/examples/', 'ph-code-block'],
          ['API docs', 'The endpoints of the lab API.', '/docs/api/', 'ph-plugs-connected'],
          ['Changelog', 'What changed in each version.', '/protocol/changelog/', 'ph-clock-countdown'],
          ['Regulatory alignment', 'EU rules on passports, batteries and waste: what applies when.', '/docs/regulatory-alignment/', 'ph-scales'],
        ]}
      />
    </div>
  )
}
