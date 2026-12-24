# RFC-0003: Schema Versioning Policy

- **Status**: Accepted
- **Created**: 2026-03-08
- **Author**: Mycel UG (haftungsbeschränkt)

## Summary

This RFC documents the schema versioning policy established by LOOP v0.2.0. It defines how schema versions, JSON-LD contexts, and backward compatibility are managed across releases.

## Motivation

The v0.1.1 release introduced a split between six schemas versioned at `v0.1.1` and four schemas versioned at `v1`. The v0.2.0 release unifies all ten schemas under a single version line. This RFC formalizes the rules that govern future version changes.

## Policy

### Version line

All LOOP schemas share a single semantic version. The current version is `0.3.0`.

### Minor versions are additive

A minor version bump (e.g., 0.2.0 → 0.3.0) adds optional fields and types. It MUST NOT remove or rename existing required fields. Payloads valid under an earlier minor version MUST remain valid under the new version.

### Patch versions are corrective

A patch version bump (e.g., 0.2.0 → 0.2.1) fixes errata, tightens descriptions, or corrects patterns. It MUST NOT add new required fields or change the semantic meaning of existing fields.

### `schema_version` field

All schemas in the minimal interop flow (MaterialDNA, ProductDNA, Offer, Match, Transfer, MaterialStatusUpdate, NodeHandshake) REQUIRE a `schema_version` field. The pattern `^0\.[1-9]\d*\.\d+$` accepts any `0.x.y` version.

Schemas outside the minimal interop flow (LoopCoin, LoopSignal, Transaction, NodeInfo) have `schema_version` as an OPTIONAL field.

### `@context` enum

All schemas accept the v0.1.1, v0.2.0 and v0.3.0 JSON-LD contexts via an `enum` constraint. Future versions will extend this enum. Older context URLs are never removed from the enum.

### Backward compatibility guarantee

- Payloads that declare `schema_version` 0.1.1, use the current v0.1.1 context URL and carry `MAT-` prefixed ids validate against v0.2.0 schemas.
- Payloads that declare `schema_version` 0.2.0 and are valid against the v0.2.0 schemas validate against v0.3.0 schemas unchanged. Stricter checks that 0.3.0 adds apply only to payloads that declare 0.3.0 or later.
- The files under `schemas/v0.1.1/`, `schemas/v0.2.0/` and `schemas/v1/` are frozen as published with protocol 0.6.1. Those under `v0.1.1/` and `v1/` were aliases of the 0.2.0 schemas with a rewritten `$id`; the original v0.1.1 schemas are at git tag `protocol/v0.1.1-demo`.

### `additionalProperties`

All schemas set `additionalProperties: true` at the top level and in extension blocks (passport, classification, traceability, metadata). This allows receivers to preserve unknown fields when relaying payloads.

Schemas that previously used `additionalProperties: false` (the four v1 schemas) have been changed to `true` in v0.2.0 to match the additive-extension philosophy.

### JSON-LD context versioning

Each minor version release publishes a new JSON-LD context file (e.g., `loop-v0.2.0.jsonld`). Previous context files are never modified or removed. The new context is a superset of the previous one.

`loop-v0.3.0.jsonld` (RFC-0007) also types what earlier contexts left as plain text:

- the date-time fields `settled_at`, `voting_opens`, `voting_closes`, `voting_period.start`, `voting_period.end`, `last_seen`, `last_contact` and `estimated_arrival` as `xsd:dateTime`, and `established` as `xsd:date`;
- the references `material_id`, `product_id`, `offer_id`, `match_id` and `material_ids` as `{ "@type": "@id" }`. A receiver resolves them against `https://<host>/api/v1/` of the node that sent them.

## Exceptions

Three earlier releases did not keep these guarantees. The guarantees apply from protocol package 0.6.0 onward.

- 0.2.2 made the `MAT-` prefix mandatory in MaterialDNA ids.
- 0.5.1 added the terms `visible_to`, `terms` and `contact` to `loop-v0.2.0.jsonld` in place. Expansion did not change, because they already resolved through `@vocab`.
- 0.6.0 (2026-10-14) moved every context, `$id` and term IRI to `loop.urbnia.com`, edited both context files and removed the former context URLs from the enums. [RFC-0009](0009-identifier-move-0-6-0.md) records it.

This section was added on 2026-12-24 as a solo-operator decision under RFC-0005.

## Implementation

Version 0.3.0 follows this policy: it adds optional fields and categories, extends the context enum and keeps the earlier files unchanged. This policy was implemented in v0.2.0 by:
1. Unifying all 10 schema `$id` values under the `v0.2.0/` path.
2. Widening `schema_version` patterns to accept `0.x.y`.
3. Changing `@context` from `const` to `enum`.
4. Adding `schema_version` as optional to the four former-v1 schemas.
5. Setting `additionalProperties: true` on all formerly-closed definitions.

Implementation is incomplete: `schemas/handshake.schema.json`
still sets `additionalProperties: false` on both `HandshakeRequest` and
`HandshakeResponse`, which item 5 above says should not be the case. The other
four policy items hold across the current schema set.

## References

- LOOP SPECIFICATION.md, Section 3.5
- LOOP CHANGELOG.md, v0.2.0 entry
