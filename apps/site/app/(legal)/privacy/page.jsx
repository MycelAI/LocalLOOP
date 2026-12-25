// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { DocBody, DocOpening } from '@/app/components/docs/DocPage';
import { Section } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Privacy notice',
  description: 'How localLOOP processes personal data: interest form, server logs, retention, recipients and your rights under the GDPR.',
  path: '/privacy',
});

const contents = [
  { id: 'controller', text: 'Controller' },
  { id: 'interest-form', text: 'Interest form' },
  { id: 'server-logs-and-abuse-protection', text: 'Server logs and abuse protection' },
  { id: 'email', text: 'Email' },
  { id: 'recipients', text: 'Recipients' },
  { id: 'your-rights', text: 'Your rights' },
];

export default function PrivacyPage() {
  return (
    <div className="mk">
      <DocOpening title="Privacy notice">
        <p>
          This notice covers loop.urbnia.com and its API. The site sets no cookies, stores nothing on
          your device, and uses no analytics or trackers. Fonts and scripts come from our own server.
        </p>
      </DocOpening>

      <DocBody contents={contents}>
        <Section id="controller" title="Controller">
          <p>
            Mycel UG (haftungsbeschränkt), Kollwitzstraße 76, 10435 Berlin, Germany. Email:{' '}
            <a href="mailto:info@mycel-ai.de">info@mycel-ai.de</a>. Full details are in the{' '}
            <a href="/impressum/">Impressum</a>. We are not required to appoint a data protection
            officer.
          </p>
        </Section>

        <Section id="interest-form" title="Interest form">
          <div className="table-list">
            <div>
              <span>Data</span>
              <div>
                Your name and, if you give them, organization, role, country, city, website, email and
                message, with the time of submission and your listing choices. Only the name is required.
              </div>
            </div>
            <div>
              <span>Purpose</span>
              <div>To see who is interested in the lab work and to contact you about it.</div>
            </div>
            <div>
              <span>Public listing</span>
              <div>
                Your entry is private unless you tick the listing box. A listed entry can be read by
                anyone worldwide on this site and through the public API. Your email is shown only if you
                tick the second box too.
              </div>
            </div>
            <div>
              <span>Legal basis</span>
              <div>
                Your consent (Art. 6(1)(a) GDPR). You can withdraw it at any time for the future by
                writing to <a href="mailto:dev@mycel-ai.de">dev@mycel-ai.de</a>.
              </div>
            </div>
            <div>
              <span>Retention</span>
              <div>
                Deleted after 24 months, or earlier on request. Copies in backups expire within a
                further 16 days.
              </div>
            </div>
          </div>
        </Section>

        <Section id="server-logs-and-abuse-protection" title="Server logs and abuse protection">
          <p>
            When you open a page or call the API, our servers record your IP address, the time, the
            address requested, the response status and, where logged, your browser identification. We need
            this to deliver the site and to detect and fend off attacks. Logs are overwritten
            automatically by size-based rotation. The API also counts requests per IP address for a short
            time to limit abuse.
          </p>
          <p>
            Legal basis: our legitimate interest in a secure, working website (Art. 6(1)(f) GDPR).
          </p>
        </Section>

        <Section id="email" title="Email">
          <p>
            If you write to us, we use your details to answer you (Art. 6(1)(b) or (f) GDPR). We delete
            messages once they are no longer needed, unless the law requires us to keep them.
          </p>
        </Section>

        <Section id="recipients" title="Recipients">
          <div className="table-list">
            <div>
              <span>Hosting</span>
              <div>
                IONOS SE, Elgendorfer Straße 57, 56410 Montabaur, Germany. The server is in Germany.
              </div>
            </div>
            <div>
              <span>Email</span>
              <div>
                Zoho Corporation B.V., Beneluxlaan 4B, 3527 HT Utrecht, Netherlands, using data centres in
                the EU.
              </div>
            </div>
          </div>
          <p>
            Both process data on our behalf. We do not sell personal data, and we do not transfer it
            outside the European Economic Area. An entry you choose to list publicly can be read from
            anywhere.
          </p>
        </Section>

        <Section id="your-rights" title="Your rights">
          <p>
            You can ask for access to your data, correction, deletion, restriction of processing and a
            portable copy (Art. 15–18 and 20 GDPR). You can object to processing based on our legitimate
            interests (Art. 21 GDPR). Write to <a href="mailto:info@mycel-ai.de">info@mycel-ai.de</a>.
          </p>
          <p>
            You can also complain to a supervisory authority (Art. 77 GDPR). Ours is the Berliner
            Beauftragte für Datenschutz und Informationsfreiheit, Alt-Moabit 59–61, 10555 Berlin,{' '}
            <a href="https://www.datenschutz-berlin.de" target="_blank" rel="noopener noreferrer">
              datenschutz-berlin.de
            </a>
            .
          </p>
          <p className="text-soft">Last updated: 24 December 2026.</p>
        </Section>
      </DocBody>
    </div>
  );
}
