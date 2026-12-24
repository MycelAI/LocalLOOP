# LocalLOOP scenario simulations

Modelled scenarios on public statistics. **Lab demo only:** no city, company or authority takes part, and no result is a saving achieved by LOOP.

```bash
(cd ../protocol && npm ci)     # once: the payload check uses its AJV
npm run simulate               # recompute scenarios/<id>/result.json
npm run check                  # fail if a committed result differs from a fresh run
npm test
node export-site.mjs           # refresh the data of the scenarios page
```

Outside the monorepo, set `LOOP_PROTOCOL_DIR` to the `protocol/` directory.

| Scenario | Question |
| --- | --- |
| `recyclables-exchange-nrw` | Which LoopCost rule keeps recyclables close? |
| `home-battery-second-life` | How many batteries leave first use without a battery passport? |
| `construction-loop` | What would early demolition inventories make visible? |
| `it-equipment-reuse` | Does it help if other cities can see an offer? |
| `paper-annex-vii` | How much of the waste-shipment paper trail can LOOP carry? |

Each `result.json` keeps three kinds of numbers apart: `published` (from the source), `derived` (arithmetic on it) and `modelled` (depends on the listed assumptions). It also lists limits, sensitivity runs, legal context with status, and example payloads that validate against `protocol/schemas`.

Fixtures are small extracts of public data. Publisher, licence, attribution, retrieval date and source hash are in each file. To refresh one, download the source, run the scenario's `extract.py` on it and review the difference.

No dependencies, no network, no clock: every random draw is seeded.
