// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { Facts, LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'LoopCoin',
  description: 'LoopCoin is a draft data model for node-issued value with expiry and decay. No currency is operated and no payments are made.',
  path: '/platform/loopcoin',
});

export default function LoopCoinPage() {
  return (
    <div className="mk">
      <PageOpening
        actions={[['Read the draft rules', '/protocol/spec/'], ['Open the schema', '/library/schemas/loopcoin/']]}
        alt="Model landscape with gold coins flying from a farm to a brewery."
        picture="loopcoin"
        status={<StatusLine tag="Design only">Lab-demo concept only. No public pilots or deployments yet.</StatusLine>}
        tagline="A draft local unit of account"
        title="LoopCoin"
      >
        <p>
          LoopCoin (LC) is a draft data model for lab discussions of node-issued value, transfer,
          expiry, decay, and potential settlement flows. It does not operate a currency, process
          payments, or demonstrate cross-node clearing.
        </p>
      </PageOpening>

      <Section title="Scope and boundaries">
        <Facts
          rows={[
            ['In scope', 'Draft configuration, transfer, and settlement-batch fields for lab examples.'],
            ['Out of scope', 'Fiat on/off ramps, external exchange listings, or legally regulated financial instruments.'],
          ]}
        />
      </Section>

      <Section title="How it works">
        <Facts
          rows={[
            ['Issuance', 'Lab examples can describe a hypothetical node currency code, exchange rate, expiry window, and decay rate.'],
            ['Local bonus', 'A draft field can model a local-spending incentive; it does not demonstrate circulation or overflow behaviour.'],
            ['Transfers', 'LoopCoinTransfer is a draft payload shape for proposed sender, recipient, amount, currency code, and material-reference fields.'],
            ['Inter-node settlement', 'InterNodeSettlement is a draft batch record with example fees and clearing-method fields; no settlement is executed or verified.'],
            ['Expiry and decay', 'Lab scenarios can include expiry and decay parameters; they do not ensure any economic or operational outcome.'],
          ]}
        />
      </Section>

      <Section title="The three draft records">
        <Facts
          rows={[
            ['LoopCoinConfig', 'Issuer, currency code, backing currency, exchange rate, expiry months, decay rate, and reserve ratio.'],
            ['LoopCoinTransfer', 'Sender, recipient, amount, currency, optional material reference, timestamp, and digital signature.'],
            ['InterNodeSettlement', 'Draft batch payload containing example transfer, fee, and settlement-method fields.'],
          ]}
        />
      </Section>

      <Section title="Read on">
        <LinkRows
          links={[
            ['LoopCost', 'Lab examples may reference the draft LoopCost formula when comparing scenario inputs.', '/platform/loopcost/', 'ph-calculator'],
            ['LoopSignal', 'How strongly a community wants a material to stay local.', '/platform/loopsignal/', 'ph-broadcast'],
            ['Express interest', 'For possible future research updates.', '/interest/', 'ph-paper-plane-tilt'],
          ]}
        />
      </Section>
    </div>
  );
}
