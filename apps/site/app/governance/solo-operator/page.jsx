// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import fs from 'node:fs';
import path from 'node:path';
import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { renderMarkdown } from '@/app/components/docs/MarkdownRenderer';
import { Facts, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';
import { rfcs } from '@/app/config/rfcs';

export const metadata = createMetadata({
  title: 'Rules for one maintainer',
  description: 'RFC-0005 and RFC-0006: how protocol changes are reviewed and recorded while the project has a single maintainer.',
  path: '/governance/solo-operator',
});

const PROPOSALS = [
  { number: '0006', title: 'RFC-0006: how far the exception goes', intro: 'Read this one first. It amends RFC-0005.' },
  { number: '0005', title: 'RFC-0005: the exception', intro: 'The first of the two. RFC-0006 has amended it.' },
].map((entry) => ({ ...entry, id: `rfc-${entry.number}`, file: rfcs.find(({ number }) => number === entry.number).file }));

const contents = [
  { id: 'in-short', text: 'In short', level: 2 },
  ...PROPOSALS.flatMap(({ id, title, file }) => [
    { id, text: title, level: 2 },
    ...documentHeadings(file).map((heading) => ({ ...heading, id: `${id}-${heading.id}`, level: 3 })),
  ]),
];

// Both documents have the same headings, so their ids get the number of the proposal.
// The title of each document gives way to the heading of its section.
function proposalHtml({ id, file }) {
  const content = fs.readFileSync(path.join(process.cwd(), 'public', file), 'utf-8');
  return renderMarkdown(content, { filePath: file, keepTitle: true }).html
    .replace(/<h2 [\s\S]*?<\/h2>/, '')
    .replace(/(<h[3-6] id=")/g, `$1${id}-`);
}

export default function SoloOperatorPage() {
  return (
    <div className="mk">
      <DocOpening
        actions={[['Read the charter', '/governance/charter/']]}
        status={<StatusLine tag="Not Accepted" tone="pending">Both proposals are self-enacted under documented necessity, not Accepted.</StatusLine>}
        title="Rules for one maintainer"
      >
        <p>What replaces the two-person review while one person maintains LOOP, and how far that exception goes.</p>
      </DocOpening>

      <DocBody contents={contents}>
        <Section id="in-short" title="In short">
          <Facts
            rows={[
              ['Releases and claims', 'The one maintainer may approve them, with a written self-review and a public disclosure.'],
              ['Proposals', 'The one maintainer may put a proposal into force after at least 5 calendar days of review, if no objection is open. RFC-0006, RFC-0007 and RFC-0008 did not wait that long.'],
              ['When it ends', 'As soon as a second maintainer is appointed.'],
            ]}
          />
        </Section>
        {PROPOSALS.map((proposal) => (
          <section className="mk-section mk-section--stacked" key={proposal.id}>
            <div className="mk-section-head">
              <h2 id={proposal.id}>{proposal.title}</h2>
              <p>{proposal.intro}</p>
            </div>
            <div
              className="mk-section-body markdown-doc"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: trusted input -- the repository's own mirrored Markdown, rendered at build time with raw HTML disabled (remark-rehype's default)
              dangerouslySetInnerHTML={{ __html: proposalHtml(proposal) }}
            />
          </section>
        ))}
      </DocBody>

      <ReadOn
        links={[
          ['Governance charter', 'Who decides on LOOP changes, and how.', '/governance/charter/', 'ph-scales'],
          ['Proposals (RFCs)', 'How the protocol changes, in public.', '/governance/rfcs/', 'ph-notebook'],
        ]}
      />
    </div>
  );
}
