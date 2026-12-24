# FAQ

## What is LOOP?
LOOP is a federated protocol for tracking materials, settling exchanges, and coordinating circular economy flows between autonomous city nodes.

## Who can run a LOOP node?
Any municipality, cooperative, or authorized operator can run a node, provided they meet the security and compliance requirements in the specification.

## What is MaterialDNA?
MaterialDNA is the globally unique identifier and metadata record for a material item or batch.

## Do nodes have to use LoopCoin?
Not for the minimal lab flow. MaterialDNA, ProductDNA, Offer, Match and Transfer payloads (specification §3.5) and the Core-DP profile interoperate without it. The draft specification does list a LoopCoin currency engine among the components of a full node (§3.2), but the lab reference node has no wallet, issuance or settlement.

## How are LoopSignals decided?
The draft specification expects each node to set signals through a local voting process and publish them. That process is not implemented: the lab node serves one seeded, read-only example configuration at `/api/v1/signals`.

## How do I propose changes to the protocol?
Open a discussion, then submit an RFC using the template in `rfcs/0000-template.md`.

## Where are the schemas and examples?
Schemas are in `schemas/` and validated examples are in `examples/`.

## For city decision-makers

### What does it cost for a city to run a LOOP node?

Running a LOOP lab node requires a modest server (a small VPS or bare-metal host), a PostgreSQL-compatible database, a Redis-compatible cache, and an S3-compatible object store. In the lab configuration, these run as Docker containers on a single VPS. Infrastructure costs scale with material-flow volume and data retention requirements. The LOOP protocol is open-source and royalty-free. Integration cost with an existing ERP or waste-management system depends on your current IT setup; the implementation guide provides a minimum-viable checklist.

### How does LOOP handle GDPR and data residency?

LOOP protocol payloads are designed to carry no personal data in their core fields. Personal contact information is intentionally excluded from shared payloads. Each city node stores its own records under its own jurisdiction. Federation shares the material, offer, match and transfer records a node chooses to send; these can include organisation and facility identifiers and must not include personal data. A baseline DPIA Lite for the lab demo is published at `/docs/dpia-lite`. Cities should supplement this with their own full DPIA based on their specific node configuration and applicable national law.

### What is the governance model for protocol changes?

Protocol changes follow a public RFC process. Any participant can open a discussion and submit a Request for Comments using the template in `rfcs/0000-template.md`. Substantial changes are proposed as RFCs and open to comment; the project currently has one maintainer, who decides. Current governance documents are at `/governance`.

### When do EU mandates start, and how should cities prepare?

Several regulations already apply or start soon (checked on 23 December 2026):

- **DIWASS** (Digital Waste Shipment System, WSR Art. 27) applies since **21 May 2026**: electronic documentation is required for notified shipments; for green-listed waste (Annex VII) it stays voluntary until **1 September 2027**.
- **PPWR** (Regulation (EU) 2025/40) applies since **12 August 2026**. The harmonised label and data-carrier format (Art. 12) has not been adopted yet.
- **Battery Passport** (Regulation (EU) 2023/1542) obligations start **February 2027** — city fleets managing EV or industrial batteries should plan now.
- **ESPR/DPP**: no product-specific delegated act has been adopted yet. Iron and steel is furthest along; the indicative timeline has textiles in **2027** and furniture in **2028**.

See the Regulatory Alignment Roadmap for full details and city-specific action notes.
