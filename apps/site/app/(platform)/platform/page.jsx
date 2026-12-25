// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { PageOpening, StatusLine } from '@/app/components/marketing/PageKit';
import { PictureCards } from '@/app/components/marketing/PictureCards';
import { createMetadata } from '@/app/config/metadata';
import { concepts } from '@/app/data/concepts';

export const metadata = createMetadata({
  title: 'Platform',
  description: 'The LOOP concepts side by side: MaterialDNA, ProductDNA, LoopCoin, LoopSignal, LoopCost and city portals. Lab demo only.',
  path: '/platform',
});

const TOGETHER = [
  { name: 'DEMO City', picture: 'demo-city', href: '/platform/demo-city/', body: 'A read-only sample portal with the records of the lab node, live from its API.', link: 'Open DEMO City' },
  { name: 'Scenarios', picture: 'scenarios', href: '/platform/scenarios/', body: 'Five modelled scenarios on public statistics, with their assumptions and limits.', link: 'Read the models' },
  { name: 'City portals', picture: 'city-portals', href: '/platform/city-portals/', body: 'A concept sketch: how a city could present local initiatives and example metrics.', link: 'See the idea' },
];

export default function PlatformPage() {
  return (
    <div className="mk">
      <PageOpening
        actions={[['Open DEMO City', '/platform/demo-city/'], ['What is LOOP?', '/protocol/what-is-loop/']]}
        alt="Model landscape of central Europe with rings spreading from Munich and Vienna."
        picture="platform"
        status={<StatusLine tag="Lab demo only">Early-stage research. There are no active city deployments or public pilots yet.</StatusLine>}
        tagline="The building blocks of LOOP"
        title="Platform"
      >
        <p>
          Two records say what is there. Two numbers help to compare where it should go. One draft
          unit counts what it is worth. Every block says how far it is.
        </p>
      </PageOpening>

      <section className="mk-section mk-section--stacked">
        <div className="mk-section-head"><h2>The building blocks</h2></div>
        <PictureCards cards={concepts} />
      </section>

      <section className="mk-section mk-section--stacked">
        <div className="mk-section-head"><h2>See them together</h2></div>
        <PictureCards cards={TOGETHER} />
      </section>
    </div>
  );
}
