// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { Facts, Limits, LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'City portal concepts',
  description: 'What a city page for local circular-economy initiatives could show, with a sample portal fed by lab data.',
  path: '/platform/city-portals',
});

export default function CityPortalsPage() {
  return (
    <div className="mk">
      <PageOpening
        actions={[['Open DEMO City', '/platform/demo-city/'], ['Express interest', '/interest/']]}
        alt="Model of Munich with its church towers, a brewery and a tractor."
        picture="city-portals"
        status={<StatusLine tag="Concept">No active deployments. This page describes patterns for research discussions.</StatusLine>}
        tagline="A public page for a city’s material"
        title="City portals"
      >
        <p>
          What is spare in our city, who takes it, and where does it go? A portal could show it in
          one place. So far there is one sample, filled with lab data.
        </p>
      </PageOpening>

      <Section title="What a portal could show">
        <Facts
          rows={[
            ['Profile', 'The goals of the city and details of its programmes.'],
            ['Offers', 'Materials and products that are available now, with amount and quality.'],
            ['Partners', 'Operators and suppliers who take part. Illustrative only.'],
            ['Metrics', 'How much material was offered, matched and moved.'],
          ]}
        />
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
            ['DEMO City', 'The sample portal, with live records of the lab node.', '/platform/demo-city/', 'ph-compass'],
            ['Implementation guide', 'What a city would need to run a node.', '/docs/implementation/', 'ph-gear'],
            ['Express interest', 'Tell us what your city would want to show.', '/interest/', 'ph-paper-plane-tilt'],
          ]}
        />
      </Section>
    </div>
  );
}
