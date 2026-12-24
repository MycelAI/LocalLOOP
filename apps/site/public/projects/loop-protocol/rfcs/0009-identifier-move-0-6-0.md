# RFC 0009: The identifier move in protocol 0.6.0 (historical record)

## Summary
Protocol 0.6.0 moved every LOOP identifier to `https://loop.urbnia.com/projects/loop-protocol/` on 2026-10-14. The change was breaking and had no RFC. This document records it afterwards. It proposes no change.

## Status
Historical record. Written on 2026-12-24, after the fact. It was not reviewed before the release, and it is not marked Accepted.

## Motivation
`CONTRIBUTING.md` says that changing context URLs, the vocabulary namespace or schema `$id`s needs an RFC, and [RFC-0003](0003-schema-versioning-policy.md) says that older context URLs are never removed. The release did neither. The record should show that, so that nobody reads it as the normal way to change identifiers.

## Goals
- State what changed, why, and which rule was not followed.
- State what applies from now on.

## Non-Goals
- Approving the change after the fact.
- Changing RFC-0003.

## Proposal
None. What happened:

- The former `local-loop-io` repositories were merged into one repository, and the site and API moved to one host, `loop.urbnia.com`.
- All context URLs, the `@vocab` and term namespace, schema `$id`s and Core-DP `body_schema` IRIs changed to that host.
- The former context URLs were removed from the schemas' `@context` enums, and both published context files were edited in place.
- Specification version (0.2.0), schema versions and context file names stayed the same.

RFC-0003 lists this as one of three releases that did not keep its guarantees. The guarantees apply from protocol package 0.6.0 onward: published contexts are not edited, and older context URLs stay valid. A future identifier move needs an RFC that is open for review before the release.

## Backwards Compatibility
Payloads with a former context URL do not validate against the schemas from 0.6.0 onward. The migration steps are in the [changelog](../CHANGELOG.md) under 0.6.0. The former URLs answer with a permanent redirect. Lab records registered before the move keep their old identifiers, because append-only evidence hashes cover them.

## Security Considerations
None beyond the release itself. The redirects depend on the former host names staying under the project's control.

## Privacy Considerations
None. No personal data is involved.

## Alternatives Considered
Accepting both hosts in the enums would have kept old payloads valid. The project had no known outside users at the time and chose a clean break.

## Open Questions
None.

## Timeline
- 2026-10-14: released as protocol 0.6.0.
- 2026-12-24: this record.
