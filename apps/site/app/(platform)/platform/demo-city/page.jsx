// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import '../platform.css';
import { ReadOn } from '@/app/components/docs/DocPage';
import { Facts, Limits, LinkRows, More, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'DEMO City',
  description: 'Read-only view of a localLOOP lab node: example materials and offers, and any matches and transfers, from the lab API.',
  path: '/platform/demo-city',
});

const LISTS = [['materials', 'Materials'], ['offers', 'Offers'], ['matches', 'Matches'], ['transfers', 'Transfers']];
const CITIES = [['all', 'All cities'], ['munich', 'Munich'], ['berlin', 'Berlin']];

function CityFilter() {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would change the filter-row layout; role="group" conveys the same semantics
    <div className="demo-filter-row" role="group" aria-label="Filter materials by city">
      {CITIES.map(([city, label], index) => (
        <button type="button" className={`demo-filter-btn${index ? '' : ' active'}`} data-demo-filter={city} aria-pressed={index === 0} key={city}>{label}</button>
      ))}
    </div>
  );
}

function Records() {
  return (
    <div className="demo-records">
      <div className="demo-stats-grid" data-demo-stats>
        {LISTS.map(([type, label]) => (
          <div className="demo-stat-card" key={type}>
            <span className="demo-stat-value" data-demo-count={type}>—</span>
            <span className="demo-stat-label">{label}</span>
          </div>
        ))}
        <p className="notice" data-demo-stats-note hidden />
      </div>
      <div className="demo-tab-row" role="tablist" aria-label="Protocol flow data">
        {LISTS.map(([type, label], index) => (
          <button type="button" className="demo-tab-btn" id={`demo-tab-${type}`} role="tab" data-demo-tab={type} aria-controls={`demo-panel-${type}`} aria-selected={index === 0} tabIndex={index ? -1 : 0} key={type}>
            {label} <span className="demo-tab-count" data-demo-tab-count={type} />
          </button>
        ))}
      </div>
      {LISTS.map(([type, label], index) => (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: tabpanels are focusable per the WAI-ARIA tabs pattern
        <div id={`demo-panel-${type}`} data-panel={type} role="tabpanel" aria-labelledby={`demo-tab-${type}`} tabIndex={0} hidden={index > 0} key={type}>
          {type === 'materials' && <CityFilter />}
          <div {...{ [`data-demo-${type}`]: '' }}><div className="notice">Loading {label.toLowerCase()}…</div></div>
        </div>
      ))}
    </div>
  );
}

export default function DemoCityPage() {
  return (
    <div className="mk demo-city" data-demo-city>
      <PageOpening
        actions={[['Browse the records', '#records'], ['See the modelled scenarios', '/platform/scenarios/']]}
        alt="Small model of Berlin on a raised plate. Two figures stand in front of it, beside a board with a list of records."
        card="demo-city"
        status={
          <>
            <StatusLine tag="Lab demo only">
              <strong>No public deployment.</strong> Seeded lab data that may change without notice. It does
              not predict what a live node would look like.
            </StatusLine>
            <div data-demo-heartbeat className="demo-heartbeat" role="status" aria-live="polite">
              Checking node status…
            </div>
          </>
        }
        tagline="A sample city, fed by our lab node"
        title="DEMO City"
      >
        <p>
          Look at the records two cities would exchange: materials and offers, and matches and
          transfers once a lab run has made some. They come live from the lab API. You can read, not write. It is not a logistics or
          payment service.
        </p>
      </PageOpening>

      <section className="content-panel" aria-labelledby="records">
        <h2 id="records">Records of the lab node</h2>
        <p>Materials and offers, live from the lab API.</p>
        <noscript>
          <p className="notice">
            The live records need JavaScript. See the <a href="/library/examples/">published examples</a> instead.
          </p>
        </noscript>
        <Records />
      </section>

      <Section title="If you collect, sort, repair or recycle">
        <p>
          If a city used LOOP, a page like this could show what is available, how much, in which
          quality and from when. This page shows the idea with sample records.
        </p>
        <LinkRows links={[['Tell us what you would need', 'Which records would help you in your work?', '/interest/', 'ph-hand-waving']]} />
      </Section>

      <Section title="Two flows close to EU rules">
        <p>
          Two additional example flows in this lab dataset show how existing v0.2.0 optional
          fields can carry regulation-adjacent context, per the{' '}
          <a href="/docs/regulatory-alignment/">regulatory alignment roadmap</a>'s Horizon 3 scope.
          Both are illustrative lab records only — neither is evidence of a live packaging-pool
          operation, a municipal reuse-depot service, or regulatory conformance.
        </p>
        <Facts
          rows={[
            ['Reusable packaging', 'A reusable packaging record moves between DEMO Munich and DEMO Berlin.'],
            ['Municipal reuse', 'A city-run reuse-depot ProductDNA flow between the same two DEMO nodes, illustrating municipal-node interoperability rather than any single EU passport regime.'],
          ]}
        />
        <More title="The fields used">
          <p>
            A <code>ProductDNA</code> record (<code>product_category: packaging-reusable</code>)
            moving between DEMO Munich and DEMO Berlin, with <code>passport.supported_regimes</code>{' '}
            tagged <code>ppwr</code> and <code>traceability.batch_id</code> used as a pooling-cycle
            identifier. PPWR's Article 12 data-carrier format is not yet adopted, so no specific
            label or QR/data-carrier encoding is implied — see the{' '}
            <a href="/docs/regulatory-alignment/">regulatory alignment roadmap</a>.
          </p>
        </More>
      </Section>

      <Section title="What it does not do">
        <Limits
          items={[
            'Public material registration is disabled to avoid creating persistent lab records from this site.',
            'LC-DEMO: illustrative draft fields only; no backing, currency operation, or settlement is provided.',
            'Lab demo only. No real logistics or settlement.',
          ]}
        />
        <p>
          Use the <a href="/docs/lab-demo/">local lab demo guide</a> to evaluate write-capable flows in a controlled environment.
        </p>
      </Section>

      <Section title="For developers">
        <h3>Live event stream</h3>
        <p>
          New lab events appear here as they happen, from <code>/api/v1/stream</code>. It is not
          operational monitoring evidence.
        </p>
        <span className="demo-stream-dot demo-stream-dot-offline" role="status" aria-live="polite">
          <span data-demo-stream-status-text>Connecting</span>
        </span>
        <div className="demo-stream" data-demo-stream />

        <h3>Signal values</h3>
        <p>
          The lab node publishes illustrative signal values at <code>GET /api/v1/signals</code> (seeded,
          not voted). A production governance model
          would need to define how community-voted signals are proposed, approved, and published;
          this demo does not establish that process. Higher values raise the modelled export and
          import penalties; they do not guarantee demand, routing, locality, or settlement outcomes.
          See <a href="/platform/loopsignal/">LoopSignal</a> and <a href="/platform/loopcost/">LoopCost</a>.
        </p>

        <More title="Example node settings">
          <div className="table-list">
            <div><span>Example node ID</span><div><code>demo.loop</code></div></div>
            <div><span>Example payload version</span><div>v0.2.0</div></div>
            <div><span>Example capability labels</span><div>material-registry · loopsignal</div></div>
          </div>
        </More>
        <p>
          Referenced lab API:{' '}
          <a href="https://loop.urbnia.com/api/docs" target="_blank" rel="noopener noreferrer">loop.urbnia.com/api/docs</a>
        </p>
      </Section>

      <ReadOn
        links={[
          ['City portals', 'What a public page for a city’s material could show.', '/platform/city-portals/', 'ph-buildings'],
          ['Run it on your machine', 'The lab demo runs the whole flow on your own machine.', '/docs/lab-demo/', 'ph-flask'],
          ['Express interest', 'Tell us what your city would need.', '/interest/', 'ph-hand-waving'],
        ]}
      />
    </div>
  );
}
