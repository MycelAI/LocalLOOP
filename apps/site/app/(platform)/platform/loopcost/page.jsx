// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import '../platform.css';
import { LoopCostCalculator } from '@/app/components/LoopCostCalculator';
import { Facts, Limits, LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'LoopCost',
  description: 'LoopCost is a draft formula that compares transfer scenarios from a base price, two signal penalties and a distance cost.',
  path: '/platform/loopcost',
});

export default function LoopCostPage() {
  return (
    <div className="mk">
      <PageOpening
        actions={[['Try the calculator', '#calculator'], ['Read the rule', '/protocol/spec/#7-loopcost-calculation']]}
        alt="Model of a road with a lorry, and two columns with a coin on top: the taller one carries an orange, a green and a grey block above its base."
        card="loopcost"
        status={<StatusLine tag="Design only">The formula is on paper and in the calculator below. The lab backend does not compute it.</StatusLine>}
        tagline="What a transfer really costs"
        title="LoopCost"
      >
        <p>
          The cheapest bid is not always the best one for a city. LoopCost is a draft formula that
          adds two things to the price: how much both cities want to keep the material close, and
          the distance.
        </p>
      </PageOpening>

      <Section id="calculator" intro="This is the worked example of the specification. Move the sliders. It runs in your browser only; nothing is sent." title="Try it">
        <LoopCostCalculator />
      </Section>

      <Section intro={<><a href="/protocol/spec/#7-loopcost-calculation">Section 7 of the specification</a> has the formal rule.</>} title="The four parts">
        <Facts
          rows={[
            ['Base price', 'What the buyer offers, in draft LoopCoin units.'],
            ['Export penalty', 'Base price times the LoopSignal of the city the material leaves.'],
            ['Import penalty', 'Base price times the LoopSignal of the city it goes to.'],
            ['Distance', 'An illustrative 0.02 LC per kilometre.'],
          ]}
        />
      </Section>

      <Section intro="Ideas to test, not results." title="Why we want to try this">
        <Facts
          rows={[
            ['Local first', 'Inside one city both penalties are zero. Whether that keeps material closer in practice depends on local rules and real conditions.'],
            ['Overflow', 'How would changed penalties affect what moves on to the next city when local demand is used up?'],
            ['Open to inspection', 'Everyone can see which inputs led to a figure. That alone does not make the figure fair or correct.'],
          ]}
        />
      </Section>

      <Section title="What it does not do">
        <Limits
          items={[
            'It does not guarantee a price, a cost or that material stays local. Its parameters need local validation.',
            'It does not predict demand or decide on routes.',
            'It does not show that a community approved anything. The signals in the examples were not voted on.',
            'It does not settle or clear anything. Two example records carry a loop_cost value for illustration.',
            'No public pilots or deployments yet.',
          ]}
        />
      </Section>

      <Section title="Read on">
        <LinkRows
          links={[
            ['Modelled on public data', 'Which LoopCost rule keeps material close? 52 DEMO nodes in North Rhine-Westphalia.', '/platform/scenarios/#recyclables-exchange-nrw', 'ph-chart-bar'],
            ['LoopSignal', 'Where the two penalties come from.', '/platform/loopsignal/', 'ph-broadcast'],
            ['LoopCoin', 'The draft unit in which the figures are stated.', '/platform/loopcoin/', 'ph-coins'],
          ]}
        />
      </Section>
    </div>
  );
}
