# Gas Station BNB Chain Testnet route proof

Date: 2026-12-30  
Scope: authorized BNB Testnet deployment, configuration and one live native
refill; no mainnet activity or real-money expenditure.

## Verdict

| Route | Classification | Meaning |
| --- | --- | --- |
| Stellar Testnet → Arbitrum Sepolia | **PASS** | Existing exact-once native-value evidence is preserved. No Arbitrum peer or receiver was changed. |
| Stellar Testnet → BNB Smart Chain Testnet | **PASS / NOT CUSTOMER-VERIFIED** | Receiver deployment, both peers/options, fresh quote/simulation and one exact native delivery are verified. Ordinary Freighter customer authorization remains a separate acceptance requirement. |
| Stellar Testnet → Base Sepolia | **BLOCKED** | Base’s Endpoint V2 does not support Stellar EID `40600` on the queried Testnet endpoint, and its registered Base libraries do not support that EID. |
| Stellar Testnet → Solana Devnet native SOL | **PARTIAL / native route blocked** | LayerZero Solana transport metadata exists, but no upstream direct-native-SOL recipient program/account route has been proven for Tacenda. A separate program is required; no large subsystem was added. |

The contract-level success criterion is met: a fresh zero-balance BNB wallet received
exactly `0.000005 BNB` from a single Stellar source transaction, the receiver
retained no native balance, one event exists and its GUID is consumed. The route
is not called fully customer-verified until the browser/Freighter workflow is
tested with an ordinary customer account.

## Deployment and verification result

The existing deployer `0x2d9a5e22BEE64e74881da7772282Da569639eF72` was verified
on chain ID `97` at `0.001000000000000000 tBNB` before deployment. It ended at
`0.0008628164 tBNB`. The fresh recipient was
`0xF2dfdF1EaFa5926860a42B0C16C79341D9c73194`, zero before delivery and
`0.000005 BNB` afterward.

Deployment: receiver `0x370915a84465069bdC3F9E506dFE3BA95353f407`, transaction
`0x7da3ecb2a77a59517b1987034a6ef6cb4e6410adac62d2a24fc6ade91cbb3b36`, actual
fee `0.0001271334 BNB`. BNB `setPeer` transaction
`0x88de74673c9762180abb860fa023acdc1db4fbfb605ae789555cfb816dffc359` cost
`0.0000047843 BNB`; enforced options transaction
`0xb802520de1bdff9b7521618d0617e2e60820520624391f785e250cd8adf1be97` cost
`0.0000052659 BNB`. BNB deployer/configuration spend was `0.0001371836 BNB`;
including the separate delivered amount, the bounded Testnet total was
`0.0001421836 BNB`.

The Stellar BNB peer transaction is
`c1b0fba9579caf2980abdd56ddefc6dde44eba81418d38d64b9a5468f38821d0` and
charged `0.010624 XLM`; enforced options is
`a0e35a41fe56f851288148a4f2aea37acb4989bfada0a344ab693d2d4be9eeef` and
charged `0.0116304 XLM`. The existing Arbitrum peer and EID `40231` option
read back unchanged.

The single live source transaction is
`8de9896d053809a48a3c8ca818f0160eb5738961fc3102ef9bf65eb77f5e41e0`, charged
`0.1310378 XLM`. Its fresh quote paid a LayerZero native messaging fee of
`1.3666074 XLM`; the maximum source bound was `1.5173022 XLM` and no
restoration was required. Total actual XLM spend for the two source config
writes and refill was `1.5198996 XLM`, below the 50-XLM limit.

Destination execution transaction:
`0xaffdb920131ae311df351a82f7881a7235906ac0a66f3fed81173c51ce9ed1fd`.
It used `172,171` gas at `0.15 gwei` (`0.00002582565 BNB` executor-side gas
cost, paid by the messaging execution path). GUID
`0x32a34d55f35fd0c683dd95a18bbfd90344e9882ed0ade7a82b72861017c835a2` has
exactly one receiver event and `consumedGuid == true`; receiver `received()` and
native balance are both zero.

## BNB feasibility

The official BNB Testnet configuration lists chain ID `97`, native symbol `tBNB`, and the public RPC `https://data-seed-prebsc-1-s1.bnbchain.org:8545`. LayerZero metadata and the read-only BNB RPC identify:

| Item | Observed value |
| --- | --- |
| BNB Testnet LayerZero EID | `40102` |
| Stellar Testnet LayerZero EID | `40600` |
| Endpoint V2 | `0x6edce65403992e310a62460808c4b910d972f10f` |
| Endpoint local EID | `40102` |
| `isSupportedEid(40600)` | `true` |
| Default receive library | `0x188d4bbCeD671A7aA2b5055937F79510A32e9683` |
| Default send library | `0x55f16c442907e86D764AFdc2a07C2de3BdAc8BB7` |
| Executor | `0x31894b190a8babd9a067ce59fde0bfcfd2b18470` |
| Executor `lzReceiveBaseGas` | `85,000` |
| Executor multiplier | `12,000` bps |
| Executor native cap | `10,000,000,000,000,000 wei` = `0.01 BNB` |

The current default ULN configuration is one required LayerZero Labs DVN and no optional DVNs. The receive-side default uses one confirmation; the send-side default uses five confirmations. This is the default protocol path, not a Tacenda-specific configuration transaction.

The public read-only estimates for the compiled `GasStationReceiver` and
representative BNB Testnet operations were:

- creation data: `5,898` bytes;
- estimated deployment gas: `1,282,591`;
- observed BNB Testnet gas price: `100,000,000 wei` (`0.1 gwei`);
- estimated receiver deployment fee: `128,259,100,000,000 wei` (`0.0001282591 BNB`).
- native EOA transfer: `21,225` gas / `0.0000021225 BNB` at the observed gas price;
- representative WBNB transfer: `34,565` gas / `0.0000034565 BNB`;
- representative WBNB approval: `46,145` gas / `0.0000046145 BNB`.

The ERC-20 estimates used the BSC Testnet WBNB contract
`0xae13d989dac2f0debff460ac112a837c89baa7cd` and a public token holder only as
the read-only `eth_estimateGas` sender. No key or transaction was associated
with that holder.

This is a Testnet estimate at one RPC state, not a guaranteed fee. It excludes the EVM peer/options transactions, Stellar peer/options transactions, Soroban resource/inclusion fees, and the LayerZero message fee. Configuration fees must be re-estimated after the receiver address exists.

### Compatibility with the existing sender and receiver

The existing Stellar source OApp takes the destination EID, opaque ABI payload and Type-3 options as arguments. It does not contain an Arbitrum-only branch. The existing EVM receiver is also EVM-generic: it inherits `OApp`, accepts payable `lzReceive`, validates the trusted peer and GUID, decodes `(recipient, amountWei)`, requires `msg.value == amountWei`, marks the GUID, and forwards the value atomically. Its local Forge suite covers trusted-peer validation, exact-value mismatch, duplicate GUID rejection and forwarding-failure atomicity.

Therefore the smallest BNB implementation is **no Solidity logic change** and **no Arbitrum mutation**. It needs a separately deployed BNB receiver and route configuration:

1. Deploy the existing `GasStationReceiver` with the BNB Endpoint V2 address and the approved EVM owner/delegate.
2. On BNB, set the receiver peer for source EID `40600` to the exact Stellar OApp raw contract bytes32.
3. On BNB, enforce the existing `lzReceive` gas option for destination EID `40102` (currently `500,000` gas in the experimental path); the caller option supplies the exact BNB value. Do not add a `nativeDrop` option.
4. On Stellar, set only the new BNB peer for EID `40102` to the receiver’s zero-left-padded EVM address and add the same destination-specific enforced option. Leave the Arbitrum peer and EID `40231` option untouched.
5. Re-quote `quote_gas_drop(40102, abi.encode(recipient, amountWei), options, false)` and state-aware simulate the exact send envelope immediately before authorization. Bind the quote, Soroban resource fee, inclusion fee, TTL/restoration state, recipient and amount together.

The receiver’s payable path is compatible with native BNB delivery because LayerZero’s EVM options carry a `msg.value` for `lzReceive`; the receiver does not rely on Executor `nativeDrop`. The Arbitrum Testnet execution proves this receiver pattern, but it is not BNB delivery evidence.

## BNB economics and quote mechanism

The executable mechanism is now verified: construct the amount-specific ABI
payload and value-bearing Type-3 option, call `quote_gas_drop` for EID `40102`,
simulate the exact Soroban transaction, and bind the quote to the recipient,
amount, options, resource fee and ledger state. For the live `0.000005 BNB`
run, the separate values were:

1. native BNB delivered to the customer;
2. LayerZero native messaging fee in XLM;
3. Soroban resource fee in XLM;
4. Stellar inclusion fee in XLM;
5. any separately required restoration fee.

For BNB-specific refill labels, do not hard-code the current Arbitrum values as
mainnet economics. The local implementation uses these Testnet-only amount
presets from the observed gas estimates:

| Label | Delivered BNB | Rationale |
| --- | ---: | --- |
| Emergency | `0.000005 BNB` | Covers one native transfer with a buffer at the observed Testnet gas price. |
| Small reserve | `0.00001 BNB` | Covers a native transfer or a representative WBNB operation with a buffer. |
| Larger refill | `0.00002 BNB` | Provides several low-cost destination operations while remaining far below the Executor cap. |

These are quote inputs, not guaranteed prices or recommendations. The final quote must use the live gas price/operation estimate, stay below the `0.01 BNB` Executor native cap, and show the BNB delivery separately from all XLM costs. Mainnet economics are unknown and are not inferred from these Testnet values.

The live quote was `13,666,074` stroops (`1.3666074 XLM`) LayerZero native
messaging fee, `1,506,848` stroops Soroban resource fee and `100` stroops
inclusion fee. Its maximum source expenditure bound was `15,173,022` stroops
(`1.5173022 XLM`), with no restoration preamble. The source transaction
actually charged `1,310,378` stroops (`0.1310378 XLM`) in Stellar fees. The
destination executor transaction used `172,171` gas and cost `0.00002582565`
BNB in execution gas; that is not a customer-facing guaranteed mainnet price.

## Base diagnosis

The earlier `isSupportedEid(40600) == false` result came from a read-only call to `isSupportedEid(uint32)` on Endpoint V2 `0x6edce65403992e310a62460808c4b910d972f10f`, using the Base Sepolia RPC `https://sepolia.base.org`. That endpoint reports local EID `40245`.

Current Base reads are:

- `isSupportedEid(40600)`: `false`;
- `defaultReceiveLibrary(40600)`: zero address;
- `defaultSendLibrary(40600)`: zero address;
- Base receive/send libraries are registered, but each `isSupportedEid(40600)` is `false` and each supports `40245`.
- BNB’s receive/send libraries are not registered on the Base endpoint.

Thus this is not merely a missing Tacenda OApp default. An explicit OApp library/DVN setting cannot turn an unregistered or EID-incompatible Base endpoint library into a Stellar pathway. No bypass or Base configuration transaction is proposed. This matches the contrast with Arbitrum, whose Endpoint V2 reports Stellar EID support and has nonzero default libraries for `40600`.

## Solana bounded investigation

LayerZero metadata identifies Solana Devnet EID `40168`, Endpoint `76y77prsiCMvXMjuoZ5VRrhG5qYBrUMYTE5WgHqgjEn6`, Executor `6doghB248px58JSSwG4qejQ46kFMW4AMj7vzJnWZHNZn`, and a send/receive ULN configuration. The Solana Endpoint, Executor and DVN accounts were executable in the read-only Devnet checks.

The upstream LayerZero Solana documentation and retry example show a different model from the EVM receiver:

- execution supplies a lamport amount to the Solana `lzReceive` instruction;
- native-drop amounts are lamports, and the program/account model must pull or transfer SOL;
- token examples need recipient token accounts/ATAs and may need rent for account creation;
- the upstream OFT example is a token program/store/PDA example, not a direct native-SOL refill to an arbitrary zero-balance wallet.

The current RPC reported `754,475` lamports for a 165-byte rent-exemption query. That is not a universal destination funding amount; ATA/account size and rent rules differ. A zero-balance recipient also needs a valid system account and a program-specific transfer/replay state path. The existing EVM receiver cannot be reused. Implementing this safely would require a Solana program or a narrowly proven upstream native-SOL OApp, explicit account/PDA semantics, atomic replay storage, exact amount binding, and deployment/faucet evidence. That is outside the remaining milestone time and no Solana subsystem was started.

Free Devnet SOL is available through the Solana web faucet, but the public
Devnet RPC airdrop is closed and the faucet is rate-limited. That makes funding
available for a later approved investigation, not evidence that the required
program deployment and recipient-account route is inexpensive or executable.

## Current live evidence

The authorized sequence completed with the existing receiver contract and no
Solidity changes: chain ID `97`, EID `40102`, Endpoint support for Stellar EID
`40600`, current DVN/Executor defaults and the `0.01 BNB` native cap were
verified; the BNB receiver and both BNB/Stellar EID `40102` configurations were
written and read back; and one fresh zero-balance recipient received exactly
`5,000,000,000,000 wei`. No `nativeDrop`, restoration transaction or prefunded
application liquidity was used. The Arbitrum EID `40231` peer/options read back
unchanged before and after.

The EVM peer is the raw 32-byte Stellar contract identifier, not a truncated or
substituted address. The Stellar peer is the BNB receiver’s 20-byte EVM address
left-padded to 32 bytes. The recipient remained nonce `0`; exactly one receiver
event exists for the GUID, `consumedGuid == true`, and the receiver retained no
native BNB. No duplicate submission or automatic resend was attempted.

## Historical deployment plan (superseded by evidence above)

Required accounts and operations:

- approved Stellar source-OApp owner/operator for the BNB peer and enforced-options calls;
- approved BNB Testnet EVM owner/deployer for a fresh `GasStationReceiver`;
- a fresh BNB Testnet EOA recipient with read-only balance exactly `0 wei` before the run;
- enough tBNB for receiver deployment and configuration, obtained through a permitted free-faucet path; the current official online faucet is blocked by its `0.002 BNB` mainnet prerequisite and the official Discord/Telegram alternatives require external social authentication;
- enough customer-controlled Stellar XLM above reserve for the freshly simulated message fee and Soroban envelope.

The live sequence would be:

1. Re-run the read-only endpoint, library, DVN and executor checks.
2. Deploy the receiver and record the contract address and deployment receipt.
3. Configure only the BNB receiver peer/options and Stellar BNB peer/options; read them back before sending.
4. Build a fresh amount-specific quote and state-aware Soroban simulation. Stop on unknown state, stale quote, insufficient reserve, or any restoration transaction that has not been separately authorized.
5. Authorize one Stellar send. Record source debit, LayerZero GUID and destination transaction.
6. Verify the recipient’s exact balance delta equals the requested BNB, the receiver event decodes the same recipient/amount, the GUID is consumed once, and no second delivery occurs after a duplicate retry attempt.
7. Preserve the receipt and recovery stage. Never auto-resend after an ambiguous delivery; reconcile by GUID and destination balance first.

No step above was broadcast in this milestone. The predicted BNB receiver for
the current deployer at pending nonce `0` is
`0x370915a84465069bdC3F9E506dFE3BA95353f407`; it is not a deployed-address
claim. A failed deployment/configuration or delivery must be recovered from its
recorded stage; it must not be replaced by a fabricated hash or local balance.

The pre-broadcast Stellar configuration simulations returned minimum Soroban
resource fees of `127,098` stroops for `set_peer(40102, ...)` and `138,681`
stroops for `set_enforced_options(40102, ...)`, with no restoration preamble.
These are simulation minima, not the final budget: the earlier first-peer
Arbitrum write actually charged `112,685,954` stroops (`11.2685954 XLM`) for
new persistent peer storage. The BNB quote itself correctly failed with source
contract error `#2001` while the BNB peer was absent. Consequently no combined
XLM expenditure was approved or broadcast.

The concrete Testnet rehearsal values are prepared as follows, but still require
fresh read-back and explicit authorization:

- deploy `GasStationReceiver(endpoint, approvedEvmOwner)` on chain `97`;
- call EVM `setPeer(40600, stellarOAppRawContractBytes32)`;
- call EVM `setEnforcedOptions([{ eid: 40102, msgType: 1, options: 0x0003010011010000000000000000000000000007a120 }])`;
- call Stellar `set_peer(40102, bnbReceiverAddressLeftPaddedToBytes32)`;
- call Stellar `set_enforced_options([{ eid: 40102, msg_type: 1, options: 0x0003010011010000000000000000000000000007a120 }])`;
- encode the message as `abi.encode(recipient, 5000000000000)` for an initial proposed delivery of exactly `0.000005 BNB`; encode the caller value option as Type-3 `lzReceive(gas=0, value=5000000000000)` using the existing `encode-value-forward.mjs` helper;
- confirm the fresh recipient has exactly `0 wei` before sending, then require a post-delivery delta of exactly `5,000,000,000,000 wei`.

The EVM peer is the raw 32-byte Stellar contract identifier, not a truncated
or substituted address. The Stellar peer is the BNB receiver’s 20-byte EVM
address left-padded to 32 bytes. If either read-back differs, the route stops
before quote or authorization. The initial amount is a test plan input, not a
claim that `0.000005 BNB` is sufficient for every future recipient operation.

## Local preparation and evidence

The read-only probe is [bnb-route-readiness.mjs](../poc/layerzero-gas-station/scripts/bnb-route-readiness.mjs). The deployment/configuration helpers are [deploy-bnb-route.mjs](../poc/layerzero-gas-station/scripts/deploy-bnb-route.mjs) and [configure-bnb-source.mjs](../poc/layerzero-gas-station/scripts/configure-bnb-source.mjs); the one-shot live sender is [send-bnb-value-forward.mjs](../poc/layerzero-gas-station/scripts/send-bnb-value-forward.mjs). The helpers require explicit broadcast flags where applicable, never print key material and never retry a refill.

Run the read-only probe with:

```sh
npm run readiness:bnb --prefix poc/layerzero-gas-station
```

It uses only public RPC reads and compiled bytecode, does not read wallet files, and has no signing/broadcast path. The existing exact-once receiver remains [GasStationReceiver.sol](../poc/layerzero-gas-station/contracts/evm/src/GasStationReceiver.sol); no BNB-specific receiver logic was added.

Evidence labels in this document are deliberate: protocol metadata, deployment,
peer/options readback, quote/simulation and BNB exact-once delivery are
**Testnet verified**; the shared frontend route is **implemented locally after
contract-level verification**; ordinary customer Freighter authorization is
**not yet verified**; Base remains **blocked** and Solana native delivery
remains **partial/unsupported**.

## Official references

- [BNB Smart Chain wallet configuration](https://docs.bnbchain.org/bnb-smart-chain/developers/wallet-configuration/) — Testnet chain ID, RPC and native symbol.
- [BNB Testnet faucet](https://docs.bnbchain.org/bnb-smart-chain/developers/faucet/) — official free Testnet funding paths and rate limits.
- [LayerZero deployed contracts and EIDs](https://docs.layerzero.network/v2/deployments/deployed-contracts) — EID/endpoint distinction.
- [LayerZero EVM options](https://docs.layerzero.network/v2/developers/evm/configuration/options), [message options](https://docs.layerzero.network/v2/concepts/message-options) and [integration checklist](https://docs.layerzero.network/v2/tools/integration-checklist) — payable `lzReceive` value and exact-value validation boundary.
- [LayerZero Solana DVN/executor configuration](https://docs.layerzero.network/v2/developers/solana/configuration/dvn-executor-config) — separate send/receive library and DVN configuration.
- [LayerZero Solana retry example](https://github.com/LayerZero-Labs/devtools/blob/main/examples/oft-solana/tasks/solana/retryMessage.ts) — lamport-bearing Solana `lzReceive` execution example; it is not a direct Tacenda native-SOL refill proof.
- [Solana Devnet clusters and faucet guidance](https://solana.com/developers/docs/references/clusters) and [Devnet faucet](https://faucet.solana.com/) — free test SOL exists, with public-RPC/faucet rate limits.
- [LayerZero metadata API](https://metadata.layerzero-api.com/v1/metadata) — read-only network, endpoint, library, Executor and DVN metadata used alongside RPC checks.
