// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'FAQ',
  description: 'Answers to common questions about what localLOOP is, what works today and what does not exist yet.',
  path: '/docs/faq',
});

const FILE = 'projects/loop-protocol/docs/faq.md';
const CITIES = 'for-city-decision-makers';

export default function FaqPage() {
  const headings = documentHeadings(FILE, 3);
  // The questions of cities are the last section of the document.
  const cities = headings.findIndex(({ id }) => id === CITIES);
  return (
    <div className="mk">
      <DocOpening
        actions={[['Ask us', 'mailto:dev@mycel-ai.de']]}
        status={<StatusLine tag="Lab demo only">There are no public pilots or deployments.</StatusLine>}
        title="FAQ"
      >
        <p>Short answers. The questions of cities come first.</p>
      </DocOpening>

      <DocBody contents={[...headings.slice(cities), ...headings.slice(0, cities)]}>
        <MarkdownDoc filePath={FILE} only={[CITIES]} />
        <MarkdownDoc filePath={FILE} skip={[CITIES]} />
      </DocBody>

      <ReadOn
        links={[
          ['Express interest', 'Tell us what your city would need.', '/interest/', 'ph-hand-waving'],
          ['Glossary', 'The words we use, explained.', '/docs/glossary/', 'ph-book-open-text'],
          ['What is LOOP?', 'A plain-language guide for cities.', '/protocol/what-is-loop/', 'ph-lightbulb'],
        ]}
      />
    </div>
  );
}
