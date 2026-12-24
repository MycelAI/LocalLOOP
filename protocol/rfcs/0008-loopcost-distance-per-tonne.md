# RFC 0008: An optional distance charge per tonne in LoopCost

## Summary
LoopCost charges 0.02 LC per kilometre for a whole lot, whatever it weighs. This RFC adds an optional second rule that charges per tonne and kilometre, at a rate each node publishes. The flat rule stays the default for 0.2.0 payloads. LoopCost may also be stated in euros, so that it can be used without LoopCoin.

## Status
Self-enacted under documented necessity, not Accepted. Enacted on 2026-12-24, the day it was opened, after [RFC-0006](0006-solo-operator-override-scope.md) and on the steward's instruction.

The review period of at least 5 calendar days (GOVERNANCE.md §2) was not observed. The steward, who is the project's only developer, ended it on the first day. No comment from anyone else had been received. The open questions below are still open, and comments are welcome as an issue.

## Motivation
A modelled scenario with 52 demo nodes in North Rhine-Westphalia, built on public statistics, compared cost rules by how far a tonne travels. It is a lab model. No city takes part, and no result is a saving achieved by LOOP.

| Rule in the model | Average km per tonne |
| --- | --- |
| Buyers look only at price | 106.4 |
| LoopCost today (0.02 LC per km and lot) | 104.5 |
| LoopCost today with a LoopSignal of 5 % | 77.3 |
| 0.10 LC per tonne and km | 45.7 |
| Flat charge of the same size for a full truck | 45.4 |

For a 25-tonne lot of waste paper worth about 3,855 LC, 100 km adds 2 LC today. Distance hardly matters.

**What speaks for this RFC.** Lots differ in size. When the largest lot varies from 0.5 to 25 t, the per-tonne rule stays near 46 km, while the flat rule moves from 64 to 105 km.

**What speaks against it.** For full trucks the level of the charge matters, not its form: a flat charge of the same size gives the same result. A LoopSignal of 5 % already shortens trips without any change. The model also assumes that offers for the same material differ in price by up to 10 %; with equal prices, even today's charge would lead buyers to nearby offers. Real transports of waste and secondary raw materials by German trucks average 71 km, so the first row does not describe today's practice.

## Goals
- Let distance count in the same way for small and large lots.
- Let each node publish its own rate.
- Allow euros as the unit.

## Non-Goals
- Recommending a rate. 0.10 in the model is an assumption, not a proposal.
- Changing the export and import penalties or who receives them.
- Changing the default.

## Proposal

```
DistanceCost = Distance_km × Mass_t × Rate
```

A node publishes the rule in its LoopSignalConfig:

```json
"distance_cost": {
  "model": "per_tonne_km",
  "rate": 0.05,
  "currency": "EUR"
}
```

- `model` is `flat` or `per_tonne_km`. Without `distance_cost`, the flat rule of 0.02 LC per kilometre applies.
- `rate` is zero or more. For `flat` it is per kilometre, for `per_tonne_km` per tonne and kilometre.
- `currency` is `LC` or `EUR`. All parts of one LoopCost use the same unit. LOOP defines no exchange rate.
- The origin node's rule applies to a transfer. Within one node there is no distance charge, as today.
- The rule needs a mass. If a lot has no quantity in g, kg or t and no `weight_kg`, the flat rule of 0.02 LC per kilometre applies and the result says so. If the unit is EUR, the distance charge is then left out and reported as unknown.

## Backwards Compatibility
Additive. `distance_cost` is an optional field, and nodes that do not publish it behave as before. A 0.2.0 receiver ignores it and would calculate the flat charge, so both sides compare the breakdown before they accept a price.

## Security Considerations
A node could publish a very high rate to keep material in or a very low one to attract it. The rate is public, and a buyer sees the distance part separately in the breakdown.

## Privacy Considerations
None. Rates belong to nodes, not to people.

## Alternatives Considered
- **A higher flat charge:** the same effect for full trucks, but a small lot would pay as much as a full one.
- **Emissions instead of distance:** closer to the purpose, but it needs data on vehicles that nodes do not have.
- **No change:** a LoopSignal already shortens trips. This stays possible, because the new rule is optional.

## Open Questions
- Should the destination node's rule count too?
- Should the specification suggest a range for the rate?

## Timeline
- 2026-12-24: open for comment.
- 2026-12-24: enacted, before the end of the review period (see Status).
- After that: part of protocol 0.7.0.
