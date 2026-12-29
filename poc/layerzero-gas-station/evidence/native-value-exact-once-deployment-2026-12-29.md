# Native-value exact-once deployment and live proof — 2026-12-29

## Result

**PASS for the revised experimental Testnet value path.** The original
`Executor.nativeDrop` proof remains preserved as a historical exact-amount and
exactly-once failure. The revised path delivered exactly one native credit by
forwarding `lzReceive` `msg.value` through the destination OApp.

## Deployed contracts and configuration

| Component | Address / value | Transaction |
| --- | --- | --- |
| Existing Stellar source OApp | `CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW` | Existing deployment preserved |
| Revised Arbitrum receiver | `0xac83db8225735b98fbaaefe8a4d69c66cab55bbe` | `0xfa3996f98ad955ba80c9cba56ea14248f54b0c27461f442aecd0bc29c6c54970` |
| EVM trusted peer | Stellar raw bytes32 peer | `0x5351a3b8549d9dbbcea6804cdb014ef44e2264da054a4ce08fe362400a1ddba3` |
| EVM enforced options | EID `40231`, message type `1`, `lzReceive` gas `500000`, value `0` | `0xa483d6b2017a30833b37d515fdb88e098f41adb65a0de32afe7a485912dc2605` |
| Stellar source peer update | EID `40231`, revised EVM receiver peer | `5c2a93b2468006aff06926f2bc695b31f91d44fd8c807416b40e4def3ab73b7a` |

The receiver readback matched Endpoint
`0x6edce65403992e310a62460808c4b910d972f10f`, owner/delegate
`0x2d9a5e22BEE64e74881da7772282Da569639eF72`, and Stellar peer
`0x6fe41dc009566c9507d665520f02cec2c3db9ca82b4c43ba31355a83859908fe`.
The revised runtime bytecode is present and is 5,375 bytes.

## Live message

- Fresh recipient: `0xa2358a41d66c19d38701954E6C569fd5910d98e4`.
- Recipient balance before: `0 wei`.
- Requested amount: `5,000,000,000,000 wei` (`0.000005 ETH`).
- Finalized Stellar source transaction:
  `958b02b6b1658b4ed842bad64c6c48c7fba13771e1e6da6fc0e04f6f2c938bb4`.
- LayerZero GUID: `0xf2267a450a124a62e62603accd3b61e1d5a1e1d2f8cb76bcc7e3fea6bda049eb`.
- Source nonce: `1`.
- Destination transaction:
  `0x8c847cf896dfb9fad0a18f49897e877c53e2e50ffcad3c5790d9b7e325c38e85`.
- Destination transaction caller: `0xc3527d7ce6fe8baa57431e6b330a89277355ed8a`.
- Destination transaction target: configured Executor
  `0x5df3a1cebbd9c8ba7f8df51fd632a9aef8308897`.
- Destination transaction value: exactly `5,000,000,000,000 wei`.
- `GasStationReceived` was emitted once with the exact GUID, source EID,
  trusted Stellar sender, recipient and amount.
- Receiver `received() = 1`; `consumedGuid(GUID) = true`; receiver balance is
  `0 wei` after forwarding.
- Recipient balance after and at the latest bounded observation:
  `5,000,000,000,000 wei` exactly.
- LayerZero scan reports `DELIVERED` and `nativeDrop.status = N/A`.
- Six observations over 30 seconds showed one receiver event and no balance
  change or second credit.

The LayerZero packet options contained one combined `lzReceive` instruction:
enforced gas `500000` plus caller value `5,000,000,000,000 wei`, with no
encoded nativeDrop instruction. The source payload was the ABI encoding of
`(recipient, amountWei)`.

## Expenditure reconciliation

Stellar actual incremental expenditure:

- Peer update fee: `4,065` stroops.
- Source message fee: `166,307` stroops, plus LayerZero native fee
  `4,613,540` stroops.
- Total: `4,783,912` stroops = `0.4783912 XLM`.
- Remaining authorized Stellar budget: `34.2912387 XLM`.

Arbitrum Sepolia actual movement and gas:

- Disposable-wallet top-up: `40,000,000,000,000 wei`; transfer gas
  `420,000,000,000 wei` (`0x26cd7e06de890254ea672d5c5a03b95f7bc146a8134c0e1eeda8375b505e1698`).
- Receiver deployment gas: `25,434,308,004 wei`.
- Peer configuration gas: `957,338,430,000 wei`.
- Enforced-option configuration gas: `1,053,811,908,000 wei`.
- Exact recipient credit: `5,000,000,000,000 wei`.
- Destination Executor transaction gas: `4,148,102,304,000 wei`, paid by the
  Executor worker rather than the Tacenda deployer.
- Conservative all-in total including the Executor gas and recipient credit:
  `77,013,560,646,000 wei` = `0.000077013560646 ETH`.
- Remaining authorized ETH budget on that conservative basis:
  `24,779,429,354,000 wei` = `0.000024779429354 ETH`.

## Verification

- `forge test --use solc --offline -vv`: **7/7 passing**.
- `npm run compile:evm`: **pass**.
- State-aware preflight regression: **21/21 passing**.
- Live value-path preflight: **GO**, quote `4,613,540` stroops, maximum
  source spend `4,806,788` stroops, reserve sufficient, no restoration
  required.
- Replay protection, trusted-peer, exact-value, failed-forwarding atomicity
  and unauthorized-entry tests are local deterministic evidence; no paid
  duplicate message was submitted.

Test B USDC spending remains pending and did not block this proof.

## Acceptance

The revised value-forwarding Gas Station is **GO for experimental Testnet
frontend integration**. This is not production certification, an exact-once
guarantee for the rejected nativeDrop mechanism, or evidence of mainnet
economics.

Frontend integration has **not started**. The integration must use a
customer-controlled public Stellar funding identity for public Gas Station
transactions. Protected SPP identities must never fund those public
transactions. Test B USDC spending remains pending and non-blocking.

The durable checkpoint commands are:

```sh
npm run compile:evm --prefix poc/layerzero-gas-station
(cd poc/layerzero-gas-station/contracts/evm && forge test --use solc --offline -vv)
npm run test:preflight --prefix poc/layerzero-gas-station
```

Reproducible artifacts are pinned by the repository lockfiles and source
configuration. The deployed receiver runtime bytecode is 5,375 bytes. The
current generated EVM artifact JSON SHA-256 is
`6f4a024f504fb35f0dfe0cde756635ab79a228d4d40cf9cb132d8a4fdde85682`; the
Stellar WASM SHA-256 is
`59325cbba40c3f209efb34e3ca4e47c2f8b087f662f1d497cfc1a7d3ed38bac9`.
No credentials, private keys, wallet backups or browser storage are part of
this checkpoint.

The original duplicate-nativeDrop diagnosis remains at
[`duplicate-native-drop-diagnosis-2026-12-29.md`](duplicate-native-drop-diagnosis-2026-12-29.md)
and is not overwritten or reclassified.
