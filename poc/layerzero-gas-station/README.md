# Tacenda LayerZero XLM gas-station PoC

This directory is an isolated testnet-only proof of concept. It does not modify
Tacenda's frontend, wallet state, payment records, or approved Circle route.

The mechanism under test is:

`Stellar Testnet XLM -> LayerZero V2 message + lzNativeDrop -> Arbitrum Sepolia ETH -> USDC transaction`

The source OApp sends an opaque payload and accepts a Type-3 Executor option for
a native drop. The destination OApp only records receipt. The drop recipient is
an arbitrary EVM address supplied in the option, so it can be a fresh wallet
with zero ETH without being the destination OApp.

## Safety boundary

This directory is isolated from the Tacenda frontend and browser state. The
execution approval is bounded to the exact testnet route and limits in the
handoff. The funded Arbitrum payer and preparatory USDC transfer are not part
of the native-drop test. The run must stop before payment whenever the exact
LayerZero fee plus Stellar transaction/resource fee exceeds the approved
`50 XLM` cap; it must not substitute another funding mechanism or resend a
paid message.

## Reproducible local commands

```sh
# From the repository root (the local pinned 1.90.0 install is incomplete;
# 1.101.0 is the verified compatible rustup fallback):
RUSTUP_TOOLCHAIN=1.101.0 bash poc/layerzero-gas-station/scripts/build-stellar.sh

# Encode a Type-3 lzReceive + lzNativeDrop option without signing:
node poc/layerzero-gas-station/scripts/encode-native-drop.mjs \
  --amount-wei 500000000000000 \
  --receiver 0x0000000000000000000000000000000000000000
```

The EVM contract is the standard LayerZero V2 OApp shape. Compile it with the
pinned LayerZero packages declared in `package.json`; do not copy a stale
endpoint or worker address into a deployment script. Resolve current metadata
from `https://metadata.layerzero-api.com/v1/metadata/deployments` immediately
before deployment.

## Current read-only evidence

See [`evidence/route-verification-2026-12-29.md`](evidence/route-verification-2026-12-29.md).
It records the live registry entries, the public upstream OApp used for the
simulation, the exact native-drop bytes, the fresh quote, the successful
Stellar transaction, the LayerZero GUID, destination receipts and independent
recipient balance verification.

The final economic and feasibility benchmark is in
[`evidence/feasibility-benchmark-2026-12-29.md`](evidence/feasibility-benchmark-2026-12-29.md).
It records the read-only Arbitrum gas estimates, the LayerZero quote curve,
the drop-only option optimization, Stellar fee variance, manual conversion
checks, additional-network metadata, and the isolated custom-OApp build
checkpoint.

The resource-fee investigation is in
[`evidence/resource-fee-investigation-2026-12-29.md`](evidence/resource-fee-investigation-2026-12-29.md).
It reconciles the successful Soroban envelope and metadata, identifies the
`13.8031028 XLM` rent/TTL component, records five fresh refill quote/simulation
rows, estimates destination gas capacity, documents the public exchange quote
evidence gap, and records the compiled custom OApp artifacts.

## State-aware preflight boundary

`scripts/state-aware-preflight.mjs` is the isolated read-only execution
boundary. It binds the quote to the exact source account, recipient, drop
amount, payload, Type-3 option bytes, route, simulation envelope and ledger.
It obtains a fresh route-specific quote (`quote_postcard` for the upstream OApp
or `quote_gas_drop` for the custom OApp), builds and calls the matching send
transaction through Soroban `simulateTransaction`, inspects
`minResourceFee`, resource declarations and RPC `stateChanges`, and includes a
separate restoration fee when the RPC returns a `restorePreamble`.

The preflight reports expected fees separately from maximum resource-fee
allocation, checks XLM above the classic reserve, rejects mainnet or route
changes, invalidates stale bindings, and returns `NO-GO` when fee, restoration,
reserve or RPC state cannot be bounded. It never signs, broadcasts, restores
storage or resends a message. The live command requires the current Testnet
base reserve explicitly because the account RPC response does not expose that
network constant:

```sh
npm run preflight --prefix poc/layerzero-gas-station -- \
  --source-account GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5 \
  --recipient 0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50 \
  --amount-wei 500000000000000 \
  --approved-total-xlm 50 \
  --base-reserve-stroops 5000000

npm run test:preflight --prefix poc/layerzero-gas-station
```

The source OApp already enforces the `lzReceive` gas option. The encoder now
emits only the caller-supplied native-drop option, avoiding a duplicate
enforced option in the combined transaction.

### Expenditure-boundary resolution — 2026-12-29

The separate `getLedgerEntries` RPC response exposes `liveUntilLedgerSeq` for
Soroban contract-data entries. Classic account entries do not have TTL, so they
are classified as not applicable. The current upstream route found all five
simulated entries; three contract-data entries had live-until ledgers
`7027770`, `7027770` and `7018307`, and two account entries were classic
entries.

The preflight now binds the LayerZero native/ZRO quote, simulated envelope,
Soroban resource allocation, inclusion bid and any separately signed
restoration transaction. The signed Soroban resource fee is the upper bound for
the refundable/non-refundable resource allocation; a resource overrun fails the
transaction rather than silently increasing that signed allocation. The
LayerZero source OApp transfers the exact `native_fee` argument to the Endpoint
and the Endpoint refunds an excess allocation; a higher actual LayerZero fee
causes the transaction to fail. These are protocol bounds, not a promise that
every submission succeeds.

If an archived footprint requires a separate restore transaction, that
transaction must have its own signed resource/inclusion boundary and explicit
authorization. It is never included merely because a warm-state simulation
passed. Missing TTL is therefore an estimation warning only when all applicable
entries are otherwise accounted for and the signed boundary is proven; unknown
resource, restoration or payment data still fails closed.

The implementation is covered by `npm run test:preflight`: **21/21**
deterministic tests. The current live upstream reference preflight for the
fresh custom-route recipient and `0.000005 ETH` reports a quote of
`0.4611731 XLM`, Soroban resource allocation `0.0031001 XLM`, inclusion fee
`0.0000100 XLM`, and an enforceable maximum of `0.4642832 XLM`. This is an
upstream reference quote, not a custom-OApp quote.

## Acceptance status

Test A is **PASS**. After the cap was increased to `50 XLM`, the exact
recipient quote was `10.3378424 XLM`; the proposed total including Stellar
fees was `26.2188395 XLM`. The single Stellar transaction succeeded, and the
LayerZero native-drop receipt independently increased the recipient by exactly
`0.0005 ETH`. Actual total source expenditure was `24.1478148 XLM`, with
`2.0710255 XLM` refunded from the proposed fee allocation. Test B, spending
previously gas-blocked USDC, remains **PENDING** and is independent of Test A.

The state-aware preflight is implemented and its deterministic regression suite
covers warm, archived/restoration, TTL, high-rent, reserve, unknown-RPC, stale
quote, signed-boundary drift, fee-drift, recipient/amount drift, duplicate
submission, pending delivery and delivered-without-credit recovery. The custom
OApps are now deployed and configured. The custom route was re-run through this
preflight immediately before its single authorized submission and reached
Arbitrum Sepolia. Frontend integration remains outside this isolated PoC; the
custom route still has an exact-once blocker described below.

### Custom deployment result — 2026-12-29

The custom Stellar OApp is
`CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW` and the custom
Arbitrum Sepolia receiver is
`0x370915a84465069bdC3F9E506dFE3BA95353f407`. Deployment/configuration
transactions and fee reconciliation are recorded in
[`evidence/custom-oapp-deployment-2026-12-29.md`](evidence/custom-oapp-deployment-2026-12-29.md).
The custom send was delivered with GUID
`0x5736c4c3b1978a243a9b16435c26aa18bc9cee6c89cd510494f91c34fd14c737`.
The receiver counter is `1`, but independent block reads show two successful
native-drop credits of `0.000005 ETH`, leaving the recipient at `0.000010 ETH`.
Tacenda did not resend and did not submit a return transaction.

The final benchmark is **PARTIAL** overall: the recipient has the delivered
`0.0005 ETH` but still has exactly `0.000000 USDC`, so Test B was not repeated
or broadcast. The observed Test A source debit is not within a 10% premium of
the cheapest self-funded direct Arbitrum ETH transfer, and no mainnet quote is
available without a verified mainnet OApp pair. Frontend integration remains
**NO-GO** until resource/rent preflight is state-aware. Test A itself remains
accepted as technically proven.
