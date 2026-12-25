// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import '../platform.css';
import { ScenarioChart, chartTable, formatNumber } from '@/app/components/ScenarioChart';
import { ReadOn } from '@/app/components/docs/DocPage';
import { More, PageOpening } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';
import data from '@/app/data/scenarios.json';

const SOURCE = 'https://github.com/MycelAI/LocalLOOP';

export const metadata = createMetadata({
  title: 'Modelled scenarios',
  description: 'Five modelled scenarios on public German and EU statistics: what they suggest, what they assume and what they do not show. Lab demo only.',
  path: '/platform/scenarios',
});

const plain = (v) => {
  if (typeof v === 'boolean') return v ? 'yes' : 'no';
  if (typeof v === 'number') return Math.abs(v) < 0.1 ? String(v) : formatNumber(v);
  return Array.isArray(v) ? v.map(plain).join(', ') : v;
};
const range = (r) => {
  if (r.length !== 2) return r.map(plain).join(', ');
  return r[0] === r[1] ? 'not varied' : `${plain(r[0])} to ${plain(r[1])}`;
};

// Units such as "km per tonne" keep their small letter.
const heading = (text) => text.replace(/^[a-z](?=[a-z]{2})/, (letter) => letter.toUpperCase());

function Table({ head, rows, caption }) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: a table that scrolls sideways must be reachable by keyboard
    <section className="demo-table-wrap" tabIndex={0} aria-label={caption}>
      <table className="demo-table">
        <caption className="visually-hidden">{caption}</caption>
        <thead><tr>{head.map((h) => <th key={h} scope="col">{h ? heading(h) : <span className="visually-hidden">Item</span>}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row[0]}>{row.map((cell, i) => <td key={head[i]}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </section>
  );
}

const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });

/** The finding word for word, one sentence per block. */
function Finding({ id, text }) {
  return (
    <p className="scenario-finding" data-scenario-finding={id}>
      {[...segmenter.segment(text)].map(({ segment, index }) => <span className="scenario-sentence" key={index}>{segment}</span>)}
    </p>
  );
}

// These stand next to the finding; the others are one click away.
const SHOWN_LIMITS = 3;

function Scenario({ scenario, next }) {
  const { id, title, question, finding, chart, before_after: changes, assumptions, limits, regulation } = scenario;
  const table = chartTable(chart);
  const open = assumptions.filter((a) => a.no_source);
  return (
    <section className="content-panel scenario" id={id} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      <p className="scenario-question">{question}</p>

      <div className="scenario-top">
        <div>
          <figure className="scenario-figure">
            <figcaption><strong>{chart.title}</strong> ({chart.unit})</figcaption>
            <ScenarioChart chart={chart} width={380} />
          </figure>
          <More title="The numbers of the chart">
            <Table head={table.head} rows={table.rows} caption={`Numbers of the chart: ${chart.title}`} />
            {table.note && <p className="text-soft">{table.note.label}: {formatNumber(table.note.value)} {chart.unit}</p>}
          </More>
        </div>
        <div className="scenario-assumed">
          <h3>What we assumed</h3>
          <p>These values have no published source. We set them ourselves, and the result depends on them:</p>
          <ul className="scenario-factors">
            {open.map((a) => <li key={a.name}>{a.name}: <strong>{plain(a.value)}</strong> (tested: {range(a.range)})</li>)}
          </ul>
        </div>
        <div className="scenario-says">
          <h3>What the model suggests</h3>
          <Finding id={id} text={finding} />

          <h3>What this does not show</h3>
          <ul>{limits.slice(0, SHOWN_LIMITS).map((l) => <li key={l}>{l}</li>)}</ul>

          {changes.length > 0 && (
            <>
              <h3>What LOOP changed because of this</h3>
              <p>The model showed what a LOOP record could not say. Schema 0.3.0 adds optional fields for it. The numbers are read from both schema versions.</p>
              <Table
                caption={`Before and after schema 0.3.0: ${title}`}
                head={['Measure', 'Schema 0.2.0', 'Schema 0.3.0', 'Out of']}
                rows={changes.map((c) => [c.measure, String(c.before), String(c.after), `${c.total} ${c.unit}`])}
              />
            </>
          )}
        </div>
      </div>

      <div className="scenario-more">
        <More title={`${limits.length - SHOWN_LIMITS} more limits of this model`}>
          <ul>{limits.slice(SHOWN_LIMITS).map((l) => <li key={l}>{l}</li>)}</ul>
        </More>
        <More title={`All ${assumptions.length} assumptions and the reason for each`}>
          <Table
            caption={`Assumptions: ${title}`}
            head={['Assumption', 'Value', 'Range tested', 'Why']}
            rows={assumptions.map((a) => [a.name, plain(a.value), range(a.range), a.why])}
          />
        </More>
        <More title={`Rules that matter here (${regulation.length})`}>
          <p>Context for the scenario, not legal advice and not a statement that LOOP meets these rules.</p>
          <ul>
            {regulation.map((r) => (
              <li key={r.instrument}>
                <a href={r.source_url}>{r.instrument}</a>. <strong>Status:</strong> {r.status_today} <strong>Here:</strong> {r.relevance}
              </li>
            ))}
          </ul>
        </More>
      </div>

      <p>
        <a href={`${SOURCE}/blob/main/simulations/scenarios/${id}/result.json`}>Full result</a>
        {' · '}
        <a href={`${SOURCE}/tree/main/simulations/scenarios/${id}`}>Model code</a>
      </p>
      <p className="scenario-next">
        <span>Next: <a href={`#${next.id}`}>{next.title}</a></span>
        <a href="#models">All five models</a>
      </p>
    </section>
  );
}

export default function ScenariosPage() {
  const sources = new Map(data.scenarios.flatMap((s) => s.sources).map((s) => [s.attribution, s]));
  return (
    <div className="mk">
      <PageOpening
        actions={[['Read the five models', `#${data.scenarios[0].id}`], ['Data sources', '#sources']]}
        alt="Model landscape: a tractor takes a load of spent grain from a Munich brewery to a farm."
        picture="scenarios"
        status={
          <div className="status-notice">
            <strong>Modelled scenarios on public statistics. Lab demo only. No city takes part.</strong>
            The published figures are real. Everything that depends on LOOP is a model with assumptions, and no
            result is a saving achieved by LOOP.
          </div>
        }
        tagline="Five questions, five models, open data"
        title="Scenarios"
      >
        <p>
          Each one is about material that a city could keep in use. It starts from open data, states
          what we had to assume and says where LOOP falls short today.
        </p>
      </PageOpening>

      <nav aria-labelledby="models-title" className="mk-jump scenario-jump" id="models">
        <h2 id="models-title">The five models</h2>
        <ol>
          {data.scenarios.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`}>{s.title}</a>
              <p className="scenario-jump-question">{s.question}</p>
            </li>
          ))}
        </ol>
      </nav>

      {data.scenarios.map((s, index) => (
        <Scenario key={s.id} next={data.scenarios[index + 1] ?? { id: 'sources', title: 'Data sources' }} scenario={s} />
      ))}

      <section className="content-panel scenario" id="sources" aria-labelledby="sources-title">
        <h2 id="sources-title">Data sources</h2>
        <ul>
          {[...sources.values()].map((s) => (
            <li key={s.attribution}>
              <a href={s.url}>{s.name}</a> ({s.year}, retrieved {s.retrieved}). {s.attribution}
            </li>
          ))}
        </ul>
        <p>
          The <a href={`${SOURCE}/tree/main/simulations`}>simulations folder</a> holds the data extracts, the models and
          their tests. The same input always gives the same result.
        </p>
        <h3>Review</h3>
        <p>
          This claim was reviewed under the Solo-Operator Addendum
          (<a href={`${SOURCE}/blob/main/protocol/rfcs/0005-solo-operator-governance-override.md`}>RFC-0005</a>): the
          project currently has one active maintainer, so no independent two-person governance review (as GOVERNANCE.md
          normally requires) has occurred. The evidence linked below is real and current as of the review date; the
          review itself is self-review only.
        </p>
        <p>
          Evidence and review date:{' '}
          <a href={`${SOURCE}/blob/main/protocol/docs/governance/scenario-claims.md`}>claim record</a>.
        </p>
      </section>

      <ReadOn
        links={[
          ['DEMO City', 'A sample city, fed by our lab node.', '/platform/demo-city/', 'ph-map-pin'],
          ['LoopCost', 'A draft formula: price, two signals and distance.', '/platform/loopcost/', 'ph-path'],
          ['Claims policy', 'What the project may say about itself.', '/governance/claims-policy/', 'ph-check-circle'],
        ]}
      />
    </div>
  );
}
