# LayerZero Gas Station state-aware preflight — 2026-12-29

## Result

**IMPLEMENTED / READ-ONLY PREFLIGHT GO / NO TRANSACTION.** The isolated
preflight now obtains a fresh quote, builds the exact upstream `send_postcard`
envelope, calls Soroban `simulateTransaction`, inspects resource declarations
and `stateChanges`, calculates expected versus maximum fee allocation, checks
XLM above the classic reserve, binds the quote to the exact route and payload,
signed resource/inclusion fees and any restoration boundary, and refuses stale
or incompletely bounded execution. It does not sign, broadcast, restore
storage, deploy or resend.

The initial inspection of `simulateTransaction` did not contain TTL fields.
The follow-up `getLedgerEntries` call returned all five footprint keys and
`liveUntilLedgerSeq` for the three Soroban contract-data entries; the two
classic account entries correctly have no TTL field. The signed Soroban
resource/inclusion boundary and exact LayerZero payment are now part of the
quote binding, so the current upstream reference decision is **GO-READONLY-
PREFLIGHT**. This does not authorize a custom deployment or broadcast.

## Live read-only run

Command:

```sh
npm run preflight --prefix poc/layerzero-gas-station -- \
  --source-account GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5 \
  --recipient 0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50 \
  --amount-wei 500000000000000 \
  --approved-total-xlm 50 \
  --base-reserve-stroops 5000000
```

| Field | Read-only result |
| --- | ---: |
| Route | Stellar Testnet → Arbitrum Sepolia |
| Recipient | `0xC50E5C1B7f5915F96852e50Eb6Ad52C8880A475A` |
| Requested drop | `0.000005 ETH` (`5000000000000` wei) |
| Fresh LayerZero native fee | `4611731` stroops (`0.4611731 XLM`) |
| ZRO fee | `0` |
| Soroban latest ledger | `6511613` |
| Simulated minimum resource fee / signed allocation | `31001` stroops (`0.0031001 XLM`) |
| Instructions / disk read / write | `13086723 / 288 / 1184` |
| Simulated footprint | `34` read-only / `5` read-write / `0` archived entries |
| State changes | `5 updated`, `0 restored` |
| Restore preamble | absent |
| TTL signal | observed via `getLedgerEntries`; 3 contract-data TTLs, 2 classic accounts N/A |
| Expected total | `4642832` stroops (`0.4642832 XLM`) |
| Maximum signed total | `4642832` stroops (`0.4642832 XLM`) |
| Source XLM balance | `19963.1900261 XLM` |
| Classic reserve | `1.0000000 XLM` (`0` subentries, `0.5 XLM` base reserve) |
| XLM above reserve | `19962.1900261 XLM` |
| Approved cap supplied to preflight | `50 XLM` |
| Decision | **GO-READONLY-PREFLIGHT — no signing/broadcast** |
| Signing/broadcast | not attempted |

The quote binding includes source account, recipient, amount, payload, exact
native-drop option bytes, source/destination EIDs and OApps, LayerZero fee,
signed resource fee, inclusion fee, restoration fee, simulation ledger and a
hash of the built envelope plus returned simulation data. A pre-submission
caller must re-quote and re-simulate and compare that binding; recipient,
amount, route, quote, signed fee, ledger or envelope drift invalidates it.

## Fee and state behavior

The boundary interpretation follows the official [Soroban fee and resource
metering](https://developers.stellar.org/docs/learn/fundamentals/fees-resource-limits-metering),
[simulateTransaction](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/simulateTransaction)
and [getLedgerEntries](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getLedgerEntries)
documentation, plus the vendored LayerZero OApp/Endpoint source in
`.lz-build/vendor`. Stellar documents that resource limits are declared in the
transaction, that insufficient refundable fee fails the transaction, that
failed apply still charges inclusion and non-refundable resource fees, and that
unused refundable allocation is returned. LayerZero's local source shows the
source OApp transfers the exact `native_fee` argument and the Endpoint refunds
an over-allocation or rejects an insufficient payment. These facts establish a
bounded transaction, not a success guarantee or a bound on a separate
restoration transaction.

- Warm state: reports `minResourceFee` and resource limits separately from the
  LayerZero fee and inclusion fee. It does not call the result a first-use
  budget.
- Archived footprint: a `restored` state change or `restorePreamble` is
  detected. A restore preamble is accounted as a separate restoration
  transaction fee and requires explicit authorization; the code never submits
  it automatically.
- TTL extension: explicit TTL/extension state changes are detected, and
  `getLedgerEntries` supplies `liveUntilLedgerSeq` for applicable Soroban
  entries. If neither that call nor an enforceable signed boundary can account
  for the state, preflight fails closed rather than inferring that no rent will
  be charged.
- High rent: the successful Test A evidence fixture is preserved in
  `scripts/fixtures/resource-fee-success-test-a.json`; it records
  `13.8099624 XLM` resource charge, `13.8031028 XLM` rent, six archived
  entries, and `2.0710255 XLM` unused/refunded allocation.
- Reserve: available XLM is `native balance - (2 + subentry count) × base
  reserve`; maximum allocated expenditure must fit above reserve.
- Unknown RPC: missing resource fee, state changes, transaction data, or
  reserve fields is a hard failure.
- Delivery accounting now distinguishes `MESSAGE_PENDING`,
  `NATIVE_CREDIT_PENDING`, `EXACT_NATIVE_CREDIT_RECEIVED`,
  `EXCESS_NATIVE_CREDIT_RECEIVED`, `INSUFFICIENT_NATIVE_CREDIT` and
  `DELIVERY_FAILED`. None of these states permits an automatic resend.

## Refill presets

The implementation exposes initial Testnet-only presets:

| Preset | Native ETH | Estimated ordinary USDC transfers | Estimated approval + CCTP operations |
| --- | ---: | ---: | ---: |
| Emergency | `0.000005` | `3` | `1` |
| Small reserve | `0.000025` | `16` | `6` |
| Custom | caller supplied | recalculated | recalculated |

The estimates use the recorded destination gas assumptions and a 20% safety
buffer. They are estimates, not guarantees against future gas prices or
protocol fees. The emergency preset is the justified initial custom-route
candidate because one ordinary USDC transfer remains covered while minimizing
Testnet inventory and exposure.

## Regression evidence

`npm run test:preflight` passes **21/21** deterministic tests covering:

- warm state and exact expected/max fee accounting;
- archived footprint, restoration preamble and high-rent evidence;
- explicit TTL extension, separate `getLedgerEntries` TTL lookup and unknown
  TTL fail-closed behavior;
- signed resource/inclusion boundary, quote binding to those fees and a
  separately signed restoration boundary;
- insufficient XLM above reserve and approved-cap overflow;
- unknown RPC responses;
- stale quote, changed recipient/amount, fee increase and old ledger;
- duplicate submission prevention and explicit failed-state recovery;
- pending delivery and delivered-without-native-credit recovery;
- mainnet rejection and Testnet route/EID enforcement;
- emergency/small/custom refill presets and operation estimates.

The suite is deterministic except for the preserved successful-Test-A fee
fixture, which is actual on-chain evidence copied from the resource-fee
investigation. No live execution was repeated.

## Custom OApp deployment/readiness plan

The isolated custom Stellar OApp and EVM receiver compile successfully and are
not deployed:

- Stellar WASM: `46,125` bytes, SHA-256
  `59325cbba40c3f209efb34e3ca4e47c2f8b087f662f1d497cfc1a7d3ed38bac9`.
- EVM `GasStationReceiver`: `5,282` bytes with pinned `solc 0.8.36` and
  LayerZero/OZ packages.

Before any deployment approval, the consolidated plan must re-verify:

1. Stellar source owner/delegate authorization and EVM destination owner.
2. Stellar `Peer(40231)` and EVM `peers(40600)` equality.
3. Stellar and Arbitrum Endpoint V2 addresses and active receive/send
   libraries.
4. Required DVN and executor from current LayerZero metadata.
5. Type-3 native-drop options, enforced `lzReceive` gas and recipient bytes32.
6. Fee payment/refund path, including XLM source balance above reserve.
7. Receiver code behavior: it only records delivery; it cannot spend an
   arbitrary user balance and the native drop remains Executor-controlled.
8. Read-only deployment and configuration simulations, exact deployment fee
   allocation, and recovery after a partially completed configuration.

Proposed initial execution after approval: the fresh dedicated Arbitrum Sepolia
recipient `0xC50E5C1B7f5915F96852e50Eb6Ad52C8880A475A` and `0.000005 ETH`
emergency drop. The current readiness probe found:

- Stellar WASM install simulation: `40283888` stroops (`4.0283888 XLM`);
- Stellar constructor deployment: build succeeded, but simulation returned
  `HostError: Error(Storage, MissingValue)` because the install was not
  broadcast;
- predicted Stellar contract:
  `CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW`;
- EVM deployment estimate: `0x11bc8d` gas at `0x1319a60` wei, or
  `0.000023280166668 ETH`; deployer balance is exactly `0x0` wei;
- predicted EVM contract:
  `0x370915a84465069bdC3F9E506dFE3BA95353f407`;
- peer values and EVM `setPeer`/`setEnforcedOptions` calldata are prepared, but
  configuration simulation is blocked until both contracts exist;
- upstream reference drop maximum for the fresh recipient: `0.4642832 XLM`.

The previously discussed **50 XLM** ceiling is not an authorization and is not
yet proven realistic for the complete custom install, deploy, configuration and
drop sequence because the constructor/configuration resource fees and exact
custom quote remain unavailable. No custom deployment, peer update, DVN update,
executor update or message broadcast occurred in this milestone.

## Acceptance

- State-aware preflight: **IMPLEMENTED; READ-ONLY GO** with separate TTL lookup
  and a proven signed expenditure boundary; no transaction was authorized.
- Custom OApp build verification: **PASS locally**; deployment: **NOT DONE**.
- Expected initial custom drop: `0.000005 ETH` emergency preset.
- Maximum proposed Testnet expenditure: **not yet set**; 50 XLM remains an
  unapproved ceiling pending exact custom deployment/configuration simulation.
- Custom OApp deployment: **NO-GO** until the Stellar install exists on-chain,
  the dedicated EVM deployer is funded/authorized, configuration fees are
  simulated, and a consolidated plan is approved.
- Test A: remains accepted **PASS** and was not repeated.
- Test B: remains **PENDING** and was not attempted.
