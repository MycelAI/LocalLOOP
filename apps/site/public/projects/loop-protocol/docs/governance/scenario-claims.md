# Claim Record: Modelled Scenarios

Record for the page [Modelled scenarios](https://loop.urbnia.com/platform/scenarios/), as required by the [Claims and Maturity Policy](CLAIMS-AND-MATURITY.md), section 3. The page goes live only once this record is signed.

> This claim was reviewed under the Solo-Operator Addendum
> ([RFC-0005](../../rfcs/0005-solo-operator-governance-override.md)):
> the project currently has one active maintainer, so no independent
> two-person governance review (as GOVERNANCE.md normally requires) has
> occurred. The evidence linked below is real and current as of the review
> date; the review itself is self-review only.

| Field | Value |
| --- | --- |
| Status | Approved by the owner on 2026-12-24 and published the same day |
| Scope | The five scenario texts and charts on the page, and since site 0.19.0 the tables that compare schema 0.2.0 with 0.3.0. They are generated from `simulations/scenarios/*/result.json` |
| Claim | Published figures are quoted from the named public sources. Everything else is the output of a model with listed assumptions |
| Not claimed | Any saving, reuse or emission reduction achieved by LOOP, any participating city or company, any compliance with a law |
| Evidence status | Demonstrated in a lab model; no operational evidence |
| Evidence | `simulations/`: data extracts with source hashes, model code, tests. `node simulations/run-all.mjs --check` reproduces every result |
| Evidence revision | Git tree `3efd5d888baab9a9a6f0c40504a483afb5e8f7f6` of `simulations/` (`git rev-parse HEAD:simulations`) |
| Claim owner | `alpha912` |
| Reviewer | `alpha912`, as sole maintainer. See "What was reviewed" |
| Review date | 2026-12-24 |
| Expiry | 2027-03-24 |

## What the reviewer checks

1. Each finding on the page equals the `finding` in its result file.
2. Values without a published source are listed next to the chart, not only in the fold-out.
3. The label "Lab demo only. No city takes part." is at the top of the page.
4. The legal status lines are still correct on the review date, above all the start date of the EU system for waste shipment documents (DIWASS) and the state of the Circular Economy Act proposal.
5. No sentence attributes a saving to LOOP.

## What was reviewed

- The owner received a written summary of the five scenarios with their data sources and main assumptions, the location of screenshots of the whole page, and two passages marked for their judgement: LoopCoin as possible e-money, and the DIWASS date. The owner answered "approved for all". They did not say whether they had read the full page, and they added no review text of their own.
- An automated agent prepared the page and checked points 1, 2, 3 and 5 against the built page. For point 4 it looked up the DIWASS date and the state of the Circular Economy Act proposal again on 2026-12-24; the other legal lines date from 2026-12-23. These checks are preparation, not a review by a second person.

- Publication was first planned for 2026-12-25, so that a day would pass between drafting and publishing. Later on 2026-12-24 the owner gave the instruction to publish at once ("GO LIVE NOW"). About three hours lay between the first commit of the page (15:10 UTC) and that instruction. The addendum asks for a few hours, ideally 24, and a fresh reading before publication; no fresh reading by the owner is recorded.

- Site 0.19.0, also on 2026-12-24, added the tables that compare the two schema versions. Their numbers are read from the schema files. The owner approved the schema change and its release; they did not say whether they had looked at these tables.

- Site 0.21.0, also from 2026-12-24, shows the five charts on the home page as well, under the same label and with links to the assumptions. The home page also quotes one published figure of the scenario on used IT devices: 1,492 of 90,304 tonnes prepared for reuse, Germany 2024. The owner saw a written proposal that named both, and then gave the instruction to build and publish. They did not comment on the figure itself.

On expiry, renew the review or remove the page and the charts on the home page.
