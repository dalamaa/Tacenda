# Multi-Network Stellar Gas Station feasibility

Checkpoint: 2026-12-29 · repository `HEAD` `fe45086` · branch `milestone-receive-privately`

This is a read-only investigation plus a local, fail-closed UI extension. No wallet authorization, transaction, deployment, LayerZero peer update, contract configuration, or browser-storage change occurred. The existing Receive correction checkpoint remains closed: the user-reported Receive set is 62/62 with TypeScript and production build passing; rendered browser acceptance is still pending. Receive and Vault recovery were not reopened.

## Decision summary

Tacenda keeps the existing Stellar Testnet → Arbitrum Sepolia route as the only executable Gas Station route. BNB Chain Testnet is the first candidate for a future route proof, followed by a separate Solana investigation. Base Sepolia is currently blocked by the read-only LayerZero endpoint check used in this investigation. Ethereum Sepolia is lower priority because it has no Gas Station peer or receiver. Tron and Polygon Amoy are deferred.

No route is considered verified merely because a chain, LayerZero endpoint, or SDK documentation exists.

## Read-only evidence

The investigation used current public metadata, official documentation and public Testnet RPC reads:

- LayerZero metadata identifies Arbitrum Sepolia (`40231`), Base Sepolia (`40245`), BNB Chain Testnet (`40102`), Ethereum Sepolia (`40161`), Polygon Amoy (`40267`), Solana Testnet (`40168`) and Tron Testnet (`40420`). EIDs are LayerZero identifiers, not chain IDs. See the [LayerZero deployed contracts](https://docs.layerzero.network/v2/deployments/deployed-contracts) reference and [LayerZero metadata API](https://metadata.layerzero-api.com/v1/metadata).
- The Stellar source OApp peer view returned the deployed Arbitrum receiver for EID `40231`. It returned no peer for BNB `40102`, Base `40245`, Solana `40168`, Ethereum `40161`, Tron `40420` or Polygon `40267`.
- The Base Sepolia endpoint and executor were present, but `isSupportedEid(40600)` returned `false` in a read-only RPC call. This is a current blocker, not a claim that Base can never be supported.
- The BNB Chain Testnet endpoint and executor were present, and the endpoint returned `true` for `isSupportedEid(40600)`. That is promising protocol metadata only: there is no Tacenda source peer, destination receiver, exact-value receipt, or replay test.
- Solana Devnet reported the LayerZero endpoint, executor and send/receive library programs as executable accounts. The current RPC returned `754,475` lamports for 165-byte rent exemption. This does not prove an OApp account layout, recipient funding instruction, or exact SOL delivery path.
- A current read-only `quote_gas_drop` attempt against the existing Arbitrum source OApp failed with Soroban contract error `#1114`. The historical Arbitrum evidence remains historical evidence; this recheck is recorded as an operational blocker/unknown, not replaced with a fabricated quote.

LayerZero’s official [options documentation](https://docs.layerzero.network/v2/tools/sdks/options) distinguishes EVM `lzReceive` value from native-drop behavior and documents Solana’s compute-unit and lamport-specific model. Its [integration checklist](https://docs.layerzero.network/v2/tools/integration-checklist) says a destination contract must validate the value encoded in the message when exact value matters. Tacenda’s deployed experimental EVM receiver follows that boundary: it decodes the recipient and amount, requires exact `msg.value`, consumes the GUID once, and forwards atomically.

## Route matrix

| Destination | Classification | Evidence and current blocker | Local authorization |
| --- | --- | --- | --- |
| Arbitrum Sepolia | **VERIFIED FEASIBLE — existing experimental route** | EID `40231`, configured Stellar peer and receiver. Historical exact-once value test delivered exactly `0.000005 ETH`; the recorded source-side incremental cost was `0.4783912 XLM`. A current quote recheck failed with `#1114`, so no fresh economics or live readiness claim is made. | **Enabled**; existing adapter preserved |
| BNB Chain Testnet | **PROMISING BUT REQUIRES PROOF** | EID `40102`; official BNB Testnet RPC and LayerZero endpoint are reachable, and the endpoint reports Stellar EID support. No Tacenda peer, receiver, quote, exact-value test, GUID replay test, or reconciled receipt exists. | Disabled |
| Base Sepolia | **BLOCKED** | EID `40245`; endpoint metadata exists, but `isSupportedEid(40600)` returned `false`; no peer or receiver exists. | Disabled |
| Solana Devnet | **PROMISING BUT REQUIRES PROOF** | EID `40168`; LayerZero programs are present, but Solana needs a program/account/PDA route and lamport-specific transfer semantics. No Tacenda adapter, peer, recipient account proof, quote, or exact-once test exists. | Disabled |
| Ethereum Sepolia | **PROMISING BUT REQUIRES PROOF** | EID `40161`; metadata exists, but no source peer, receiver, quote or exact-once value path is configured. | Disabled |
| Tron Nile Testnet | **DEFERRED** | EID `40420`; endpoint metadata exists, but TVM value forwarding, account activation, address validation, replay protection and reconciliation are unproven. | Disabled |
| Polygon Amoy | **DEFERRED** | EID `40267`; metadata exists, but current Stellar-EID support, peer, receiver and exact-value evidence are absent. | Disabled |

## Provider alternative

[NEAR Intents supported-chain documentation](https://docs.near.org/chain-abstraction/near-intents/chain-support) lists routes involving BNB, Base/EVM networks, Solana, Stellar and Tron. Its [1Click documentation](https://docs.near.org/chain-abstraction/near-intents/1click) also documents reusable deposit-address flows. Those documents do not establish a Tacenda-compatible, customer-controlled, zero-cost Stellar-XLM → destination-native-gas refill with an executable quote, custody boundary, exact amount reconciliation and duplicate prevention. No NEAR integration was added. It remains a future provider candidate only after an actual Testnet quote and full route trace are available.

## Local implementation

`frontend/src/lib/gasStationRoutes.ts` is a typed capability registry. Each route records its address kind, native asset/decimals, LayerZero EID, observed endpoint metadata, evidence labels, status and explicit blocker. `executable` is true only for the existing Arbitrum route, and the existing `gasStation.ts` adapter asserts that capability before quoting.

`GasStationPanel` now has a compact, accessible destination selector. Unavailable networks remain visible for discoverability but are disabled. Changing the selection clears any quote; unavailable selections show the evidence-based reason and cannot authorize. Active receipts keep the selector locked to avoid rendering a receipt under a different route. No generic adapter hides the EVM/Solana/TVM differences.

The Arbitrum adapter still uses the deployed value-bearing OApp path and does not use historical native-drop behavior. It retains fresh quote binding, source reserve checks, Soroban state/TTL checks, Freighter authorization, GUID/event/balance reconciliation, exact-once persistence and no automatic resend.

## Economics and required future proof

There is no reliable current quote for BNB, Base, Solana, Ethereum, Tron or Polygon. No estimates are presented as fees. The only recorded route economics are the historical Arbitrum evidence above; the current `#1114` quote failure must be resolved or explained before a new live run.

The next BNB proof must be a separately deployed and reviewed destination receiver plus a configured Stellar peer, then a read-only quote and an explicitly authorized Testnet run that traces: source XLM debit, LayerZero fee, destination native credit, recipient/value equality, GUID consumption, duplicate delivery rejection and final reconciliation. Solana requires a different program-specific adapter and account model; the EVM receiver cannot be reused for it. Base should be revisited only after the LayerZero support check changes or an approved alternative route is proven.

No deployment, peer configuration, wallet authorization, broadcast or live financial transaction is part of this milestone. Those actions require fresh explicit approval.
