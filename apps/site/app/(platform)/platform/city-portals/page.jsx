// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import '../platform.css';
import { Facts, Limits, LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'City portals',
  description: 'What a city page for local circular-economy initiatives could show, with a sample portal fed by lab data.',
  path: '/platform/city-portals',
});

const SAMPLE = [
  'Materials and offers from the lab node',
  'Matches and transfers once a lab run has made some',
  'New lab events as they happen',
];

export default function CityPortalsPage() {
  return (
    <div className="mk">
      <PageOpening
        actions={[['Open DEMO City', '/platform/demo-city/'], ['Express interest', '/interest/']]}
        alt="Model of a small town with two figures and a lorry. Behind it stands a large web page with a bar chart and a line chart."
        card="city-portals"
        status={<StatusLine tag="Design only">No active deployments. This page describes patterns for research discussions.</StatusLine>}
        tagline="A public page for a city’s material"
        title="City portals"
      >
        <p>
          What is spare in our city, who takes it, and where does it go? A portal could show it in
          one place. So far there is one sample, filled with lab data.
        </p>
      </PageOpening>

      <Section title="The idea and our sample">
        <div className="portal-compare">
          <div>
            <h3>What a portal could show</h3>
            <Facts
              rows={[
                ['Profile', 'The goals of the city and details of its programmes.'],
                ['Offers', 'Materials and products that are available now, with amount and quality.'],
                ['Partners', 'Operators and suppliers who take part. Illustrative only.'],
                ['Metrics', 'How much material was offered, matched and moved.'],
              ]}
            />
          </div>
          <div>
            <h3>What our sample shows today</h3>
            <ul className="wil-marks wil-marks--yes">
              {SAMPLE.map((item) => <li key={item}><i aria-hidden="true" className="ph-bold ph-check" /><span>{item}</span></li>)}
            </ul>
          </div>
        </div>
      </Section>

      <Section title="What it does not do">
        <Limits
          items={[
            'This site does not verify or operate the data sources a real portal would need.',
            'No city takes part, and no launch or deployment is scheduled.',
          ]}
        />
      </Section>

      <Section title="Read on">
        <LinkRows
          links={[
            ['DEMO City', 'The sample portal, with live records of the lab node.', '/platform/demo-city/', 'ph-map-pin'],
            ['Implementation guide', 'What a city would need to run a node.', '/docs/implementation/', 'ph-hammer'],
            ['Express interest', 'Tell us what your city would want to show.', '/interest/', 'ph-hand-waving'],
          ]}
        />
      </Section>
    </div>
  );
}
