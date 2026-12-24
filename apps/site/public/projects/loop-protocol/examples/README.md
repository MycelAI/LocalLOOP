# Examples

This directory contains JSON examples that validate against the schemas in `schemas/`.

## Files
- `01-material-registration.json`: MaterialDNA registration payload.
- `02-loopcoin-transfer.json`: LoopCoin transfer example.
- `03-signal-voting.json`: LoopVote record.
- `04-cross-city-trade.json`: MaterialTransaction example.
- `05-complete-flow.json`: Array combining MaterialDNA, LoopSignal, LoopCoin, and Node objects from one scenario (not the Offer→Match→Transfer flow; see `15-product-offer-flow.json` for that).
- `06-offer.json`: Minimal interop offer payload (v0.2.0).
- `07-match.json`: Minimal interop match payload (v0.2.0).
- `08-transfer.json`: Minimal interop transfer payload (v0.2.0).
- `09-handshake-request.json`: Node handshake request payload.
- `10-material-status.json`: Material status update payload (v0.2.0, lab demo extension).
- `11-handshake-response.json`: Node handshake response payload.
- `12-material-dna-dpp-extensions.json`: MaterialDNA with comprehensive DPP passport fields (v0.2.0).
- `13-conformity-claims.json`: MaterialDNA with multiple conformity claims (v0.2.0).
- `14-product-reuse-registration.json`: ProductDNA registration for office furniture reuse (v0.2.0).
- `15-product-offer-flow.json`: Complete Offer→Match→Transfer flow using product_id (v0.2.0).
- `16-federate-accepted-response.json`: 202 Accepted response body for `POST /api/v1/federate/announce` and `POST /api/v1/federate/offer` (v0.2.0).
- `17-battery-passport-material.json`: MaterialDNA for an industrial battery pack, worked example for [profiles/battery](../profiles/battery/README.md) (v0.2.0).
- `18-packaging-transfer.json`: Transfer of reusable transport packaging, worked example for [profiles/packaging](../profiles/packaging/README.md) (v0.2.0).
- `19-waste-shipment-transfer.json`: Transfer with a DIWASS waste-shipment document reference, worked example for [profiles/waste-shipment](../profiles/waste-shipment/README.md) (v0.2.0).
- `20-inter-node-settlement.json`: InterNodeSettlement clearing record from SPECIFICATION.md §5.3 (draft, not implemented in the lab).
- `21-concrete-lot.json`: MaterialDNA for a lot of crushed concrete with a mineral category and a waste status, from the construction scenario (v0.3.0).
- `22-second-life-battery.json`: ProductDNA with the `battery` block, from the home-battery scenario (v0.3.0). Not a battery passport.
- `23-annex-vii-transfer.json`: Transfer with the `shipment` block, from the waste-paper scenario (v0.3.0). Not an Annex VII document.
- `24-signal-distance-rule.json`: LoopSignalConfig that publishes its own distance rule (v0.3.0). The rate is a made-up value, not a recommendation.

## Validation
Run `npm run test` from the repository root to validate all examples.

## How to Cite

If you reference these examples, please cite:
Alphin C. Tom. "LOOP Examples." localLOOP (Mycel), 2025-2026. https://loop.urbnia.com/library/examples/

```bibtex
@misc{localloop_protocol_examples_2025,
  author = {Alphin C. Tom},
  organization = {Mycel},
  title = {LOOP Examples},
  year = {2026},
  howpublished = {localLOOP documentation hub},
  url = {https://loop.urbnia.com/library/examples/},
  note = {Source: protocol/examples in https://github.com/MycelAI/LocalLOOP; version 0.6.x. Releases up to 0.5.2 are also in the archived repository https://github.com/local-loop-io/loop-protocol}
}
```
