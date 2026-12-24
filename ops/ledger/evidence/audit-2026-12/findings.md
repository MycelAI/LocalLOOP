# Audit of December 2026: outcome of every finding

158 findings were confirmed, worked through in the releases of 2026-12-24 and then each checked again against the code in a separate automated review. That review left some findings partly open; they were fixed afterwards, and those outcomes were set by the same automated agent that made the fix. That review does not replace the review by the owner that GOVERNANCE.md asks for.

| Outcome | Count |
| --- | --- |
| done | 151 |
| waiting | 4 |
| deviates | 3 |

`done`: fixed and checked. `deviates`: solved in another way than first proposed. `waiting`: needs the owner.

| Finding | Severity | Title | Outcome | Note |
| --- | --- | --- | --- | --- |
| `backend-correctness-01` | high | Every interest submission is copied in full (including unshared email) into a Valkey queue that nothing consumes by default | done | Jobs carry only an id and a timestamp. The old jobs were deleted from the live queue on 2026-12-24. Nightly dumps made before that expire by about 2027-01-07. |
| `backend-correctness-02` | high | lab:demo, lab:federation and seed:lab TRUNCATE all loop tables with no guard, on a host whose default .env is production | done |  |
| `ci-ops-06` | high | Published backup/restore runbook does not work: wrong credentials, dead rollback commands, and install steps that would break the live backup unit | done | Runbook rewritten. The in-place restore was tested on 2026-12-24 with a real backup in an isolated container, on a new server and over a damaged database: 58 tables identical ([evidence](restore-2026-12-24.md)). |
| `claims-governance-01` | high | Pilot-readiness claim expired 2026-12-04 but is still published in the present tense | done |  |
| `claims-governance-03` | high | DPIA misstates what the interest form collects and omits the queue copy, logs, backups, controller and data-subject rights | done | The DPIA now links to the privacy notice (0.6.3). Its own review stays with the owner. |
| `security-privacy-02` | high | Anonymous 1 MiB payloads are stored twice and replayed 100-200 at a time by the list routes of a 512 MB API container | done |  |
| `security-privacy-03` | high | No Impressum anywhere on a public site operated by a German UG | done |  |
| `security-privacy-04` | high | The interest form's privacy notice is a self-assessment that lacks the required information and any retention period | done |  |
| `site-vs-truth-01` | high | Site and docs give a superseded DIWASS date: paper for green-list shipments was extended from 31 Dec 2026 to 1 Sep 2027 | deviates | All dates are corrected. The paper flag is a fixed `false`, which is right for notifications, the only case the mapper builds. |
| `backend-correctness-03` | medium | One open SSE client blocks graceful shutdown until the 10 s force-exit, so the worker, queue and database pool are never closed | done |  |
| `backend-correctness-04` | medium | The Idempotency-Key record is written after the entity has committed, so a failure in between makes the retry fail or duplicate evidence | done |  |
| `backend-correctness-05` | medium | The offer quantity check compares bare numbers and ignores units | done |  |
| `backend-correctness-06` | medium | Malformed client input (NUL characters, year-0000 dates, a null cursor) returns 500, and the Core-DP body marks it retryable | done |  |
| `backend-correctness-07` | medium | Interest search runs on a materialised copy that is fully rebuilt on every POST and stays stale after a row is deleted or unlisted | done |  |
| `backend-correctness-08` | medium | Unknown offer_id or match_id returns 400, but the spec and openapi.json require 404 | done |  |
| `backend-correctness-09` | medium | A withdrawn material can be set back to available, although `withdrawn` is terminal in the spec | done |  |
| `backend-correctness-10` | medium | The two-node federation demo (`bun run lab:federation`) cannot succeed | done |  |
| `ci-ops-01` | medium | Backend CI on main is latently red: `bun audit` fails before any test runs, and no open PR clears it (includes merge order for the ten PRs) | deviates | Most dependency updates were combined in one PR instead of merged one by one. No open security alerts. |
| `ci-ops-02` | medium | Security alerting is blind to bun.lock: Dependabot sees only manifest ranges, its security jobs cannot run on the Bun trees, and Site CI has no audit | done |  |
| `ci-ops-03` | medium | The only required check never runs the backend test suite, so a PR with failing or unrun DB tests can be merged | done |  |
| `ci-ops-04` | medium | A broken migration makes the DB-backed tests skip instead of fail, so Backend CI can pass without testing the database | done |  |
| `ci-ops-05` | medium | Backups exist only on the production disk, are never verified, and no recurring restore drill exists | waiting | Backups are verified and a monthly restore drill runs (first pass 2026-12-24). A copy on another host needs an account from the owner. |
| `ci-ops-07` | medium | CI tests a different Bun and an unpinned PostGIS image than production runs | done |  |
| `ci-ops-09` | medium | Dependabot has stopped proposing Bun updates and never covers the digest-pinned container images | done |  |
| `ci-ops-10` | medium | Failed backups alert nobody, and monitoring never checks the public site or the edge | waiting | Alert unit and public address checks are installed. A webhook address and an external monitor need accounts from the owner. |
| `ci-ops-11` | medium | Branch protection does not apply to admins, although CLAUDE.md says it does | done | Branch protection applies to administrators since 2026-12-24. |
| `ci-ops-12` | medium | SECURITY.md and README.md name superseded releases as the latest supported versions | done | Fixed in 0.6.3 / 0.15.0 / 0.17.1; a check now compares badges, version table and compliance page with `package.json`. |
| `ci-ops-13` | medium | setup.sh installs and recommends the legacy bare-metal API unit that conflicts with the Docker deployment | done |  |
| `claims-governance-02` | medium | DPIA Lite and threat-model reviews lapsed on 2026-11-12, yet the site presents them as the current privacy notice and a 'living document' | done |  |
| `claims-governance-05` | medium | Threat model no longer matches the backend's protection of federation routes and the consent flow | done |  |
| `claims-governance-06` | medium | Solo-operator override is self-defeating: it leaves in force the §1 and §3 rules that block every release and high-risk claim | done | RFC-0006 (PR #47) names all six rules. It was enacted on 2026-12-24 without the full review period, as its status says. |
| `claims-governance-08` | medium | Site and RFC documents promise RFC review before adoption, but the breaking 0.6.0 identifier move had no RFC and broke RFC-0003; three process documents disagree | done |  |
| `claims-governance-09` | medium | Schemas, spec and roadmap say 'ESPR/UNTP/PPWR aligned' and 'ready' while the site says no ESPR alignment is claimed | done |  |
| `claims-governance-11` | medium | Regulatory status text is frozen at August/September 2026, and the FAQ contradicts the roadmap on PPWR and ESPR dates | done |  |
| `claims-governance-12` | medium | Battery waste codes 16 06 05 and 20 01 33/34 were deleted from the EU List of Waste, effective 9 December 2026 | done |  |
| `claims-governance-15` | medium | 'What is LOOP?' says LoopSignal and settlement have no route or data model while the live API serves both; the LoopCost page claims the opposite of the truth | done |  |
| `claims-governance-16` | medium | Site and README say nodes sign their messages; the lab checks only that a signature header is present | done |  |
| `claims-governance-17` | medium | 'Immutable', 'complete provenance trail' and 'anonymised metadata only' describe properties the system does not have | done |  |
| `claims-governance-18` | medium | Marketing headings imply city adoption and working infrastructure | done |  |
| `claims-governance-19` | medium | Nothing in CI catches expired claims, overdue reviews or prohibited 'aligned/ready' wording outside the archived org profile | done |  |
| `critic-01` | medium | Battery, packaging and waste-shipment conformance runs exit 0 when vectors are skipped or cite unknown requirements, so a typo silently disables them in the required gate | done |  |
| `security-privacy-01` | medium | The live node accepts anonymous protocol writes while the site says public registration is disabled; the switch that closes them also breaks the interest form | done |  |
| `security-privacy-06` | medium | "Removed on request" has no procedure, and a manual row delete leaves copies behind | waiting | The procedure and `interest:delete` exist. Open for the owner: decide on the unused files `apps/backend/data/interest.sqlite` and `data/minio` on the host. |
| `site-01` | medium | Button text, body links and teal chips fail WCAG 1.4.3 contrast site-wide | done | The remaining tinted elements were fixed in 0.17.1. |
| `site-02` | medium | Buttons and interest-form fields replace the focus outline with a nearly invisible ring | done | A browser test checks the visible keyboard focus since 0.17.1. |
| `site-03` | medium | Desktop mega menu stays open after focus leaves and cannot be dismissed with Escape | done |  |
| `site-04` | medium | Interest form puts name, email and message in the URL when submitted without JavaScript | done |  |
| `site-09` | medium | Demo City shows a dash instead of the item for every ProductDNA offer | done |  |
| `site-vs-truth-06` | medium | Every documented local backend quickstart fails: missing .env.docker, uncreated external network, mismatched passwords | done | The documented quickstart was run from start to finish in a separate clone; the lab demo completed. |
| `site-vs-truth-14` | medium | Site says nodes exchange signed messages; the lab never verifies signatures and the page does not say so | done |  |
| `site-vs-truth-15` | medium | DEMO City shows invented LoopSignal values, a false source, and an inverted import-penalty rule | done |  |
| `site-vs-truth-16` | medium | LoopCost page cites the wrong spec section, miscounts components, and says LoopCost is computed in lab flows | done |  |
| `site-vs-truth-17` | medium | FAQ contradicts the specification, the site and the lab on LoopCoin, voting and ESPR dates | done |  |
| `spec-backend-04` | medium | Request bodies are coerced and silently stripped before validation, so invalid payloads are accepted and altered | done |  |
| `spec-backend-06` | medium | GET /api/v1/node/info is served as application/json; openapi and the README say application/ld+json | done |  |
| `spec-backend-10` | medium | No route can move an Offer, Match or Transfer to another status, so a proposed match locks its offer permanently; this is not documented | done |  |
| `spec-backend-11` | medium | SPEC-COMPLIANCE.md is stale: old protocol version, transaction text that contradicts its own table, and an old repo path | done |  |
| `spec-backend-14` | medium | openapi.json omits statuses that the spec and backend return | done |  |
| `spec-core-01` | medium | §7.4 settlement distribution does not sum to LoopCost; example 05 hides the gap by inflating transport_cost | done |  |
| `spec-core-04` | medium | §3.6.1 requires 400 for matching a reserved Offer; the next rule, §8.1, openapi and the backend use 409 | done |  |
| `spec-core-06` | medium | POST /material and /product are documented as returning a DNA document with "status": "registered"; the backend returns {id, created_at} | done |  |
| `spec-core-09` | medium | §3.6 state machines lack edges the spec requires, and no operation can move a proposed Match or scheduled Transfer forward | done |  |
| `spec-core-10` | medium | RFC-0003 compatibility guarantees are contradicted by releases 0.2.2 and 0.6.0, and "v0.1.1 payloads remain valid" is false for original payloads | done | The roadmap sentence now names the exceptions (0.6.3). |
| `spec-core-12` | medium | Offer quantity bound ignores units and skips products | done |  |
| `spec-core-16` | medium | Core-DP README and requirements describe an old release and an unimplemented backend | done |  |
| `spec-core-22` | medium | Material search documents a "next" page link using a parameter the contract does not define | done |  |
| `backend-correctness-11` | low | SSE reconnects lose events, and the demo-city page never reconnects after a non-200 response | done |  |
| `backend-correctness-12` | low | HEAD requests to the SSE routes never complete and occupy a stream slot | done |  |
| `backend-correctness-13` | low | SSE writes ignore backpressure, so a client that stops reading is buffered in memory without limit | done |  |
| `backend-correctness-14` | low | GET /api/v1/signals marks its 404 and 500 responses as publicly cacheable for 30 s | done |  |
| `backend-correctness-15` | low | The loop_transaction_created metric also counts settlements and status updates | done |  |
| `backend-correctness-16` | low | The better-auth Postgres pool has no error listener, so a dropped idle connection would crash the API when auth is enabled | done |  |
| `backend-correctness-17` | low | Expired idempotency rows are never purged, because the cleanup script is not scheduled and is not in the image | done |  |
| `backend-correctness-18` | low | The unused SeaweedFS service can stop the API from starting and forces a production secret that protects nothing | done | The object store was removed in 0.15.0. Its files stay on disk. |
| `backend-correctness-19` | low | SPEC-COMPLIANCE.md is wrong about transaction transitions, overstates database enforcement, and omits that matches and transfers cannot change status | done |  |
| `backend-correctness-20` | low | GET /api/v1/events returns differently shaped payloads for relayed and federated events than for local ones | done |  |
| `backend-correctness-22` | low | The one-off SQLite import leaves the interests id sequence behind, so later submissions fail with 500 | done |  |
| `ci-ops-08` | low | THIRD_PARTY_NOTICES.md shipped with backend 0.11.2 and site 0.13.1 is out of date, and nothing in CI checks it | done |  |
| `ci-ops-14` | low | Valkey password is passed on the command line, contrary to the compose comment | done |  |
| `ci-ops-15` | low | Contributor docs say GitHub Actions is disabled and list an incomplete set of ci-local targets | done |  |
| `ci-ops-16` | low | ci-local.sh checks against whatever node_modules is present, so it can pass on stale dependencies after a lockfile change | done |  |
| `ci-ops-17` | low | No SBOM exists for any release since backend 0.6.5 and site 0.6.1, although the release checklist requires one | done | Each release since protocol 0.6.2, backend 0.14.0 and site 0.17.0 carries an SBOM on its GitHub release. |
| `ci-ops-18` | low | Obsolete cycle-ship scripts point at deleted checkouts and merge with --admin | done |  |
| `ci-ops-19` | low | Org-profile policy check rejects the working public health URL and enforces one that returns 404 | done |  |
| `ci-ops-20` | low | Site image metadata and nginx comment describe a port and a proxy that no longer exist | done |  |
| `claims-governance-07` | low | Governance documents never say what an autonomous agent may do; quoted rules give a clear split that should be written down | waiting | The remaining sentence came with RFC-0006 (PR #47). Open for the owner: the release notes of 2026-12-24 do not carry the solo-operator disclosure, because the self-review it describes has not taken place yet. |
| `claims-governance-13` | low | Wrong or outdated customs, waste and activity codes in the classification mapping and PET examples | deviates | The PET examples use customs code 3915 90 20 instead of the first proposed 3915 90 80. |
| `claims-governance-14` | low | Examples assert conformity with ESPR thresholds that do not exist | done |  |
| `claims-governance-21` | low | Waste-shipment retention rule cites an unverified article ('Art. 33'); official sources point to Article 20 | done |  |
| `critic-02` | low | Core-DP search issues cursors its own API rejects for ids longer than 120 characters, and cursors are not bound to the original filters as the profile states | done |  |
| `critic-03` | low | Several offers can together promise more than the material holds, because each offer is checked only on its own | done |  |
| `critic-04` | low | RFC-0004 claims that nodes have requested smart-contract settlement, although no external nodes or pilots exist | done |  |
| `critic-05` | low | The published incident-response playbook has no contact, no localLOOP-specific steps and no personal-data-breach step | done |  |
| `critic-06` | low | Every LOOP JSON-LD term IRI returns 404, although the spec publishes the terms namespace as a LOOP identifier | done |  |
| `security-privacy-08` | low | The interest form cannot be used without publishing name and organisation, while its copy implies a choice | done |  |
| `security-privacy-12` | low | The payments webhook accepts anonymous posts when payments are enabled, although the compliance doc says it needs a valid API key | done |  |
| `security-privacy-13` | low | The interest website field accepts javascript: and data: URLs and returns them from the public API | done |  |
| `site-10` | low | Demo City flow is effectively empty: every live offer has expired and there are no matches or transfers | done |  |
| `site-12` | low | Metrics page labels created records as accepted matches and completed transfers | done |  |
| `site-17` | low | Hero animation announces a new caption to screen readers every few seconds | done |  |
| `site-18` | low | First click on the hero animation controls is lost before the scene has loaded | done |  |
| `site-19` | low | Homepage preloads a 104 kB below-the-fold image and serves 1600 px images at every size | done |  |
| `site-20` | low | About 50 pages share one generic meta description, and tests do not catch it | done |  |
| `site-21` | low | Text files are served without a charset although they contain non-ASCII characters | done |  |
| `site-22` | low | Mirrored Markdown and JSON-LD contexts have no Cache-Control header | done |  |
| `site-24` | low | Demo City shows the event stream as Live before any connection exists | done |  |
| `site-25` | low | Interest page promises demo data that is never shown when the backend is down | done |  |
| `site-29` | low | Inactive Key Concepts panels never receive the inert attribute | done |  |
| `site-30` | low | Demo City lists a capability that the node-info schema does not allow | done |  |
| `site-31` | low | API Docs page gives an outdated reason for not embedding Redoc | done |  |
| `site-32` | low | Demo City fetches the same collections twice on load and materials twice on every refresh | done |  |
| `site-33` | low | Sitemap reports the build time as lastmod for every URL | done |  |
| `site-34` | low | Specification structured data uses a non-canonical URL | done |  |
| `site-35` | low | Component barrels export names that do not exist | done |  |
| `site-36` | low | Unused CSS rules ship to every page | done |  |
| `site-37` | low | Unneeded files published or kept in the site tree | done |  |
| `site-vs-truth-13` | low | what-is-loop misreports the specification's six concepts and six node components | done |  |
| `site-vs-truth-21` | low | "Why cities adopt MaterialDNA/ProductDNA" implies adoption that does not exist, and both pages list fields the schemas lack | done |  |
| `site-vs-truth-22` | low | Published security policy example rejects every valid MaterialDNA id | done |  |
| `site-vs-truth-26` | low | CLAUDE.md and the site security policy still describe the removed nginx API proxy | done |  |
| `site-vs-truth-28` | low | security.txt and llms.txt point to an operator guide instead of the disclosure policy, and four policies omit GitHub private reporting | done |  |
| `site-vs-truth-29` | low | Library buttons link to their own page, so five published schemas have no link from the catalog | done |  |
| `site-vs-truth-30` | low | "Code of conduct" links bounce back to the page they are on | done |  |
| `site-vs-truth-31` | low | Docs navigation omits the licences page, and the site README map omits three platform pages | done |  |
| `site-vs-truth-32` | low | /governance/ does not link the charter, claims policy or RFC-0005 that the site and README send people there for | done |  |
| `site-vs-truth-34` | low | Secure-coding guide tells implementers to reject unknown fields, which the protocol asks them to preserve | done |  |
| `site-vs-truth-35` | low | Small stale statements in README, CONTRIBUTING and protocol metadata | done |  |
| `spec-backend-12` | low | SPEC-COMPLIANCE does not list two missing required parts: the LoopCost routing calculator and §9.3 announcement propagation | done |  |
| `spec-backend-15` | low | openapi.json does not describe Core-DP error bodies or the Idempotency-Key header that the backend uses | done |  |
| `spec-backend-16` | low | openapi.json requires a bearer token for public reads such as /signals, and the §8.2 examples omit the credential the node demands | done |  |
| `spec-backend-17` | low | Match and Transfer subject check compares only one id: unrelated products are accepted and valid product matches rejected | done |  |
| `spec-backend-18` | low | List routes advertise `category` and `status` filters that they ignore | done |  |
| `spec-backend-19` | low | The live API docs omit the mandatory node headers, Idempotency-Key and most error responses, and show JSON-LD responses as application/json | done |  |
| `spec-backend-20` | low | node/info `version` carries the backend package version, but the schema defines it as the LOOP version | done |  |
| `spec-backend-21` | low | DIWASS adapter does less than its README and comments say | done |  |
| `spec-core-02` | low | Example 04 and the §8 Munich-to-Berlin figures leave out the mandatory distance cost | done |  |
| `spec-core-03` | low | §7.3 reference implementation charges distance on same-node transfers, contradicting §7.2 rule 1 | done |  |
| `spec-core-11` | low | ProductDNA id pattern in every schema is far looser than the §4.5.3 MUST, and the spec's own §8.1 example breaks the rule | done |  |
| `spec-core-13` | low | No check validates JSON in SPECIFICATION.md or cost and settlement arithmetic; schemaMap has dead and missing entries | done |  |
| `spec-core-14` | low | settlement_url points at GET /api/v1/transaction/{id}, which neither §8.1 nor openapi defines | done |  |
| `spec-core-15` | low | Spec example, canonical example and schema use a real-looking first name as the LoopCoin user id, against the spec's own data rules | done |  |
| `spec-core-17` | low | Packaging and waste-shipment READMEs claim content their worked examples do not have | done |  |
| `spec-core-18` | low | Appendix A says date-time fields are typed in the v0.2.0 context; several are not | done |  |
| `spec-core-19` | low | JSON-LD ids become relative IRIs and entity references are plain literals | done |  |
| `spec-core-20` | low | §4.3 gives schema_version as "v0.1.1", a value the schema rejects and §3.5 advises against | done |  |
| `spec-core-21` | low | §4.5.2 hierarchy uses product category "electronics-laptop", which is not in the enum | done |  |
| `spec-core-23` | low | MaterialTransaction.status lacks in_transit and delivered, which §3.6 and TransactionStatus allow | done |  |
| `spec-core-24` | low | The spec says LoopCoin and LoopCost cover products, but transactions, settlements and federation messages accept materials only | done |  |
| `spec-core-25` | low | DistanceCost is a flat charge per transfer regardless of quantity, and the spec does not say so | done |  |
| `spec-core-26` | low | LoopSignal is defined as a desire to "retain or attract", but a higher signal makes importing more expensive | done |  |
| `spec-core-27` | low | §9.3 TTL and duplicate detection cannot be implemented with the defined announcement message | done |  |
| `spec-core-28` | low | §3.3 selection rule reads "lowest/highest LoopCost" | done |  |
| `spec-core-29` | low | federation-handshake.md lists incomplete required fields | done |  |
| `spec-core-31` | low | Release labels in CHANGELOG, schemas/README and examples/README stop at 0.5.x | done | Version table corrected and covered by a check (0.6.3). |
| `spec-core-32` | low | RFC template and RFC-0001 use status values the governance document does not define | done |  |
| `spec-core-33` | low | Example 05's signal configuration takes effect after the transaction it prices | done |  |
| `spec-core-34` | low | LoopVote and SignalProposal accept any string as a signal category | done |  |
| `spec-core-35` | low | Battery passport-identifier requirement declares a negative test that does not exist | done |  |
