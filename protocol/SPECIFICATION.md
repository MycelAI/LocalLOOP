# LOOP Specification v0.3.0

**Local Optimization with Overflow Protocol**

*Draft Specification - Request for Comments*

**Version:** 0.3.0
**Status:** Draft (DPP-Compatible Lab Baseline)
**Updated:** December 2026
**License:** CC BY-SA 4.0  

## Table of Contents

1. [Introduction](#1-introduction)
2. [Terminology](#2-terminology)
3. [Protocol Overview](#3-protocol-overview)
   - [3.5. Minimal Interop Flow v0.3.0](#35-minimal-interop-flow-v030)
4. [MaterialDNA Specification](#4-materialdna-specification)
   - [4.5. ProductDNA Specification](#45-productdna-specification)
5. [LoopCoin Specification](#5-loopcoin-specification)
6. [LoopSignal Specification](#6-loopsignal-specification)
7. [LoopCost Calculation](#7-loopcost-calculation)
8. [API Endpoints](#8-api-endpoints)
9. [Federation Protocol](#9-federation-protocol)
10. [Security Considerations](#10-security-considerations)
11. [Implementation Guidance](#11-implementation-guidance)
12. [Examples](#12-examples)
13. [Future Considerations](#13-future-considerations)
14. [References](#14-references)

---

## Abstract

The Local Optimization with Overflow Protocol (LOOP) enables federated material exchange between autonomous municipal nodes while preserving local economic sovereignty. This specification defines the core protocol for inter-city communication, material identification, economic settlement, and democratic governance mechanisms that together create a planetary-scale circular economy infrastructure.

LOOP allows cities to:
- Track materials using universal identifiers (MaterialDNA)
- Track products using DPP-compatible identifiers (ProductDNA)
- Issue local currencies with defined properties (LoopCoin)
- Express community trade preferences (LoopSignal)
- Calculate optimal material routing (LoopCost)
- Settle transactions across municipal boundaries

This document specifies LOOP version 0.3.0, focusing on core functionality required for basic interoperability, DPP-compatible extensions, and lab-only demos.

---

## 1. Introduction

### 1.1 Background

Current material recovery systems operate in isolation, leading to suboptimal resource allocation and missed opportunities for circular economy implementation. Cities lack infrastructure to coordinate material flows while maintaining local control over their economies.

LOOP addresses these challenges by providing:
- Federated architecture that preserves local autonomy
- Economic incentives for circular behaviors
- Democratic mechanisms for community preferences
- Transparent routing algorithms
- Open standards for interoperability

### 1.2 Goals

LOOP aims to:
1. Enable any city to participate in global material exchange
2. Preserve local economic sovereignty
3. Optimize material flows through market mechanisms
4. Incorporate democratic community preferences
5. Create transparent, auditable transactions
6. Support multiple implementation approaches

### 1.3 Scope

This specification covers:
- Protocol message formats
- Required API endpoints  
- Calculation methodologies
- Settlement procedures
- Security requirements

This specification does NOT cover:
- Local implementation details
- User interface requirements
- Specific database schemas
- Local governance procedures
- Business logic beyond protocol requirements

### 1.4 Conformance

The key words "MUST", "MUST NOT", "REQUIRED", "SHALL", "SHALL NOT", "SHOULD", "SHOULD NOT", "RECOMMENDED", "MAY", and "OPTIONAL" in this document are to be interpreted as described in [RFC 2119](https://www.ietf.org/rfc/rfc2119.txt).

---

## 2. Terminology

**Node**: An autonomous LOOP implementation, typically operated by a municipality

**MaterialDNA**: Globally unique identifier for any material item or batch

**ProductDNA**: Globally unique identifier for a product or product batch, referencing constituent MaterialDNA entries

**LoopCoin (LC)**: Local digital currency with expiry properties

**LoopSignal**: Community-expressed preference percentage for material categories

**LoopCost**: Total cost including base price, export/import penalties, and distance

**Federation**: Network of interconnected LOOP nodes

**Settlement**: Process of confirming material transfer and payment

**Penalty**: Additional cost applied when materials cross city boundaries

**Overflow**: Routing mechanism when local demand is insufficient

### 2.1 Key Concepts

The following expanded definitions constitute the canonical reference for LOOP's six core concepts. All other documents (glossary, website, guides) derive their definitions from this subsection.

**LOOP (Local Optimization with Overflow Protocol).**
LOOP is an open, federated protocol standard for tracking material and product flows between autonomous municipal nodes. It enables cities to register materials and products, publish surplus and demand signals, compute transfer costs, and settle cross-boundary transactions — all while preserving local data sovereignty and economic autonomy. The protocol is built on four foundational primitives (MaterialDNA, ProductDNA, LoopCoin, LoopSignal) and one derived metric (LoopCost), each defined below.

**MaterialDNA.**
MaterialDNA is a globally unique digital identity assigned to a physical material or material batch within the LOOP protocol. Each MaterialDNA record captures the material's composition, category, origin, quantity, quality metrics, and chain of custody, as declared by the emitting node. MaterialDNA serves as the primary identifier in the protocol's material lifecycle: registration, offer, match, and transfer. It is distinct from ProductDNA, which operates at the product layer; a single product may reference multiple MaterialDNA entries as its constituent materials.

**ProductDNA.**
ProductDNA is a globally unique digital identity for a finished or semi-finished product (or product batch) within the LOOP protocol. Its fields are informed by the EU Digital Product Passport framework (ESPR Art. 9–10); no conformity is claimed. It captures product category, name, condition, manufacturer, model, manufacture year, functional status, and lifecycle stage. A ProductDNA entry MAY reference zero or more MaterialDNA identifiers via a composition link (`material_ids`), enabling full traceability from product to constituent materials. ProductDNA is the product layer in LOOP's two-tier identity hierarchy; MaterialDNA is the composition layer. The same lifecycle flow (Offer, Match, Transfer) applies to both MaterialDNA and ProductDNA entities.

**LoopCoin (LC).**
LoopCoin is a node-issued local digital currency used to settle material transfers between nodes in the federation. Each node defines its own LoopCoin configuration, including a currency code, backing currency, exchange rate, local-use bonus, expiry period, decay rate, maximum issuance, and reserve ratio. LoopCoin's built-in expiry and decay rules incentivise local circulation and prevent indefinite hoarding. When transfers cross node boundaries, LoopCoin settlement occurs through inter-node clearing, converting between each node's local currency at the declared exchange rate. LoopCoin is the unit of account for all LoopCost calculations.

**LoopSignal.**
A LoopSignal is a community-expressed preference signal for material categories, published by a node. Each signal is a percentage (between 0.0 and 1.0) that represents how strongly the community wants materials in a given category to circulate locally — higher values raise the cost of moving them across the node boundary in either direction. LoopSignals are set through democratic voting (LoopVote) and are subject to constraints: changes MUST NOT exceed 0.10 per voting period, and signals MUST apply equally to imports and exports. LoopSignals serve as inputs to the LoopCost calculation (§7), where they determine the export and import penalty components. A LoopSignal is the preference input; LoopCost is the computed outcome.

**LoopCost.**
LoopCost is the total routing cost for a material transfer between nodes, computed according to the formula: `LoopCost = BasePrice + ExportPenalty + ImportPenalty + DistanceCost`. The BasePrice is the offered price in LoopCoins. The ExportPenalty equals `BasePrice × OriginLoopSignal` (applied when a material leaves its origin node). The ImportPenalty equals `BasePrice × DestinationLoopSignal` (applied when a material enters the destination node). The DistanceCost equals `Distance_km × 0.02 LC/km` unless the origin node publishes another rule (§7.1). For local transactions (same node), only the BasePrice applies, making intra-node exchanges structurally cheaper than cross-boundary ones. This cost asymmetry keeps circular value circulating close to its source while still permitting inter-node trade when economically justified. The full calculation methodology and settlement distribution are specified in §7. Pricing, settlement and federation messages for products are not defined in v0.3.0.

---

## 3. Protocol Overview

### 3.1 Architecture

LOOP follows a federated architecture where each city operates an autonomous node. Nodes communicate using HTTPS and JSON-LD messages.

```mermaid
flowchart LR
  Munich[Munich Node]
  Berlin[Berlin Node]
  Vienna[Vienna Node]
  Munich <-->|HTTPS| Berlin
  Munich --- Vienna
  Berlin --- Vienna
```

### 3.2 Core Components

Each LOOP node MUST implement:

1. **Material Registry**: Tracks MaterialDNA within node jurisdiction
2. **Product Registry**: Tracks ProductDNA (DPP-compatible product identifiers) within node jurisdiction
3. **Currency Engine**: Manages LoopCoin issuance and transfers
4. **Signal Governor**: Handles democratic voting on preferences
5. **Routing Calculator**: Computes optimal destinations using LoopCost
6. **Settlement Handler**: Confirms and records transactions

### 3.3 Communication Flow

Standard material exchange flow:

1. **Registration**: Material registered with unique MaterialDNA
2. **Announcement**: Availability broadcast to federated nodes
3. **Discovery**: Interested nodes discover available materials
4. **Calculation**: Each node calculates their LoopCost
5. **Offer**: Nodes submit offers to material owner
6. **Selection**: Optimal match determined by lowest LoopCost
7. **Settlement**: Transaction executed and confirmed
8. **Confirmation**: Final state broadcast to network

### 3.4 Data Format

All protocol messages MUST use:
- **Transport**: HTTPS (TLS 1.3 or higher)
- **Content-Type**: `application/ld+json`
- **Encoding**: UTF-8
- **Timestamps**: ISO 8601 format in UTC

---

### 3.5 Minimal Interop Flow v0.3.0

This subsection defines the smallest interoperable flow required for lab-only demonstrations. It is intentionally minimal, scoped to controlled environments, and **does not represent a public pilot**.

#### Flow sequence
1. **MaterialDNA** is registered by a node.
2. **Offer** is published for that material.
3. **Match** is accepted between two nodes.
4. **Transfer** is completed and recorded.

#### Required entities

All payloads MUST include `@context`, `@type`, and `schema_version`.
Emitters targeting the v0.3.0 baseline SHOULD set `schema_version` to `0.3.0`.
Receivers SHOULD accept additive minor/patch versions when unknown fields can be preserved or ignored without data loss.
Payloads using `schema_version: "0.2.0"` validate against v0.3.0 schemas unchanged. Payloads using `schema_version: "0.1.1"` do so when they use the current v0.1.1 context URL and `MAT-` prefixed ids (see RFC-0003, Exceptions).

- **MaterialDNA**
  Schema: `https://loop.urbnia.com/projects/loop-protocol/schemas/v0.3.0/material-dna.schema.json`
- **ProductDNA**
  Schema: `https://loop.urbnia.com/projects/loop-protocol/schemas/v0.3.0/product-dna.schema.json`
- **Offer**
  Schema: `https://loop.urbnia.com/projects/loop-protocol/schemas/v0.3.0/offer.schema.json`
- **Match**
  Schema: `https://loop.urbnia.com/projects/loop-protocol/schemas/v0.3.0/match.schema.json`
- **Transfer**
  Schema: `https://loop.urbnia.com/projects/loop-protocol/schemas/v0.3.0/transfer.schema.json`

> **Note**: v0.1.1 and v0.2.0 schema URLs remain available for backward compatibility. See RFC-0003 for the versioning policy.

#### Data minimization

To support data minimization in lab demos, payloads **MUST NOT** include personal data. Node identifiers, city names, and organization identifiers are permitted; emails, phone numbers, and names are not permitted in these entities.

#### Additive compatibility extensions

To improve forward compatibility with emerging regulatory data requirements, implementations MAY attach additive extension blocks such as `passport`, `classification`, and `traceability`.
These extensions:

- MUST remain optional in the v0.1.1 baseline
- MUST NOT weaken the data-minimization rule above
- SHOULD use the canonical JSON-LD context or explicit namespaced terms
- SHOULD preserve unknown fields when relaying payloads between nodes

### 3.6 Entity Status Transitions

The table below defines the valid status values and allowed transitions for each protocol entity. State machines are enforced by node implementations; the protocol defines valid values only.

| Entity | Status values | Terminal states |
|--------|---------------|-----------------|
| **Offer** | `open` → `reserved` / `withdrawn`; `reserved` → `open` (Match rejected or expired) | `withdrawn` |
| **Match** | `proposed` → `accepted` / `rejected` / `expired`; `accepted` → `expired` | `rejected`, `expired` |
| **Transfer** | `scheduled` → `in_transit` / `cancelled`; `in_transit` → `completed` / `cancelled` | `completed`, `cancelled` |
| **MaterialStatusUpdate** | `available` → `reserved` → `withdrawn` | `withdrawn` |
| **Transaction** | `pending` → `confirmed` → `in_transit` → `delivered` → `completed`; any non-terminal status → `cancelled` / `disputed` | `completed`, `cancelled`, `disputed` |

> An entity MUST NOT transition to a non-terminal status once it has reached a terminal state. Nodes that receive a status update contradicting this rule SHOULD reject it with a `409 Conflict` response.

#### 3.6.1 Cross-entity lifecycle invariants

The per-entity transitions above are not independent. Creating a downstream entity is gated on, and may transition, its upstream entity. Nodes MUST enforce the following invariants:

- **Match requires an open Offer.** A Match MAY be created only against an Offer whose status is `open`. Creating an active Match (`proposed` or `accepted`) MUST transition that Offer to `reserved`. Matching a `reserved` Offer MUST be rejected with `409 Conflict`, and matching a `withdrawn` Offer, or an Offer past its `available_until`, with `400`.
- **One active Match per Offer.** At most one Match in an active state (`proposed` or `accepted`) may exist for a given Offer at any time. A concurrent or duplicate attempt MUST be rejected with `409 Conflict`. A Match reaching a terminal state (`rejected`, `expired`) releases the Offer.
- **Transfer requires an accepted Match.** A Transfer MAY be created only against a Match whose status is `accepted`. Otherwise it MUST be rejected with `400`.
- **One live Transfer per Match.** At most one non-`cancelled` Transfer may exist for a given Match. A duplicate attempt MUST be rejected with `409 Conflict`.
- **Offer quantity is bounded by its subject.** An Offer's quantity MUST NOT exceed the available quantity of the MaterialDNA or ProductDNA it references, compared after conversion to the same unit; an Offer whose unit cannot be converted to the record's unit is rejected with `400`. Available quantity is the subject's quantity less its reserved Offers and its open Offers that have not passed `available_until`.

These invariants are the contract the lab reference backend enforces at the database level (partial unique indexes plus row-level locking); other implementations SHOULD enforce them equivalently to remain interoperable.

---

## 4. MaterialDNA Specification

### 4.1 Identifier Format

MaterialDNA identifiers MUST follow this pattern:

```bash
MAT-{COUNTRY}-{CITY}-{YEAR}-{CATEGORY}-{UNIQUE}
```

Where:
- `MAT`: Fixed prefix identifying a material
- `COUNTRY`: ISO 3166-1 alpha-2 code
- `CITY`: Three-letter city code (locally defined)
- `YEAR`: Four-digit year of registration
- `CATEGORY`: Material category code
- `UNIQUE`: Alphanumeric unique identifier (min 6 characters)

Example:

```bash
MAT-DE-MUC-2025-PLASTIC-B847F3
```

### 4.2 MaterialDNA Object

```json
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.3.0.jsonld",
  "@type": "MaterialDNA",
  "schema_version": "0.3.0",
  "id": "MAT-DE-MUC-2025-PLASTIC-B847F3",
  "category": "plastic-pet",
  "quantity": {
    "value": 1000,
    "unit": "kg"
  },
  "quality": 0.95,
  "origin_city": "Munich",
  "current_city": "Munich",
  "location": {
    "lat": 48.1351,
    "lon": 11.5820,
    "address": "Recycling Center Munich"
  },
  "available_from": "2025-05-27T10:00:00Z",
  "expires": "2025-06-03T10:00:00Z",
  "certifications": ["food-grade", "iso-14001"],
  "images": ["https://example.com/material-photo.jpg"],
  "metadata": {
    "source": "consumer-collection",
    "batch_number": "2025-W22-01",
    "notes": "Clean, sorted PET bottles"
  }
}
```

### 4.3 Required Fields

- `schema_version`: Schema version (0.3.0)
- `id`: Unique MaterialDNA identifier
- `category`: Standardized category code
- `quantity`: Amount and unit
- `origin_city`: Registering city
- `current_city`: Current custodian city
- `available_from`: When material becomes available

### 4.4 Standard Categories

Base categories (a closed enumeration in `material-dna.schema.json`; additions follow RFC-0003 versioning):

```
plastics/
  plastic-pet     # Polyethylene terephthalate
  plastic-hdpe    # High-density polyethylene
  plastic-pvc     # Polyvinyl chloride
  plastic-ldpe    # Low-density polyethylene
  plastic-pp      # Polypropylene
  plastic-ps      # Polystyrene
  plastic-mixed   # Mixed/unsorted plastics

metals/
  metal-steel     # Steel and iron
  metal-aluminum  # Aluminum
  metal-copper    # Copper
  metal-mixed     # Mixed metals

organics/
  organic-food    # Food waste
  organic-garden  # Garden waste
  organic-wood    # Wood waste

glass/
  glass-clear     # Clear glass
  glass-brown     # Brown glass
  glass-green     # Green glass
  glass-mixed     # Mixed glass

paper/
  paper-clean     # Clean paper
  paper-newsprint # Newspapers
  cardboard       # Cardboard
  paper-mixed     # Mixed paper

textiles/
  textile-cotton  # Cotton
  textile-wool    # Wool
  textile-synthetic # Synthetic fabrics
  textile-mixed   # Mixed textiles

electronics/
  ewaste-computers # Computers and peripherals
  ewaste-phones   # Mobile phones
  ewaste-batteries # Batteries
  ewaste-mixed    # Mixed electronics

minerals/ (since 0.3.0)
  mineral-concrete # Concrete
  mineral-masonry # Bricks, tiles and ceramics
  mineral-mixed   # Mixtures of concrete, bricks and tiles
  mineral-asphalt # Bituminous mixtures without coal tar
  mineral-soil    # Soil and stones
  mineral-ballast # Track ballast
```

A 0.2.0 receiver rejects the mineral categories, so a sender uses them only with peers that accept 0.3.0.

### 4.4.1 Waste Status and Official References

`waste_status` and `waste_status_reference` on MaterialDNA and ProductDNA record what the sender states about the legal status of a lot: `non-waste`, `waste`, `prepared-for-reuse`, `by-product` or `end-of-waste`. LOOP does not assess the status. An offer of a lot with the status `waste` is not an offer to consumers.

`traceability.official_refs` lists records in official systems (`eanv`, `diwass`, `zsvr`, `other`). The entries are unverified statements of the sender. LOOP has no connection to these systems and does not replace them.

---

## 4.5 ProductDNA Specification

### 4.5.1 Overview

ProductDNA represents the **product layer** in LOOP's two-tier hierarchy: materials compose products. While MaterialDNA tracks raw or processed materials (e.g., plastic-hdpe, metal-copper), ProductDNA tracks finished or semi-finished products (e.g., office desks, laptops) that contain those materials.

This separation aligns with:
- **EU ESPR (Art. 9-10)**: Digital Product Passports are defined at the product level
- **UNTP ProductPassport**: Materials are nested inside product passports
- **GS1/EPCIS**: Trade items (products) are the primary tracking unit

### 4.5.2 Hierarchy

```
MaterialDNA (composition layer)     ProductDNA (product layer, DPP-facing)
  ├── category: plastic-hdpe          ├── product_category: electronics-computing
  ├── quantity: 2kg                   ├── material_ids: [MAT-DE-MUC-2025-PLASTIC-..., ...]
  ├── origin_city: Munich             ├── condition: good
  └── passport (DPP fields)          ├── passport (DPP fields, ESPR-informed)
                                      └── lifecycle_stage: in-use
```

A ProductDNA entry MAY reference zero or more MaterialDNA entries via `material_ids`. This composition link enables traceability from product to constituent materials.

### 4.5.3 Identifier Format

ProductDNA identifiers MUST follow this pattern:

```bash
PRD-{COUNTRY}-{CITY}-{YEAR}-{CATEGORY}-{UNIQUE}
```

Where:
- `PRD`: Fixed prefix identifying a product
- `COUNTRY`: ISO 3166-1 alpha-2 code
- `CITY`: Three-letter city code
- `YEAR`: Four-digit year of registration
- `CATEGORY`: Product category keyword
- `UNIQUE`: Alphanumeric unique identifier (min 6 characters)

Example:
```bash
PRD-DE-MUC-2025-DESK-F4A7B2
```

### 4.5.4 ProductDNA Object

```json
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.3.0.jsonld",
  "@type": "ProductDNA",
  "schema_version": "0.3.0",
  "id": "PRD-DE-MUC-2025-DESK-F4A7B2",
  "product_category": "furniture-office",
  "name": "Standing Desk — Ergotron WorkFit",
  "condition": "good",
  "quantity": { "value": 12, "unit": "piece" },
  "origin_city": "Munich",
  "current_city": "Munich",
  "available_from": "2026-03-15T08:00:00Z",
  "manufacturer": "Ergotron",
  "model": "WorkFit-S",
  "manufacture_year": 2021,
  "functional_status": "fully-functional",
  "lifecycle_stage": "end-of-first-use",
  "material_ids": [
    "MAT-DE-MUC-2025-METAL-4EB84C",
    "MAT-DE-MUC-2025-PLASTIC-96FE78"
  ]
}
```

### 4.5.5 Required Fields

- `schema_version`: Schema version (0.3.0)
- `id`: Unique ProductDNA identifier (PRD- prefix)
- `product_category`: Standardized product category
- `name`: Product name (2-200 characters)
- `condition`: Physical condition (new, like-new, good, fair, poor, for-parts)
- `quantity`: Amount and unit
- `origin_city`: Registering city
- `current_city`: Current custodian city
- `available_from`: When product becomes available

### 4.5.6 Product Categories

```
furniture/
  furniture-office        # Office furniture
  furniture-residential   # Residential furniture
  furniture-industrial    # Industrial furniture

building/
  building-structural     # Structural building components
  building-fixture        # Fixtures and fittings
  building-hvac           # HVAC equipment
  building-electrical     # Electrical installations

electronics/
  electronics-computing   # Computers and peripherals
  electronics-mobile      # Mobile devices
  electronics-appliance   # Household appliances
  electronics-components  # Electronic components

textiles/
  textile-garment         # Garments and clothing
  textile-industrial      # Industrial textiles

packaging/
  packaging-reusable      # Reusable packaging

vehicles/
  vehicle-parts           # Vehicle parts and components

equipment/
  equipment-industrial    # Industrial equipment
  equipment-medical       # Medical equipment
```

### 4.5.7 Offer/Match/Transfer with Products

The Offer, Match, and Transfer schemas accept either `material_id` or `product_id`. At least one MUST be present. This allows the same lifecycle flow (Offer → Match → Transfer) to work for both materials and products.

```json
{
  "@type": "Offer",
  "product_id": "PRD-DE-MUC-2025-DESK-F4A7B2",
  "from_city": "Munich",
  "to_city": "Berlin",
  ...
}
```

### 4.5.8 Battery Facts

The optional `battery` block names the facts needed to decide about a used battery: `category`, `status`, `chemistry`, `put_into_service_on`, `rated_capacity_kwh`, `remaining_capacity_kwh`, `state_of_health_percent`, `full_equivalent_cycles`, `harmful_events` and `predecessor_id`. The values are statements of the sender. The block is not a battery passport under Regulation (EU) 2023/1542 and does not replace a test.

### 4.5.9 Waste Shipment Facts

The optional `shipment` block on a Transfer names facts of a waste shipment: the parties and sites as organisation or site ids, the countries, the quantities shipped, received and recovered, the recovery and Basel codes, and four dates (`completed_on`, `receipt_confirmed_on`, `recovery_completed_on`, `certificate_on`). Dates are calendar days, because the legal periods count days.

The block is not an Annex VII document of Regulation (EU) 2024/1157. With it, LOOP can check whether a record is complete and its dates fit; it does not assess whether a shipment is legal. Names, contact details and signatures stay out (§3.5).

---

## 5. LoopCoin Specification

> **Note**: LoopCoin is a draft accounting unit. It is not issued for money, not redeemable and not transferable to third parties. Any other design could need a licence and is outside this specification.

### 5.1 Currency Properties

Each node's LoopCoin configuration:

```json
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "LoopCoinConfig",
  "issuer": "munich.loop",
  "currency_code": "LC-MUC",
  "backed_by": "EUR",
  "exchange_rate": 1.0,
  "local_bonus": 0.05,
  "expiry_months": 6,
  "decay_rate": 0.05,
  "max_issuance": 1000000,
  "current_supply": 450000,
  "reserve_ratio": 1.0
}
```

### 5.2 Transaction Format

```json
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "LoopCoinTransfer",
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "from": "user:u-7f3a9c@munich.loop",
  "to": "business:brewery@munich.loop",
  "amount": 50,
  "currency": "LC-MUC",
  "material_ref": "MAT-DE-MUC-2025-FOOD-B847F3",
  "timestamp": "2025-05-27T14:30:00Z",
  "memo": "Payment for spent grain",
  "signature": "..."
}
```

### 5.3 Inter-Node Settlement

When LoopCoins cross node boundaries:

```json
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "InterNodeSettlement",
  "from_node": "munich.loop",
  "to_node": "berlin.loop",
  "transfers": [
    {
      "from": "business:brewery@munich.loop",
      "to": "business:biogas@berlin.loop",
      "amount": 65,
      "from_currency": "LC-MUC",
      "to_currency": "LC-BER",
      "exchange_rate": 1.0,
      "fees": {
        "export_penalty": 26,
        "import_penalty": 0,
        "distance_cost": 12
      }
    }
  ],
  "settlement_method": "clearing",
  "settlement_period": "daily"
}
```

---

## 6. LoopSignal Specification

### 6.1 Signal Configuration

Community preferences for material categories:

```json
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "LoopSignalConfig",
  "node": "munich.loop",
  "signals": {
    "plastic-pet": 0.30,
    "plastic-hdpe": 0.25,
    "metal-aluminum": 0.15,
    "organic-food": 0.40,
    "glass-clear": 0.10,
    "paper-clean": 0.05,
    "ewaste-phones": 0.35,
    "default": 0.05
  },
  "valid_from": "2025-06-01T00:00:00Z",
  "valid_until": "2025-06-30T23:59:59Z",
  "approved_by": {
    "vote_id": "2025-05-vote",
    "turnout": 0.35,
    "approval": 0.68
  }
}
```

### 6.2 Signal Constraints

- Values MUST be between 0.0 and 1.0 (0% to 100%)
- Changes MUST NOT exceed 0.10 (10%) per voting period
- Nodes MUST publish signals publicly
- Signals MUST apply equally to imports and exports

### 6.3 Voting Record

```json
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "LoopVote",
  "node": "munich.loop",
  "vote_id": "2025-05-plastic-increase",
  "proposals": [
    {
      "category": "plastic-pet",
      "current_value": 0.20,
      "proposed_value": 0.30,
      "rationale": "Increase local plastic recycling"
    }
  ],
  "voting_period": {
    "start": "2025-05-01T00:00:00Z",
    "end": "2025-05-07T23:59:59Z"
  },
  "results": {
    "total_eligible": 150000,
    "total_voted": 52500,
    "votes_for": 35700,
    "votes_against": 16800,
    "status": "passed"
  }
}
```

---

## 7. LoopCost Calculation

### 7.1 Formula

The LoopCost for any material transaction:

```
LoopCost = BasePrice + ExportPenalty + ImportPenalty + DistanceCost
```

Where:

- `BasePrice`: Offered price in LoopCoins
- `ExportPenalty`: BasePrice × OriginSignal (if leaving origin)
- `ImportPenalty`: BasePrice × DestinationSignal (if entering destination)
- `DistanceCost`: by default Distance_km × 0.02 LC/km, charged once per transfer. This is a lab simplification: it does not depend on quantity, mass or transport mode.

A node can publish another distance rule in the optional `distance_cost` object of its LoopSignalConfig (since 0.3.0):

```json
"distance_cost": {
  "model": "per_tonne_km",
  "rate": 0.05,
  "currency": "EUR"
}
```

- With `flat`, DistanceCost is Distance_km × `rate`. With `per_tonne_km`, it is Distance_km × Mass_t × `rate`.
- The rule of the origin node applies.
- `currency` is `LC` or `EUR`. All parts of one LoopCost use the same unit; LOOP defines no exchange rate.
- `per_tonne_km` needs a mass: a quantity in g, kg or t, or `weight_kg`. Without one, the default rule applies and the result says so. If the unit is EUR, the distance part is left out and reported as unknown.
- The rate in the example is not a recommendation. A 0.2.0 receiver ignores `distance_cost`, so both sides compare the breakdown before they accept a price.

### 7.2 Calculation Rules

1. **Local transactions** (same node): Only BasePrice applies
2. **Export penalty**: Applied to seller's community fund
3. **Import penalty**: Applied to buyer's community fund
4. **Distance cost**: Split between nodes or transport provider

### 7.3 Reference Implementation

```javascript
function calculateLoopCost(offer) {
  const { basePrice, origin, destination, materialType, distance } = offer;
  
  let loopCost = basePrice;
  let exportPenalty = 0;
  let importPenalty = 0;
  let distanceCost = 0;
  
  // Export penalty if material leaves origin
  if (origin.node !== destination.node) {
    const exportSignal = origin.getSignal(materialType);
    exportPenalty = basePrice * exportSignal;
    loopCost += exportPenalty;
  }
  
  // Import penalty if material enters destination
  if (destination.node !== origin.node) {
    const importSignal = destination.getSignal(materialType);
    importPenalty = basePrice * importSignal;
    loopCost += importPenalty;
  }
  
  // Distance cost: the origin's published rule, else 0.02 LC per km
  let distanceRule = origin.distanceCost ?? { model: 'flat', rate: 0.02, currency: 'LC' };
  if (origin.node !== destination.node && distance > 0) {
    if (distanceRule.model === 'per_tonne_km' && offer.massTonnes === undefined) {
      distanceRule = distanceRule.currency === 'LC' ? { model: 'flat', rate: 0.02, currency: 'LC' } : null;
    }
    if (distanceRule === null) {
      distanceCost = null; // unknown: no mass, and no default rate in EUR
    } else {
      const mass = distanceRule.model === 'per_tonne_km' ? offer.massTonnes : 1;
      distanceCost = distance * mass * distanceRule.rate;
      loopCost += distanceCost;
    }
  }
  
  return {
    total: loopCost,
    distanceRule,
    breakdown: {
      base: basePrice,
      export: exportPenalty,
      import: importPenalty,
      distance: distanceCost
    }
  };
}
```

### 7.4 Settlement Distribution

For cross-node transactions:

```
Total Payment = LoopCost
├── Seller receives: BasePrice
├── Origin community fund: ExportPenalty
├── Destination community fund: ImportPenalty
└── Transport/Network: DistanceCost
```

---

## 8. API Endpoints

### 8.1 Required Endpoints

All LOOP nodes MUST implement these RESTful endpoints.
The repository `openapi.json` is the reference contract for the protocol endpoints in this section.
Lab-only extensions documented below are intentionally excluded from that artifact.

#### Material Management

**POST /api/v1/material**

```http
POST /api/v1/material
Content-Type: application/ld+json
Authorization: Bearer {token}

{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "MaterialDNA",
  "id": "MAT-DE-MUC-2025-PLASTIC-B847F3",
  "category": "plastic-pet",
  "quantity": {"value": 1000, "unit": "kg"},
  ...
}

Response: 201 Created
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "MaterialDNA",
  "id": "MAT-DE-MUC-2025-PLASTIC-B847F3",
  "status": "registered",
  ...
}
```

**GET /api/v1/material/{id}**

```http
GET /api/v1/material/MAT-DE-MUC-2025-PLASTIC-B847F3

Response: 200 OK
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "MaterialDNA",
  "id": "MAT-DE-MUC-2025-PLASTIC-B847F3",
  ...
}
```

**POST /api/v1/material/search**

```http
POST /api/v1/material/search
Content-Type: application/ld+json

{
  "category": "plastic-*",
  "radius_km": 100,
  "min_quantity": 500,
  "max_loop_cost": 150
}

Response: 200 OK
{
  "results": [...],
  "total": 15,
  "next": "/api/v1/material/search?page=2"
}
```

#### Product Management

ProductDNA is part of the baseline since v0.2.0.
Nodes implementing the baseline MUST expose ProductDNA using the same JSON-LD and versioning rules as MaterialDNA.

**POST /api/v1/product**

```http
POST /api/v1/product
Content-Type: application/ld+json
Authorization: Bearer {token}

{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.3.0.jsonld",
  "@type": "ProductDNA",
  "schema_version": "0.3.0",
  "id": "PRD-DE-MUC-2026-CHAIR-00A1B2",
  "product_category": "furniture-office",
  "condition": "good",
  ...
}

Response: 201 Created
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.3.0.jsonld",
  "@type": "ProductDNA",
  "schema_version": "0.3.0",
  "id": "PRD-DE-MUC-2026-CHAIR-00A1B2",
  "status": "registered",
  ...
}
```

**GET /api/v1/product/{id}**

```http
GET /api/v1/product/PRD-DE-MUC-2026-CHAIR-00A1B2

Response: 200 OK
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.3.0.jsonld",
  "@type": "ProductDNA",
  "schema_version": "0.3.0",
  "id": "PRD-DE-MUC-2026-CHAIR-00A1B2",
  ...
}
```

#### Minimal Interop Flow (Offer, Match, Transfer)

These endpoints complete the §3.5 baseline flow after MaterialDNA/ProductDNA registration.
Each accepts the corresponding v0.3.0 schema as the request body and returns the created record's `id` and `created_at`. v0.3.0 defines no operation that changes the status of an existing Offer, Match or Transfer: lab nodes record a Match or Transfer in the status it has already reached. Status updates are left to a future RFC.
Errors use the §8.3 envelope: `INVALID_REQUEST` (400) for schema failures, unknown referenced material/product, or an invalid state transition;
`NOT_FOUND` (404) when a referenced offer or match does not exist; `CONFLICT` (409) when the id already exists, an offer is already reserved, or a match already has an active transfer.
Nodes SHOULD honour an `Idempotency-Key` request header so a retried write returns the original response.

**POST /api/v1/offer**

```http
POST /api/v1/offer
Content-Type: application/ld+json
Authorization: Bearer {token}

{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.3.0.jsonld",
  "@type": "Offer",
  "schema_version": "0.3.0",
  "id": "OFR-2F7A6B9C",
  "material_id": "MAT-DE-MUC-2025-PLASTIC-B847F3",
  "from_city": "Munich",
  "to_city": "Berlin",
  "quantity": { "value": 800, "unit": "kg" },
  "status": "open",
  "available_until": "2025-06-05T10:00:00Z"
}

Response: 201 Created
{
  "id": "OFR-2F7A6B9C",
  "created_at": "2025-06-01T12:00:00Z"
}
```

The offer quantity MUST NOT exceed the available quantity of the referenced material or product (§3.6.1), compared after conversion to the same unit.

**POST /api/v1/match**

```http
POST /api/v1/match
Content-Type: application/ld+json
Authorization: Bearer {token}

{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.3.0.jsonld",
  "@type": "Match",
  "schema_version": "0.3.0",
  "id": "MCH-9B3C8A12",
  "material_id": "MAT-DE-MUC-2025-PLASTIC-B847F3",
  "offer_id": "OFR-2F7A6B9C",
  "from_city": "Munich",
  "to_city": "Berlin",
  "status": "accepted",
  "matched_at": "2025-06-01T12:15:00Z"
}

Response: 201 Created
{
  "id": "MCH-9B3C8A12",
  "created_at": "2025-06-01T12:15:00Z"
}
```

The referenced offer MUST be `open`; accepting a match moves it to `reserved`.

**POST /api/v1/transfer**

```http
POST /api/v1/transfer
Content-Type: application/ld+json
Authorization: Bearer {token}

{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.3.0.jsonld",
  "@type": "Transfer",
  "schema_version": "0.3.0",
  "id": "TRF-5D8A23F1",
  "material_id": "MAT-DE-MUC-2025-PLASTIC-B847F3",
  "match_id": "MCH-9B3C8A12",
  "status": "completed",
  "handoff_at": "2025-06-02T09:00:00Z",
  "received_at": "2025-06-02T18:00:00Z",
  "route": { "from_city": "Munich", "to_city": "Berlin", "mode": "road" }
}

Response: 201 Created
{
  "id": "TRF-5D8A23F1",
  "created_at": "2025-06-02T18:00:00Z"
}
```

The referenced match MUST be `accepted` and MUST NOT already have an active (non-cancelled) transfer.

#### Material Management (Lab Demo Extensions)

The following endpoint is optional and used by the localLOOP lab demo only. It is not required for protocol compliance.

**POST /api/v1/material-status**

```http
POST /api/v1/material-status
Content-Type: application/ld+json
X-API-Key: {api-key}

{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "MaterialStatusUpdate",
  "schema_version": "0.1.1",
  "id": "3c9a6a0b-8c1a-4d3f-9c2c-3c1c2f9d5c2a",
  "material_id": "MAT-DE-MUC-2025-PLASTIC-B847F3",
  "status": "reserved",
  "updated_at": "2025-06-03T09:15:00Z",
  "reason": "Reserved by city exchange",
  "notes": "Holding until pickup is confirmed",
  "source_node": "lab-hub.loop",
  "metadata": { "ticket": "LAB-42" }
}

Response: 201 Created
{
  "id": "3c9a6a0b-8c1a-4d3f-9c2c-3c1c2f9d5c2a",
  "created_at": "2025-06-03T09:15:05Z"
}
```

#### Node Information

**GET /api/v1/node/info**

```http
GET /api/v1/node/info

Response: 200 OK
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "NodeInfo",
  "id": "munich.loop",
  "name": "Munich LOOP Node",
  "version": "0.1.0",
  "location": {"lat": 48.1351, "lon": 11.5820},
  "capabilities": ["material-registry", "loopcoin", "loopsignal"],
  "endpoint": "https://munich.loop/api/v1",
  "statistics": {
    "materials_active": 1247,
    "transactions_daily": 89,
    "loopcoin_supply": 450000
  }
}
```

**GET /api/v1/signals**

```http
GET /api/v1/signals

Response: 200 OK
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "LoopSignalConfig",
  "node": "munich.loop",
  "signals": {
    "plastic-pet": 0.30,
    ...
  },
  "valid_from": "2025-06-01T00:00:00Z",
  "valid_until": "2025-06-30T23:59:59Z"
}
```

#### Transactions

**POST /api/v1/transaction**

```http
POST /api/v1/transaction
Content-Type: application/ld+json
Authorization: Bearer {token}

{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "MaterialTransaction",
  "id": "TXN-2025-05-27-001",
  "material": "MAT-DE-MUC-2025-PLASTIC-B847F3",
  "seller": "munich.loop",
  "buyer": "berlin.loop",
  "offer": {
    "base_price": 120,
    "loop_cost": 156
  },
  "timestamp": "2025-05-27T16:00:00Z"
}

Response: 201 Created
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "TransactionStatus",
  "transaction_id": "TXN-2025-05-27-001",
  "status": "pending",
  "updated_at": "2025-05-27T16:00:00Z",
  "settlement_url": "/api/v1/transaction/TXN-2025-05-27-001"
}
```

A Settlement or TransactionStatus sent to the same endpoint updates the transaction named by `transaction_id`.

**GET /api/v1/transaction/{id}**

```http
GET /api/v1/transaction/TXN-2025-05-27-001

Response: 200 OK
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "TransactionStatus",
  "transaction_id": "TXN-2025-05-27-001",
  "status": "pending",
  "updated_at": "2025-05-27T16:00:00Z",
  "settlement_url": "/api/v1/transaction/TXN-2025-05-27-001"
}
```

### 8.2 Federation Endpoints

For node-to-node communication:

**POST /api/v1/federate/announce**

```http
POST /api/v1/federate/announce
Authorization: Bearer {token}
X-Node-ID: {requesting-node-id}
X-Node-Signature: {signature}
X-Timestamp: {ISO 8601 request time}

{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "MaterialAnnouncement",
  "material": "MAT-DE-MUC-2025-PLASTIC-B847F3",
  "origin": "munich.loop",
  "available": true
}
```

**POST /api/v1/federate/offer**

```http
POST /api/v1/federate/offer
Authorization: Bearer {token}
X-Node-ID: {requesting-node-id}
X-Node-Signature: {signature}
X-Timestamp: {ISO 8601 request time}

{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "MaterialOffer",
  "material": "MAT-DE-MUC-2025-PLASTIC-B847F3",
  "from": "berlin.loop",
  "base_price": 120,
  "loop_cost": 156,
  "valid_until": "2025-05-27T18:00:00Z"
}
```

### 8.3 Error Responses

Standard error format:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Material with ID MAT-DE-MUC-2025-PLASTIC-B847F3 not found",
    "details": {
      "searched_id": "MAT-DE-MUC-2025-PLASTIC-B847F3",
      "timestamp": "2025-05-27T15:30:00Z"
    }
  }
}
```

Error codes:

- `INVALID_REQUEST`: Malformed request
- `UNAUTHORIZED`: Missing or invalid authentication
- `FORBIDDEN`: Insufficient permissions
- `NOT_FOUND`: Resource not found
- `CONFLICT`: Resource conflict
- `INTERNAL_ERROR`: Server error

---

## 9. Federation Protocol

### 9.1 Node Discovery

Nodes maintain a registry of peers:

```json
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "NodeRegistry",
  "version": "2025-05-27",
  "nodes": [
    {
      "id": "munich.loop",
      "endpoint": "https://munich.loop/api/v1",
      "public_key": "-----BEGIN PUBLIC KEY-----...",
      "capabilities": ["material-registry", "loopcoin", "loopsignal"],
      "location": {"lat": 48.1351, "lon": 11.5820},
      "status": "active",
      "last_seen": "2025-05-27T15:00:00Z"
    }
  ]
}
```

### 9.2 Node Authentication

Node-to-node requests MUST include:

1. `X-Node-ID`: Requesting node identifier
2. `X-Node-Signature`: Request signature
3. `X-Timestamp`: Request timestamp (±5 minutes tolerance)

### 9.3 Message Propagation

Multi-hop forwarding is a design goal, not part of v0.3.0: announcements go to direct peers only, because the message carries no hop count or message id yet. The intended behaviour is controlled flooding:

1. Node announces to direct peers
2. Peers forward to their peers (TTL=3)
3. Duplicate detection prevents loops
4. Geographic radius limits propagation

### 9.4 Network Topology

Recommended peering strategy:

- 3-5 nearby nodes (< 200km)
- 2-3 regional nodes (200-1000km)
- 1-2 distant nodes (> 1000km)

---

## 10. Security Considerations

### 10.1 Transport Security

- All connections MUST use TLS 1.3 or higher
- Nodes MUST validate certificates
- Perfect Forward Secrecy REQUIRED

### 10.2 Authentication

- Users authenticate via OAuth 2.0 / OIDC
- Nodes authenticate via mutual TLS or signed requests
- API tokens MUST expire (recommended: 1 hour)

### 10.3 Data Privacy

- Personal data MUST NOT be included in MaterialDNA
- Transaction details are public, user identities are not
- Nodes MUST comply with local privacy laws (GDPR, etc.)

### 10.4 Rate Limiting

Recommended limits:

- User requests: 100/minute
- Node requests: 1000/minute
- Search queries: 10/minute

### 10.5 Audit Trail

Nodes MUST maintain immutable logs of:

- Material registrations
- Transaction settlements
- Signal changes
- Node interactions

---

## 11. Implementation Guidance

### 11.1 Minimum Viable Node

Required components:

1. HTTPS server with valid certificate
2. JSON-LD parser and validator
3. Database for material registry
4. Basic routing calculator
5. Federation client

### 11.2 Technology Recommendations

- **Languages**: JavaScript/Node.js, Python, Go, Rust
- **Databases**: PostgreSQL, MongoDB, SQLite (small nodes)
- **Message Queue**: Redis, RabbitMQ (optional)
- **Caching**: Redis, Memcached (recommended)

### 11.3 Scaling Considerations

- Material registry: Index by category, location, availability
- Federation: Implement connection pooling
- Search: Consider Elasticsearch for large nodes
- Archival: Move expired materials to cold storage

### 11.4 Testing

Test suite MUST cover:

- Protocol compliance
- LoopCost calculations
- Federation connectivity
- Error handling
- Performance benchmarks

---

## 12. Examples

### 12.1 Complete Flow Example

**Step 1: Munich registers spent grain**

```json
POST munich.loop/api/v1/material
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "MaterialDNA",
  "schema_version": "0.1.1",
  "id": "MAT-DE-MUC-2025-FOOD-B847F3",
  "category": "organic-food",
  "origin_city": "Munich",
  "current_city": "Munich",
  "quantity": {"value": 500, "unit": "kg"},
  "quality": 0.90,
  "location": {
    "lat": 48.1372,
    "lon": 11.5755,
    "address": "Augustiner Brewery"
  },
  "available_from": "2025-05-27T08:00:00Z",
  "expires": "2025-05-30T08:00:00Z"
}

Response:
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "MaterialDNA",
  "id": "MAT-DE-MUC-2025-FOOD-B847F3",
  "status": "registered", ...
}
```

**Step 2: Munich announces to network**

```json
POST vienna.loop/api/v1/federate/announce
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "MaterialAnnouncement",
  "material": "MAT-DE-MUC-2025-FOOD-B847F3",
  "origin": "munich.loop",
  "category": "organic-food",
  "quantity": 500,
  "available": true
}
```

**Step 3: Vienna calculates LoopCost**

```
Base offer: 60 LC
Munich export signal (40%): +24 LC
Vienna import signal (20%): +12 LC
Distance (400km × 0.02): +8 LC
Total LoopCost: 104 LC
```

**Step 4: Vienna submits offer**

```json
POST munich.loop/api/v1/federate/offer
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "MaterialOffer",
  "material": "MAT-DE-MUC-2025-FOOD-B847F3",
  "from": "vienna.loop",
  "base_price": 60,
  "loop_cost": 104,
  "valid_until": "2025-05-27T18:00:00Z"
}
```

**Step 5: Munich selects local buyer**

```json
{
  "offers": [
    {"from": "munich-farm", "loop_cost": 50},
    {"from": "vienna.loop", "loop_cost": 104},
    {"from": "berlin.loop", "loop_cost": 103}
  ],
  "selected": "munich-farm",
  "reason": "lowest_loop_cost"
}
```

### 12.2 Signal Voting Example

```json
{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "SignalProposal",
  "node": "munich.loop",
  "changes": [
    {
      "category": "plastic-pet",
      "current": 0.20,
      "proposed": 0.30,
      "reason": "Increase local plastic recycling"
    }
  ],
  "voting_opens": "2025-06-01T00:00:00Z",
  "voting_closes": "2025-06-07T23:59:59Z"
}

{
  "@context": "https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld",
  "@type": "LoopVote",
  "node": "munich.loop",
  "vote_id": "2025-06-plastic-increase",
  "proposals": [
    {
      "category": "plastic-pet",
      "current_value": 0.20,
      "proposed_value": 0.30,
      "rationale": "Increase local plastic recycling"
    }
  ],
  "voting_period": {
    "start": "2025-06-01T00:00:00Z",
    "end": "2025-06-07T23:59:59Z"
  },
  "results": {
    "total_eligible": 150000,
    "total_voted": 52500,
    "votes_for": 35700,
    "votes_against": 16800,
    "status": "passed"
  }
}
```

---

## 13. Future Considerations

### 13.1 v0.2.0 Summary

v0.2.0 delivered the following (see Appendix B for full changelog):

- ProductDNA schema — product-level DPP entity referencing MaterialDNA composition
- Offer/Match/Transfer schemas accept `product_id` as alternative to `material_id`
- Comprehensive DPP extension fields (informed by ESPR, UNTP, Battery Passport, PPWR and NKWS drafts)
- Schema version consolidation (all schemas unified under v0.2.0)
- Complete JSON-LD context with all type and term mappings
- Conformity claims model (UNTP-informed)
- EPCIS event references and W3C VC pointers in traceability blocks
- Schema versioning policy (RFC-0003)

### 13.2 Future Features

- Smart contract integration for automated settlement (see RFC-0004)
- Multi-material bundles for efficient trading
- Reputation system for reliable traders
- Advanced routing with machine learning
- Mobile node implementations

### 13.3 Research Areas

- Zero-knowledge proofs for private transactions
- Decentralized identity for users
- Carbon credit integration
- IoT sensor integration
- Cross-chain interoperability

### 13.4 Standardization

Goal: Submit to standards body (W3C, IETF) after v1.0

---

## 14. References

1. Carlsson, R., Nevzorova, T. (2025). "Internet of Materials – A concept for circular material traceability". Cleaner Engineering and Technology, 25, 100911. https://doi.org/10.1016/j.clet.2025.100911
    
2. W3C. (2018). "ActivityPub". W3C Recommendation. https://www.w3.org/TR/activitypub/
    
3. W3C. (2020). "JSON-LD 1.1". W3C Recommendation. https://www.w3.org/TR/json-ld11/
    
4. IETF. (2014). "RFC 7231: Hypertext Transfer Protocol (HTTP/1.1): Semantics and Content". https://tools.ietf.org/html/rfc7231
    
5. IETF. (1997). "RFC 2119: Key words for use in RFCs to Indicate Requirement Levels". https://www.ietf.org/rfc/rfc2119.txt
    
6. Bernstein, D. J. (2006). "Curve25519: new Diffie-Hellman speed records". Public Key Cryptography - PKC 2006. pp. 207–228.

7. European Parliament and Council. (2024). "Regulation (EU) 2024/1781 on ecodesign requirements for sustainable products (ESPR)". https://eur-lex.europa.eu/eli/reg/2024/1781/oj/eng

8. UN/CEFACT. (2024). "United Nations Transparency Protocol (UNTP) — Digital Product Passport". https://uncefact.github.io/spec-untp/

9. German Federal Government. (2024). "National Circular Economy Strategy (Nationale Kreislaufwirtschaftsstrategie — NKWS)". https://www.bundesumweltministerium.de/en/topics/circular-economy/circular-economy-strategy
    

---

## Appendix A: JSON-LD Context

The canonical JSON-LD context for v0.3.0 is published at:

`https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.3.0.jsonld`

The earlier contexts remain available and unchanged at:

`https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.2.0.jsonld`
`https://loop.urbnia.com/projects/loop-protocol/contexts/loop-v0.1.1.jsonld`

Implementations MUST treat the published context files as the source of truth.
This appendix is intentionally brief to avoid drift between the specification text and the published context files.

Key properties of the v0.3.0 context:

- It holds every term of the v0.2.0 context and adds the terms of the 0.3.0 fields; terms without an explicit mapping expand through `@vocab`
- It sets `@vocab` to the LOOP terms namespace so additive fields expand predictably
- It types the date-time fields of settlement, voting and peer records, which were plain text in v0.2.0, and the calendar days of `shipment` and `battery`
- It types references to other records (`material_id`, `product_id`, `offer_id`, `match_id`, `material_ids`, `predecessor_id`) as links, which were plain text in v0.2.0

All LOOP identifiers -- context URLs, the `@vocab` terms namespace
(`https://loop.urbnia.com/projects/loop-protocol/terms/`) and schema `$id`s --
live under `https://loop.urbnia.com/projects/loop-protocol/`. Term IRIs redirect to the glossary; there is no machine-readable vocabulary document yet.
Record identifiers are not IRIs. JSON-LD processors have to supply a base IRI when expanding (for example the `base` option set to the publishing node's `https://<host>/api/v1/`), because a remote context cannot set one. The typed references resolve against the same base.

---

## Appendix B: Change Log

### Version 0.3.0

- Added optional fields: `waste_status`, `waste_status_reference`, `traceability.official_refs`, `Transfer.shipment` and `ProductDNA.battery` (RFC-0007)
- Added six mineral material categories, also as LoopSignal keys
- Added the optional `distance_cost` rule to LoopSignalConfig (RFC-0008); the flat rule stays the default
- Product ids and vote categories are checked strictly for payloads that declare 0.3.0 or later; earlier payloads are unaffected
- Added the v0.3.0 JSON-LD context with typed dates and references

### Identifier namespace move (2026-10-14, protocol package 0.6.0)

- Context URLs, the `@vocab`/`loop:` terms namespace, schema `$id`s and every
  example moved from the former site hostname to `loop.urbnia.com`. Expanded
  term IRIs change accordingly; the former host only redirects.
- Specification version (0.2.0), schema versions and context file names are
  unchanged.

### Version 0.2.0 (2026-03-08)

- Unified all 10 schemas under v0.2.0 (eliminated v0.1.1/v1 split)
- Added comprehensive DPP extension fields (ESPR, UNTP, Battery Passport, PPWR, NKWS aligned)
- Added conformity claims model
- Added EPCIS event references and W3C VC pointers
- Completed JSON-LD context with all type and term mappings
- Fixed factual errors (Green Claims Directive withdrawal, BMUV URL)
- Clarified dual license (MIT for code, CC BY-SA 4.0 for prose)
- Established schema versioning policy (RFC-0003)
- Backend API paths aligned to `/api/v1/`
- Added ProductDNA schema (product-level DPP entity, ESPR Art. 9-10 aligned)
- Offer/Match/Transfer schemas now accept `product_id` as alternative to `material_id` (anyOf)
- Added product category enum (17 categories across furniture, building, electronics, textile, packaging, vehicle, equipment)
- Added ProductDNA term mappings to JSON-LD context

### Version 0.1.1 (2025-12-20)

- Minimal interop flow definition (MaterialDNA → Offer → Match → Transfer)
- JSON schemas for Offer, Match, Transfer, MaterialStatusUpdate, NodeHandshake
- Lab demo baseline with data minimization rules

### Version 0.1.0 (2025-05-27)

- Initial specification release
- Core protocol definition
- Basic federation support
- Reference calculations

---

_End of Specification_

_This specification is released under Creative Commons BY-SA 4.0. Code and schemas are released under the MIT license._
_Feedback and proposals: see the RFC process (`rfcs/`) and https://loop.urbnia.com/governance/_

<!-- agent-cycle-035: spec maintenance anchor -->
