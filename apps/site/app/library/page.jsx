// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { RecordExample } from '@/app/components/marketing/RecordExample';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Library',
  description: 'JSON Schemas and validated example payloads for people who implement the LOOP protocol.',
  path: '/library',
});

export default function LibraryPage() {
  return (
    <div className="mk">
      <PageOpening
        actions={[['Browse schemas', '/library/schemas/'], ['Browse examples', '/library/examples/']]}
        alt="Model of a Munich brewery from above, with a marked crate of spent grain."
        picture="library"
        status={<StatusLine tag="Early concept">12 published schemas, version 0.3.0.</StatusLine>}
        tagline="Files you can build on"
        title="Library"
      >
        <p>
          A schema says which fields a record must have. An example shows one filled in. Together
          they let your software check a record before it leaves the building.
        </p>
      </PageOpening>

      <Section title="Two shelves">
        <LinkRows
          links={[
            ['Schemas', 'MaterialDNA, ProductDNA, Offer, Match, Transfer, and more.', '/library/schemas/', 'ph-brackets-curly'],
            ['Examples', 'Validated records and complete flows.', '/library/examples/', 'ph-file-code'],
          ]}
        />
      </Section>

      <Section intro="From the shelf with the examples." title="One record, two views">
        <RecordExample />
      </Section>
    </div>
  );
}
