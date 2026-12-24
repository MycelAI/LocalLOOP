# Claim Record: Modelled Scenarios

Record for the page [Modelled scenarios](https://loop.urbnia.com/platform/scenarios/), as required by the [Claims and Maturity Policy](CLAIMS-AND-MATURITY.md), section 3. The page goes live only once this record is signed.

| Field | Value |
| --- | --- |
| Status | Prepared, not signed |
| Scope | The five scenario texts and charts on the page. They are generated from `simulations/scenarios/*/result.json` |
| Claim | Published figures are quoted from the named public sources. Everything else is the output of a model with listed assumptions |
| Not claimed | Any saving, reuse or emission reduction achieved by LOOP, any participating city or company, any compliance with a law |
| Evidence status | Demonstrated in a lab model; no operational evidence |
| Evidence | `simulations/`: data extracts with source hashes, model code, tests. `node simulations/run-all.mjs --check` reproduces every result |
| Evidence commit | To be entered at signature |
| Claim owner | To be entered at signature |
| Reviewer | To be entered at signature. A sole maintainer adds a written self-review and the public disclosure of the solo-operator addendum |
| Review date | To be entered at signature |
| Expiry | 90 days after the review date |

## What the reviewer checks

1. Each finding on the page equals the `finding` in its result file.
2. Values without a published source are listed next to the chart, not only in the fold-out.
3. The label "Lab demo only. No city takes part." is at the top of the page.
4. The legal status lines are still correct on the review date, above all the start date of the EU system for waste shipment documents (DIWASS) and the state of the Circular Economy Act proposal.
5. No sentence attributes a saving to LOOP.

On expiry, renew the review or remove the page.
