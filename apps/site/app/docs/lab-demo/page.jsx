// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { Fragment } from 'react';
import { DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import { More, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';
import '../docs.css';

export const metadata = createMetadata({
  title: 'Lab demo',
  description: 'Run the MaterialDNA or ProductDNA, offer, match and transfer flow on your own machine with the lab API.',
  path: '/docs/lab-demo',
});

const FLOW = [
  ['Register', 'Give the batch an identity', 'ph-fingerprint'],
  ['Offer', 'Publish what is surplus', 'ph-tag'],
  ['Match', 'Agree who receives it', 'ph-handshake'],
  ['Transfer', 'Record the movement', 'ph-recycle'],
];

const STEPS = [
  ['Get the code.', `git clone https://github.com/MycelAI/LocalLOOP
cd LocalLOOP/apps/backend`],
  ['Install and copy the example settings.', `bun install
cp .env.example .env
cp .env.docker.example .env.docker`],
  ['Start PostgreSQL and Valkey.', `docker network create --subnet 10.250.250.0/29 localloop-edge
docker compose up -d postgres redis`],
  ['Run the whole flow: migrate, seed and simulate.', 'bun run lab:demo'],
  ['Start the API on port 8088.', 'bun run dev'],
];

function Code({ children }) {
  return (
    <div className="code-block">
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: code that scrolls sideways must be reachable by keyboard */}
      <pre tabIndex={0}><code>{children}</code></pre>
    </div>
  );
}

export default function LabDemoPage() {
  return (
    <div className="mk docs-page">
      <DocOpening
        actions={[['Run it', '#run'], ['Get the code', 'https://github.com/MycelAI/LocalLOOP']]}
        status={<StatusLine tag="Lab demo only">Not a pilot or production deployment.</StatusLine>}
        title="Lab demo"
      >
        <p>Run the whole flow on your own machine.</p>
        <p>
          This lab demo runs a full MaterialDNA/ProductDNA → Offer → Match → Transfer
          flow using the sandbox API.
        </p>
      </DocOpening>

      <Section intro="Four steps are the core of the protocol." title="What happens">
        <div className="flow-explainer">
          {FLOW.map(([title, text, icon], index) => (
            <Fragment key={title}>
              {index > 0 && <span aria-hidden="true" className="flow-arrow"><i className="ph-bold ph-arrow-right" /></span>}
              <div className="flow-step">
                <div className="flow-step-icon"><i aria-hidden="true" className={`ph-bold ${icon}`} /></div>
                <span className="flow-step-title">{title}</span>
                <span className="flow-step-desc">{text}</span>
              </div>
            </Fragment>
          ))}
        </div>
      </Section>

      <Section id="run" intro="You need Git, Bun and Docker." title="Run it">
        <p>For a development machine only, never for a server that already runs localLOOP.</p>
        <div className="notice notice-warning">
          These commands TRUNCATE all <code>loop_*</code> entity and event tables of the database{' '}
          <code>DATABASE_URL</code> points at. They refuse to run on a non-empty database unless{' '}
          <code>LAB_RESET=1</code> is set, so repeat runs on a scratch database need <code>LAB_RESET=1</code>.
        </div>
        <ol className="docs-steps">
          {STEPS.map(([text, commands]) => <li key={text}><p>{text}</p><Code>{commands}</Code></li>)}
        </ol>
      </Section>

      <Section title="What you see">
        <p>Sample output from the lab simulation script.</p>
        <Code>{`2025-12-20T12:00:01Z — MaterialDNA registered (MAT-DE-MUC-2025-PLASTIC-...)
2025-12-20T12:00:06Z — Offer published (OFR-2F7A6B9C)
2025-12-20T12:00:12Z — Match accepted (MCH-9B3C8A12)
2025-12-20T12:00:20Z — Transfer completed (TRF-5D8A23F1)`}</Code>
        <p>While the API runs, it answers at these addresses.</p>
        <div className="table-list">
          <div><span>Events stream</span><div><code>/api/v1/stream</code> (SSE)</div></div>
          <div><span>Event log</span><div><code>/api/v1/events</code></div></div>
          <div><span>Metrics</span><div><code>/api/metrics</code></div></div>
          <div><span>Privacy notice</span><div><code>/api/privacy</code></div></div>
        </div>
      </Section>

      <Section id="two-nodes" title="Two nodes">
        <p>
          Spins up two local node instances and relays events to demonstrate
          lab-only federation messaging. Nodes share a single lab database for
          convenience and do not represent production federation.
        </p>
        <p>The <a href="#run">warning above</a> applies here too.</p>
        <Code>{'API_KEY=<at least 16 characters> bun run lab:federation'}</Code>
        <p>
          The relay, <code>/api/v1/federate/*</code> and the handshake always require <code>API_KEY</code>, whatever{' '}
          <code>API_KEY_ENABLED</code> says, so this demo stops at once without one.
        </p>
        <More title="Protect the API with a key">
          <p>
            With <code>API_KEY_ENABLED=true</code> the lab write routes and the evidence reads require an{' '}
            <code>x-api-key</code> header (or <code>Authorization: Bearer &lt;key&gt;</code>). The code
            default is off; the Docker example file turns it on. The interest form never needs a key.
          </p>
          <Code>{'API_KEY_ENABLED=true\nAPI_KEY=change-me'}</Code>
        </More>
      </Section>

      <ReadOn
        links={[
          ['API docs', 'The endpoints of the protocol and of the lab API.', '/docs/api/', 'ph-plugs-connected'],
          ['Federation handshake', 'How two lab nodes introduce themselves.', '/docs/federation/', 'ph-handshake'],
          ['Examples', 'Records that are filled in.', '/library/examples/', 'ph-code-block'],
        ]}
      />
    </div>
  );
}
