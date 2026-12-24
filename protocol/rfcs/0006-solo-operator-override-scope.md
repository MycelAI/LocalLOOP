# RFC-0006: Clarify the Scope of the Solo-Operator Override

- **Status**: Self-enacted under documented necessity, **not** `Accepted`, as for
[RFC-0005](0005-solo-operator-governance-override.md). Enacted on 2026-12-24, the
day it was opened, on the steward's instruction.
**Review period not observed.** GOVERNANCE.md §2 asks for at least 5 calendar
days, and rule 6 below repeats it. The steward, who is the project's only
developer, ended the period on the first day. No comment from anyone else had
been received. The public review period that "Security & Privacy" names as a
safeguard was therefore missing for RFC-0006, RFC-0007 and RFC-0008. The rule
itself is unchanged and applies to later RFCs.
**Owner:** `alpha912` (project steward, sole active maintainer).
**Date:** 2026-12-24.

## Summary

RFC-0005 lets a sole maintainer approve releases and outward claims with a
written self-review and a public disclosure. It says that it replaces three
quorum rules "and nothing else". Two other sections of the charter still block
the same decisions, so the override defeats itself. This RFC names the remaining
rules, limits each exception, and states that an automated agent can never take
a maintainer's role.

## Motivation

- GOVERNANCE.md §1 keeps releases and high-risk claims blocked "until that second
  person is appointed and independently approves".
- GOVERNANCE.md §3 lets no approval, release or high-risk claim proceed without
  two eligible non-recused people, and asks a maintainer to step back from
  decisions on their own work.
- The Solo-Operator Addendum says that both sections stay in full force.
- GOVERNANCE.md §2 requires the same quorum for RFCs, so a solo-maintained
  project cannot change its protocol or these rules at all.
- CLAIMS-AND-MATURITY.md and RELEASE-CHECKLIST.md do not mention the override.

Releases have been published since RFC-0005. The rules should describe what
happens, and readers should see which safeguard is missing.

## Proposal

While the project has fewer than two active, eligible, non-recused maintainers,
the addendum replaces six rules instead of three. The new ones are:

4. GOVERNANCE.md §1: the sentence that keeps releases and high-risk claims
   blocked until a second person approves. The appointment process is unchanged.
5. GOVERNANCE.md §3: the rule that nothing may proceed without two eligible
   people, and recusal because of authorship. This applies only to releases and
   outward claims by the sole maintainer. Recusal for a personal, financial,
   employer or vendor conflict still applies and blocks the decision.
6. GOVERNANCE.md §2: the quorum for RFC, compatibility and governance decisions.
   The steward may enact an RFC after its full review period of at least 5
   calendar days if no objection is open. Its status is "Self-enacted under
   documented necessity, not Accepted".

GOVERNANCE.md §1 also gains one sentence: "An automated agent is not a natural
person and cannot act as maintainer, reviewer, approver, claim owner or quorum
member."

## Backwards Compatibility

No protocol change. Published claims and releases keep their text. RFC-0005 is
not rewritten; its status says that this RFC amends it.

## Security & Privacy

The override widens what one person can decide. What limits it: the evidence
rules are unchanged, the self-review and disclosure stay mandatory, RFCs need a
public review period, other conflicts of interest still block a decision, and
everything ends when a second maintainer is appointed.

## Alternatives Considered

1. **Leave the text as it is.** Then every release breaks the charter.
2. **Withdraw RFC-0005 and stop releasing.** Security fixes could not be
   published.
3. **Drop the quorum altogether.** Two-person review is the better rule and
   returns as soon as a second maintainer exists.

## Open Questions

None. Comments are welcome in the pull request.
