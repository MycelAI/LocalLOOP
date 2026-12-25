// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage'
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc'
import { More } from '@/app/components/marketing/PageKit'
import { createMetadata } from '@/app/config/metadata'

export const metadata = createMetadata({
  title: 'Changelog',
  description: 'Review draft localLOOP protocol changes, release notes, and planned roadmap items.',
  path: '/protocol/changelog',
});

// The document: "Unreleased", the versions from new to old, the table of all versions, and notes.
// The page shows the table first and folds the older versions.
const SUMMARY = 'version-history-summary'
const headings = documentHeadings('projects/loop-protocol/CHANGELOG.md')
  .map(({ id, text }) => ({ id, text: text.replace(/[[\]]/g, '') }))
const summaryAt = headings.findIndex(({ id }) => id === SUMMARY)
const newest = headings.slice(0, 4) // "Unreleased" and three versions
const older = headings.slice(4, summaryAt)
const notes = headings.slice(summaryAt + 1)
const idsOf = (list) => list.map(({ id }) => id)

const contents = [
  headings[summaryAt],
  ...newest,
  { id: 'older-versions', text: 'Older versions' },
  ...older.map((version) => ({ ...version, level: 3 })),
  ...notes,
]

export default function ProtocolChangelogPage() {
  return (
    <div className="mk mk--changelog">
      <DocOpening actions={[['Read the specification', '/protocol/spec/']]} title="Changelog">
        <p>
          What changed in each version. The numbers here count releases of the protocol package;
          the specification text has its own version, currently 0.3.0. The project is early-stage
          with no public pilots yet.
        </p>
        <p>
          The RFC process applies to protocol, compatibility and governance changes; not every past
          change went through it. The project currently has one maintainer.
        </p>
      </DocOpening>

      <DocBody contents={contents}>
        <MarkdownDoc filePath="projects/loop-protocol/CHANGELOG.md" skip={idsOf([...newest, ...older, ...notes])} />
        <MarkdownDoc filePath="projects/loop-protocol/CHANGELOG.md" only={idsOf(newest)} />
        <More id="older-versions" title="Older versions">
          <MarkdownDoc filePath="projects/loop-protocol/CHANGELOG.md" only={idsOf(older)} />
        </More>
        <MarkdownDoc filePath="projects/loop-protocol/CHANGELOG.md" only={idsOf(notes)} />
      </DocBody>

      <ReadOn
        links={[
          ['Specification', 'The draft rules, record types and endpoints.', '/protocol/spec/', 'ph-file-text'],
          ['Proposals (RFCs)', 'How the protocol changes, in public.', '/governance/rfcs/', 'ph-notebook'],
          ['Contribute', 'Report, suggest or send a fix.', '/contribute/', 'ph-git-pull-request'],
        ]}
      />
    </div>
  )
}
