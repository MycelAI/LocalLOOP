// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { formatNumber } from '../ScenarioChart';

const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const amount = ({ value, unit }) => `${formatNumber(value)} ${unit === 'piece' ? 'pieces' : unit}`;

const EXAMPLES = {
  material: {
    file: '01-material-registration.json',
    fields: ['@type', 'schema_version', 'id', 'category', 'quantity', 'quality', 'origin_city', 'available_from', 'expires'],
    rows: (r) => [
      ['What', r.metadata.notes],
      ['How much', amount(r.quantity)],
      ['How good', `${r.quality} on a scale from 0 to 1`],
      ['Where', r.current_city],
      ['Available', `${day(r.available_from)} to ${day(r.expires)}`],
    ],
  },
  product: {
    file: '14-product-reuse-registration.json',
    fields: ['@type', 'schema_version', 'id', 'product_category', 'condition', 'quantity', 'functional_status', 'lifecycle_stage', 'material_ids'],
    rows: (r) => [
      ['What', r.reuse_potential],
      ['How many', amount(r.quantity)],
      ['Condition', r.condition],
      ['Where', r.current_city],
      ['Made of', `${r.material_ids.length} materials, each with its own record`],
    ],
  },
};

/** One published example record, for people and for machines. Read at build time. */
export function RecordExample({ of = 'material' }) {
  const { file, fields, rows } = EXAMPLES[of];
  const record = JSON.parse(readFileSync(join(process.cwd(), 'public/projects/loop-protocol/examples', file), 'utf8'));
  return (
    <div className="record">
      <div className="record-card">
        <p className="record-kind"><i aria-hidden="true" className="ph-bold ph-package" /> For people</p>
        <p className="record-id">{record.id}</p>
        <dl>
          {rows(record).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
        </dl>
      </div>
      <div className="record-code">
        <p className="record-kind"><i aria-hidden="true" className="ph-bold ph-code" /> For machines (excerpt)</p>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: code that scrolls sideways must be reachable by keyboard */}
        <pre tabIndex={0}><code>
          {'{\n'}
          {fields.map((key) => {
            const value = JSON.stringify(record[key]).replaceAll(':', ': ').replaceAll(',', ', ');
            return (
              <span key={key}>
                {'  '}<span className="record-key">"{key}"</span>: {typeof record[key] === 'string' ? JSON.stringify(record[key]) : value},{'\n'}
              </span>
            );
          })}
          {'  …\n}'}
        </code></pre>
      </div>
    </div>
  );
}
