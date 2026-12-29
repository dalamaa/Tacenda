# Custom OApp deployment and native-drop execution — 2026-12-29

## Result

The authorized incremental Testnet deployment completed. Both custom OApps
were deployed and configured, and one Stellar-funded custom message reached
Arbitrum Sepolia. The receiver OApp executed once, but the LayerZero Executor
credited the native-drop recipient twice through two successful native-drop
transactions. No resend was initiated by Tacenda. The route therefore proves
custom OApp delivery, but has a genuine duplicate-native-drop blocker for an
exact-once/exact-amount acceptance claim.

## Deployed identities

| Component | Address | Verification |
| --- | --- | --- |
| Stellar source OApp | `CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW` | Predicted deterministic ID; final owner/endpoint/peer/options reads match. |
| Stellar WASM | SHA-256 `59325cbba40c3f209efb34e3ca4e47c2f8b087f662f1d497cfc1a7d3ed38bac9` | Exact compiled artifact; `getLedgerEntries` returned the installed WASM entry. |
| EVM receiver | `0x370915a84465069bdC3F9E506dFE3BA95353f407` | Predicted nonce-0 address; deployed runtime bytecode is 4,823 bytes. |
| EVM deployer | `0x2d9a5e22BEE64e74881da7772282Da569639eF72` | Local key derives to the declared address; owner/delegate. |
| Drop recipient | `0xC50E5C1B7f5915F96852e50Eb6Ad52C8880A475A` | Fresh local key; balance was zero before execution. |

## Stellar transactions

| Stage | Transaction | Actual fee |
| --- | --- | ---: |
| WASM install | `b63d9476467607b05fdc9949a5691c6301b0fb7eef8907a64e6508c2e8e32d94` | `34,490,874` stroops = `3.4490874 XLM` |
| Constructor deployment | `c18fd966cceb5ae10198526433b49dd6f979732ea257725599bd93a54c1f70fd` | `223,765` stroops = `0.0223765 XLM` |
| `set_peer(40231, EVM receiver)` | `535adde4427ea88e66c80d41d1069e4d6f1e3ba2686043f5c7f8f1883f4f37de` | `112,685,954` stroops = `11.2685954 XLM` |
| `set_enforced_options` | `443bc09c950e320122b3e6a403f2e6e2105c678fe27ff815199dbcd3fba44ed2` | `115,896` stroops = `0.0115896 XLM` |
| Custom `send_gas_drop` | `8d2e934f5e743219737fde7d1e57918751c59c3498caf038bfc01d398cb05a14` | `175,271` stroops = `0.0175271 XLM` |

The custom message quote was `4,611,941` stroops (`0.4611941 XLM`). The
state-aware preflight signed a `203,462`-stroop resource allocation plus the
100-stroop inclusion fee, for a maximum custom-send total of `4,815,503`
stroops (`0.4815503 XLM`). Total XLM expenditure, including the LayerZero
quote and all five Stellar transaction fees, was `15.2303701 XLM`.

## EVM funding, deployment and configuration

- Funding transfer from the previously funded disposable wallet:
  `0x3b3192592841637794c21f6cc51dddffdad2a961834e92521731d17f8715dbe1`;
  `0.00005 ETH` transferred, with `0.00000063 ETH` source gas.
- Receiver deployment:
  `0xf9bb42d5c63e50929b81b86c28de1e1c0610d982fbd038e54ae32b62fb55231c`;
  `0.00003456195 ETH` gas.
- EVM `setPeer(40600, Stellar bytes32)`:
  `0x42c220bce0c2cec3f2bb881b5b454fda3cff62e37b6eb0133cf5e965431e53e0`;
  `0.00000143529 ETH` gas.
- EVM `setEnforcedOptions`:
  `0x2afe5533704ecf0f2482fe055cd0378ccc9622d68867220e323d41f54da6a37a`;
  `0.00000157977 ETH` gas.

The EVM deployer retained `0.00001242299 ETH`. Owner-funded EVM movement,
including the `0.00005 ETH` funding value, was `0.00008820701 ETH`. The
recipient received `0.000010 ETH` in total because of the duplicate native
drop, so the conservative combined Testnet ETH movement was `0.00009820701
ETH`, below the authorized `0.0002 ETH` ceiling.

## Configuration verification

- Stellar owner/delegate authorization: the public Stellar deployer
  `GAWZL6...W77D5`.
- Stellar Endpoint V2: `CALTBA5S6GRJEHAXFP45LGGLKWWAF7HTZCPNUBUJF2HWWRRLQNV35AIV`.
- Stellar peer for EID `40231`: bytes32 encoding of the EVM receiver.
- EVM Endpoint V2: `0x6EDCE65403992e310A62460808c4b910D972f10f`.
- EVM owner and Endpoint delegate: the dedicated EVM deployer.
- EVM peer for EID `40600`: raw Stellar contract bytes32
  `0x6fe41dc009566c9507d665520f02cec2c3db9ca82b4c43ba31355a83859908fe`.
- Enforced options on both OApps: Type-3 `lzReceive` gas `500000`, native
  value `0` (`0003010011010000000000000000000000000007a120`).
- Current LayerZero metadata remained active for EID `40600`/`40231`; no new
  DVN or Executor was deployed. The message record reported one required
  LayerZero Labs receive DVN and the active Endpoint configuration.

## Custom message and duplicate credit

- LayerZero GUID:
  `0x5736c4c3b1978a243a9b16435c26aa18bc9cee6c89cd510494f91c34fd14c737`.
- LayerZero status: `DELIVERED`; source and receiver addresses match the
  deployed custom pair.
- Executor delivery transaction:
  `0xc1f7e8ddb5d661d06f74484a13263393b45b31a10ee8f45bca99042cb03b93bf`.
- Primary native-drop transaction:
  `0x7477f3764c2ed9315c6e3d413acc18e835c8fd5d814e6dfae9d8cf1e946de564`;
  applied result `5,000,000,000,000 wei`, success.
- Second successful Executor native-drop call:
  `0xa742737912c41a4ebe79010374fcf94c537617a60e1ab3680d9300beecf7af47`;
  chain balance moved from `5,000,000,000,000` to `10,000,000,000,000 wei`.

The recipient balance was exactly zero at block `342291879`, exactly
`0.000005 ETH` after the primary drop at block `342291880`, and exactly
`0.000010 ETH` after the second call at block `342291882`. The EVM receiver's
`received` counter is `1`, so the duplicate affected native-drop credit rather
than OApp message execution. The duplicate was not caused by an automatic
Tacenda retry, and no return transaction was authorized or submitted.

## Acceptance and remaining blocker

- Custom Stellar OApp deployment/configuration: **PASS**.
- Custom EVM OApp deployment/configuration: **PASS**.
- Custom quote and state-aware preflight: **PASS; 21/21 tests**.
- Native ETH delivery: **DELIVERED**, but **exact-amount acceptance BLOCKED** by
  the duplicate native-drop credit.
- Test B USDC spending: **PENDING and not attempted**.
- No mainnet activity and no protected SPP identity access occurred.

The duplicate-native-drop investigation, decoded packet/options, Executor
calldata comparison, funding attribution and integration decision are recorded
in [`duplicate-native-drop-diagnosis-2026-12-29.md`](duplicate-native-drop-diagnosis-2026-12-29.md).
