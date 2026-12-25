// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import MarkdownDoc, { documentHeadings } from '@/app/components/docs/MarkdownDoc';
import { Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Federation handshake',
  description: 'How two lab nodes introduce themselves and register each other in the demo registry. Not a production federation protocol.',
  path: '/docs/federation',
});

const FILE = 'projects/loop-protocol/docs/federation-handshake.md';

export default function FederationPage() {
  return (
    <div className="mk">
      <DocOpening
        actions={[['Run the two-node demo', '/docs/lab-demo/#two-nodes'], ['Open the schema', '/library/schemas/handshake/']]}
        status={<StatusLine tag="Two-node demo" tone="soon">Not a production federation protocol.</StatusLine>}
        title="Federation handshake"
      >
        <p>The lab handshake introduces two nodes and registers them in the demo registry.</p>
      </DocOpening>

      <DocBody
        contents={[
          ...documentHeadings(FILE),
          { id: 'endpoints', text: 'Endpoints (lab)' },
          { id: 'sample-handshake', text: 'Sample handshake' },
        ]}
      >
        <MarkdownDoc filePath={FILE} keepTitle />

        <Section id="endpoints" title="Endpoints (lab)">
          <div className="table-list">
            <div><span>Node info</span><div><code>GET /api/v1/node/info</code></div></div>
            <div><span>Handshake</span><div><code>POST /api/v1/federation/handshake</code> (needs an API key)</div></div>
            <div><span>Registry</span><div><code>GET /api/v1/federation/nodes</code></div></div>
          </div>
        </Section>

        <Section id="sample-handshake" title="Sample handshake">
          <div className="code-block">
            {/* biome-ignore lint/a11y/noNoninteractiveTabindex: code that scrolls sideways must be reachable by keyboard */}
            <pre tabIndex={0}><code>{`{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.3.0.jsonld",
  "@type": "NodeHandshake",
  "schema_version": "0.3.0",
  "node_id": "munich.loop",
  "name": "DEMO Munich Node",
  "endpoint": "https://demo-munich.loop/api",
  "capabilities": ["material-registry", "lab-relay"],
  "timestamp": "2025-12-20T10:00:00Z"
}`}</code></pre>
          </div>
        </Section>
      </DocBody>

      <ReadOn
        links={[
          ['Lab demo', 'Run the whole flow on your own machine.', '/docs/lab-demo/', 'ph-flask'],
          ['API docs', 'The endpoints of the protocol and of the lab API.', '/docs/api/', 'ph-plugs-connected'],
          ['Threat model', 'What could go wrong in a lab.', '/docs/threat-model/', 'ph-detective'],
        ]}
      />
    </div>
  );
}
