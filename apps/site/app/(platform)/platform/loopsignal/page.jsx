// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import '../platform.css';
import { SignalBars } from '@/app/components/SignalBars';
import { Facts, Limits, LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'LoopSignal',
  description: 'LoopSignal is a draft model for how strongly a community wants a material category to circulate locally, as a value from 0 to 1.',
  path: '/platform/loopsignal',
});

export default function LoopSignalPage() {
  return (
    <div className="mk">
      <PageOpening
        actions={[['See its effect on a price', '/platform/loopcost/'], ['Open the schema', '/library/schemas/loopsignal/']]}
        alt="Model of a small town with two orange rings around it, and a dial behind it whose needle points to the orange end."
        card="loopsignal"
        status={<StatusLine tag="Read-only demo data" tone="soon">The lab node publishes one set of example values. Nobody voted on them.</StatusLine>}
        tagline="How much a city wants to keep a material close"
        title="LoopSignal"
      >
        <p>
          One number from 0 to 1 for each kind of material. The higher it is, the more a transfer
          to or from another city would cost in the LoopCost formula.
        </p>
      </PageOpening>

      <Section intro="The worked example of the specification. The values are illustrative, not measured demand or surplus." title="One city’s signals">
        <SignalBars />
      </Section>

      <Section title="How it works">
        <Facts
          rows={[
            ['Value', 'From 0.0, no preference, to 1.0, the strongest wish to keep it local.'],
            ['Materials', 'The LOOP material categories, among them plastics (PET, HDPE, PVC, mixed), metals (steel, aluminium, copper), organics, glass, paper, cardboard, textiles, and e-waste.'],
            ['Effect', 'The value becomes a surcharge on moving that material across the city boundary.'],
            ['Decision', 'Draft SignalProposal, LoopVote and LoopSignalConfig records have fields for proposing, voting on and publishing new values.'],
            ['Validity', 'Each set of values says from when until when it applies.'],
          ]}
        />
      </Section>

      <Section title="What it does not do">
        <Limits
          items={[
            'It does not collect community input. No approval or publication process is running here.',
            'It does not govern a city node or set anyone’s priorities.',
            'It does not predict offers, routes or how local material stays.',
            'The validity dates do not guarantee that a system uses current or approved values.',
            'It does not track the preferences of single people, create binding commitments or act as a financial instrument.',
            'No public pilots or deployments yet.',
          ]}
        />
      </Section>

      <Section title="Read on">
        <LinkRows
          links={[
            ['LoopCost', 'Move the signals yourself and watch the cost change.', '/platform/loopcost/', 'ph-path'],
            ['Modelled effect on distance', 'What signals of 5 % did in a model of 52 DEMO nodes.', '/platform/scenarios/#recyclables-exchange-nrw', 'ph-chart-bar'],
            ['Draft rules', 'Signals and voting records in the specification.', '/protocol/spec/#6-loopsignal-specification', 'ph-scroll'],
          ]}
        />
      </Section>
    </div>
  );
}
