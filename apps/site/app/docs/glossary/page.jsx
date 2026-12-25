// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Glossary',
  description: 'Short definitions of the terms used across the LOOP specification and documentation.',
  path: '/docs/glossary',
});

const FILE = 'projects/loop-protocol/docs/glossary.md';

export default function GlossaryPage() {
  return (
    <div className="mk">
      <DocOpening title="Glossary">
        <p>
          Short definitions of the terms used in the specification and the guides. The
          definitions that count are in the specification, <a href="/protocol/spec/#2-terminology">§2</a> and{' '}
          <a href="/protocol/spec/#21-key-concepts">§2.1</a>.
        </p>
      </DocOpening>

      <DocBody contents={documentHeadings(FILE)}>
        <MarkdownDoc filePath={FILE} terms />
      </DocBody>

      <ReadOn
        links={[
          ['Specification', 'The draft rules, record types and endpoints.', '/protocol/spec/', 'ph-file-text'],
          ['What is LOOP?', 'A plain-language guide for cities.', '/protocol/what-is-loop/', 'ph-lightbulb'],
          ['FAQ', 'Cost, GDPR, governance and EU rules.', '/docs/faq/', 'ph-chat-circle-dots'],
        ]}
      />
    </div>
  );
}
