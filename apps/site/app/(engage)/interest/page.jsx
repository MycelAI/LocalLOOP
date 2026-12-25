// SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
// SPDX-License-Identifier: MIT

import '../engage.css';
import { ReadOn } from '@/app/components/docs/DocPage';
import { LinkRows, PageOpening, Section, StatusLine } from '@/app/components/marketing/PageKit';
import { createMetadata } from '@/app/config/metadata';

export const metadata = createMetadata({
  title: 'Express interest',
  description: 'Tell us that you are interested in localLOOP research updates. Entries are private unless you choose to list them.',
  path: '/interest',
});

/** A label, its input and an optional help text; interest.js adds errors below them. */
function Field({ name, label, help, ...input }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type="text" aria-describedby={help && `${name}-help`} {...input} />
      {help && <p className="field-help" id={`${name}-help`}>{help}</p>}
    </div>
  );
}

function InterestForm() {
  return (
    <section className="interest-panel" id="form">
      <h2>Submit your interest</h2>
      <noscript>
        <p className="notice">
          This form needs JavaScript. You can write to{' '}
          <a href="mailto:dev@mycel-ai.de">dev@mycel-ai.de</a> instead.
        </p>
      </noscript>
      {/* POST, and a button that interest.js enables: a submit without the script must not put the fields in the URL. */}
      <form className="interest-form" data-interest-form method="post">
        <div className="field-columns">
          <Field name="name" label="Name (required)" required minLength={2} maxLength={80} autoComplete="name" />
          <Field
            name="email"
            label="Email"
            help="Optional. Without it we cannot reply to you."
            type="email"
            maxLength={120}
            autoComplete="email"
          />
        </div>
        <div className="field">
          <label htmlFor="message">Your message: what would your city need?</label>
          <textarea id="message" name="message" maxLength={500} aria-describedby="message-help"></textarea>
          <p className="field-help" id="message-help">
            For example the materials you would start with, or the systems it has to work with.
            Optional, up to 500 characters.
          </p>
          <p className="field-help" data-message-count hidden></p>
        </div>
        <fieldset className="fieldset">
          <legend>About you (optional)</legend>
          <div className="field-columns">
            <Field name="organization" label="Organization" maxLength={120} autoComplete="organization" />
            <Field name="role" label="Role" maxLength={80} />
            <Field name="city" label="City" maxLength={80} autoComplete="address-level2" />
            <Field name="country" label="Country" maxLength={80} autoComplete="country-name" />
          </div>
          <Field name="website" label="Website" type="url" maxLength={200} autoComplete="url" />
        </fieldset>
        <div className="field inline">
          <input id="consentPublic" name="consentPublic" type="checkbox" />
          <label htmlFor="consentPublic">
            List my name, organization, role, location, website and message publicly
            (optional) (see <a href="/privacy/">privacy notice</a>)
          </label>
        </div>
        <div className="field inline inline--sub">
          <input id="shareEmail" name="shareEmail" type="checkbox" disabled />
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
        <div className="notice" data-interest-status role="status" aria-live="polite"></div>
      </form>
      {/* Takes the place of the form once an entry is sent. */}
      <section aria-labelledby="interest-done-title" className="interest-done" data-interest-done hidden tabIndex={-1}>
        <h3 id="interest-done-title">Thank you</h3>
        <p className="notice notice-success" data-interest-result></p>
        <p data-interest-no-email hidden>You left no email address, so we cannot reply to you.</p>
        <LinkRows
          links={[
            ['DEMO City', 'A sample city, fed by our lab node.', '/platform/demo-city/', 'ph-map-pin'],
            ['Read the guide for cities', 'A plain-language guide for cities.', '/protocol/what-is-loop/', 'ph-lightbulb'],
          ]}
        />
        <button className="button secondary" data-interest-again type="button">Send another entry</button>
      </section>
    </section>
  );
}

export default function InterestPage() {
  return (
    <div className="mk interest-page">
      <PageOpening
        aside={<InterestForm />}
        status={
          <StatusLine tag="Lab only">
            Do not submit sensitive information. You can request access or deletion through the
            published contact channel.
          </StatusLine>
        }
        tagline="Tell us what your city would need"
        title="Express interest"
      >
        <p>
          Tell us you are interested in future lab or research updates. This is not an application
          for a pilot or deployment. Your entry is private unless you tick the box in the form.
        </p>
        <p>New here? <a href="/protocol/what-is-loop/">What is LOOP?</a></p>
      </PageOpening>

      <Section intro="Only entries whose senders chose to be listed." title="Public list">
        <p className="notice" data-api-status>Checking the lab node…</p>
        <div className="interest-list" data-interest-list></div>
      </Section>

      <Section title="What happens next">
        <dl className="mk-facts">
          <div>
            <dt>After submission</dt>
            <dd>
              The status message says whether your entry was received and whether it is listed
              publicly.
            </dd>
          </div>
          <div>
            <dt>Follow-up</dt>
            <dd>
              Early signal from cities, labs, and operators may inform research priorities and future
              outreach. It does not select participants or guarantee a response.
            </dd>
          </div>
          <div>
            <dt>Public consent</dt>
            <dd>
              You choose whether your entry is listed. If it is, your email still stays private
              unless you opt in to that too.
            </dd>
          </div>
          <div>
            <dt>Privacy & retention</dt>
            <dd>
              Do not submit sensitive information. Submissions are stored by Mycel UG
              (haftungsbeschränkt) for the lab registry only and deleted after 24 months, or
              earlier on request — see the{' '}
              <a href="/privacy/">privacy notice</a> for what is collected, why,
              and for how long. Request access or deletion via{' '}
              <a href="mailto:dev@mycel-ai.de">dev@mycel-ai.de</a>.
            </dd>
          </div>
          <div>
            <dt>Rather talk?</dt>
            <dd>
              Reach out at <a href="mailto:dev@mycel-ai.de">dev@mycel-ai.de</a>.
            </dd>
          </div>
        </dl>
      </Section>

      <ReadOn
        links={[
          ['What is LOOP?', 'A plain-language guide for cities.', '/protocol/what-is-loop/', 'ph-lightbulb'],
          ['DEMO City', 'A sample city, fed by our lab node.', '/platform/demo-city/', 'ph-map-pin'],
          ['Contribute', 'Report, suggest or send a fix.', '/contribute/', 'ph-git-pull-request'],
        ]}
      />
    </div>
  );
}
