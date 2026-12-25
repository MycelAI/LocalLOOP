// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocOpening } from '@/app/components/docs/DocPage';
import { Section } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Impressum',
  description: 'Legal notice (Impressum) for localLOOP: provider, managing directors, contact and register entry of Mycel UG (haftungsbeschränkt).',
  path: '/impressum',
});

export default function ImpressumPage() {
  return (
    <div className="mk">
      <DocOpening title="Impressum">
        <p>Legal notice for loop.urbnia.com under § 5 DDG (German Digital Services Act).</p>
      </DocOpening>

      <Section title="Provider">
        <div className="table-list">
          <div><span>Company</span><div>Mycel UG (haftungsbeschränkt)</div></div>
          <div><span>Address</span><div>Kollwitzstraße 76, 10435 Berlin, Germany</div></div>
          <div><span>Managing directors</span><div>Andreas Corusa, Alphin Chirakkathazhuthu Tom</div></div>
          <div><span>Email</span><div><a href="mailto:info@mycel-ai.de">info@mycel-ai.de</a></div></div>
          <div><span>Phone</span><div><a href="tel:+491777154311">+49 177 7154311</a></div></div>
          <div><span>Register</span><div>Amtsgericht Charlottenburg (Berlin), HRB 278808 B</div></div>
          <div><span>VAT ID</span><div>DE458879972</div></div>
        </div>
      </Section>

      <Section title="Responsible for content">
        <p>Under § 18(2) MStV: Andreas Corusa, Kollwitzstraße 76, 10435 Berlin.</p>
      </Section>

      <Section title="Contact point under the EU Digital Services Act">
        <p>
          For users and authorities (Art. 11 and 12 DSA):{' '}
          <a href="mailto:info@mycel-ai.de">info@mycel-ai.de</a>, in German or English.
        </p>
      </Section>

      <Section title="Consumer dispute resolution">
        <p>
          We are not willing or obliged to take part in dispute resolution proceedings before a
          consumer arbitration board.
        </p>
      </Section>
    </div>
  );
}
