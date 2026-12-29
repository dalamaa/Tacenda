# Custom OApp deployment readiness — 2026-12-29

## Checkpoint

**NO-GO for deployment / configuration / custom message.** This is a
read-only readiness checkpoint. No Stellar install, contract deployment, peer
configuration, DVN/executor update or LayerZero message was signed or
broadcast.

The state-aware expenditure boundary itself is **GO-READONLY-PREFLIGHT**. The
custom route is not yet eligible for that decision because its install,
constructor, configuration and custom quote cannot all be simulated from the
current on-chain state.

## Read-only deployment estimates

| Component | Evidence | Result |
| --- | --- | --- |
| Stellar source signer | public deployer `GAWZ…W77D5` | authorized identity is available locally; no signing was requested |
| Stellar WASM | 46,125 bytes; SHA-256 `59325cbba40c3f209efb34e3ca4e47c2f8b087f662f1d497cfc1a7d3ed38bac9` | compiled and verified locally |
| Stellar install | `simulateTransaction`, latest ledger `6511522` | minimum resource fee `40283888` stroops = `4.0283888 XLM`; transaction data returned |
| Stellar constructor deployment | build-only transaction, latest ledger `6511523` | blocked with `HostError: Error(Storage, MissingValue)` because the install is not on-chain |
| Predicted Stellar contract | deterministic salt `0x01` | `CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW` |
| Arbitrum Sepolia chain | RPC chain ID `0x66eee` | `421614` |
| EVM deployer | `0x2d9a5e22BEE64e74881da7772282Da569639eF72` | balance exactly `0x0` wei; no deployment authorization can proceed |
| EVM deployment | `eth_estimateGas` | `0x11bc8d` gas at `0x1319a60` wei = `0.000023280166668 ETH` estimated execution fee |
| Predicted EVM receiver | deployer pending nonce `0` | `0x370915a84465069bdC3F9E506dFE3BA95353f407` |
| Initial recipient | fresh dedicated address | exactly `0x0` wei on Arbitrum Sepolia |

The install estimate is a simulation minimum, not a final charged fee. The
constructor estimate is unavailable until the install is actually present on
chain. The EVM estimate excludes peer/options configuration gas because the
predicted contract has no code until deployment.

## Exact configuration plan

Authorized configuration signer for both custom OApps is the corresponding
deployer identity; the protected settlement and note-owner identities are not
used.

1. Stellar constructor: owner/delegate =
   `GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5`; Endpoint =
   `CALTBA5S6GRJEHAXFP45LGGLKWWAF7HTZCPNUBUJF2HWWRRLQNV35AIV`; salt is 32
   bytes ending in `01`.
2. Stellar `set_peer`: `eid = 40231`, peer bytes32 =
   `0x000000000000000000000000370915a84465069bdC3F9E506dFE3BA95353f407`,
   operator = the Stellar deployer.
3. Stellar `set_enforced_options`: one parameter with `eid = 40231`,
   `msg_type = 1`, options bytes =
   `0x0003010011010000000000000000000000000007a120`, operator = the Stellar
   deployer. This is Type-3 `lzReceive` gas `500000`, native value `0`.
4. EVM constructor: Endpoint =
   `0x6edce65403992e310a62460808c4b910d972f10f`; delegate/owner = the EVM
   deployer.
5. EVM `setPeer(40600, bytes32)`: peer bytes32 =
   `0x6fe41dc009566c9507d665520f02cec2c3db9ca82b4c43ba31355a83859908fe`,
   the raw 32-byte Stellar contract ID.
6. EVM `setEnforcedOptions`: `[{ eid: 40231, msgType: 1, options:
   0x0003010011010000000000000000000000000007a120 }]`.

The read-only probe generated the EVM calldata for steps 5–6:

```text
setPeer:
0x3400288b0000000000000000000000000000000000000000000000000000000000009e986fe41dc009566c9507d665520f02cec2c3db9ca82b4c43ba31355a83859908fe

setEnforcedOptions:
0xb98bd0700000000000000000000000000000000000000000000000000000000000000020000000000000000000000000000000000000000000000000000000000000000100000000000000000000000000000000000000000000000000000000000000200000000000000000000000000000000000000000000000000000000000009d270000000000000000000000000000000000000000000000000000000000000001000000000000000000000000000000000000000000000000000000000000006000000000000000000000000000000000000000000000000000000000000000160003010011010000000000000000000000000007a12000000000000000000000
```

The existing verified Endpoint defaults remain the proposed DVN/executor
boundary: no custom DVN or executor deployment/configuration is proposed. The
upstream route used the current registry executor
`0x5df3a1cebbd9c8ba7f8df51fd632a9aef8308897` and required DVN
`0x53f488e93b4f1b60e8e83aa374dbe1780a1ee8a8`; those values must be re-read
immediately before any approved custom send.

## Expenditure boundary and approval status

Known read-only values are:

- Stellar install simulation minimum: `4.0283888 XLM`;
- upstream reference quote for the fresh recipient and `0.000005 ETH` drop:
  `0.4611731 XLM`, with signed maximum total `0.4642832 XLM`;
- EVM deployment estimate: `0.000023280166668 ETH`;
- custom constructor/configuration fees: unknown until the install and both
  contracts exist;
- custom LayerZero quote: unavailable until the custom source OApp is deployed
  and peer/configuration state is live.

Therefore a complete cumulative XLM maximum cannot be honestly calculated yet.
The prior **50 XLM** figure remains an unapproved ceiling, not an assumption or
authorization. It may be sufficient, but that is not proven by the current
estimates. A future approval must specify the exact signed maximum for each
Stellar transaction, the exact EVM gas limits and funding, and the custom
message quote. Failed Soroban application can still charge inclusion and
non-refundable resource fees while returning unused refundable allocation;
failed EVM deployment/configuration consumes the gas actually used. Those
failure costs must be included explicitly.

## Acceptance and blockers

- Custom Stellar OApp compilation: **PASS**.
- Custom EVM OApp compilation: **PASS**.
- Fresh recipient initial ETH: **PASS — exactly zero**.
- Peer/options values: **prepared read-only; not live verified for custom code**.
- Native drop quote: **upstream reference only; custom quote pending**.
- Stellar install/deploy/configuration simulation: **BLOCKED until install is
  submitted and confirmed**.
- EVM deploy/configuration: **BLOCKED until the dedicated deployer is funded
  with approved Testnet ETH and the contract exists**.
- Deployment approval: **NO-GO**.

Explorer references: [fresh recipient](https://sepolia.arbiscan.io/address/0xC50E5C1B7f5915F96852e50Eb6Ad52C8880A475A),
[predicted receiver](https://sepolia.arbiscan.io/address/0x370915a84465069bdC3F9E506dFE3BA95353f407),
and [Stellar deployer](https://stellar.expert/explorer/testnet/account/GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5).
The predicted receiver has no on-chain code or transactions yet, so its link
is only an address reference.
