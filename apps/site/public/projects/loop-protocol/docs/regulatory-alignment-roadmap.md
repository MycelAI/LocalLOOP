# Regulatory Alignment Roadmap

**Last verified:** 2026-12-23

localLOOP remains a lab-demo project with no public pilots or production deployments.
This roadmap is a compatibility plan, not a certification claim and not legal advice.

## Why this roadmap exists

LOOP needs to stay additive and interoperable as EU product, packaging, battery, and waste-traceability rules become more digital.
The immediate goal is to make payloads easier to extend without breaking existing lab integrations.

## Current baseline

- `v0.3.0` is the current baseline. It adds optional fields for waste status, waste shipments and used batteries to the optional passport fields of v0.2.0, which are informed by ESPR, UNTP, PPWR, Battery Passport and NKWS drafts. No alignment or conformity is claimed. `v0.1.1` payloads validate when they use the current context URL and `MAT-` prefixed ids (RFC-0003, Exceptions).
- Receivers should accept additive minor and patch releases when they can preserve or safely ignore unknown fields.
- Minimal interop payloads must stay free of personal contact data.
- Passport, classification, and traceability blocks are optional extension points, not required fields.

## Regulatory status

Grouped by legal status, not by importance. "Not found" and "not adopted" mean that no act
was found on the official pages on the day of the check; an act adopted since then would be
missing here. Informational only, not legal advice.

### Applies now

Single duties inside these acts can start later; the date is named where it does.

#### Waste shipments: DIWASS

- **Status:** applies. **Date:** May 21, 2026; green-listed waste September 1, 2027. **Checked:** December 23, 2026.
- Regulation (EU) 2024/1157 applies since 21 May 2026. DIWASS is mandatory for shipments
  under the notification procedure since that date. For green-listed waste (Annex VII
  documents), the Commission announced on 25 November 2026 that DIWASS use remains voluntary
  until 1 September 2027 and becomes mandatory from then. This rests on a common
  understanding with Member States. No amendment to the Regulation was found, and Article
  18(4) and Article 27 still contain the electronic duty.
- BMUKN's published guidance still names 1 January 2027, but it is dated 28 April 2026 and
  predates the November agreement.
- **What LOOP does and does not do:** `Transfer.waste_shipment_doc_ref` can hold a reference
  to a shipment document. LOOP does not file, check or replace one, and the backend's DIWASS
  mapper sends nothing.
- **Source:** https://environment.ec.europa.eu/news/eu-extends-digital-transition-waste-shipment-documents-2026-11-25_en · https://green-forum.ec.europa.eu/green-business/digital-waste-shipment-system-diwass_en · https://www.miljodirektoratet.no/aktuelt/fagmeldinger/2026/desember/diwass-for-gronnlistet-avfall/

#### Waste shipments: retention and deadlines

- **Status:** applies. **Date:** May 21, 2026. **Checked:** December 23, 2026.
- Under Regulation (EU) 2024/1157, retention is Article 20 and electronic exchange is
  Article 27. For Annex VII shipments, the information is kept in the Union for at least
  five years from the date of the recovery certificate under Article 18(9). Annex VII is
  completed no later than two working days before the shipment starts (actual quantity,
  carrier and container number may follow up to the start). Receipt is confirmed within two
  working days. The certificate is due no later than 30 days after recovery is completed and
  no later than one year after receipt.
- **What LOOP does and does not do:** `traceability.retention_until` and `document_refs` can
  carry the date and the references. LOOP does not calculate the date or enforce it.
- **Source:** https://eur-lex.europa.eu/eli/reg/2024/1157/oj/eng

#### Waste shipments: exports out of the EU

- **Status:** applies in stages. **Date:** July 30, 2026; November 21, 2026; May 21, 2027. **Checked:** December 23, 2026.
- Regulation (EU) 2026/1703, in force since 30 July 2026, only allows mixed municipal waste
  for recovery to keep being exported to Switzerland. Separately, exports of plastic waste
  under entry B3011 to non-OECD countries are banned since 21 November 2026, at least until
  21 May 2029. From 21 May 2027, exports of non-hazardous waste for recovery to non-OECD
  countries are prohibited except to countries on a Commission list and only for the waste
  types listed. The Commission announced the first list on 16 December 2026; its assessment
  found that 25 of 32 applicants could be included.
- **What LOOP does and does not do:** LOOP does not check whether an export is allowed.
- **Source:** https://environment.ec.europa.eu/topics/waste-and-recycling/waste-shipments_en · https://eur-lex.europa.eu/eli/reg/2026/1703/oj/eng

#### Battery waste codes

- **Status:** applies. **Date:** December 9, 2026. **Checked:** December 23, 2026.
- Commission Delegated Decision (EU) 2025/934 amends the List of Waste for battery-related
  waste. It applies from 9 December 2026: a corrigendum of 19 August 2025 (OJ L, 2025/90657)
  replaced the original date of 9 November 2026. Chapter 16 06 is replaced, 16 06 05 no
  longer exists, waste lithium-based batteries are 16 06 07* and municipal ones 20 01 43*,
  and codes 20 01 33* and 20 01 34 are deleted.
- The German implementing ordinance (BR-Drs. 766/26) was sent to the Bundesrat on 17
  December 2026 and is not yet approved or promulgated. It deletes 16 06 05, 20 01 33* and
  20 01 34, makes 16 06 04* hazardous, and adds among others 16 06 07* (lithium), 16 06 08*
  (nickel), 16 06 09* (zinc), 16 06 10* to 16 06 12 (sodium), 16 06 13* (mixed), 16 06 14*
  and 16 06 15 (other), 20 01 42*, 20 01 43* and 20 01 44.
- **What LOOP does and does not do:** `classification.ewc_code` carries the code without the
  asterisk and `passport.hazardous` the hazard status. LOOP does not check a code against
  the current list.
- **Source:** https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32025D0934 · https://eur-lex.europa.eu/eli/dec_del/2025/934/corrigendum/2025-08-19/oj/eng · https://dserver.bundestag.de/brd/2026/0766-26.pdf · https://boe.es/doue/2025/90657/L00001-00001.pdf

#### ESPR: unsold clothing and footwear

- **Status:** applies. **Date:** July 19, 2026. **Checked:** December 23, 2026.
- Since 19 July 2026, companies other than micro, small and medium-sized ones may not
  destroy unsold clothing, accessories and footwear listed in Annex VII of Regulation (EU)
  2024/1781. Medium-sized companies follow on 19 July 2030. Delegated Regulation (EU)
  2026/296 allows destruction in listed cases. One of them applies only if none of the
  grounds in points (a) to (g) applies, and the product was offered for donation for at
  least eight weeks, either directly to at least three suitable social economy entities in
  the Union or on an easily accessible page of the operator's own website, and was not
  accepted. Evidence must be kept for five years after destruction.
- **What LOOP does and does not do:** A LOOP `Offer` records what was offered and when. It
  is not a donation record under this rule, and LOOP does not claim that it would be
  accepted as evidence.
- **Source:** https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32026R0296

#### ESPR: Digital Product Passport registry

- **Status:** applies. **Date:** August 6, 2026. **Checked:** December 23, 2026.
- Implementing Regulation (EU) 2026/1778 of 16 July 2026 sets the rules for the digital
  product passport registry. It was published on 17 July 2026 and entered into force on the
  twentieth day after publication (6 August 2026). The Commission states that the registry
  has been operational since 20 July 2026. Registration data are deleted 10 years after
  registration unless Union law sets a specific duration for the passport.
- **What LOOP does and does not do:** LOOP does not register products. A payload can
  reference a passport by identifier and URL.
- **Source:** https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=OJ:L_202601778 · https://eur-lex.europa.eu/eli/reg_impl/2026/1778/oj/eng

#### Digital product passport standards

- **Status:** published; six of eight cited. **Date:** July 15, 2026. **Checked:** December 23, 2026.
- Six digital product passport standards (EN 18216, 18219, 18220, 18221, 18222 and 18223,
  all 2026) are cited in the Official Journal by Implementing Decision (EU) 2026/1736 and
  give presumption of conformity. EN 18239 and EN 18246 complete the series of eight. No
  Official Journal citation for these two was found on 23 December 2026.
- **What LOOP does and does not do:** LOOP has not been tested against these standards and
  claims no conformity with them.
- **Source:** https://genorma.com/en/standards/en-18246-2026 · https://eur-lex.europa.eu/eli/dec_impl/2026/1736/oj/eng

#### Packaging: labels and data carriers

- **Status:** applies; label duties start later. **Date:** August 12, 2026; labels from August 12, 2028. **Checked:** December 23, 2026.
- Regulation (EU) 2025/40 applies since 12 August 2026. The Article 12 labelling acts were
  due the same day; the Commission says it is still preparing them. The material label
  applies from 12 August 2028 or 24 months after the act enters into force, and the
  reusable-packaging label with QR code or similar data carrier from 12 February 2029 or 30
  months after, whichever is later in each case.
- **What LOOP does and does not do:** `passport.data_carrier_id` can hold any identifier a
  node already uses. LOOP defines no label and no data-carrier format. See
  [profiles/packaging](../profiles/packaging/README.md).
- **Source:** https://green-forum.ec.europa.eu/packaging-and-packaging-waste-regulation-implementation_en · https://eur-lex.europa.eu/eli/reg/2025/40/oj/eng

#### Construction products

- **Status:** applies; passport system pending. **Date:** January 8, 2026. **Checked:** December 23, 2026.
- Regulation (EU) 2024/3110 applies generally since 8 January 2026 and covers construction
  products, including used products. The construction passport system needs a delegated act
  under Article 75; none was found, and the Commission indicates Q2 2027. Manufacturers'
  passport duties start 18 months after that act enters into force.
- **What LOOP does and does not do:** The `building-*` product categories can describe
  reclaimed components. LOOP carries no declaration of performance and no construction
  passport.
- **Source:** https://eur-lex.europa.eu/eli/reg/2024/3110/oj/eng

#### Critical raw materials

- **Status:** applies (duty on Member States). **Date:** mid-June 2028 for national programmes. **Checked:** December 23, 2026.
- Implementing Regulation (EU) 2026/1116 of 26 May 2026 lists products, components and waste
  streams with relevant critical raw materials recovery potential under Article 26 of
  Regulation (EU) 2024/1252. Member States must adopt and implement circularity programmes
  within two years of its entry into force, that is by about mid-June 2028.
- **What LOOP does and does not do:** LOOP has no field for critical raw materials.
- **Source:** https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32026R1116 · https://eur-lex.europa.eu/eli/reg_impl/2026/1116/oj/eng

#### Right to repair

- **Status:** applies. **Date:** July 31, 2026. **Checked:** December 23, 2026.
- Directive (EU) 2024/1799 requires national repair rules to apply from 31 July 2026. The
  Commission must develop the common interface of the European repair platform by 31 July
  2027, and national platforms must be operational by the same date. Member States may
  extend their section to sellers of refurbished goods and community repair.
- The German act transposing Directive (EU) 2024/1799 (BGBl. 2026 I Nr. 212, promulgated 22
  July 2026) entered into force on 23 July 2026. Sales contracts concluded before 31 July
  2026 stay under the old rules. Manufacturers must repair goods from the product groups in
  Annex II of the Directive at the consumer's request, free of charge or for a reasonable
  price, as long as EU law requires them to keep the goods repairable (§§ 479a, 479b BGB).
  If a seller repairs a defect under the statutory warranty, the limitation period is
  extended once by twelve months (§ 475e(5) BGB).
- **What LOOP does and does not do:** `ProductDNA` records condition. LOOP carries no repair
  history and lists no repairers.
- **Source:** https://eur-lex.europa.eu/eli/dir/2024/1799/oj/eng · https://www.gesetze-im-internet.de/bgb/__479a.html · https://www.buzer.de/gesetz/17613/index.htm

#### Environmental claims to consumers

- **Status:** applies. **Date:** September 27, 2026. **Checked:** December 23, 2026.
- Directive (EU) 2024/825 required transposition by 27 March 2026 and application of
  national measures from 27 September 2026. It restricts, among other things, unsupported
  generic environmental claims by traders to consumers.
- Germany transposed Directive (EU) 2024/825 through the Third Act amending the UWG of 12
  February 2026 (BGBl. 2026 I Nr. 43, promulgated 19 February 2026); the main rules apply
  since 27 September 2026. Traders may not make generic environmental claims to consumers
  without proof of recognised excellent environmental performance, nor use sustainability
  labels that lack a certification scheme or public basis. For goods placed on the market
  before 27 September 2026 there is no exemption: § 15b UWG, linked to the Act of 22 October
  2026 (BGBl. 2026 I Nr. 322), only requires that claims for injunction be pursued in good
  faith and proportionately.
- **What LOOP does and does not do:** Fields such as `conformity_claims` and
  `verified_ratio` hold what a node declares. LOOP does not verify them, and they are not
  suitable as a consumer label.
- **Source:** https://eur-lex.europa.eu/eli/dir/2024/825/oj/eng · https://www.gesetze-im-internet.de/uwg_2004/BJNR141400004.html · https://www.recht.bund.de/bgbl/1/2026/43/VO.html

#### Data Act

- **Status:** applies. **Date:** September 12, 2025. **Checked:** December 23, 2026.
- Regulation (EU) 2023/2854 applies since 12 September 2025. Article 33 requires
  participants in data spaces that offer data or services to describe data structures,
  formats, vocabularies and code lists publicly and consistently. Article 36 sets
  requirements for smart contracts that execute data-sharing agreements. The pending Digital
  Omnibus proposal, COM(2025) 837, would delete Article 36.
- **What LOOP does and does not do:** Schemas, contexts and code lists are published openly.
  LOOP makes no statement about compliance with Article 33, and it has no smart contracts.
- **Source:** https://eur-lex.europa.eu/eli/reg/2023/2854/oj/eng · https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:52025PC0837

#### Crypto-assets (LoopCoin)

- **Status:** applies. **Date:** risk note for a draft design. **Checked:** December 23, 2026.
- Regulation (EU) 2023/1114 applies in full. LoopCoin as specified (backed by EUR, rate 1.0,
  reserve ratio 1.0) resembles an e-money token if it is transferred and stored using
  distributed ledger or similar technology. Such tokens may in principle be offered to the
  public only by an authorised credit or e-money institution that has notified and published
  a white paper. Narrow exemptions exist, including for small issuers and limited networks,
  but a white paper is still required. This is a risk note, not legal advice.
- **What LOOP does and does not do:** LoopCoin is a draft model. The lab backend issues,
  stores and transfers no units.
- **Source:** https://eur-lex.europa.eu/eli/reg/2023/1114/oj/eng

#### Germany: Circular Economy Act (KrWG)

- **Status:** applies. **Date:** in force, amended October 13, 2026. **Checked:** December 23, 2026.
- The KrWG is in force, last amended by Art. 3 of the Act of 13 October 2026 (BGBl. 2026 I
  Nr. 304). Public waste authorities must collect bulky waste so that preparation for reuse
  and recycling stay possible (§ 20(2)), and textiles separately since 1 January 2025. They
  draw up waste concepts and balances (§ 21). Waste disposal operators keep registers (§
  49), and holders of hazardous waste must provide records (§ 50). Private households are
  exempt from both. § 5 sets the criteria for the end of waste status.
- **What LOOP does and does not do:** `classification.ewc_code`, quantity and origin can
  describe an item. LOOP has no field that says whether an item is legally waste, and it
  keeps no statutory register.
- **Source:** https://www.gesetze-im-internet.de/krwg/BJNR021210012.html

#### Germany: preference for circular products (§ 45 KrWG)

- **Status:** applies to federal bodies. **Date:** in force. **Checked:** December 23, 2026.
- § 45 KrWG obliges federal authorities and bodies under federal supervision to prefer
  products that are, for example, made through preparation for reuse or recycling, or are
  durable, repairable, reusable or recyclable. This holds as far as the products are
  suitable, cause no unreasonable extra cost, leave sufficient competition and no other law
  stands against it. Defence and security contracts have a weaker duty to examine. Cities
  are not bound by § 45.
- **What LOOP does and does not do:** LOOP records can carry product data a buyer asks for.
  They prove nothing by themselves.
- **Source:** https://www.gesetze-im-internet.de/krwg/BJNR021210012.html

#### Germany: packaging (VerpackDG)

- **Status:** applies. **Date:** August 12, 2026. **Checked:** December 23, 2026.
- The Verpackungsrecht-Durchführungsgesetz (VerpackDG, BGBl. 2026 I Nr. 207, promulgated 17
  July 2026) has been in force since 12 August 2026 and replaced the VerpackG. Producers
  must register with the Zentrale Stelle Verpackungsregister before first making packaging
  available (§ 6) and submit data reports (§ 9).
- **What LOOP does and does not do:** LOOP has no field for a producer registration and does
  not check one.
- **Source:** https://www.gesetze-im-internet.de/verpackdg/BJNR0CF0B0026.html · https://www.recht.bund.de/bgbl/1/2026/207/VO.html

#### Germany: batteries (BattDG)

- **Status:** applies. **Date:** October 7, 2025. **Checked:** December 23, 2026.
- The Batterierecht-Durchführungsgesetz (BattDG, BGBl. 2025 I Nr. 233) has been in force
  since 7 October 2025 and was amended on 25 November 2025. Producers must be registered
  before making batteries available (§§ 4, 5), and end users must hand in waste batteries
  separately (§ 6). Under Regulation (EU) 2023/1542, an operator that first makes available
  a battery resulting from preparation for reuse, repurposing or remanufacturing counts as
  its producer and has extended producer responsibility.
- **What LOOP does and does not do:** `passport.economic_operator_id` can name the
  responsible operator. LOOP does not check a registration.
- **Source:** https://www.gesetze-im-internet.de/battdg/BJNR0E90B0025.html

#### Germany: electrical equipment (ElektroG)

- **Status:** applies. **Date:** in force, amended November 25, 2025. **Checked:** December 23, 2026.
- The ElektroG is in force, last amended by the Act of 25 November 2025 (BGBl. 2025 I Nr.
  286). At the collection point, separating waste devices and taking them out of the
  containers later is prohibited (§ 14(4)). There are three routes for reuse: used devices
  that are not waste may be separated at the collection point for reuse; waste devices may
  be passed to a certified first-treatment facility under a cooperation agreement (§ 17b);
  and an authority that has opted to manage a collection group itself may separate devices
  in that group (§ 14(5)).
- **What LOOP does and does not do:** The municipal reuse-depot scenario covers items taken
  in before they become waste. LOOP does not model the three routes.
- **Source:** https://www.gesetze-im-internet.de/elektrog_2015/BJNR173910015.html · https://www.gesetze-im-internet.de/elektrog_2015/__14.html

#### Germany: mineral substitute building materials (ErsatzbaustoffV)

- **Status:** applies. **Date:** August 1, 2023; amended November 19, 2026. **Checked:** December 23, 2026.
- The Ersatzbaustoffverordnung has been in force since 1 August 2023; its latest technical
  change is of 19 November 2026 (BGBl. 2026 I Nr. 352, published 24 November 2026). § 25
  requires a signed delivery note that travels with mineral substitute building materials:
  supplier, material and class, waste code, testing body, tonnes and date, grain size and
  carrier. The user adds a cover sheet, the processor keeps copies for five years, and the
  landowner keeps the documents as long as the material stays installed. A wider amendment
  is only a ministry draft of July 2026; comments closed on 6 August 2026.
- **What LOOP does and does not do:** A LOOP record is not a delivery note under § 25 and
  does not replace one.
- **Source:** https://www.gesetze-im-internet.de/ersatzbaustoffv/BJNR259810021.html · https://www.gesetze-im-internet.de/ersatzbaustoffv/__25.html

#### Germany: commercial waste (GewAbfV)

- **Status:** applies. **Date:** in force, amended July 13, 2026. **Checked:** December 23, 2026.
- The Gewerbeabfallverordnung is in force, last changed by the Act of 13 July 2026 (BGBl.
  2026 I Nr. 207). Commercial waste producers must collect fractions separately and document
  this, including a statement by the taker with name, address, mass, recovery type and
  intended destination (§ 3(3)). § 8 sets the same for ten construction and demolition
  fractions; the documentation duty does not apply to projects with up to 10 m3 of waste.
  The amendment in BR-Drs. 60/25 has not been approved by the Bundesrat.
- **What LOOP does and does not do:** A `Transfer` holds parties, quantity and date. It is
  not the statement the ordinance requires.
- **Source:** https://www.gesetze-im-internet.de/gewabfv_2017/BJNR089600017.html

#### Germany: records for hazardous waste (NachwV)

- **Status:** applies. **Date:** in force, amended April 28, 2022. **Checked:** December 23, 2026.
- The Nachweisverordnung is in force, last amended on 28 April 2022. Producers, carriers and
  disposers of hazardous waste must transmit records electronically with a qualified
  electronic signature (§ 17). Producers with no more than two tonnes of hazardous waste per
  year are exempt from the records, but the duty to keep transfer notes (Übernahmescheine)
  remains (§ 2(2)). Register entries are kept for three years (§ 25(1)). LOOP can store the
  official numbers but is not a record system under this law.
- **What LOOP does and does not do:** `traceability.document_refs` can hold official
  numbers. LOOP creates, signs and transmits no such record.
- **Source:** https://www.gesetze-im-internet.de/nachwv_2007/BJNR229810006.html · https://www.gesetze-im-internet.de/nachwv_2007/__17.html

#### Germany: public procurement

- **Status:** applies. **Date:** July 1, 2026. **Checked:** December 23, 2026.
- The act to speed up public procurement (BGBl. 2026 I Nr. 137, promulgated 18 May 2026) has
  been in force since 1 July 2026. Award criteria may cover environmental and life-cycle
  aspects if linked to the subject of the contract (§ 127(3) GWB). § 58(2) VgV also lists
  aspects of digital sovereignty as a possible award criterion. The direct-award limit of
  EUR 50,000 applies to federal contracts, not to cities. Tenders must be product-neutral (§
  31(6) VgV); naming a product is allowed only as a justified exception with 'or
  equivalent'.
- **What LOOP does and does not do:** LOOP publishes an open, documented interface. A tender
  must not name LOOP as a requirement.
- **Source:** https://www.bundesregierung.de/breg-de/aktuelles/oeffentliche-vergabe-2376854 · https://www.gesetze-im-internet.de/vgv_2016/__58.html

### Adopted, main duties start later

#### Battery passport

- **Status:** adopted. **Date:** February 18, 2027. **Checked:** December 23, 2026.
- From 18 February 2027, each LMT battery, each industrial battery above 2 kWh and each
  electric vehicle battery placed on the market or put into service must have a battery
  passport (Article 77 of Regulation (EU) 2023/1542). The implementing act on who counts as
  having a legitimate interest and what those persons may access was due by 18 August 2026.
  It was not found on 23 December 2026, and the Commission now indicates Q1 2027.
- **What LOOP does and does not do:** `passport.passport_id` and `passport_url` can
  reference a passport. LOOP does not create one and does not implement its access rules.
  See [profiles/battery](../profiles/battery/README.md).
- **Source:** https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023R1542 · https://eur-lex.europa.eu/eli/reg/2023/1542/oj/eng

#### Battery passport: access groups and second life

- **Status:** adopted. **Date:** February 18, 2027. **Checked:** December 23, 2026.
- Battery passport access is split by audience, not cumulative: public data; model data for
  persons with a legitimate interest and authorities; test reports only for notified bodies,
  market surveillance authorities and the Commission; individual-battery data only for
  persons with a legitimate interest. A re-used, repurposed or remanufactured battery gets a
  new passport linked to the original. When a battery becomes waste, responsibility passes
  to the producer, the producer responsibility organisation or the waste management
  operator. The passport ceases to exist after recycling.
- **What LOOP does and does not do:** `passport.visible_to` is a simpler, cumulative label
  and does not map one to one to these groups. LOOP cannot link a new passport to the
  original yet. See [Access-Scope Model](access-scope-model.md).
- **Source:** https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023R1542

#### Batteries: due diligence and recycled content

- **Status:** adopted. **Date:** August 18, 2027; August 18, 2028 at the earliest; August 18, 2031. **Checked:** December 23, 2026.
- Battery due diligence duties start on 18 August 2027 (Regulation (EU) 2025/1561).
  Recycled-content documentation starts on 18 August 2028 or 24 months after the methodology
  act enters into force, whichever is later. That act was still a draft when last checked,
  so 2028 is the earliest date. Minimum shares apply from 18 August 2031 (16 % cobalt, 85 %
  lead, 6 % lithium, 6 % nickel) and rise from 18 August 2036 (26 %, 85 %, 12 %, 15 %). An
  act signed on 16 December 2026 but not found in the Official Journal would raise the due
  diligence turnover threshold from EUR 40 million to EUR 200 million. The final and
  proposed texts read here do not change the passport date of 18 February 2027.
- **What LOOP does and does not do:** `traceability.due_diligence_ref` holds a reference.
  `recycled_content_percent` is one figure and cannot express shares per metal.
- **Source:** https://data.consilium.europa.eu/doc/document/PE-49-2026-REV-1/en/pdf · https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023R1542

#### Packaging: authorised representative for small producers

- **Status:** published. **Date:** December 26, 2026. **Checked:** December 23, 2026.
- Regulation (EU) 2026/2859 of 18 December 2026 was published on 23 December 2026 and enters
  into force on 26 December 2026. It suspends, until 1 January 2032, the duty in Article
  45(3) of Regulation (EU) 2025/40 to appoint an authorised representative in another Member
  State, for producers established in the Union that make less than 1 tonne of packaging per
  calendar year available there. Other producer responsibility duties continue.
- **What LOOP does and does not do:** No LOOP function is affected.
- **Source:** https://eur-lex.europa.eu/eli/reg/2026/2859/oj/eng

#### Waste Framework Directive: textiles and food waste

- **Status:** in force, to be transposed. **Date:** June 17, 2027; April 17, 2028; December 31, 2030. **Checked:** December 23, 2026.
- Directive (EU) 2025/1892 is in force and must be transposed by 17 June 2027. Producer
  responsibility schemes for textiles must exist by 17 April 2028. Separately collected used
  textiles, textile-related and footwear products are waste on collection, unless handed
  over directly by the end user and professionally assessed at the collection point as fit
  for re-use by a re-use operator or social economy entity. Member States must cut food
  waste by 31 December 2030: 10 % in processing and manufacturing, 30 % per capita in
  retail, food service and households, compared with the 2021-2023 average.
- **What LOOP does and does not do:** LOOP has categories for textiles and food waste. It
  has no field for waste status or for the assessment at the collection point.
- **Source:** https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=OJ:L_202501892 · https://eur-lex.europa.eu/eli/dir/2025/1892/oj/eng

#### End-of-life vehicles

- **Status:** in force, applies later. **Date:** September 1, 2028. **Checked:** December 23, 2026.
- Regulation (EU) 2026/1738 on vehicle design and end-of-life vehicles is in force since 13
  August 2026 and applies generally from 1 September 2028. Directive 2000/53/EC is repealed
  on that date, with some provisions continuing for longer. A digital vehicle passport is
  required for vehicles placed on the market from 1 September 2032. New vehicle types
  approved from 1 September 2032 need at least 15 % recycled plastic, and from 1 September
  2036 at least 25 %.
- **What LOOP does and does not do:** The `vehicle-parts` category can describe a part. LOOP
  carries no vehicle passport.
- **Source:** https://eur-lex.europa.eu/eli/reg/2026/1738/oj/eng

### Passed by parliament, not promulgated

#### Germany: act replacing the Abfallverbringungsgesetz

- **Status:** not in force. **Date:** adopted by the Bundestag on December 17, 2026. **Checked:** December 23, 2026.
- The Bundestag adopted the act replacing the Abfallverbringungsgesetz on 17 December 2026
  (BT-Drs. 21/8866, 21/9649, 21/9925). The text provides for Bundesrat consent. The item was
  not on the Bundesrat agenda of 18 December 2026, and no promulgation was found up to 23
  December 2026, so the 2007 Act still applies. The new act enters into force the day after
  promulgation. Operators without an EORI-type identifier are identified in the EU system
  first by the bundeseinheitliche Wirtschaftsnummer; the § 28 NachwV number is only the
  fallback identifier and the registration number for connected systems.
- **What LOOP does and does not do:** `traceability.source_operator_id` holds an operator
  number as text. LOOP does not check which numbering scheme it follows.
- **Source:** https://www.bundestag.de/dokumente/textarchiv/2026/kw45-de-abfallverbringungsgesetz-1225108 · https://www.bundesrat.de/SharedDocs/TO/1071/to-node.html

### Proposal, draft or planned act: not law

Nothing in this section creates a duty today.

#### Circular Economy Act

- **Status:** proposal, not law. **Date:** December 15, 2026. **Checked:** December 23, 2026.
- Proposal only, not law: on 15 December 2026 the Commission proposed a regulation on the
  circular economy, COM(2026) 1162, 2026/0399(COD). As proposed, clients of large
  construction works (generally at least 1 000 m2 of affected floor area, or 1 000 m3 of
  material for civil engineering) would upload pre-demolition audits, and later
  pre-renovation audits, to national digital platforms at least three weeks before works
  start. The data would be public, machine-readable and searchable until six months after
  the estimated completion. Demolition audits would start three years after entry into force
  and renovation audits five years after. Public buyers would give the share of used
  furniture and refurbished ICT devices at least 30 % of award points.
- The accompanying communication is COM(2026) 1161.
- **What LOOP does and does not do:** LOOP does not implement pre-demolition audits. The lab
  scenarios may explore the idea with public data.
- **Source:** https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:52026PC1162 · https://data.consilium.europa.eu/doc/document/ST-17334-2026-INIT/en/pdf

#### Waste Framework amendment in the same package

- **Status:** proposal, not law. **Date:** December 15, 2026. **Checked:** December 23, 2026.
- Proposal only, not law: COM(2026) 1165, 2026/0397(COD), of 15 December 2026 would amend
  Directives 2006/21/EC and 2008/98/EC. As proposed, charges for mixed municipal waste would
  have to vary by weight or volume from 24 months after the transposition date, and at least
  40 % (2035) and 65 % (2045) of separately collected bio-waste would go to biogas,
  biomethane or other bio-based substances rather than only composting.
- **What LOOP does and does not do:** No LOOP function is affected.
- **Source:** https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:52026PC1165

#### Electrical and electronic waste

- **Status:** proposal, not law. **Date:** December 15, 2026. **Checked:** December 23, 2026.
- Proposal only, not law: COM(2026) 1163, 2026/0398(COD), of 15 December 2026 would replace
  Directive 2012/19/EU with a regulation applying two years after entry into force.
  Directive 2012/19/EU remains in force.
- **What LOOP does and does not do:** The `ewaste-*` and `electronics-*` categories refer to
  the Directive in force.
- **Source:** https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:52026PC1163

#### European Product Act

- **Status:** proposal, not law. **Date:** December 10, 2026. **Checked:** December 23, 2026.
- Proposal only, not law: COM(2026) 1184, 2026/0390(COD), of 10 December 2026 would set
  common rules for product compliance, accreditation and market surveillance, including
  general rules for digital product passports. It would generally apply four years after
  entry into force, with exceptions.
- **What LOOP does and does not do:** LOOP's passport fields are drafts and not tied to this
  text.
- **Source:** https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:52026PC1184

#### Public Procurement Act

- **Status:** proposal, not law. **Date:** September 9, 2026. **Checked:** December 23, 2026.
- Proposal only, not law: COM(2026) 590, 2026/0265(COD), of 9 September 2026 would replace
  Directives 2014/23/EU, 2014/24/EU and 2014/25/EU with one regulation on public contracts
  and concessions and amend several circular economy acts.
- **What LOOP does and does not do:** No LOOP function is affected.
- **Source:** https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:52026PC0590

#### ESPR: iron and steel

- **Status:** planned, not law. **Date:** indicative Q4 2026. **Checked:** December 23, 2026.
- Regulation (EU) 2024/1781 is in force since 18 July 2024. No adopted delegated act on iron
  and steel was found on 23 December 2026. The Commission's indicative timeline still says
  Q4 2026. After adoption of an ESPR delegated act, operators get a transition period of at
  least 18 months.
- **What LOOP does and does not do:** LOOP defines no steel-specific passport fields.
- **Source:** https://single-market-economy.ec.europa.eu/single-market/digital-product-passport_en · https://single-market-economy.ec.europa.eu/single-market/digital-product-passport/iron-steel_en

#### ESPR: textiles

- **Status:** planned, not law. **Date:** indicative Q4 2027. **Checked:** December 23, 2026.
- No ESPR delegated act for textiles has been adopted. The Commission's indicative plan is
  Q4 2027, with a transition period of at least 18 months after adoption.
- **What LOOP does and does not do:** LOOP defines no textile-specific passport fields.
- **Source:** https://single-market-economy.ec.europa.eu/single-market/digital-product-passport_en

#### Germany: reuse duties for public waste authorities (§ 20a KrWG)

- **Status:** ministry draft, not law. **Date:** June 2026; revised November 11, 2026. **Checked:** December 23, 2026.
- Draft only (ministry draft of June 2026, not adopted): a new § 20a KrWG would oblige
  public waste authorities from 1 January 2033 to accept usable items at recycling centres
  or other suitable places, to offer pickup, and to provide or link to a digital offer for
  reuse. They would keep items separate from waste, offer them for reuse and, from 1 January
  2034, report yearly quantities to the Umweltbundesamt. Details would follow in an
  ordinance by 31 December 2030. The hearing closed on 7 August 2026, and a further
  developed draft is to reach the cabinet by January 2027. The directive's transposition
  deadline is 17 June 2027.
- According to a law-firm analysis, the ministry's revised draft (version of 11 November
  2026) keeps the § 20a duties on acceptance and the digital offer from 2033 and the yearly
  report from 2034, now measured as mass put to reuse. Pickup of usable items moves to a
  'should' rule in § 20b without its own start date, so it would take effect with the
  amending act. Waste container labelling would apply from 1 January 2030. The ordinance is
  due by the end of 2030. The general duty of care for goods would be removed and a separate
  one for food added. Still a draft.
- **What LOOP does and does not do:** The municipal reuse-depot scenario in the lab demo is
  illustrative. LOOP produces no annual report.
- **Source:** https://www.bundesumweltministerium.de/GE1111 · https://www.bundesumweltministerium.de/fileadmin/Daten_BMU/Download_PDF/Glaeserne_Gesetze/21._LP/krwg/refe_krwg_bf.pdf · https://www.gleisslutz.com/de/know-how/novelle-des-kreislaufwirtschaftsgesetzes-ueberarbeiteter-referentenentwurf-neue-recyclingoptionen-abgeschwaechte

#### Germany: textile producer responsibility

- **Status:** planned, not law. **Date:** key points of March 27, 2026. **Checked:** December 23, 2026.
- Planned law: Germany intends to transpose the textile rules of Directive (EU) 2025/1892
  through a new Textilgesetz by 17 June 2027. Only a key-points paper of 27 March 2026
  exists (comments closed 24 April 2026). According to the trade press of 11 December 2026,
  the ministry draft is expected in early 2027. The paper foresees producer registration,
  producer responsibility organisations and a 70 percent collection rate. Second-hand shops,
  social department stores and clothing banks are initially outside as far as their items
  are not waste.
- **What LOOP does and does not do:** No LOOP function is affected.
- **Source:** https://www.bundesumweltministerium.de/DL3478

### Policy programme, standard or abandoned proposal

None of these is a legal duty.

#### Germany: National Circular Economy Strategy and action programme

- **Status:** policy, not law. **Date:** June 3, 2026. **Checked:** December 23, 2026.
- On 3 June 2026 the Federal Cabinet adopted an action programme for the National Circular
  Economy Strategy: twelve measures to the end of 2027, with EUR 260 million planned until
  2029 and a further EUR 305 million for 2027 to 2030 from the Climate Action Programme
  2026. All measures are subject to funding. It announces a Circular Economy Information
  Ecosystem (CEIS) for interoperable data exchange and a guide on buying refurbished
  furniture and IT equipment. It is policy, not law, and creates no duty.
- **What LOOP does and does not do:** The themes overlap with LOOP's goals. There is no
  endorsement, funding or participation.
- **Source:** https://www.bundesumweltministerium.de/fileadmin/Daten_BMU/Download_PDF/Abfallwirtschaft/aktionsprogramm_nkws_bf.pdf · https://www.bundesumweltministerium.de/PM11781

#### UN Transparency Protocol (UNTP)

- **Status:** voluntary specification, before version 1.0. **Date:** version 0.7.0. **Checked:** December 23, 2026.
- The UN Transparency Protocol has not reached version 1.0. Public review has closed and the
  team is processing comments. Version 0.7.0 is marked suitable for pilots and 0.6.0 is no
  longer maintained. No release date is given.
- **What LOOP does and does not do:** Some LOOP passport and claim fields are loosely
  inspired by UNTP. They are LOOP's own simplified design, not a field-for-field mirror and
  not a conformance claim.
- **Source:** https://untp.unece.org/docs/specification/ · https://untp.unece.org/versions

#### Green Claims Directive

- **Status:** never adopted. **Date:** listed for withdrawal on November 4, 2026. **Checked:** December 23, 2026.
- The Green Claims Directive, COM(2023) 166, was never adopted. The Commission's 2027 work
  programme of 4 November 2026 lists it for withdrawal and says it intends to withdraw the
  listed proposals within six months. The formal withdrawal was not found on 23 December
  2026.
- **What LOOP does and does not do:** No LOOP function is affected.
- **Source:** https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:52026DC0710 · https://oeil.europarl.europa.eu/oeil/en/procedure-file?reference=2023/0085(COD)

## City action timeline

The table below maps key regulation milestones to concrete planning checkpoints for city infrastructure owners. Dates are operative dates, not political agreement dates. This is informational only — not legal advice.

| Regulation | What applies | Operative date | City planning action |
|:-----------|:-------------|:---------------|:---------------------|
| DIWASS (WSR 2024/1157 Art. 27) | Electronic processing of cross-border waste shipment documents | **May 21, 2026 (now active)** for notified shipments; **September 1, 2027** for green-listed waste (Annex VII) | Confirm waste operators can submit and retrieve electronic shipment documents; Annex VII shipments may still use paper until September 1, 2027. Keep the documents at least five years (Art. 20) |
| PPWR (EU) 2025/40 | Packaging and packaging waste rules | **August 12, 2026 (now active)**; labels from August 12, 2028 at the earliest | Identify packaging categories in city procurement scope. The Art. 12 label and data-carrier act was not adopted when last checked: do not commit to a specific format yet |
| Green claims (Dir. (EU) 2024/825) | Sustainability claims presented to consumers | **September 27, 2026 (now active)** | Review city-published material-flow or circularity statistics against the tightened substantiation rules |
| ESPR DPP: iron and steel, textiles, aluminium, furniture | Digital Product Passports (first delegated acts) | **None adopted yet**; indicative Q4 2026 for iron and steel, 2027 for textiles and aluminium, 2028 for furniture, plus at least 18 months of transition | Assess procurement volumes for these categories. ProductDNA has optional draft passport fields that can be extended; no alignment is claimed |
| Battery Passport (EU) 2023/1542 | Digital passports for EV, light means of transport, and industrial batteries above 2 kWh | **February 18, 2027** | Audit city fleet and depots for in-scope battery categories; make sure asset systems can store battery passport IDs. The act on access rights is overdue; the Commission indicates Q1 2027 |
| Textile collection and producer responsibility (Dir. (EU) 2025/1892) | Producer responsibility for textiles; separately collected textiles are waste on collection unless assessed as fit for re-use | **June 17, 2027** (transposition), **April 17, 2028** (schemes) | Check how textile collection points assess and record items fit for re-use |

## Delivery plan

### Horizon 1: now to 90 days — complete

- Accept `application/ld+json` end-to-end in the backend.
- Remove PII-bearing fields from minimal interop payloads.
- Publish canonical versioned schema paths in the site mirror.
- Expand the JSON-LD context so additive fields expand predictably.
- Add sync and validation checks so protocol, backend copies, and site mirrors cannot silently drift.

### Horizon 2: 3 to 12 months — initial pass complete

- Introduce profile-based extension guidance for battery, packaging, and waste-shipment use cases (v0.2.0 provides optional fields informed by UNTP as a starting point). See [profiles/battery](../profiles/battery/README.md), [profiles/packaging](../profiles/packaging/README.md), [profiles/waste-shipment](../profiles/waste-shipment/README.md).
- Model access scopes for public, operator, and regulator-visible passport data. See [Access-Scope Model](access-scope-model.md) and the new `passport.visible_to` field (material-dna, product-dna, transfer schemas).
- Add retention-policy and evidence-reference guidance for transfer and status events. See [Retention and Evidence Guidance](retention-and-evidence-guidance.md); `localloop-backend`'s append-only evidence log now records a `status-updated` event for `MaterialStatusUpdate`, closing a gap where status changes reached only the mutable SSE feed.
- Map current LOOP categories to product and waste classifications without freezing product-specific delegated-act structures too early. See [Category-Classification Mapping](category-classification-mapping.md).

This pass is deliberately guidance- and metadata-only: no `schema_version` bump, no new
required fields, no `@context` change. All additions are optional properties inside
existing `additionalProperties: true` blocks, so v0.1.1 and v0.2.0 payloads that predate
this work remain valid without modification. Conformance tests for these three profiles
were added under Horizon 3 (see below).

### Horizon 3: 12 to 24 months — initial pass complete

- Add conformance tests for profile-specific extensions: `battery`, `packaging`, and
  `waste-shipment` each now have a scoped conformance harness (`npm run
  conformance:battery` / `:packaging` / `:waste-shipment`) checking that profile's own
  documented field-usage claims — schema shape plus one or two grounded cross-field rules —
  against the core v0.2.0 schemas. This is profile-specific conformance, not full LOOP
  conformance (see [profiles/core-dp](../profiles/core-dp/README.md) for that) and not a
  regulatory-compliance claim. See
  [profiles/battery/conformance](../profiles/battery/conformance/README.md),
  [profiles/packaging/conformance](../profiles/packaging/conformance/README.md), and
  [profiles/waste-shipment/conformance](../profiles/waste-shipment/conformance/README.md).
  Conformance for additive patch-release behavior itself (v0.1.1/v0.2.0 payload interop)
  continues to be covered by the existing example/schema validation in
  `scripts/validate-schemas.js`, run via `npm test`.
- Prototype an adapter layer for DIWASS specifically, ahead of Battery Passport or ESPR DPP,
  since DIWASS is the only regime tracked in this roadmap with a live (if access-gated)
  published API. `localloop-backend`'s `src/adapters/diwass/` maps LOOP `Transfer`/
  `MaterialDNA` waste-shipment fields to and from DIWASS-shaped document types (notification,
  movement, Annex VII reference, treatment-completion certificate) per the ID-format and role
  rules in Commission Implementing Regulation (EU) 2025/1290 Articles 10, 13, 14, and 15. This
  is a data-shape prototype only, with **no live transport**: DIWASS's API is SOAP/XML
  (Annex II), gated behind an existing DIWASS operator registration plus Commission
  Helpdesk-mediated credential issuance. The adapter does not attempt a network
  integration. Battery Passport and ESPR DPP adapters remain deliberately un-built: they
  wait for the Battery Regulation's act on access rights and for the first ESPR
  product-group delegated act. See the status sections above.
- Add reusable-packaging and municipal-reuse scenarios to lab flows: `localloop-backend`'s
  `lab:demo` (`scripts/simulate-lab.ts`) now includes a reusable-packaging pooling-cycle flow
  (PPWR-tagged `ProductDNA`, see [profiles/packaging](../profiles/packaging/README.md)) and a
  municipal reuse-depot flow tied to the German National Circular Economy Strategy
  rather than a specific EU passport regime; `localloop-site`'s DEMO City page documents both
  as illustrative lab scenarios.

As with Horizon 2, this pass stays additive: no `schema_version` bump, no new required
fields, no `@context` change, and no new profile schemas — the three conformance harnesses
and the DIWASS adapter validate and map existing v0.2.0 optional fields; they do not add any.

### Horizon 4: 24 months and beyond

- Track product-specific delegated acts and standards as they are adopted.
- Promote stable extension profiles into normative schema modules only when rules are sufficiently concrete.
- Add machine-readable evidence and verification models before making any compliance-facing product claims.

## Design guardrails

- Preserve backward compatibility by keeping v0.1.1 baseline payloads valid, within the exceptions that
  [RFC-0003](../rfcs/0003-schema-versioning-policy.md) lists (context address and record IDs).
- Preserve forward compatibility by allowing additive patch-line versions and unknown extension fields.
- Keep regulated or sensitive attributes optional until a delegated act or standard makes them precise enough to model safely.
- Avoid embedding personal data in shared protocol payloads.
- Separate interoperability readiness from legal compliance claims in every public-facing document.

## Official sources

Each entry above names its own sources. The main acts and official overview pages:

- ESPR Regulation (EU) 2024/1781: https://eur-lex.europa.eu/eli/reg/2024/1781/oj/eng
- ESPR Working Plan 2025-2030: https://environment.ec.europa.eu/publications/ecodesign-sustainable-products-and-energy-labelling-working-plan-2025-2030_en
- ESPR product-group delegated-act status and DPP Registry: https://single-market-economy.ec.europa.eu/single-market/digital-product-passport_en
- Commission Implementing Regulation (EU) 2026/1778 (DPP Registry): https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=OJ%3AL_202601778
- Commission Implementing Decision (EU) 2026/1736 (CEN/CENELEC DPP standards): https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32026D1736
- Batteries Regulation (EU) 2023/1542: https://eur-lex.europa.eu/eli/reg/2023/1542/oj/eng
- Critical raw materials due-diligence postponement, Regulation (EU) 2025/1561: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32025R1561
- Packaging and Packaging Waste Regulation (EU) 2025/40: https://eur-lex.europa.eu/eli/reg/2025/40/oj/eng
- PPWR application-date notice: https://environment.ec.europa.eu/news/new-eu-rules-packaging-enter-application-2026-08-11_en
- PPWR Guidance Notice C/2026/3084: https://eur-lex.europa.eu/eli/C/2026/3084/oj/eng
- Waste Shipment Regulation (EU) 2024/1157: https://eur-lex.europa.eu/eli/reg/2024/1157/oj/eng
- DIWASS go-live notice: https://environment.ec.europa.eu/news/new-waste-shipment-regulation-and-diwass-platform-go-live-2026-05-21_en
- DIWASS transition for green-listed waste, extended to September 1, 2027: https://environment.ec.europa.eu/news/eu-extends-digital-transition-waste-shipment-documents-2026-11-25_en
- DIWASS overview: https://green-forum.ec.europa.eu/green-business/digital-waste-shipment-system-diwass_en
- Germany National Circular Economy Strategy: https://www.bundesumweltministerium.de/en/topics/circular-economy/circular-economy-strategy
- GDPR Regulation (EU) 2016/679: https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng
- Empowering Consumers for the Green Transition Directive (EU) 2024/825: https://eur-lex.europa.eu/eli/dir/2024/825/oj/eng
- Green Claims proposal COM(2023) 166 (listed for withdrawal, not law): https://eur-lex.europa.eu/legal-content/EN/HIS/?uri=CELEX:52023PC0166
- Directive (EU) 2024/825, national implementation measures tracker: https://eur-lex.europa.eu/legal-content/EN/NIM/?uri=oj%3AL_202400825
