// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { SignalBars } from '@/app/components/SignalBars';
import { PageOpening, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'DEMO City',
  description: 'Read-only view of a localLOOP lab node: example materials and offers, and any matches and transfers, from the lab API.',
  path: '/platform/demo-city',
});

export default function DemoCityPage() {
  return (
    <div className="mk" data-demo-city>
      <PageOpening
        actions={[['Browse the records', '#records'], ['See the modelled scenarios', '/platform/scenarios/']]}
        alt="Model of Berlin with the television tower and the Brandenburg Gate."
        picture="demo-city"
        status={
          <>
            <StatusLine tag="Lab demo">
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

      {/* Activity stats */}
      <div className="content-panel">
        <h2>In the lab right now</h2>
        <div className="demo-stats-grid" data-demo-stats>
          <div className="demo-stat-card"><span className="demo-stat-value">—</span><span className="demo-stat-label">Materials</span></div>
          <div className="demo-stat-card"><span className="demo-stat-value">—</span><span className="demo-stat-label">Offers</span></div>
          <div className="demo-stat-card"><span className="demo-stat-value">—</span><span className="demo-stat-label">Matches</span></div>
          <div className="demo-stat-card"><span className="demo-stat-value">—</span><span className="demo-stat-label">Transfers</span></div>
        </div>
      </div>

      {/* Material Registry */}
      <div className="content-panel">
        <h2 id="records">Materials</h2>
        <p>The 10 newest MaterialDNA records of the lab node. Filter them by city.</p>
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would change the filter-row layout; role="group" conveys the same semantics */}
        <div className="demo-filter-row" role="group" aria-label="Filter material registry by city">
          <button type="button" className="demo-filter-btn active" data-demo-filter="all" aria-pressed="true">All cities</button>
          <button type="button" className="demo-filter-btn" data-demo-filter="munich" aria-pressed="false">Munich</button>
          <button type="button" className="demo-filter-btn" data-demo-filter="berlin" aria-pressed="false">Berlin</button>
          <button type="button" className="demo-filter-btn" data-demo-filter="demo" aria-pressed="false">DEMO nodes</button>
        </div>
        <div data-demo-materials>
          <div className="notice">Loading material registry…</div>
        </div>
      </div>

      {/* Protocol Flows — tabbed */}
      <div className="content-panel">
        <h2>Offers, matches and transfers</h2>
        <p>What happened to the materials next.</p>
        <div className="demo-tab-row" role="tablist" aria-label="Protocol flow data">
          <button type="button" className="demo-tab-btn" id="demo-tab-offers" role="tab" data-demo-tab="offers" aria-controls="demo-panel-offers" aria-selected="true">Offers</button>
          <button type="button" className="demo-tab-btn" id="demo-tab-matches" role="tab" data-demo-tab="matches" aria-controls="demo-panel-matches" aria-selected="false" tabIndex={-1}>Matches</button>
          <button type="button" className="demo-tab-btn" id="demo-tab-transfers" role="tab" data-demo-tab="transfers" aria-controls="demo-panel-transfers" aria-selected="false" tabIndex={-1}>Transfers</button>
        </div>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: tabpanels are focusable per the WAI-ARIA tabs pattern */}
        <div id="demo-panel-offers" data-panel="offers" role="tabpanel" aria-labelledby="demo-tab-offers" tabIndex={0}>
          <div data-demo-offers><div className="notice">Loading offers…</div></div>
        </div>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: tabpanels are focusable per the WAI-ARIA tabs pattern */}
        <div id="demo-panel-matches" data-panel="matches" role="tabpanel" aria-labelledby="demo-tab-matches" tabIndex={0} hidden>
          <div data-demo-matches><div className="notice">Loading matches…</div></div>
        </div>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: tabpanels are focusable per the WAI-ARIA tabs pattern */}
        <div id="demo-panel-transfers" data-panel="transfers" role="tabpanel" aria-labelledby="demo-tab-transfers" tabIndex={0} hidden>
          <div data-demo-transfers><div className="notice">Loading transfers…</div></div>
        </div>
      </div>

      {/* Live Event Stream */}
      <div className="content-panel">
        <h2>
          Live event stream
          <span
            className="demo-stream-dot demo-stream-dot-offline"
            role="status"
            aria-live="polite"
          >
            <span className="visually-hidden" data-demo-stream-status-text>Connecting</span>
          </span>
        </h2>
        <p>
          New lab events appear here as they happen, from <code>/api/v1/stream</code>. It is not
          operational monitoring evidence.
        </p>
        <div className="demo-stream" data-demo-stream>
          <div className="demo-stream-idle">Connecting to event stream…</div>
        </div>
      </div>

      {/* LoopSignal Config */}
      <div className="content-panel">
        <h2>LoopSignal values</h2>
        <p>
          Illustrative signal values, the same ones the lab node publishes at{' '}
          <code>GET /api/v1/signals</code> (seeded, not voted). A production governance model
          would need to define how community-voted signals are proposed, approved, and published;
          this demo does not establish that process.
        </p>
        <SignalBars />
        <p className="text-soft">
          Higher values raise the modelled export and import penalties; they do not guarantee demand,
          routing, locality, or settlement outcomes.
          See <a href="/platform/loopsignal/">LoopSignal</a> and <a href="/platform/loopcost/">LoopCost</a>.
        </p>
      </div>

      {/* Regulatory extension scenarios */}
      <div className="content-panel">
        <h2>Two flows close to EU rules</h2>
        <p>
          Two additional example flows in this lab dataset show how existing v0.2.0 optional
          fields can carry regulation-adjacent context, per the{' '}
          <a href="/docs/regulatory-alignment/">regulatory alignment roadmap</a>'s Horizon 3 scope.
          Both are illustrative lab records only — neither is evidence of a live packaging-pool
          operation, a municipal reuse-depot service, or regulatory conformance.
        </p>
        <div className="table-list">
          <div>
            <span>Reusable packaging</span>
            <div>
              A <code>ProductDNA</code> record (<code>product_category: packaging-reusable</code>)
              moving between DEMO Munich and DEMO Berlin, with <code>passport.supported_regimes</code>{' '}
              tagged <code>ppwr</code> and <code>traceability.batch_id</code> used as a pooling-cycle
              identifier. PPWR's Article 12 data-carrier format is not yet adopted, so no specific
              label or QR/data-carrier encoding is implied — see the{' '}
              <a href="/docs/regulatory-alignment/">regulatory alignment roadmap</a>.
            </div>
          </div>
          <div>
            <span>Municipal reuse</span>
            <div>
              A city-run reuse-depot <code>ProductDNA</code> flow between the same two DEMO nodes,
              illustrating municipal-node interoperability rather than any single EU passport
              regime.
            </div>
          </div>
        </div>
      </div>

      <div className="content-panel">
        <h2>Why you cannot write here</h2>
        <p>
          Public material registration is disabled to avoid creating persistent lab records from this site.
          Use the <a href="/docs/lab-demo/">local lab demo guide</a> to evaluate write-capable flows in a controlled environment.
        </p>
      </div>


      {/* Node info */}
      <div className="content-panel">
        <h2>Illustrative node configuration</h2>
        <div className="table-list">
          <div><span>Example node ID</span><div><code>demo.loop</code></div></div>
          <div><span>Example payload version</span><div>v0.2.0</div></div>
          <div><span>Value model</span><div>LC-DEMO — illustrative draft fields only; no backing, currency operation, or settlement is provided.</div></div>
          <div><span>Example capability labels</span><div>material-registry · loopsignal</div></div>
          <div><span>Referenced lab API</span><div><a href="https://loop.urbnia.com/api/docs" target="_blank" rel="noopener noreferrer">loop.urbnia.com/api/docs</a></div></div>
          <div><span>Status</span><div>Lab demo only — no real logistics or settlement</div></div>
        </div>
        <div className="cta-row">
          <a className="button secondary" href="/protocol/spec/">Review the protocol</a>
          <a className="button secondary" href="/platform/city-portals/">City portals</a>
          <a className="button primary" href="/interest/">Register city interest</a>
        </div>
      </div>

    </div>
  );
}
