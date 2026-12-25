// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import { LinkRows, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { examples } from '@/app/config/examples';
import { createMetadata } from '@/app/config/metadata';
import { schemaIcons } from '../schemaIcons';

export const metadata = createMetadata({
  title: 'Examples',
  description: 'Validated example payloads for the LOOP flow: registration, offer, match, transfer, status updates and handshakes.',
  path: '/library/examples',
});

const INTROS = {
  'Close to EU rules': 'They show optional fields. None of them is an official document.',
  Drafts: 'Draft reference material.',
};
const groups = [...new Set(examples.map(({ group }) => group))];

export default function ExamplesPage() {
  return (
    <div className="mk">
      <DocOpening
        actions={[['How to use them', 'https://github.com/MycelAI/LocalLOOP/blob/main/protocol/examples/README.md']]}
        status={<StatusLine tag="Draft v0.3.0">Records that are valid under version 0.2.0 stay valid under 0.3.0.</StatusLine>}
        title="Examples"
      >
        <p>
          An example shows a record that is filled in. Each example is checked against its schema.
          All {examples.length} are listed here.
        </p>
      </DocOpening>

      {groups.map((name) => (
        <Section intro={INTROS[name]} key={name} title={name}>
          <LinkRows
            links={examples
              .filter(({ group }) => group === name)
              .map(({ slug, title, text, schema }) => [title, text, `/library/examples/${slug}/`, schemaIcons[schema] ?? 'ph-code-block'])}
          />
        </Section>
      ))}

      <ReadOn
        links={[
          ['Schemas', 'Which fields a record must have.', '/library/schemas/', 'ph-tree-structure'],
          ['Lab demo', 'Run the whole flow on your own machine.', '/docs/lab-demo/', 'ph-flask'],
        ]}
      />
    </div>
  );
}
