// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { IdentifierParts } from '@/app/components/marketing/IdentifierParts';
import { Facts, Limits, LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { RecordExample } from '@/app/components/marketing/RecordExample';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'MaterialDNA',
  description: 'MaterialDNA is a draft record for a batch of material: identity, category, quantity, quality and origin.',
  path: '/platform/materialdna',
});

export default function MaterialDNAPage() {
  return (
    <div className="mk">
      <PageOpening
        actions={[['Open the schema', '/library/schemas/material-dna/'], ['See records in the lab demo', '/platform/demo-city/']]}
        alt="Model of a Munich brewery with a crate of spent grain above it, marked by two rings."
        picture="materialdna"
        status={<StatusLine tag="In the lab demo" tone="live">The lab demo registers, lists and offers MaterialDNA records.</StatusLine>}
        tagline="An ID card for a batch of material"
        title="MaterialDNA"
      >
        <p>
          Before a city can offer surplus material, others must be able to tell what it is.
          MaterialDNA is a draft record that says it in one shared format.
        </p>
      </PageOpening>

      <Section intro="A published example: 1,000 kg of sorted bottles." title="What a record looks like">
        <RecordExample />
      </Section>

      <Section intro="The ID can be read by people. It is the same shape for every city." title="How to read an ID">
        <IdentifierParts parts={[['MAT', 'Record type'], ['DE', 'Country'], ['MUC', 'City'], ['2025', 'Year'], ['PLASTIC', 'Category'], ['B847F3', 'Unique suffix']]} />
      </Section>

      <Section title="What it holds">
        <Facts
          rows={[
            ['Identity', 'An ID and a category from a fixed list, so that a search means the same in every city.'],
            ['Amount and quality', 'Quantity with its unit, and a quality value from 0 to 1.'],
            ['Origin', 'The city it comes from, where it is now, batch references and certificates.'],
            ['Availability', 'From when and until when it can be had. Later changes are separate MaterialStatusUpdate records.'],
            ['Offer, match, transfer', 'The next records in the chain point back to this ID.'],
          ]}
        />
      </Section>

      <Section intro="Questions we want to explore with it in the lab." title="What it could help with">
        <Facts
          rows={[
            ['Finding a taker', 'Can neighbouring regions discover surplus when both sides use the same fields?'],
            ['Tracing material', 'How far do source, collection and by-product details help to follow a batch?'],
            ['Buying second-hand', 'Can shared fields inform how a city purchases?'],
            ['Reporting', 'Which of these fields would a team need for its reports?'],
          ]}
        />
      </Section>

      <Section title="What it does not do">
        <Limits
          items={[
            'It does not verify anything. Nobody independent checks the entries, and references to certificates neither validate a claim nor prevent fraud.',
            'It is not a permanent audit trail.',
            'It does not prove where material was sourced or that it is eligible for a purchase.',
            'It does not establish compliance with producer-responsibility (EPR) rules.',
            'It does not track goods live, settle payments or account for carbon.',
            'No public pilots or deployments yet.',
          ]}
        />
      </Section>

      <Section title="Read on">
        <LinkRows
          links={[
            ['ProductDNA', 'The same idea for finished products.', '/platform/productdna/', 'ph-cube'],
            ['Implementation guide', 'What a node needs to register material.', '/docs/implementation/', 'ph-gear'],
            ['Express interest', 'Tell us which fields your city would need.', '/interest/', 'ph-paper-plane-tilt'],
          ]}
        />
      </Section>
    </div>
  );
}
