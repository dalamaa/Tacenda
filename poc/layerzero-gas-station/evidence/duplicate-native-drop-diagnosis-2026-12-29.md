# Duplicate native-drop diagnosis — 2026-12-29

## Acceptance result

The custom OApps and cross-chain message are technically successful. The
requested `0.000005 ETH` delivery is not an exact-amount or exactly-once pass:
the fresh zero-balance recipient ended with `0.000010 ETH`.

| Criterion | Result |
| --- | --- |
| Custom Stellar OApp deployment | PASS |
| Custom EVM OApp deployment/configuration | PASS |
| Cross-chain message execution | PASS |
| Native gas delivery | PASS |
| Exact-amount delivery | FAIL |
| Exactly-once native delivery | FAIL |

The deployment checkpoint, credentials, full transaction hashes and prior
expenditure ledger remain in
[`custom-oapp-deployment-2026-12-29.md`](custom-oapp-deployment-2026-12-29.md).
No contract was redeployed, no successful message was repeated, and no
automatic resend or refund was submitted.

## Source transaction and options

The source transaction was read from Soroban `getTransaction` and Horizon:

- Stellar transaction: `8d2e934f5e743219737fde7d1e57918751c59c3498caf038bfc01d398cb05a14`
- Status: `SUCCESS`, ledger `6511828`, source
  `GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5`
- Actual Stellar fee: `175,271` stroops (`0.0175271 XLM`); one successful
  source transaction and one `gs_sent` event were observed.
- Payload: `0x746163656e64612d637573746f6d2d6e61746976652d64726f70`
  (`tacenda-custom-native-drop`)
- GUID: `0x5736c4c3b1978a243a9b16435c26aa18bc9cee6c89cd510494f91c34fd14c737`
- LayerZero pathway nonce: `1`; source EID `40600`; destination EID `40231`.

The caller-supplied Type-3 option was exactly one native-drop option:

```text
00030100310200000000000000000000048c27395000000000000000000000000000c50e5c1b7f5915f96852e50eb6ad52c8880a475a
```

It encodes one `OPTION_TYPE_NATIVE_DROP` entry for `5,000,000,000,000 wei`
to `0xC50E5C1B7f5915F96852e50Eb6Ad52C8880A475A`. The enforced option was:

```text
0003010011010000000000000000000000000007a120
```

It encodes one `lzReceive` option with `500,000` gas and zero native value.
The deployed Stellar OApp removes only the caller's Type-3 header and appends
the caller option to the enforced option. The combined packet option was:

```text
0003010011010000000000000000000000000007a1200100310200000000000000000000048c27395000000000000000000000000000c50e5c1b7f5915f96852e50eb6ad52c8880a475a
```

LayerZero Scan independently decoded that packet as exactly one `lzReceive`
option (`gas=500000`, `value=0`) and exactly one `nativeDrop` entry with the
same amount and recipient. There is no second native-drop instruction in
Tacenda's source arguments, enforced options, combined options or packet.

The verified packet header was:

```text
0x01000000000000000100009e986fe41dc009566c9507d665520f02cec2c3db9ca82b4c43ba31355a83859908fe00009d27000000000000000000000000370915a84465069bdc3f9e506dfe3ba95353f407
```

The DVN-recorded payload hash was
`0x672d1d05388c48dd386ae45a7dde72329d1226e8ac7208fbed8e82d81267a120`.

## Destination execution and duplicate calls

The normal message execution was:

- `0xc1f7e8ddb5d661d06f74484a13263393b45b31a10ee8f45bca99042cb03b93bf`,
  block `342291851`, `Executor.execute302`, caller
  `0xc3527d7ce6fe8baa57431e6b330a89277355ed8a`, value `0`.
- The calldata bound the same GUID, receiver, source EID, sender and nonce as
  the source packet. The receipt succeeded and the custom receiver's
  `received()` counter is `1`.

The LayerZero record also shows one later retry attempt:

- `0x3b7304e9755272363378a3155b78b38b9ace56c4a362e33281f5b46ea2b1c823`,
  block `342291855`, `Executor.execute302`, caller
  `0xf5e8a439c599205c1ab06b535de46681aed1007a`, value `0`.
- LayerZero classified it as `LZ_PayloadHashNotFound`, expected zero and
  actual payload hash `0x672d1d...67a120`. The Arbitrum receipt is status `1`
  because the Executor caught the Endpoint failure and emitted the alert; it
  did not execute the receiver a second time or credit the recipient.

Two separate successful `Executor.nativeDrop` calls then credited the same
option:

| Transaction | Block | Caller | `nativeDropGasLimit` | Value | Result |
| --- | ---: | --- | ---: | ---: | --- |
| `0x7477f3764c2ed9315c6e3d413acc18e835c8fd5d814e6dfae9d8cf1e946de564` | 342291880 | `0xc3527d7ce6fe8baa57431e6b330a89277355ed8a` | 30,000 | `5,000,000,000,000 wei` | one successful drop |
| `0xa742737912c41a4ebe79010374fcf94c537617a60e1ab3680d9300beecf7af47` | 342291882 | `0xf5e8a439c599205c1ab06b535de46681aed1007a` | 350,000 | `5,000,000,000,000 wei` | one successful drop |

Both calls decoded to `Executor.nativeDrop`, selector `0x475b6d9e`,
destination EID `40231`, OApp
`0x370915a84465069bdC3F9E506dFE3BA95353f407`, and origin
`(srcEid=40600, sender=0x6fe41dc009566c9507d665520f02cec2c3db9ca82b4c43ba31355a83859908fe, nonce=1)`.
Each had exactly one parameter
`(recipient=0xC50E5C1B7f5915F96852e50Eb6Ad52C8880A475A, amount=5000000000000)`
and emitted `NativeDropApplied` with success `[true]`.

The two calldata payloads differ only in the native-drop gas-limit word
(`30000` versus `350000`); the origin, OApp, recipient and amount are the
same. Both callers have the Executor `ADMIN_ROLE`. The recipient balance was
`0` at block `342291879`, `5,000,000,000,000 wei` after the first call, and
`10,000,000,000,000 wei` after the second.

The earlier upstream proof is the control comparison: it had one native-drop
entry for `0.0005 ETH`, one successful native-drop transaction
(`0xc4d64ece171d710c65da46ebc948ac953b073c1ede0f98cb714cfa341e1c24c2`), and
the recipient finished at exactly `0.0005 ETH`.

The official Arbitrum Sepolia RPC does not expose `debug_traceTransaction` or
`trace_transaction`; therefore the execution evidence here is the decoded
calldata, receipt status/logs, Endpoint error record and independent balance
transitions. This leaves the off-chain worker scheduler decision, rather than
the on-chain cause of the duplicate, as the only unresolved detail.

## Root cause and funding

The duplicate did **not** originate in Tacenda's contracts or option
construction. The source packet contained one native-drop instruction, and the
custom receiver executed once. The immediate cause is two independent
upstream Executor admin signers submitting the same native-drop job for the
same packet origin/nonce. The public chain proves the duplicate Executor
calls; it does not expose the off-chain scheduler decision that caused both
workers to submit them. That scheduler/retry detail remains unresolved, but
the origin of the duplicate credit is upstream infrastructure, not a second
Tacenda instruction or a receiver replay.

The additional `5,000,000,000,000 wei` was funded by the second Executor
caller `0xf5e8a439c599205c1ab06b535de46681aed1007a`. Its balance fell by
`6,175,304,000,000 wei` in the successful second call: `5,000,000,000,000`
wei value plus `1,175,304,000,000 wei` gas. The first caller's corresponding
debit was `6,776,436,012,800 wei`. The Stellar sender incurred no second
charge: there is one custom Stellar send transaction, one source fee of
`175,271` stroops, and the previously recorded single LayerZero quote. The
extra destination credit was not charged again to the Stellar sender.

## Correction and integration accounting

No option or contract correction is justified. The OApp's existing
`combine_options` behavior is the required enforced-`lzReceive` plus
caller-native-drop composition, and changing it would not control a separate
Executor-native transfer. Receiver-side replay protection would also not
control a native transfer made directly by the Executor, so none was invented.

The smallest safe correction is accounting in
`scripts/state-aware-preflight.mjs`: it now distinguishes
`MESSAGE_PENDING`, `NATIVE_CREDIT_PENDING`, `EXACT_NATIVE_CREDIT_RECEIVED`,
`EXCESS_NATIVE_CREDIT_RECEIVED`, `INSUFFICIENT_NATIVE_CREDIT` and
`DELIVERY_FAILED`. Every state keeps `automaticResend: false`; excess credit
is surfaced as excess and is never silently classified as exact or returned.

Regression result: `npm run test:preflight --prefix poc/layerzero-gas-station`
passes **21/21**, including exact, excess, insufficient, pending and failed
delivery cases.

## Controlled retest proposal

No retest was broadcast. The root cause is established, but no upstream
duplicate-suppression correction is available in this repository, so the
controlled retest is **ON HOLD** rather than presented as a safe acceptance
step.

If explicitly approved after an upstream safeguard is identified, the retest
would reuse both deployed OApps, use a fresh recipient with a verified zero
balance, request exactly `5,000,000,000,000 wei`, and require a fresh quote and
state-aware preflight. The prior custom-send calculation was
`0.4611941 XLM` quote plus `0.0203562 XLM` signed resource/inclusion boundary,
or `0.4815503 XLM` maximum source expenditure; the retest must replace that
with a fresh quote/simulation before signing. Current remaining cumulative
budgets, after the completed deployment and duplicate observation, are
`34.7696299 XLM` and `0.00010179299 ETH` under the stated ceilings. A retest
would add one requested `0.000005 ETH` destination value at minimum, with any
duplicate risk treated as a stop condition rather than an acceptable outcome.

## Integration decision

**NO-GO for exact native-drop integration.** The route may report message
execution and native-credit evidence separately, but it must not report an
exact delivery or automatically resend this GUID. The custom deployment and
cross-chain message remain preserved as PASS evidence; exact amount and
exactly-once native delivery remain FAIL until upstream duplicate behavior is
eliminated or a justified, controlled retest demonstrates the required
property.
