// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocOpening, ReadOn } from '@/app/components/docs/DocPage';
import { Section } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';
import '../docs.css';

export const metadata = createMetadata({
  title: 'Metrics',
  description: 'Live counters from the LOOP lab API: records created and events sent since the lab node last started.',
  path: '/docs/metrics',
});

export default function MetricsPage() {
  return (
    <div className="mk docs-page">
      <DocOpening title="Metrics">
        <p>Live counters of the lab node. They begin at zero after every restart and say nothing about real use.</p>
      </DocOpening>

      <Section title="Live counters">
        <div data-metrics-panel className="metrics-panel" role="status" aria-live="polite">Loading lab metrics…</div>
        <noscript>
          <p className="notice">
            The counters need JavaScript. The same numbers are at <a href="/api/metrics">/api/metrics</a>.
          </p>
        </noscript>
      </Section>

      <ReadOn
        links={[
          ['API docs', 'The endpoints of the protocol and of the lab API.', '/docs/api/', 'ph-plugs-connected'],
          ['DEMO City', 'A sample city, fed by our lab node.', '/platform/demo-city/', 'ph-map-pin'],
        ]}
      />
    </div>
  );
}
