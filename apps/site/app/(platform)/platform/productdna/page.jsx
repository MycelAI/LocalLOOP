// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { Facts, Limits, LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { RecordExample } from '@/app/components/marketing/RecordExample';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'ProductDNA',
  description: 'ProductDNA is a draft record for a product: identity, condition, lifecycle stage and the materials it is made from.',
  path: '/platform/productdna',
});

export default function ProductDNAPage() {
  return (
    <div className="mk">
      <PageOpening
        actions={[['See product offers in the lab demo', '/platform/demo-city/#records'], ['Open the schema', '/library/schemas/product-dna/']]}
        alt="Model of a desk with a lamp, with a large label beside it. In front lie its materials: logs, metal bars and stacked boards."
        card="productdna"
        status={<StatusLine tag="In the lab demo" tone="live">The lab demo registers and offers ProductDNA records.</StatusLine>}
        tagline="An ID card for a product"
        title="ProductDNA"
      >
        <p>
          A desk, a battery, a crate that is used again and again. ProductDNA is a draft record of
          what a product is, what state it is in and which materials it is made of.
        </p>
      </PageOpening>

      <Section intro="A published example: desks from an office clearance." title="What a record looks like">
        <RecordExample of="product" />
      </Section>

      <Section title="What it holds">
        <Facts
          rows={[
            ['Identity', 'An ID, a category and a name.'],
            ['State', 'Condition, whether it still works, and the stage of life it is in.'],
            ['Materials', 'Links to the MaterialDNA records of its parts, through the field material_ids.'],
            ['Passport-style fields', 'Draft fields for certificates and rules that may apply. They are there to discuss, not to comply.'],
            ['Offer, match, transfer', 'Products move through the same steps as materials.'],
          ]}
        />
      </Section>

      <Section intro="Questions we want to explore with it in the lab." title="What it could help with">
        <Facts
          rows={[
            ['Reuse between cities', 'Would a depot find a new user more often if other cities saw its offers? We modelled this for used IT devices.'],
            ['Product passports', 'Which fields matter for the EU Digital Product Passport (ESPR Art. 9-10)?'],
            ['Buying second-hand', 'Are condition, composition and stage of life enough to decide on a purchase?'],
          ]}
        />
      </Section>

      <Section title="What it does not do">
        <Limits
          items={[
            'It is not a Digital Product Passport, and we claim no alignment with or readiness for the EU rules (ESPR).',
            'It does not verify anything. Origin data in the examples is illustrative, and references to certificates neither prevent false claims nor establish conformity.',
            'It does not check whether a product meets the requirements of a purchase.',
            'It does not decide who may see data. A real deployment must set its own rules for access, retention and governance.',
            'It does not track stock live, settle payments or account for carbon.',
            'No public pilots or deployments yet.',
          ]}
        />
      </Section>

      <Section title="Read on">
        <LinkRows
          links={[
            ['MaterialDNA', 'The record for a batch of raw or processed material.', '/platform/materialdna/', 'ph-dna'],
            ['Used IT devices, modelled', 'Does it help if other cities can see the offer?', '/platform/scenarios/#it-equipment-reuse', 'ph-chart-bar'],
            ['Regulatory alignment', 'EU rules on passports, batteries and waste: what applies when.', '/docs/regulatory-alignment/', 'ph-scales'],
            ['Express interest', 'Tell us which products your city would start with.', '/interest/', 'ph-hand-waving'],
          ]}
        />
      </Section>
    </div>
  );
}
