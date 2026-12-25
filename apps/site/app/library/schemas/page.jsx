// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import { LinkRows, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';
import { schemas } from '@/app/config/schemas';
import { schemaIcons } from '../schemaIcons';

export const metadata = createMetadata({
  title: 'Schemas',
  description: 'Catalogue of the JSON Schemas that validate LOOP payloads, from MaterialDNA to federation messages.',
  path: '/library/schemas',
});

const INTROS = { 'Connect nodes': 'Node info and the accepted response are exploratory.' };
const groups = [...new Set(schemas.map(({ group }) => group))];

export default function SchemasPage() {
  return (
    <div className="mk">
      <DocOpening
        actions={[['How to use them', 'https://github.com/MycelAI/LocalLOOP/blob/main/protocol/schemas/README.md']]}
        status={<StatusLine tag="Draft v0.3.0">{schemas.length} published schemas.</StatusLine>}
        title="Schemas"
      >
        <p>
          A schema says which fields a record must have. Use these files to check records and to
          build lab software that understands the same records as ours.
        </p>
      </DocOpening>

      {groups.map((name) => (
        <Section intro={INTROS[name]} key={name} title={name}>
          <LinkRows
            links={schemas
              .filter(({ group }) => group === name)
              .map(({ slug, title, text }) => [title, text, `/library/schemas/${slug}/`, schemaIcons[slug]])}
          />
        </Section>
      ))}

      <ReadOn
        links={[
          ['Examples', 'Records that are filled in.', '/library/examples/', 'ph-code-block'],
          ['API docs', 'The endpoints of the lab API.', '/docs/api/', 'ph-plugs-connected'],
        ]}
      />
    </div>
  );
}
