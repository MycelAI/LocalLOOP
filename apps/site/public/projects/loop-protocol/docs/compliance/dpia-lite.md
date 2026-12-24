# DPIA Lite (Reassessed Against the Locked Pilot Scope)

> **Review overdue since 2026-11-12.** Last completed review: 2026-08-14. Treat
> the status column as historical until the next review is recorded. The passages
> on the interest form, API keys and request limits were corrected in December
> 2026 to match the code; that is not a new review.

**Status:** Lab baseline, reassessed. **Last reviewed:** 2026-08-14, against
[PILOT-USE-CASE.md](../governance/pilot-readiness/PILOT-USE-CASE.md) (the
municipal reuse-depot flow). This is not a certification, not legal advice,
and does not imply production readiness or an actual pilot deployment —
supersedes the prior generic version of this document, which described the
lab in the abstract rather than against a concrete data flow.

**Illustrative, not a named government.** "Municipality" below means a
realistic municipal-operator role (a city reuse-depot's facilities/public-works
staff), not any specific real city government. No real municipality's data
has entered the system as of this review — see
[PILOT-READINESS-CLAIM.md](../governance/pilot-readiness/PILOT-READINESS-CLAIM.md)
for what status that puts this flow at (Demonstrated, not Operationally
evidenced).

## Why this reassessment was needed

The prior version of this document described data categories and mitigations
in the abstract ("protocol payloads," "optional contact data") without
tracing an actual flow, and asserted a mitigation — "optional email
visibility and redaction" — that does not match what the code does (see Flow
1 below: it is conditional *inclusion*, not redaction). Reassessing against
one concrete pilot flow, tracing real endpoints and real tables, surfaces
risks a generic pass misses — most importantly, that enabling `AUTH_ENABLED`
(item 2 of this program) introduces a genuinely new personal-data store that
did not meaningfully exist as a live concern while that flag had zero
runtime coverage.

## The four data flows that actually exist

### Flow 1 — Public interest intake (`POST /api/interest`, `GET /api/interest`)

**Who:** anyone who fills out the public interest form — in a real pilot,
plausibly the first municipal contact (a procurement officer, sustainability
lead, or depot manager) expressing interest before any pilot flow exists.
**Controller:** Mycel UG (haftungsbeschränkt), dev@mycel-ai.de.
**Data:** name (required, 2 to 80 characters); optional organization, role,
country, city, website, email and message; two optional choices, `consentPublic`
(list the entry publicly) and `shareEmail` (also show the email), both off by
default (`src/routes/interest.ts`, `interestBodySchema`).
**Storage:** the `interests` table and the nightly database dumps (14-day
rotation). With `WORKER_ENABLED` a queue job holds the entry's id and timestamp,
nothing else. The API and site container logs (rotated at 5 files of 10 MB per
container) can contain IP addresses. **Exposure control:** an entry is private unless the submitter
ticks the public-listing box (`consentPublic`); `GET /api/interest`, its search
and the SSE stream cover listed entries only. The email of a listed entry is
returned only if the submitter also chose that (`share_email`), at the SQL
level: `CASE WHEN share_email THEN email ELSE NULL END AS email`.
**Legal basis:** consent (the submitter chose to submit contact data, and
separately whether to publish it).
**Retention:** entries are deleted automatically after 24 months. Earlier
deletion on request is an operator action with a documented command
(`bun run interest:delete -- <id>`, backend README); copies in dumps expire
within a further 16 days.
**Notice to data subjects:** <https://loop.urbnia.com/privacy/>.
**Real risk:** the free-text message can contain personal data the form does
not ask for. The form warns against sensitive information.

### Flow 2 — Municipal reuse-depot pilot flow (`ProductDNA`→`Offer`→`Match`→`Transfer`)

**Who:** no individual data subject — this flow describes reused
municipal assets (e.g. office furniture), not people.
**Data:** product category, name/description, condition, quantity, city
labels, timestamps, route/mode (`scripts/simulate-lab.ts`, municipal-reuse
block). **Confirmed no personal data**: direct read of every field
populated in this flow contains no name, email, or individual-identifying
value. **Legal basis:** not applicable (no personal data). **Retention:**
governed by the separate evidence-log retention discussed in
[Retention and Evidence Guidance](../retention-and-evidence-guidance.md), not a
DPIA concern in itself.
**Real risk:** low, for the flow as currently scoped. If a future extension
added a named human contact per depot (e.g. "submitted by") to `ProductDNA`
or `Offer`, that would move fields from this flow into Flow 1's risk
category — flag before adding any such field.

### Flow 3 — Operator authentication (`AUTH_ENABLED`, better-auth) — new in this reassessment

**Who:** whoever operates the pilot node on the municipality's behalf — a
depot staff member, IT contact, or the project maintainer acting on the
municipality's behalf during a pilot's early phase.
**Data (verified against the live schema, migration
`017_better_auth_schema.sql`):** `user` table — name, email (unique),
email-verified flag; `session` table — session token, **IP address, user
agent**, 7-day expiry (`Max-Age=604800` on the session cookie, confirmed by
live test); `account` table — a hashed credential (verified live: a stored
value 161 characters long, not equal to the plaintext password used to
create it — consistent with better-auth's scrypt-based hashing, not
independently audited beyond confirming it is not plaintext).
**Why this is new:** before item 2 of this program, `AUTH_ENABLED` had no
database schema applied at all and zero runtime coverage — there was no live
data path to assess. It is now real and tested
(`tests/auth.enabled.test.ts`).
**Legal basis:** legitimate interest / contractual necessity for operating
the pilot node (an operator account is not optional if `AUTH_ENABLED` is the
chosen protection mode for a pilot).
**Retention:** **no automated deletion path exists.** Session *cookies*
expire after 7 days, but the underlying `user`/`session`/`account` rows are
not automatically deleted — only a session ending, not account deletion.
Whether better-auth's default email+password plugin exposes a self-service
delete-user or password-reset endpoint at its default routes was **not
exhaustively verified in this pass** — treat manual, operator-performed
deletion as the current path until verified otherwise.
**IP address is personal data.** A `session.ipAddress` field capturing a
real operator's IP address on every sign-in is a data category the prior
DPIA never considered, because the flow was not functional. Any pilot that
enables `AUTH_ENABLED` must disclose this to the account holder.
**Real risk:** medium — this is now the single richest personal-data store
in the system (name + email + IP + user agent + session history for a named
individual), and it has no retention/deletion story yet. **Recommendation:**
before any real operator account is created for a pilot, define and
implement an actual deletion path (even a manual, documented one is
sufficient for a lab pilot) rather than leaving "delete on request"
unactionable for this flow specifically.

### Flow 4 — Append-only evidence log (derived from Flows 2 and 3's write paths)

**Who:** no new data subject beyond what the originating flow already
carries — evidence entries for Flow 2 writes carry no personal data, by
construction (Flow 2 carries none to log).
**Data:** event type, subject id/type, timestamp, retention/export
metadata — see [Retention and Evidence Guidance](../retention-and-evidence-guidance.md)
for the full model. **Retention:** `retain_until` defaults to 2 years from
`recorded_at` (`src/db/evidence.ts`), a lab default, not a compliance-derived
figure.
**Real risk:** low for the locked pilot flow specifically, since Flow 2 has
no personal data to log.

## Security measures (verified, not asserted)

- TLS for transport (Traefik-terminated per `REPO_MANIFEST.md`; not
  re-verified at the certificate level in this pass).
- Request size limits and per-route rate limiting — confirmed present on
  `POST /api/interest` (`config: { rateLimit: writeRateLimit }`); not
  re-enumerated for every route in this pass.
- `AUTH_ENABLED` sessions: `HttpOnly`, `SameSite=Lax` cookies, confirmed live
  (`tests/auth.enabled.test.ts` / manual probe during this review).
- With `API_KEY_ENABLED=true` a shared key guards the write surface used by
  Flow 2 (the public node's setting is shown by `GET /api/auth/status`) — tested per item 2 of this program (`tests/apiKey.routes.test.ts`).
- Audit logging: the append-only evidence log (Flow 4) covers Flow 2/3's
  write paths that already call `insertLoopEvidence`; it is not a general
  request log.

## Risks and mitigations (reassessed)

| Risk | Flow | Mitigation | Status |
| --- | --- | --- | --- |
| Contact's name/organization published without an explicit choice | 1 | Entries are private unless the submitter ticks the public-listing box; email has its own opt-in | Mitigated, tested |
| Operator PII (name, email, IP, session history) has no deletion path | 3 | None automated today | **Gap** — recommend before any real pilot operator account is created |
| Over-collection in the pilot flow itself | 2 | Schema carries no personal-data fields by design | Mitigated, verified |
| Evidence log accumulating PII indirectly | 4 | Flow 2 (the only flow it logs for the locked pilot) carries no PII | Mitigated, verified for current scope; revisit if evidence coverage extends to Flow 1 or 3 |

## Review cadence

Reassess before: any real municipality's data enters Flow 1 or 3 for the
first time, any change to the locked pilot use case
(`PILOT-USE-CASE.md`), or 90 days from this review (2026-08-14), whichever
comes first — matching the default claim expiry in
[CLAIMS-AND-MATURITY.md](../governance/CLAIMS-AND-MATURITY.md).
