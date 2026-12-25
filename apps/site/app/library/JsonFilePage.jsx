// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import fs from 'node:fs';
import path from 'node:path';
import { DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc from '@/app/components/docs/MarkdownDoc';
import { Facts, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { examples } from '@/app/config/examples';
import { schemas } from '@/app/config/schemas';
import { navigationSections } from '@/app/config/siteRoutes';
import CopyButton from './CopyButton';
import { schemaIcons } from './schemaIcons';
import './library.css';

const FILE_ID = 'json-file';

const readJson = (file) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', file), 'utf-8'));

const LICENCE = ['Licence', <a href="/docs/licenses/" key="licence">MIT</a>];

function schemaFacts(schema) {
  const version = /LOOP v(\d+\.\d+\.\d+)/.exec(schema.description)?.[1];
  return [
    ...(version ? [['Version', version]] : []),
    ['Address ($id)', <code key="id">{schema.$id}</code>],
    LICENCE,
  ];
}

const VERSIONS = {
  '0.2.0': 'Declares version 0.2.0. Records that are valid under 0.2.0 stay valid under the 0.3.0 schemas.',
  '0.3.0': 'Declares version 0.3.0.',
};

function exampleFacts(example) {
  const records = [example].flat();
  const types = records.map((record) => record['@type']).filter(Boolean);
  const versions = [...new Set(records.map((record) => record.schema_version))];
  const version = versions.length === 1 && VERSIONS[versions[0]];
  return [
    ...(types.length ? [[Array.isArray(example) ? 'Contains' : 'Type', types.join(', ')]] : []),
    ...(version ? [['Version', version]] : []),
    LICENCE,
  ];
}

// Short lists of allowed values are written out; the long ones are in the file.
function typeOf(field) {
  if (field.const !== undefined) return JSON.stringify(field.const);
  if (field.enum) {
    const values = field.enum.map((value) => JSON.stringify(value));
    return values.length <= 7 && !values.some((value) => value.includes('://')) ? values.join(', ') : `${field.type}, one of ${values.length}`;
  }
  if (field.not) return 'not allowed';
  if (field.type === 'array') return field.items?.type ? `array of ${field.items.type}` : 'array';
  const type = [field.type].flat().join(' or ');
  return field.format ? `${type} (${field.format})` : type;
}

/** The top-level fields of a schema, or of each kind of record it describes: [{ name, properties, required, either }]. */
function fieldTables(schema) {
  const parts = schema.properties
    ? [[undefined, schema]]
    : schema.oneOf.map(({ $ref }) => $ref.split('/').at(-1)).map((name) => [name, schema.definitions[name]]);
  return parts.map(([name, { properties, required = [], anyOf = [] }]) => ({
    name,
    properties,
    required,
    either: anyOf.flatMap((choice) => choice.required ?? []),
  }));
}

function FieldTable({ name, properties, required, either }) {
  const described = Object.values(properties).some((value) => value.description);
  return (
    <div className="lib-fields-group">
      {name && <h3>{name}</h3>}
      <table aria-label={name ? `Fields of ${name}` : 'Fields'} className="demo-table demo-table--stack lib-fields">
        <thead>
          <tr><th scope="col">Field</th><th scope="col">Type</th><th scope="col">Required</th>{described && <th scope="col">Meaning</th>}</tr>
        </thead>
        <tbody>
          {Object.entries(properties).map(([field, value]) => (
            <tr key={field}>
              <th className="wil-rowhead" scope="row"><code>{field}</code></th>
              <td data-label="Type">{typeOf(value)}</td>
              <td data-label="Required">{required.includes(field) ? 'yes' : either.includes(field) ? 'see meaning' : 'no'}</td>
              {described && <td data-label="Meaning">{value.description}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const schemaRow = ({ slug, title, text }, before = '') => [`${before}${title}`, text, `/library/schemas/${slug}/`, schemaIcons[slug]];
const exampleRow = ({ slug, title, text, schema }, before = '') => [`${before}${title}`, text, `/library/examples/${slug}/`, schemaIcons[schema] ?? 'ph-code-block'];

function conceptRow(href) {
  const page = navigationSections.flatMap(({ items = [] }) => items).find((item) => `${item.href}/` === href);
  return [page.label, page.description, href, page.icon];
}

function related(kind, entry) {
  if (kind === 'schema') {
    return [
      ...entry.examples.map((slug) => exampleRow(examples.find((example) => example.slug === slug), 'Example: ')),
      ...(entry.concept ? [conceptRow(entry.concept)] : []),
    ];
  }
  const schema = schemas.find(({ slug }) => slug === entry.schema);
  return [schema ? schemaRow(schema) : ['Schemas', 'Which fields a record must have.', '/library/schemas/', 'ph-tree-structure']];
}

function statusOf(kind, { group }, json) {
  const isDraft = group === 'Drafts';
  if (kind === 'schema') return <StatusLine tag={isDraft ? 'Draft' : 'Draft v0.3.0'}>Lab demo only.</StatusLine>;
  return (
    <StatusLine tag={isDraft ? 'Draft' : 'Lab demo only'}>
      {Array.isArray(json) ? 'Every record in this file is checked against its schema.' : 'This example is checked against its schema.'}
    </StatusLine>
  );
}

/** The page of one schema or example: what it is for, its fields, the file and what belongs to it. */
export function JsonFilePage({ kind, entry, previous, next }) {
  const isSchema = kind === 'schema';
  const json = readJson(entry.file);
  const row = isSchema ? schemaRow : exampleRow;
  const href = `/${entry.file}`;
  return (
    <div className="mk">
      <DocOpening
        actions={[['Download JSON', href, { download: true }], ['Open the raw file', href]]}
        status={statusOf(kind, entry, json)}
        title={entry.title}
      >
        <p>{entry.text}</p>
      </DocOpening>

      <Section title="In short">
        <Facts rows={isSchema ? schemaFacts(json) : exampleFacts(json)} />
      </Section>

      {isSchema && (
        <section className="mk-section mk-section--stacked">
          <div className="mk-section-head"><h2>Fields</h2></div>
          <div className="mk-section-body">
            {fieldTables(json).map((table) => <FieldTable key={table.name ?? entry.slug} {...table} />)}
          </div>
        </section>
      )}

      <section className="mk-section mk-section--stacked lib-file">
        <div className="mk-section-head lib-file-head">
          <h2>The file</h2>
          <CopyButton target={FILE_ID} />
        </div>
        <div className="mk-section-body" id={FILE_ID}><MarkdownDoc filePath={entry.file} /></div>
      </section>

      <ReadOn
        links={[
          ...related(kind, entry),
          ...(next ? [row(next, 'Next: ')] : []),
          ...(previous ? [row(previous, 'Previous: ')] : []),
        ]}
      />
    </div>
  );
}
