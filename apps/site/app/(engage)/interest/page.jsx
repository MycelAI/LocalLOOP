// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import { MaturityStatus } from '@/app/components/MaturityStatus';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Expression of interest',
  description: 'Tell us that you are interested in localLOOP research updates. Entries are private unless you choose to list them.',
  path: '/interest',
});

export default function InterestPage() {
  return (
    <div className="content-stack">
      <div className="content-panel">
        <h1 className="hub-heading">Expression of Interest</h1>
        <p>
          Tell us you are interested in future lab or research updates. This is not an application
          for a pilot or deployment. Your entry is private unless you tick the box below.
        </p>
        <MaturityStatus>
          Do not submit sensitive information. You can request access or deletion through the
          published contact channel.
        </MaturityStatus>
        <div className="cta-row">
          <a className="button primary" href="/protocol/">Review the protocol</a>
          <a className="button secondary" href="/projects/">Project hub</a>
        </div>
        <div className="status-banner" data-api-status>
          Checking backend status…
        </div>
      </div>

      <div className="content-panel">
        <h2>Why we collect this</h2>
        <p>
          Early signal from cities, labs, and operators may inform research priorities and future
          outreach. It does not select participants or guarantee a response.
        </p>
        <div className="table-list">
          <div>
            <span>Public listing</span>
            <div>Optional. Your email needs its own opt-in.</div>
          </div>
          <div>
            <span>Momentum</span>
            <div>Helps align research, demos, and funding towards the right use cases</div>
          </div>
          <div>
            <span>Follow-up</span>
            <div>Submissions may inform future research outreach; they do not select participants.</div>
          </div>
        </div>
      </div>

      <div className="content-panel">
        <h2>What happens next</h2>
        <div className="table-list">
          <div>
            <span>After submission</span>
            <div>
              The status message says whether your entry was received and whether it is listed
              publicly.
            </div>
          </div>
          <div>
            <span>Privacy & retention</span>
            <div>
              Do not submit sensitive information. Submissions are stored by Mycel UG
              (haftungsbeschränkt) for the lab registry only and deleted after 24 months, or
              earlier on request — see the{' '}
              <a href="/privacy/">privacy notice</a> for what is collected, why,
              and for how long. Request access or deletion via{' '}
              <a href="mailto:dev@mycel-ai.de">dev@mycel-ai.de</a>.
            </div>
          </div>
          <div>
            <span>Public consent</span>
            <div>
              You choose whether your entry is listed. If it is, your email still stays private
              unless you opt in to that too.
            </div>
          </div>
        </div>
        <p className="text-soft">
          Prefer a direct conversation? Reach out at{' '}
          <a href="mailto:dev@mycel-ai.de">dev@mycel-ai.de</a>.
        </p>
      </div>

      <div className="content-panel">
        <h2>Submit your interest</h2>
        <div className="interest-wrapper">
          <div className="interest-pane">
            <h3>Submission form</h3>
            <p>
              Your entry is private unless you tick the box below. A public listing lets
              collaborators see who is exploring the protocol.
            </p>
            <noscript>
              <p className="notice">
                This form needs JavaScript. You can write to{' '}
                <a href="mailto:dev@mycel-ai.de">dev@mycel-ai.de</a> instead.
              </p>
            </noscript>
            {/* POST, and a button that interest.js enables: a submit without the script must not put the fields in the URL. */}
            <form className="interest-form" data-interest-form method="post">
              <div className="field">
                <label htmlFor="name">Name *</label>
                <input id="name" name="name" type="text" required minLength={2} maxLength={80} autoComplete="name" />
              </div>
              <div className="field">
                <label htmlFor="organization">Organization</label>
                <input id="organization" name="organization" type="text" maxLength={120} autoComplete="organization" />
              </div>
              <div className="field">
                <label htmlFor="role">Role</label>
                <input id="role" name="role" type="text" maxLength={80} />
              </div>
              <div className="field">
                <label htmlFor="country">Country</label>
                <input id="country" name="country" type="text" maxLength={80} autoComplete="country-name" />
              </div>
              <div className="field">
                <label htmlFor="city">City</label>
                <input id="city" name="city" type="text" maxLength={80} autoComplete="address-level2" />
              </div>
              <div className="field">
                <label htmlFor="website">Website</label>
                <input id="website" name="website" type="url" maxLength={200} autoComplete="url" />
              </div>
              <div className="field">
                <label htmlFor="email">Email</label>
                <input id="email" name="email" type="email" maxLength={120} autoComplete="email" />
              </div>
              <div className="field">
                <label htmlFor="message">Message</label>
                <textarea id="message" name="message" maxLength={500}></textarea>
              </div>
              <div className="field inline">
                <input id="consentPublic" name="consentPublic" type="checkbox" />
                <label htmlFor="consentPublic">
                  List my name, organization, role, location, website and message publicly
                  (optional) (see <a href="/privacy/">privacy notice</a>)
                </label>
              </div>
              <div className="field inline">
                <input id="shareEmail" name="shareEmail" type="checkbox" />
                <label htmlFor="shareEmail">Also show my email in the public list</label>
              </div>
              <input
                className="visually-hidden"
                type="text"
                name="honey"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
              />
              <div className="field">
                <button className="button primary" type="submit" disabled>Submit interest</button>
              </div>
              <div className="notice" data-interest-status role="status" aria-live="polite">
                Ready for your submission.
              </div>
            </form>
          </div>
          <div className="interest-pane">
            <h3>Public interest list</h3>
            <div className="interest-list" data-interest-list></div>
          </div>
        </div>
      </div>
    </div>
  );
}
