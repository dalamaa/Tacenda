# Native-value exactly-once investigation — 2026-12-29

## Decision

**B — `lzReceive` native-value forwarding is supported and provides a
controllable exact-once delivery mechanism for the isolated custom OApp.**

This is a read-only/protocol-source determination plus local compilation and
tests. It is **not** a live retest, and the existing native-drop proof remains
unchanged. No contract was redeployed and no Testnet transaction was
broadcast during this investigation.

The native-drop path remains unacceptable for exact-amount delivery. The
value-forwarding path removes the separate `Executor.nativeDrop` call and
makes the recipient transfer part of the destination OApp's payable
`lzReceive` execution. The controlled retest still requires explicit approval.

## Preserved deployment checkpoint

- Stellar OApp: `CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW`
- Arbitrum receiver: `0x370915a84465069bdC3F9E506dFE3BA95353f407`
- Stellar source send: `8d2e934f5e743219737fde7d1e57918751c59c3498caf038bfc01d398cb05a14`
- LayerZero GUID: `0x5736c4c3b1978a243a9b16435c26aa18bc9cee6c89cd510494f91c34fd14c737`
- Message execution: `0xc1f7e8ddb5d661d06f74484a13263393b45b31a10ee8f45bca99042cb03b93bf`
- Primary native drop: `0x7477f3764c2ed9315c6e3d413acc18e835c8fd5d814e6dfae9d8cf1e946de564`
- Duplicate native drop: `0xa742737912c41a4ebe79010374fcf94c537617a60e1ab3680d9300beecf7af47`
- Failed duplicate message retry: `0x3b7304e9755272363378a3155b78b38b9ace56c4a362e33281f5b46ea2b1c823`

The acceptance record remains:

| Criterion | Result |
| --- | --- |
| Deployment | PASS |
| Cross-chain message execution | PASS |
| Native gas delivery | PASS |
| Exact amount | FAIL on native-drop path |
| Exactly once | FAIL on native-drop path |

The recipient was zero before delivery, `5,000,000,000,000 wei` after the
first native drop, and `10,000,000,000,000 wei` after the second. The custom
receiver execution counter remained `1`.

## Executor investigation

The active destination Executor is
`0x5df3a1cebbd9c8ba7f8df51fd632a9aef8308897`, with Endpoint
`0x6edce65403992e310a62460808c4b910d972f10f` and local EID `40231`.
Read-only Arbitrum Sepolia calls returned:

- `dstConfig(40231)`: base gas `85000`, multiplier `12000`, native cap
  `12,220,000,000,000,000 wei`, compose base gas `85000`.
- Worker fee library:
  `0x1018f8284B411B6dA6B069A6C4a5CD00DA1C6cD9`.
- `getSupportedOptionTypes(40231)` returned an empty configured list. The
  active fee library still parsed the exact combined `lzReceive(gas,value)`
  option successfully; the live read-only call returned an executor fee of
  `112,959,274,562,826 wei`.
- Both observed callers returned `hasRole(keccak256("ADMIN_ROLE"), caller) =
  true`:
  - `0xc3527d7ce6fe8baa57431e6b330a89277355ed8a`
  - `0xf5e8a439c599205c1ab06b535de46681aed1007a`

The installed Executor implementation makes `nativeDrop` an
`onlyRole(ADMIN_ROLE)` operation. It loops over the supplied recipient list
and performs direct native calls. It does not consume, lock or look up a GUID,
source nonce, packet hash, OApp or recipient/amount tuple before transferring.
The destination Endpoint separately consumes the message payload hash during
`lzReceive`; that protection does not cover a later standalone `nativeDrop`.

This explains the evidence: one normal `execute302`, one failed retry with
`LZ_PayloadHashNotFound`, and two successful standalone native-drop calls from
two authorized callers. The second caller funded the additional
`5,000,000,000,000 wei` plus its transaction gas. The Stellar sender paid one
source transaction and one source fee; it was not charged twice.

The final read-only Endpoint state is consistent with that separation:
`inboundPayloadHash(receiver, 40600, sender, 1) = bytes32(0)`,
`lazyInboundNonce(...) = 1`, and the deployed receiver's `received() = 1`.
The message was consumed once; native-drop was not coupled to that consumed
state.

There is no Tacenda setting that turns the existing shared Executor contract
into a single-worker, idempotent native-drop service. Restricting the two
authorized workers or replacing the Executor would be an upstream operator
configuration/deployment change, not an OApp peer/options change, and no such
safeguard is available within this milestone. A different Executor cannot be
treated as corrective without independently proving its native-drop
idempotency.

LayerZero's own Executor guidance says workers execute off-chain, should
persist packet state, and can submit duplicate execution transactions after a
restart or queue failure. It recommends GUID-based deduplication and
classifying already-executed packets as non-retryable:

- [Executor lifecycle and duplicate/retry guidance](https://docs.layerzero.network/v2/workers/off-chain/build-executors)
- [LayerZero V2 message options](https://docs.layerzero.network/v2/concepts/message-options)
- [Official LayerZero V2 issue tracker](https://github.com/LayerZero-Labs/LayerZero-v2/issues)
- [Official `#dev-general` Discord channel](https://discord.com/invite/ktbvm8Nkcr)

## `lzReceive` native-value alternative

The alternative is supported by all relevant local protocol implementations:

1. Stellar's Executor fee parser accepts a 32-byte lzReceive option containing
   `gas:u128` and `value:u128`, aggregates the value, and rejects only if the
   destination is a V1 endpoint or the native cap is exceeded.
2. Stellar's Type-3 option splitter preserves the executor option bytes. The
   deployed source OApp's `combine_options` appends caller options to the
   enforced option, so the caller must add only a value-bearing option with
   zero additional gas. Multiple lzReceive options are summed by the protocol.
3. The EVM Executor's `execute302` forwards its transaction `msg.value` to
   `EndpointV2.lzReceive`.
4. EVM Endpoint V2 forwards that value to the OApp's payable `lzReceive`.
   It clears the verified payload before calling the OApp. If the OApp
   reverts, the Endpoint state and the OApp's state change revert together;
   the Executor catches the failure and emits `lzReceiveAlert`, leaving the
   message available for a classified retry.
5. The OApp's public receiver entry point accepts only the configured local
   Endpoint and the trusted Stellar peer. The revised receiver additionally
   binds the GUID, recipient and exact amount at the forwarding boundary.

For the requested `0.000005 ETH` (`5,000,000,000,000 wei`):

- Message: `abi.encode(address recipient, uint256 amountWei)`.
- Caller option: `000301002101` + 16 zero bytes of additional gas + the
  16-byte value.
- Existing enforced option: 500,000 lzReceive gas and zero value.
- Combined result: 500,000 lzReceive gas and exactly `5,000,000,000,000 wei`
  of `msg.value`, with no `nativeDrop` instruction.

The exact recipient/amount message quote was read from the deployed Stellar
OApp without signing or broadcasting:

- Soroban quote: `4,613,540 stroops` (`0.4613540 XLM`).
- Active Arbitrum Executor fee-library read: `112,959,274,562,826 wei` for
  the combined value option and 64-byte message.
- Native cap check: `5,000,000,000,000 wei` requested versus
  `12,220,000,000,000,000 wei` cap.

## Minimal isolated implementation

The revised `GasStationReceiver`:

- ABI-decodes `(recipient, amountWei)` from the message;
- rejects a zero/invalid recipient;
- requires `msg.value == amountWei`;
- requires the configured trusted Stellar peer and an unconsumed GUID;
- marks the GUID and forwards the exact value in the same execution;
- reverts if the recipient call fails, so the GUID mark and transfer are
  rolled back together.

No receiver-side mechanism is used to mask or refund native-drop duplicates;
the revised implementation eliminates the separate native-drop operation.

Verification performed locally:

- `forge test --use solc --offline -vv`: **7/7 passing**.
- `npm run compile:evm`: **pass**, revised `GasStationReceiver` artifact
  emitted at `contracts/evm/artifacts/GasStationReceiver.json`.
- Tests cover exact value, trusted source, duplicate GUID, zero recipient,
  insufficient value, excess value, failed forwarding atomicity and direct
  unauthorized execution.

The implementation and test sources are isolated under
`contracts/evm/src/GasStationReceiver.sol` and
`contracts/evm/test/GasStationReceiver.t.sol`. The source-message and option
encoding helper is `scripts/encode-value-forward.mjs`.

## Controlled retest plan — not broadcast

Only after explicit approval and a fresh quote/preflight:

1. Deploy a revised EVM receiver and configure its Stellar peer, reusing the
   deployed Stellar OApp and existing LayerZero infrastructure wherever the
   address/configuration boundary permits.
2. Generate a fresh zero-balance recipient and verify its balance.
3. Encode only `(recipient, 5,000,000,000,000 wei)` in the message and only
   the value-bearing lzReceive caller option. Confirm the combined packet has
   no native-drop option.
4. Re-simulate the current Stellar transaction and enforce the remaining
   cumulative ceilings before signing. The prior remaining budgets are
   `34.7696299 XLM` and `0.00010179299 ETH`; the destination value alone would
   be `0.000005 ETH`, and the new Soroban resource/inclusion boundary must be
   freshly measured.
5. Execute once, then independently verify one message execution, one GUID,
   one forwarding event and an exact recipient balance increase of
   `5,000,000,000,000 wei`. A failed recipient call must remain retryable with
   no recipient credit; any second credit is an immediate NO-GO.

No live retest was approved or broadcast in this investigation.

## Integration decision

**GO for isolated value-path integration work; NO-GO for the existing
native-drop path; NOT YET LIVE-ACCEPTED.** The custom deployment proof remains
preserved as historical evidence, while frontend Gas Station integration must
wait for approval and one controlled value-path retest that independently
confirms exact once-only credit.
