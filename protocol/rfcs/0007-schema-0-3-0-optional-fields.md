# RFC 0007: Schema 0.3.0, optional fields for waste shipments, batteries and minerals

## Summary
Schema 0.3.0 adds optional fields for facts that LOOP records cannot name today: waste status, the steps and dates of a waste shipment, facts for a decision about a used battery, references to official systems, and six categories for mineral construction materials. Nothing becomes mandatory. Payloads that are valid under 0.1.1 or 0.2.0 stay valid.

## Status
Self-enacted under documented necessity, not Accepted. Enacted on 2026-12-24, the day it was opened, after [RFC-0006](0006-solo-operator-override-scope.md) and on the steward's instruction.

The review period of at least 5 calendar days (GOVERNANCE.md §2) was not observed. The steward, who is the project's only developer, ended it on the first day. No comment from anyone else had been received. The open questions below are still open, and comments are welcome as an issue.

## Motivation
Five modelled scenarios on public statistics measured what a LOOP 0.2.0 record can hold (lab models, no city takes part):

| Measure | Now | With this RFC |
| --- | --- | --- |
| Entries of an Annex VII document (Regulation (EU) 2024/1157) with a defined place | 7 of 34 | 23 of 34; the other 11 are personal data or signatures and stay out |
| Legal date rules for such a document that a record can be checked against | 0 of 5 | 5 of 5 |
| Facts for a second-life decision about a battery with a named field | 9 of 19 | 19 of 19 |
| Input of German rubble plants in 2024 that fits a material category | 0.04 of 61.9 million t | 60.1 million t |

Free `metadata` can hold all of this today, but two nodes would name the same fact differently.

## Goals
- Name these facts once, as optional fields.
- Make the dates of a waste shipment checkable.
- Keep every earlier payload valid, as [RFC-0003](0003-schema-versioning-policy.md) requires.

## Non-Goals
- Replacing an official document or system. A LOOP record is not an Annex VII document, a battery passport or a delivery note, and LOOP has no connection to DIWASS, eANV or ZSVR.
- Deciding whether something is legal. LOOP can check completeness and dates only.
- Holding names of people, phone numbers, email addresses or signatures. SPECIFICATION.md §3.5 continues to bar them.

## Proposal

### New fields

| Where | Fields |
| --- | --- |
| `MaterialDNA.category` | `mineral-concrete`, `mineral-masonry`, `mineral-mixed`, `mineral-asphalt`, `mineral-soil`, `mineral-ballast` |
| `MaterialDNA`, `ProductDNA` | `waste_status` (`non-waste`, `waste`, `prepared-for-reuse`, `by-product`, `end-of-waste`), `waste_status_reference` |
| `Transfer.shipment` | `consignee_id`, `carrier_ids[]`, `producer_id`, `dispatch_site_id`, `dispatch_country`, `destination_country`, `transit_countries[]`, `container_id`, `actual_quantity`, `quantity_received`, `quantity_recovered` (each with value and unit), `recovery_code` (`R1` to `R13`), `basel_code`, `recovery_type` |
| `Transfer.shipment`, dates | `completed_on`, `receipt_confirmed_on`, `recovery_completed_on`, `certificate_on` |
| `ProductDNA.battery` | `category`, `status` (`original`, `re-used`, `repurposed`, `remanufactured`, `waste`), `chemistry`, `put_into_service_on`, `rated_capacity_kwh`, `remaining_capacity_kwh`, `state_of_health_percent`, `full_equivalent_cycles`, `harmful_events[]`, `predecessor_id` |
| `traceability.official_refs[]` | `system` (`eanv`, `diwass`, `zsvr`, `other`), `type`, `number` |

- Fields ending in `_id` identify organisations or sites, never people.
- Dates ending in `_on` are calendar days (`YYYY-MM-DD`), because the legal periods count days.
- Every new category is also a key in `LoopSignalConfig.signals`.
- An offer of a lot with `waste_status: waste` is not an offer to consumers. The specification will say so; the schema does not enforce it.

### Tighter rules for 0.3.0 payloads only
Two rules of the specification are looser in the schemas. They are enforced only when a payload declares `schema_version` 0.3.0 or later:

- ProductDNA ids follow `PRD-{COUNTRY}-{CITY}-{YEAR}-{CATEGORY}-{UNIQUE}` (§4.5.3).
- The category in a LoopVote or SignalProposal is one of the signal categories.

### Versions
- Schemas are published under `schemas/v0.3.0/`. The folders `v0.1.1/`, `v0.2.0/` and `v1/` stay exactly as last published.
- A new context `contexts/loop-v0.3.0.jsonld` holds all terms of 0.2.0 plus the new ones, and types the date fields that RFC-0003 lists. References to other records (`material_id`, `product_id`, `offer_id`, `match_id`, `material_ids`, `predecessor_id`) become links instead of plain text. They resolve against the base IRI that Appendix A already asks for, `https://<host>/api/v1/` of the publishing node. Published contexts are not edited.
- The older context URLs stay in every `@context` enum.

## Backwards Compatibility
Additive. Every published 0.1.1 and 0.2.0 example and conformance vector must validate unchanged before release. A 0.2.0 receiver ignores the new fields, because unknown fields are allowed and preserved. It rejects the new material categories, so a sender uses them only with peers that accept 0.3.0.

## Security Considerations
No new endpoint. The new text fields have length limits, and lists have a maximum number of entries. References to official systems are unverified statements of the sender.

## Privacy Considerations
The new fields hold no personal data by design. A sole trader's identifier can still point to a person, so nodes should use an organisation or site number where one exists. Shipment details can reveal business relations; `access_scope` and `visible_to` describe the intended audience but are not enforced.

## Alternatives Considered
- **Agreed names inside `metadata`:** no schema change, but no validation either, so the gap would stay.
- **A separate document type for waste shipments:** cleaner, but it would split one transfer into two records and would look like a replacement for the official document.
- **Making `waste_status` mandatory:** useful, but it would break earlier payloads.

## Open Questions
- Should `traceability.official_refs[]` name more national systems, or is `other` enough?
- Are six mineral categories the right level, or is one category with a waste code enough?

## Timeline
- 2026-12-24: open for comment.
- 2026-12-24: enacted, before the end of the review period (see Status).
- After that: schemas, context, three examples and conformance vectors in protocol 0.7.0.
