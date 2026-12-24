# RFC Process (v0.1)

> **Superseded (states and timing only):** [GOVERNANCE.md](GOVERNANCE.md#2-rfc-and-decision-process)
> §2 is now the authoritative RFC process — states `Draft, Review, Accepted,
> Rejected, Superseded, Withdrawn` and a 5-calendar-day review window (48h for
> urgent security/privacy). This document's states/timing (`Draft, Discussion,
> Accepted/Rejected, Implemented, Superseded`; 10-business-day discussion) are
> historical — kept for context and because
> [rfcs/0001-rfc-process.md](../../rfcs/0001-rfc-process.md) references them
> as the decision record for adopting this process. The submission mechanics
> below (copy the template, open a PR) still apply.

This RFC process is a lightweight governance workflow for the LOOP protocol
while the project remains in **lab-only, low-TRL** stage. It is intended to
create clear, reviewable decisions without implying production readiness.

## Goals
- Make protocol changes transparent and traceable.
- Capture rationale, alternatives, and security/privacy impacts.
- Keep the process lightweight for early-stage iteration.

## Scope
Applies to:
- Protocol schema changes
- API surface changes
- Node interoperability rules
- Governance and security requirements

## RFC states
1. **Draft** – Authoring and internal review.
2. **Discussion** – Open for comments (target: 10 business days).
3. **Accepted / Rejected** – Decision documented with rationale.
4. **Implemented** – Linked to merged PRs and release notes.
5. **Superseded** – Replaced by a newer RFC.

## How to submit
1. Copy `rfcs/0000-template.md` → `rfcs/NNNN-title.md`.
2. Fill in all required sections.
3. Open a PR with the RFC for review.
4. Decisions follow [GOVERNANCE.md](GOVERNANCE.md) §2; while RFC-0005 is in effect, the
   [Solo-Operator Addendum](pilot-readiness/SOLO-OPERATOR-ADDENDUM.md) applies to releases and outward claims.

## Decision rules (lab stage)
- Favor reversible changes.
- Require explicit notes on security/privacy impact.
- Document any breaking changes and migration steps.

## Record keeping
Accepted RFCs are indexed in `rfcs/README.md` and referenced from the changelog.
