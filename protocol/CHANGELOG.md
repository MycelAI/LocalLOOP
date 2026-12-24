# Changelog

All notable changes to the LOOP specification will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- `docs/governance/scenario-claims.md` notes that the home page shows the scenario charts too.

## [0.7.1] - 2026-12-24

### Fixed
- The header of the specification names December 2026 as the date of the last update.

## [0.7.0] - 2026-12-24

### Added
- `docs/governance/scenario-claims.md`: evidence and review record for the figures on the scenarios page.
- Schema 0.3.0 (RFC-0007), all optional: `waste_status`, `waste_status_reference` and `traceability.official_refs` on MaterialDNA and ProductDNA, `Transfer.shipment` and `ProductDNA.battery`.
- Six mineral material categories, also as LoopSignal keys. A 0.2.0 receiver rejects them.
- Optional `distance_cost` rule in LoopSignalConfig (RFC-0008): flat, or per tonne and kilometre, in LC or EUR. The flat 0.02 LC per km stays the default.
- JSON-LD context `loop-v0.3.0.jsonld`: new terms, typed dates and typed references.
- Examples 21 to 24, and test cases for the battery and waste-shipment profiles.

### Changed
- The specification describes version 0.3.0. Payloads that declare 0.2.0 stay valid unchanged.
- Payloads that declare 0.3.0 or later are checked more strictly: product ids follow the `PRD-` pattern, and LoopSignal votes and proposals name a known category.
- The schemas served under `v0.1.1/`, `v0.2.0/` and `v1/` are now frozen copies.
- The backup runbook says which image restores a backup made before PostGIS 3.7.
- RFC-0006 clarifies the solo-operator override: it now names all six charter
  rules it replaces, each with its limits, and states that an automated agent
  cannot act as maintainer, reviewer or approver. It was enacted on the day it
  was opened, without the five-day review period.

## [0.6.3] - 2026-12-24

### Fixed
- §3.6.1: an Offer past its `available_until` cannot be matched. Until now it stopped counting against the available quantity but could still be matched.

### Changed
- FAQ, implementation guide and backup runbook no longer mention an object store.

## [0.6.2] - 2026-12-24

### Added
- RFC-0009 records the 0.6.0 identifier move, which had no RFC and did not keep the guarantees of RFC-0003.
- A check that rejects wording such as "ESPR aligned" or "DIWASS ready", and a weekly check for expired claims and overdue reviews.

### Changed
- The backup and restore runbook is rewritten: its commands used unset variables
  and an unauthenticated Valkey client, restarted a service that does not exist,
  and would have broken the installed backup unit.
- The incident-response playbook names the service, a contact and the steps for a
  personal data breach (GDPR Articles 33 and 34).
- FAQ and RFC guide say who decides on RFCs: substantial changes are open to comment, and the project currently has one maintainer. SECURITY.md names GitHub private vulnerability reporting next to the email address.

## [0.6.1] - 2026-12-24

### Fixed
- `openapi.json`: `POST /api/v1/federate/announce` and `/federate/offer`
  declare the three headers SPECIFICATION.md §9.2 makes mandatory
  (`X-Node-ID`, `X-Node-Signature`, `X-Timestamp`) as required header
  parameters (shared under `components.parameters`), and list their `400`
  (invalid body, missing or malformed `X-Timestamp`) and `401` (missing node
  headers or credentials, stale timestamp) responses. They declared neither,
  so a client generated from the contract always received an undocumented
  `401`.
- SPECIFICATION.md §8.2: the federate request examples show all three §9.2
  headers; they carried only `X-Node-Signature`. The Core-DP normative
  manifest is re-pinned for the shifted line numbers (no clause changed).
- `openapi.json`: `POST /api/v1/transaction` documents that a `Settlement` or
  `TransactionStatus` updates the existing transaction named by
  `transaction_id` (SPECIFICATION.md §3.6), and lists the `400`, `404`
  (unknown transaction) and `409` (duplicate id, or leaving a terminal state)
  responses it can return; only `201` was listed.
- The profile conformance runners exit with an error when a vector is skipped,
  when it names an unknown requirement id, or when no vector uses a requirement
  or a registered semantic check. They exited 0, so a mistyped name silently
  switched a rule's tests off. (The Core-DP runner fails on skips only; its
  lab-only requirement has no vectors by design.)
- The pilot-readiness claim and its scope lock are marked as expired on
  2026-12-04 and withdrawn; the data-protection assessment and the threat model
  carry a notice that their review has been overdue since 2026-11-12.
- DIWASS: use for green-listed waste (Annex VII) stays voluntary until
  1 September 2027, as the Commission announced on 25 November 2026; the docs
  said 31 December 2026. Retention is Art. 20 and electronic exchange Art. 27 of
  Regulation (EU) 2024/1157 (they said Art. 33 and Art. 26).
- Battery waste codes follow Commission Delegated Decision (EU) 2025/934, in
  use since 9 December 2026: example 17 and the battery vectors use 16 06 07
  (lithium-based) instead of the deleted 16 06 05.
- RFC-0004 no longer says that nodes have asked for smart-contract settlement.
- Classification codes: PET waste is CN 3915 90 20 in examples 01 and 12 and
  the Core-DP vectors (example 01 declared polyethylene waste), and the
  category mapping names current battery, electronics and NACE Rev. 2.1 codes.
- Examples 12 and 13 no longer state conformity with ESPR thresholds that do
  not exist.
- The validation example in SECURITY.md accepts valid MaterialDNA ids; its
  pattern lacked the `MAT-` prefix.
- The threat model lists which write routes always need the API key, the
  unverified node signature and the per-client SSE limit.
- LoopCost and settlement add up (SPECIFICATION.md §7): the seller receives the
  base price and the buyer pays the export penalty on top (§7.4 deducted it from
  the seller as well), the reference code charges no distance inside one node,
  and §3.3 selects the lowest LoopCost. Examples 04 and 05 carry the matching
  numbers; example 05's signals are valid on the day of its transaction.
- Matching a reserved Offer is a `409` in §3.6.1 too; the clause said `400`,
  against §8.1, `openapi.json` and the reference backend.
- §3.6 lists the missing transitions (a released Offer reopens, a proposed Match
  can expire, any open Transaction can be cancelled or disputed), and
  `MaterialTransaction.status` accepts `in_transit` and `delivered`.
- `openapi.json` lists the `400`, `401`, `404` and `409` responses the endpoints
  give, the Core-DP error body where it can occur, the `Idempotency-Key` header,
  the `page` parameter of the material search, and no authentication for public
  reads. The §8.2 examples show the `Authorization` header.
- Specification examples: product ids with a six-character unique part, the
  0.2.0 schema version in §4.2 and §4.3, a valid product category, and a
  pseudonymous LoopCoin user id.
- Core-DP: the README and requirements describe the current release and backend.
  Search cursors may be up to 1024 characters (long record ids produced cursors
  the contract rejected) and are bound to the entity type and filters.
- The packaging and waste-shipment guides describe what examples 18 and 19
  contain, the battery vectors include an invalid `backup_copy_url`, and
  `federation-handshake.md` lists every required field.
- RFC statuses use the values of `GOVERNANCE.md`.
- SPECIFICATION.md §3.6.1 and §8.1: the offer bound covers products as well as
  materials, compares quantities after unit conversion, and defines available
  quantity as the subject's quantity less its reserved offers and unexpired
  open offers. Two clauses of the Core-DP normative manifest are re-pinned.

### Changed
- The protocol is developed in the public monorepo
  https://github.com/MycelAI/LocalLOOP: `CONTRIBUTING.md` invites issues and
  pull requests there (it no longer says contributions are by invitation),
  the schema and example citations name the repository, and `package.json`
  records `repository`, `homepage` and `bugs`.
- The data-protection assessment, threat model and restore runbook describe
  private-by-default interest entries, the 24-month deletion, deletion on
  request, and when the API key guards the write surface.
- `docs/regulatory-alignment-roadmap.md` is rewritten from a check of the
  official sources on 23 December 2026. It groups each EU and German act by
  legal status (applies, adopted, passed but not promulgated, proposal, policy)
  and states for each what LOOP does and does not do.
- Schema descriptions, SPECIFICATION.md and the guides no longer call LOOP
  fields "aligned" with ESPR, UNTP, PPWR, NKWS or GDPR; they are informed by
  those texts, and no conformity is claimed. Descriptions only, no validation
  change. The Core-DP normative manifest is re-pinned for the two reworded
  clauses.
- The FAQ, glossary and implementation guide describe what federation shares,
  and say that LoopCoin and signal voting are not implemented.
- The secure-coding guide asks implementers to preserve unknown fields, as
  SPECIFICATION.md does; it asked them to reject them.
- `GET /api/v1/transaction/{id}` is part of §8.1 and `openapi.json`;
  `settlement_url` already pointed to it.
- The specification says what v0.2.0 leaves open: no status updates for existing
  Offers, Matches and Transfers, no pricing or settlement of products, a flat
  distance charge, direct peers only for announcements, the untyped dates and
  missing base IRI in the JSON-LD context, and LoopCoin as a draft accounting
  unit.
- A LoopSignal is defined as how strongly a community wants a material to
  circulate locally; "attract" contradicted the cost formula.
- RFC-0003 lists the releases that did not keep its compatibility guarantees;
  they apply from 0.6.0 onward.

### Security
- Development dependency `fast-uri` is held at ≥ 4.2.3 (open advisories).

### Added
- `npm test` validates the complete JSON examples in SPECIFICATION.md, the
  LoopCost and settlement sums, and the signal categories.
- Example 20, an `InterNodeSettlement`.

## [0.6.0] - 2026-10-14

### Changed
- **BREAKING: all identifiers moved to `loop.urbnia.com`.** JSON-LD context
  URLs, the `@vocab` and `loop:` terms namespace
  (`https://loop.urbnia.com/projects/loop-protocol/terms/`), every schema `$id`
  and cross-schema `$ref`, the allowed `@context` values in the schemas, the
  Core-DP envelope `body_schema` IRIs, `openapi.json`, the specification and
  all examples and conformance vectors now use
  `https://loop.urbnia.com/projects/loop-protocol/`. Expanded term IRIs change
  accordingly. Specification version (0.2.0), schema versions and context file
  names are unchanged.
- Core-DP conformance vectors are re-signed with new TEST-ONLY Ed25519 keys
  (`profiles/core-dp/conformance/trust/accepted-peer-keys.json` carries the new
  public keys); `profiles/core-dp/conformance/resign-vectors.js` and
  `trust/lab-test-private-keys.json` regenerate the signatures after future
  envelope changes. Every vector still passes or fails for its declared reason.
- `scripts/check-domains.sh` rejects the former hostnames
  `localloop.urbnia.com` and `loop-api.urbnia.com` outside the domain policy
  and changelog history.
- The schema validator and conformance harnesses use Node's built-in
  `fs.globSync` instead of `fast-glob` (identical file sets); `fast-glob` and
  the `picomatch` override are removed from `devDependencies`.
- Documentation: README, schema and example READMEs, the backup runbook and
  the specification's closing note point at `loop.urbnia.com`, the monorepo
  paths and the RFC process instead of the archived repository and the former
  hostnames (no normative change); licensing section added to the README;
  licensing metadata (SPDX headers, REUSE) and community files updated.

### Security
- `npm audit` is clean: override `fast-uri` ^4.1.5 (GHSA-hrr3-gc8f-f4qj,
  GHSA-jvvf-x445-j334, the Dependabot alert carried over from the archived
  `local-loop-io/loop-protocol`), and dropping `fast-glob` removes the
  `braces`/`micromatch` chain (GHSA-vfj7-8cjw-p6xm, no upstream fix). Dev
  tooling only; no schema, context or specification change.

### Migration
- Replace `https://localloop.urbnia.com/projects/loop-protocol/` with
  `https://loop.urbnia.com/projects/loop-protocol/` in every `@context`, `$ref`
  and stored identifier. Payloads that still use the old context URLs no
  longer validate against these schemas.
- JSON-LD consumers: terms now expand under
  `https://loop.urbnia.com/projects/loop-protocol/terms/`. Data expanded with
  the old context keeps the old term IRIs; map them one-to-one if you need to
  compare old and new graphs.
- The old URLs still resolve through a 308 redirect, so previously published
  documents remain dereferenceable.

## [0.5.2] - 2026-09-05

### Added
- Core-DP `evidence-entry.schema.json`: `transaction` is an allowed
  `subject.type`, so `POST /api/v1/transaction` writes reach the append-only
  evidence log like every other lifecycle write (it was the only create path
  without an evidence entry; the schema had no subject type for it).

### Changed
- `docs/governance/pilot-readiness/PILOT-READINESS-CLAIM.md` re-reviewed
  2026-09-05 with the addendum's self-review checklist recorded inline; expiry
  moves to the 90-day default (2026-12-04) now that all cited evidence is
  merged, tagged and live.

## [0.5.1] - 2026-09-04

### Added
- `SPECIFICATION.md` §8.1 and `openapi.json` now define `POST /api/v1/offer`,
  `POST /api/v1/match`, and `POST /api/v1/transfer` — the remaining steps of the
  §3.5 minimal interop flow, which the spec made normative in 0.2.0 but never
  listed as endpoints. Request bodies are the existing v0.2.0 schemas; the
  response is a `CreateAccepted` (`id`, `created_at`) object; errors use the
  §8.3 envelope. This matches what `localloop-backend` has served since 0.4.0.
- `contexts/loop-v0.2.0.jsonld`: explicit term mappings for `visible_to`,
  `terms`, and `contact` (previously reached only through the `@vocab` fallback).
- `openapi.json` `ErrorResponse` now encodes §8.3: `error` is required, `code`
  is the six-value enum, `message` is required.

### Changed
- `offer`, `match`, `transfer`, and `material-status` schemas state
  `additionalProperties: true` explicitly (the previous implicit default), so
  every top-level schema now declares its extensibility policy.
- Examples `02`, `03`, `04` set `schema_version: "0.2.0"` as §3.5 recommends.
- RFC status is recorded as a `- **Status**: …` bullet under the title in all
  five RFCs (RFC-0001 previously had none); the duplicate `rfcs/template.md`
  was removed in favour of `rfcs/0000-template.md`.
- `.github/workflows/validate-schemas.yml` runs `npm audit --audit-level=high`
  so low-severity dev-only advisories do not fail schema validation.

### Fixed
- `SPECIFICATION.md` §8.1 ProductDNA example used an `id` without the `PRD-`
  prefix, `product_category: office-furniture` (enum value is
  `furniture-office`), and `condition: used-good` (not in the enum) — a
  conforming node rejected the spec's own example. §9.1 listed the capability
  `interop-v0.1.1`, which `node-info.schema.json` does not allow. §8.3's
  example used `MATERIAL_NOT_FOUND`, a code §8.3 itself does not define.
- §4.4 described the material category list as "extensible by communities"
  while the schema enumerates it as a closed set; the text now matches the
  schema and points at RFC-0003 for additions.
- Broken relative links in `rfcs/0005-solo-operator-governance-override.md`,
  `docs/compliance/dpia-lite.md`, and `docs/implementation-guide.md`.
- `SECURITY.md` shipped a template placeholder row ("Example: No rate limiting
  on search endpoint") as if it were a real historical issue.
- `examples/README.md` labelled `06`-`08` and `10` as v0.1.1 although the files
  declare v0.2.0; `05-complete-flow.json` is described accurately.
- CHANGELOG: releases 0.4.0 and 0.5.0 were tagged without their own sections
  (all entries sat under `[Unreleased]` with duplicated headings); sections,
  compare links, and the version-history table are now correct.
- §12.1 "Complete Flow Example" MaterialDNA payload lacked the required
  `schema_version`, `origin_city`, and `current_city` fields.
- `PROJECT_STRUCTURE.md` regenerated from the tracked file list.
- `profiles/core-dp/requirements/spec-v0.2.0-normative-manifest.json`
  re-pinned to the updated `SPECIFICATION.md` (line numbers moved; the five new
  Offer/Match/Transfer clauses are classified `OUT` of Core-DP).
- `package-lock.json` root version matched 0.4.0 while `package.json` was 0.5.0.

## [0.5.0] - 2026-08-15

### Added
- Solo-operator governance override: `rfcs/0005-solo-operator-governance-override.md`
  and `docs/governance/pilot-readiness/SOLO-OPERATOR-ADDENDUM.md`. GOVERNANCE.md's
  two-person quorum was written for a 3-5 person project and, as literally written,
  has no path for a genuinely solo maintainer — its own bootstrap exception keeps
  releases and high-risk claims blocked until a second person independently
  approves. The addendum narrowly supersedes the quorum/independent-reviewer
  requirements in GOVERNANCE.md §2/§4 and CLAIMS-AND-MATURITY.md §3 — and nothing
  else — with a mandatory self-review checklist, a recorded rationale, and a
  mandatory public disclosure on every claim made under it. Sunsets automatically
  once a second maintainer is appointed. A pointer was added to GOVERNANCE.md §4
  itself so the override is discoverable from the document it narrows.
- `docs/governance/pilot-readiness/PILOT-USE-CASE.md`: locks the single pilot
  scope for city-outreach conversations to the existing municipal reuse-depot
  flow (`ProductDNA`→`Offer`→`Match`→`Transfer`), chosen over reusable-packaging/
  DIWASS/battery-passport candidates for lowest regulatory-drift risk. Explicitly
  excludes LoopCoin/LoopSignal/LoopCost and cross-node federation.
- `docs/governance/pilot-readiness/PILOT-READINESS-CLAIM.md`: the outward
  pilot-readiness claim, evidence-backed status per item (not a blanket
  "ready"), reviewed under the solo-operator addendum, with an explicit
  non-claims section and a 30-day expiry.
- `docs/governance/pilot-readiness/PILOT-TERMS.md`: draft pilot terms —
  liability, data handling, lab-pilot framing, exit criteria — explicitly
  marked not legal advice and not ready for signature.

### Changed
- `docs/compliance/dpia-lite.md` and `docs/compliance/threat-model.md`
  rewritten from generic lab-baseline boilerplate to a reassessment against
  the locked pilot flow's actual data paths. Corrected a stale claim
  (dpia-lite.md previously described email "redaction"; the real mechanism
  is conditional inclusion via a `share_email` opt-in flag). Surfaced that
  enabling `AUTH_ENABLED` introduces a new PII store (name/email/IP/session
  history) with no deletion path yet, and that no route ties a write to a
  specific authenticated person — both carried forward as explicit
  non-claims in `PILOT-READINESS-CLAIM.md`.

### Fixed
- `docs/backup-restore-runbook.md` referenced the retired `minio`
  service/`data/minio` path (renamed to `seaweedfs` at some prior point in
  `localloop-backend`'s `docker-compose.yml`); following it literally would
  have failed at the object-storage backup step. Caught by an actual
  backup/restore drill, not a documentation read — see
  `localloop-agent` `evidence/pilot-readiness-2026-08-14/backup-restore-drill.md`.

## [0.4.0] - 2026-08-14

### Added
- Horizon 2 of the regulatory alignment roadmap (profile-based extension guidance, access
  scopes, retention/evidence guidance, category-classification mapping). All additions are
  optional fields inside existing `additionalProperties: true` blocks — no `schema_version`
  bump, no new required fields, no `@context` change; v0.1.1 and v0.2.0 payloads remain
  valid unchanged.
- `passport.visible_to` (`public` / `operator` / `regulator`) on `material-dna`,
  `product-dna`, and `transfer` schemas — a cumulative audience-tier hint that refines
  `access_scope` without replacing it. See `docs/access-scope-model.md`.
- `docs/access-scope-model.md`, `docs/retention-and-evidence-guidance.md`, and
  `docs/category-classification-mapping.md`.
- `profiles/battery/`, `profiles/packaging/`, `profiles/waste-shipment/` — extension
  guidance (not conformance profiles) mapping existing v0.2.0 fields to the EU Battery
  Passport, PPWR, and Waste Shipment Regulation/DIWASS respectively.
- Examples 17-19: `17-battery-passport-material.json`, `18-packaging-transfer.json`,
  `19-waste-shipment-transfer.json`.
- `status-updated` event type on the Core-DP `evidence-entry.schema.json` (subject type
  `material`), so `MaterialStatusUpdate` changes reach the append-only evidence log
  instead of only the mutable SSE feed. `localloop-backend` migration
  `016_loop_evidence_status_updated.sql` widens the corresponding `CHECK` constraint.

### Changed
- Consolidated the 21 per-cycle `check-cycle-NNN.js` guards into a single
  data-driven `scripts/check-agent-markers.js`. Cycles 035-040 and 027 pinned a
  documentation anchor to a specific file and are preserved as a marker table;
  cycles 042-098 only re-asserted that `examples/` was non-empty, which
  `validate-schemas.js` already covers more strictly.
- Documented `npm run test` as the validation entrypoint instead of bare
  `npm test`, which dispatches to Bun's built-in test runner (0 test files,
  exit 1) wherever `npm` is aliased to `bun`. `check-schemas-readme.js` now
  enforces the unambiguous form.
- Merged the duplicated `## Validation` sections in `schemas/README.md`.

### Fixed
- `check-domains.sh` passed a vacuous scan whenever stdin was not a TTY. The
  ripgrep branch was invoked without a path argument, so any non-interactive
  caller (CI, `npm run check:domains` in a pipeline) made ripgrep read empty
  stdin instead of the working tree and always report a pass.

## [0.3.0] - 2026-07-18

### Added
- Core-DP `0.1.0-lab` applicability profile with normative v0.2.0 requirement manifest, profile requirement index, JSON Schemas, conformance vectors, EPCIS/CBV fixture metadata, and profile index documentation.
- Validation coverage for Core-DP schemas, requirement links, normative `SPECIFICATION.md` RFC 2119 clause mapping, conformance vectors, semantic vector checks, and EPCIS fixture guardrails.
- `npm run check:domains` script wrapper for the repository domain policy check.
- Portable Core-DP schema conditionals for envelope body binding, choreography authority/state matrices, cross-node search auth/consistency, replay-window checks, and OpenAPI multi-header node-signature auth.
- Executable Core-DP conformance harness (`profiles/core-dp/conformance/run-conformance.js`,
  `npm run conformance:core-dp`) validating all conformance vectors against schemas and
  their declared semantic checks, cross-referenced against requirement IDs.
- `core-dp-requirements.json` enriched with rationale, owner, testability statement,
  and evidence output per requirement.

### Changed
- OpenAPI now keeps the base v0.2.0 endpoints and adds the lab-only Core-DP Product search endpoint with direct refs to the profile search request/response definitions.

### Fixed
- `docs/governance/rfc-process.md` now points to `GOVERNANCE.md` §2 as the
  authoritative RFC process for states/timing, resolving a conflict between
  the two documents.
- Corrected a stale `localloop.github.io` domain reference in the
  `spec-implementation-divergence.md` audit doc.

## [0.2.3] - 2026-05-26

### Added
- City decision-maker content in documentation: "For city decision-makers" FAQ section (cost, GDPR, governance, EU mandates), "City Operations Terms" glossary section, "Executive Summary for City Decision-Makers" in implementation guide, City Action Timeline table in regulatory alignment roadmap

### Fixed
- `package-lock.json` re-synced to resolve `ajv@8.20.0` (was locked at `8.18.0`, causing `npm ci` failures in CI)

## [0.2.2] - 2026-05-26

### Fixed
- MaterialDNA `id` pattern in `material-dna.schema.json` updated to require the `MAT-` prefix (`^MAT-[A-Z]{2}-[A-Z]{3}-\d{4}-[A-Z]+-[A-Z0-9]{6,}$`), consistent with the spec and symmetric with ProductDNA's `PRD-` prefix
- Same `MAT-` prefix pattern applied to all schemas that reference MaterialDNA IDs: `offer`, `match`, `transfer`, `material-status`, `transaction`, `loopcoin`, `product-dna`
- All 15 example payloads updated: `schema_version` bumped to `"0.2.0"`, `@context` updated to `loop-v0.2.0.jsonld`, and all MaterialDNA `id`/reference fields prefixed with `MAT-`

### Changed
- `SPECIFICATION.md` §3.6 added: entity status-transition reference table for `Offer`, `Match`, `Transfer`, `MaterialStatusUpdate`, and `Transaction`

## [0.2.1] - 2026-05-26

### Added
- ProductDNA schema (DPP-aligned product-level entity with category, condition, manufacturer, lifecycle stage, and MaterialDNA references)
- §2.1 canonical key concept definitions in specification (LOOP, MaterialDNA, ProductDNA, LoopCoin, LoopSignal, LoopCost)
- Mermaid architecture diagram in specification with MAT- prefix notation for MaterialDNA identifiers
- Regulatory compatibility roadmap (ESPR, UNTP, Germany NKWS)
- Glossary expansion with canonical term definitions

### Changed
- Specification TOC expanded with sub-items for §3.5 and §4.5
- §13.1 reframed to surface ProductDNA alongside MaterialDNA in Abstract and Core Components
- Protocol contract documentation aligned to v0.2.0 interop requirements

### Maintenance
- Upgraded Contributor Covenant to v3.0
- Replaced personal contact with org identity (dev@mycel-ai.de)
- Updated ajv to 8.20.0

## [0.2.0] - 2026-03-08

### Added
- Comprehensive DPP extension fields in MaterialDNA passport block (GTIN, economic operator, carbon footprint, recycled content, repair score, substances of concern, hazardous flag, verified ratio)
- Classification extensions (PRODCOM, TARIC, NACE, SCIP, Waste Framework codes)
- Traceability extensions (EPCIS event references, chain of custody URL, W3C VC credential ID/issuer)
- Conformity claims top-level array (UNTP-aligned: claim ID, standards, regulations, topics, declared values, evidence)
- Transfer schema extensions (traceability, passport subset, waste shipment doc ref, environmental conditions)
- JSON-LD context v0.2.0 with all 16+ type mappings and 30+ DPP term mappings
- RFC-0003: Schema Versioning Policy
- DPP extension example (12-material-dna-dpp-extensions.json)
- Conformity claims example (13-conformity-claims.json)
- LICENSES/ directory with MIT.txt and CC-BY-SA-4.0.txt
- ESPR (EU) 2024/1781, UNTP DPP, and Germany NKWS references

### Changed
- Unified all 10 schemas under v0.2.0 (eliminated v0.1.1/v1 split)
- Widened schema_version pattern to accept `0.x.y` (both 0.1.1 and 0.2.0)
- Changed @context from const to enum (accepts both v0.1.1 and v0.2.0)
- Changed additionalProperties from false to true on v1-origin schemas
- Added optional schema_version to LoopCoin, LoopSignal, Transaction, NodeInfo schemas
- Clarified dual batch fields (metadata.batch_number vs traceability.batch_id)
- Updated specification header to v0.2.0 with DPP-Compatible Lab Baseline status
- License clarified as dual: MIT for code, CC BY-SA 4.0 for specification prose
- Renumbered examples: 09-material-status → 10, 10-handshake-response → 11
- Backend API paths aligned to /api/v1/ to match specification

### Fixed
- Green Claims Directive hallucination: corrected to withdrawn June 2025
- Stale BMUV URL: updated to bundesumweltministerium.de (ministry renamed to BMUKN)
- Removed stale future release dates (0.2.0 "Q3 2025", 0.3.0 "Q4 2025", 1.0.0 "Q1 2026")
- Removed invalid JSON comments in specification Section 12 examples
- Updated specification date from December 2025 to March 2026

## [0.1.1] - 2025-12-20

### Added
- Minimal interop flow definition (MaterialDNA → Offer → Match → Transfer) for lab demos
- JSON schemas for Offer, Match, and Transfer (v0.1.1)
- v0.1.1 examples for lab demo payloads
- MaterialDNA schema versioning field for interop validation

### Changed
- MaterialDNA example payloads updated for schema version 0.1.1
- Documentation updates to clarify lab-only scope and demo status

### Security
- Added STRIDE-lite and GDPR data-minimization notes in the security guide

## [0.1.0] - 2025-05-27

### Added
- Initial LOOP specification v0.1
- Core protocol definition with four main components:
  - MaterialDNA universal identification system
  - LoopCoin expiring local currency specification
  - LoopSignal democratic preference mechanism
  - LoopCost calculation methodology
- RESTful API endpoint specifications
- Federation protocol for node-to-node communication
- JSON-LD context definitions
- Security requirements and considerations
- Implementation guidance for node operators
- Comprehensive examples of material flows
- Standard material category taxonomy
- Node discovery and authentication mechanisms

### Changed
- N/A (initial release)

### Deprecated
- N/A (initial release)

### Removed
- N/A (initial release)

### Fixed
- N/A (initial release)

### Security
- Established TLS 1.3 as minimum requirement
- Defined authentication mechanisms for users and nodes
- Set rate limiting recommendations
- Created security audit trail requirements

## [0.0.9-draft] - 2025-05-15

### Added
- Draft specification for community review
- Basic MaterialDNA format proposal
- Initial LoopCoin concept
- Preliminary API endpoint design

### Notes
- Internal draft - not publicly released
- Used for initial stakeholder feedback

## [0.0.1-concept] - 2025-04-01

### Added
- Original concept document
- Problem statement
- High-level architecture vision

### Notes
- Conceptual phase - no implementation details
- Inspired by ActivityPub and Carlsson & Nevzorova (2025)

---

## Version History Summary

| Version | Date | Status | Key Changes |
|---------|------|---------|------------|
| 0.7.1 | 2026-12-24 | **Current** | Date in the header of the specification; no schema change |
| 0.7.0 | 2026-12-24 | Superseded | Schema 0.3.0: optional fields for waste status, shipments and used batteries, six mineral categories, an optional distance rule; RFC-0006 to RFC-0008 |
| 0.6.3 | 2026-12-24 | Superseded | Expired offers cannot be matched; no object store in the guides; no schema change |
| 0.6.2 | 2026-12-24 | Superseded | Runbooks, RFC-0009, wording and review-date checks; no schema change |
| 0.6.1 | 2026-12-24 | Superseded | Corrected cost sums, law references, waste codes and API contract; two more transaction status values |
| 0.6.0 | 2026-10-14 | Superseded | All identifiers moved to loop.urbnia.com (breaking for old context URLs) |
| 0.5.2 | 2026-09-05 | Superseded | `transaction` evidence subject type; pilot claim re-review |
| 0.5.1 | 2026-09-04 | Superseded | Offer/Match/Transfer endpoints in §8.1 and openapi.json; spec example and docs corrections |
| 0.5.0 | 2026-08-15 | Superseded | Solo-operator governance override, pilot-readiness docs, DPIA/threat-model reassessment |
| 0.4.0 | 2026-08-14 | Superseded | Horizon 2/3 regulatory extension guidance and profiles, consolidated agent-marker guard |
| 0.3.0 | 2026-07-18 | Superseded | Core-DP 0.1.0-lab applicability profile, conformance harness |
| 0.2.3 | 2026-05-26 | Superseded | City decision-maker docs, package-lock fix |
| 0.2.2 | 2026-05-26 | Superseded | MAT- prefix fix, example v0.2.0 updates, §3.6 status transitions |
| 0.2.1 | 2026-05-26 | Superseded | ProductDNA schema, spec expansion, glossary |
| 0.2.0 | 2026-03-08 | Superseded | DPP extensions, schema consolidation, context completion |
| 0.1.1 | 2025-12-20 | Superseded | Minimal interop lab demo baseline |
| 0.1.0 | 2025-05-27 | Superseded | Initial public release |
| 0.0.9-draft | 2025-05-15 | Superseded | Internal draft |
| 0.0.1-concept | 2025-04-01 | Archived | Concept document |

Git tags exist from `v0.1.1-demo` onward (`v0.2.1`+ for the 0.2.x line); versions before that predate tagging and are recorded here only.

## Upgrade Guide

### From concept to 0.1.0
This is the first implementable version. Key changes:
1. Formal API specifications added
2. Security requirements defined
3. Federation protocol established
4. MaterialDNA format finalized

## Future Direction

Future releases may include:
- Smart contract integration (see RFC-0004)
- IoT and sensor integration
- Profile-based extension guidance for product-specific DPP delegated acts
- Conformance test suites for additive patch releases
- Advanced routing and batch operations

---

## Maintenance

This changelog is maintained by the LOOP maintainer (see `docs/governance/GOVERNANCE.md` and RFC-0005).

**How to contribute:**
1. Fork the repository
2. Add your changes under `[Unreleased]`
3. Follow the Keep a Changelog format
4. Submit a pull request

**Changelog update checklist:**
- [ ] Version number follows semver
- [ ] Date is accurate
- [ ] Changes categorized correctly
- [ ] Security implications noted
- [ ] Upgrade guide updated if needed
- [ ] Links updated at bottom

---

[Unreleased]: https://github.com/MycelAI/LocalLOOP/compare/protocol/v0.7.1...HEAD
[0.7.1]: https://github.com/MycelAI/LocalLOOP/compare/protocol/v0.7.0...protocol/v0.7.1
[0.7.0]: https://github.com/MycelAI/LocalLOOP/compare/protocol/v0.6.3...protocol/v0.7.0
[0.6.3]: https://github.com/MycelAI/LocalLOOP/compare/protocol/v0.6.2...protocol/v0.6.3
[0.6.2]: https://github.com/MycelAI/LocalLOOP/compare/protocol/v0.6.1...protocol/v0.6.2
[0.6.1]: https://github.com/MycelAI/LocalLOOP/compare/protocol/v0.6.0...protocol/v0.6.1
[0.6.0]: https://github.com/MycelAI/LocalLOOP/compare/protocol/v0.5.2...protocol/v0.6.0
[0.5.2]: https://github.com/local-loop-io/loop-protocol/compare/v0.5.1...v0.5.2
[0.5.1]: https://github.com/local-loop-io/loop-protocol/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/local-loop-io/loop-protocol/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/local-loop-io/loop-protocol/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/local-loop-io/loop-protocol/compare/v0.2.3...v0.3.0
[0.2.3]: https://github.com/local-loop-io/loop-protocol/compare/v0.2.2...v0.2.3
[0.2.2]: https://github.com/local-loop-io/loop-protocol/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/local-loop-io/loop-protocol/compare/v0.1.1-demo...v0.2.1
[0.1.1]: https://github.com/local-loop-io/loop-protocol/releases/tag/v0.1.1-demo
