# Solana Native Gas Station — second-pass architecture audit — 2026-12-30

## Decision

| Candidate | Classification | Decision |
| --- | --- | --- |
| LayerZero Solana transport metadata | **PASS** | The official Solana Endpoint, Executor, ULN and DVN are deployed for EID `40168`; Stellar remains EID `40600`. |
| Executor `nativeDrop` to an arbitrary Solana key | **PASS as a primitive / BLOCKED as Tacenda’s exact-once route** | The Executor performs a System Program transfer from its signer to the supplied writable key, including an unfunded System wallet. The instruction has no packet-consumption or GUID replay check. |
| Existing Tacenda EVM receiver | **BLOCKED** | EVM bytecode cannot execute on Solana, and nativeDrop does not provide the missing trusted Solana OApp pathway. |
| Official minimal Solana OApp template | **PARTIAL / recommended** | The `oapp-solana` example removes most plumbing. It still needs a Tacenda program adaptation, deployment, peer/configuration, and live proof. |
| Existing deployed public OApp reusable by Tacenda | **BLOCKED** | No authorized deployed Stellar-to-Solana application peer was found. The official examples are templates that require an owned deployment and wiring. |
| NEAR Intents XLM → SOL | **PARTIAL for mainnet / BLOCKED for this testnet milestone** | The live 1Click API returned a dry quote, but the service explicitly has no testnet deployment. It is a solver/deposit-address route, not a LayerZero testnet route. |

No deployment, peer update, faucet request, wallet generation, signing, or
broadcast occurred. Arbitrum and BNB configuration, browser storage, Receive,
Vault recovery and payment architecture remain untouched.

## 1. NativeDrop is implemented on Solana, but it is not exact-once

The official Solana Executor source contains a separate `native_drop` instruction.
Its accounts are the Executor signer, Executor configuration and the System
Program. For every request it:

1. checks that the remaining writable account has the requested recipient key;
2. invokes `system_instruction::transfer(executor, recipient, amount)`; and
3. emits `NativeDropAppliedEvent` with the origin fields and a success array.

The request carries `src_eid`, `sender`, `nonce`, `dst_eid` and `oapp`, but the
instruction uses those fields only in the event. It does not CPI to the
Endpoint, call `clear`, consume a GUID, or persist a nonce. A second accepted
Executor submission with the same request would therefore perform another
System Program transfer. This is the same structural failure mode as the
verified Arbitrum incident: two successful Executor native-drop calls with the
same origin, recipient and amount produced two balance credits. That is live
Arbitrum evidence; Solana has not been duplicate-tested here, so this report does
not claim a Solana duplicate transaction. The on-chain Solana implementation is
nevertheless insufficient to guarantee exact once.

Sources: [Solana Executor `native_drop.rs`](https://github.com/LayerZero-Labs/LayerZero-v2/blob/main/packages/layerzero-v2/solana/programs/programs/executor/src/instructions/native_drop.rs), [Solana Executor `execute.rs`](https://github.com/LayerZero-Labs/LayerZero-v2/blob/main/packages/layerzero-v2/solana/programs/programs/executor/src/instructions/execute.rs), and the [LayerZero Arbitrum duplicate diagnosis](../poc/layerzero-gas-station/evidence/duplicate-native-drop-diagnosis-2026-12-29.md).

The option codec is present on Solana as type `2`: 48 bytes containing a
`u128` amount and a 32-byte receiver. LayerZero’s options documentation describes
Solana native amounts as lamports. The destination account must be supplied as a
writable account to the Executor transaction; nativeDrop itself does not classify
the key as a safe wallet.

This means:

- A custom Solana OApp is not required for the **transfer instruction itself**.
- A valid LayerZero packet and destination OApp pathway are still required to
  create the executor job; no generic Tacenda destination OApp is deployed.
- A zero-balance on-curve wallet can be created by a System Program transfer.
- A previously unfunded account must receive at least the current Devnet
  zero-data rent-exempt minimum in a successful new-account transfer. The
  read-only RPC value at this audit was `329,600` lamports (`0.0003296 SOL`);
  the value must be queried again immediately before execution.
- Solana’s own guidance says a native SOL recipient should be a System Program
  wallet or an unfunded on-curve address. NativeDrop itself can credit other
  account types, which could make SOL irrecoverable.

Sources: [LayerZero options](https://docs.layerzero.network/v2/tools/sdks/options), [Solana system accounts](https://solana.com/developers/docs/core/accounts/account-types), [Solana rent](https://solana.com/developers/docs/core/rent), and [Solana native-transfer recipient guidance](https://solana.com/developers/docs/payments/send-payments/verify-address).

## 2. Existing infrastructure search

The official LayerZero devtools repository contains both an OFT Solana example
and a separate generic `oapp-solana` example. The generic example is the useful
starting point: it is a string-passing OApp with `Store`, `PeerConfig`,
`lz_receive`, `lz_receive_types`/V2 discovery, Endpoint `clear`, and deployment
and wiring tasks. Its receive handler calls Endpoint `clear` before application
state changes. It does not contain native SOL forwarding, but it supplies the
required authenticated message and account-discovery skeleton.

The official README requires an owned Solana program deployment, store
initialization, Solana Send/Receive configuration initialization and pathway
wiring. It is not an already deployed public receiver. The OFT example adds
token escrow, token mint/lock logic, associated token accounts and rent for SPL
accounts; none of that belongs in a native SOL refill route.

Sources: [official Solana OApp example](https://github.com/LayerZero-Labs/devtools/tree/main/examples/oapp-solana), [official OApp receive handler](https://github.com/LayerZero-Labs/devtools/blob/main/examples/oapp-solana/programs/my_oapp/src/instructions/lz_receive.rs), [official OApp README](https://github.com/LayerZero-Labs/devtools/blob/main/examples/oapp-solana/README.md), and [official Solana OFT receiver](https://github.com/LayerZero-Labs/devtools/blob/main/examples/oft-solana/programs/oft/src/instructions/lz_receive.rs).

The deployed LayerZero Solana programs prove protocol availability, not an
authorized application route. Tacenda currently has no Solana program, Store
PDA, peer PDA, receive-type account, Solana Send/Receive config, or Stellar peer.
An unrelated public OApp cannot be substituted: its owner controls its peer and
its message semantics, and using it would not preserve Tacenda’s trusted-peer
boundary.

## 3. Smallest safe custom receiver

For exact-once delivery, the minimal safe design is still a small custom OApp,
but it is materially smaller than an OFT subsystem:

- `Store` PDA: the Solana OApp address and signer for Endpoint `clear`.
- One source `Peer` PDA for Stellar EID `40600` containing the exact Stellar
  sender identity.
- The standard `LzReceiveTypes`/V2 discovery PDA and the standard Endpoint clear
  account tail. A separate application replay table is not required if Endpoint
  `clear` is called first and its consumed state is reconciled.
- The Executor/payer signer as a writable signer account, because Solana
  programs pull lamports from the Executor account rather than receiving EVM
  `msg.value`.
- The decoded customer recipient as a dynamic writable account, plus the System
  Program, Endpoint program/event accounts, peer and clear accounts.
- A fixed message codec containing `(recipient_pubkey, amount_lamports)`.

The receive instruction must:

1. validate the Stellar source EID and exact trusted peer;
2. decode a fixed-size recipient and positive amount, reject malformed payloads,
   reject program/PDA/token-account recipients, and require a System wallet or
   unfunded on-curve wallet;
3. call Endpoint `clear` before any crediting logic;
4. invoke a System Program transfer from the Executor/payer to the recipient for
   exactly the decoded amount, with no nativeDrop option and no retained program
   liquidity; and
5. emit a delivery event whose GUID, recipient, amount and observed balance delta
   are reconciled off-chain.

The source quote builder must bind the same amount into the message and the
value-bearing `lzReceive` execution option. The Solana program’s hard safety
boundary is the exact System transfer and the atomic `clear`-then-transfer
transaction: a replay fails at `clear` before a second credit. The actual
Executor value/payer semantics must be tested against the deployed Solana
Executor before calling this route verified; this audit does not claim that
proof.

No SPL token, OFT accounting, ATA, nativeDrop, prefunded application balance,
custodial signer, or Solana frontend architecture is necessary.

## 4. Revised effort estimate

The previous 10–20 hour estimate was conservative and included unnecessary OFT-
style work. Reusing the official generic OApp template reduces the safe route to
approximately **8–16 focused hours**, assuming the toolchain can be installed
and the free faucet is available. The breakdown is:

| Work | Necessary estimate | Notes |
| --- | ---: | --- |
| Solana CLI, Anchor/SBF and package setup | 1–3 h | Current checkout lacks `solana`, `cargo-build-sbf`, Anchor and pnpm. |
| Adapt generic OApp | 2–4 h | Fixed codec, dynamic recipient, System transfer and recipient validation. |
| Local compile/unit/instruction tests | 1–2 h | Confirm account order, clear-before-transfer, malformed input and replay failure. |
| Store/peer/configuration preparation | 1–2 h | Initialize accounts, set the Stellar peer, configure libraries/DVNs/executor, read back all state. |
| Devnet deployment and account initialization | 1–2 h | Program size determines exact rent; no broadcast was made in this audit. |
| One live exact-once proof | 1–3 h | Fresh zero-SOL wallet, quote, source transaction, GUID, destination signature, balance delta and duplicate check. |
| Frontend adapter and route reconciliation | 2–4 h | Route-specific SOL units, recipient validation, quote binding, recovery and disabled stablecoin paths. |

The nativeDrop-only shortcut could be wired faster, but it is **not** an
acceptable Tacenda route because it cannot guarantee exact once. The safe route
is therefore not a two-hour feature, but it is also not a 20-hour OFT build.

## 5. NEAR Intents alternative

The official 1Click token endpoint currently lists native Stellar XLM as
`nep245:v2_1.omni.hot.tg:1100_111bzQBB5v7AhLyPMDwS8uJgQV24KaAPXtwyVWu2KXbbfQU6NXRCz`
with 7 decimals and native Solana SOL as `nep141:sol.omft.near` with 9 decimals.
The read-only `dry: true` quote request accepted a valid Solana-format recipient
and returned:

- minimum accepted input: `11,000,000` stroops = `1.1 XLM`;
- quoted output: `1,829,089` lamports = `0.001829089 SOL`;
- minimum output at 1% slippage: `1,810,798` lamports;
- estimated time: `24` seconds;
- no deposit was created and no transaction was submitted.

Amounts below the bridge minimum were rejected with “try at least 11000000”.
The quote API required Stellar `depositMode: MEMO` in this read-only probe. This
is an executable mainnet swap/solver route, not an atomic LayerZero route from
Tacenda’s Stellar sender. Its documented flow sends XLM to a quote-specific
deposit address and polls `SUCCESS`/`REFUNDED`/`FAILED` status. The service
describes 1Click as routing Market Makers and says it does not take custody, but
the user still relies on the solver/deposit workflow and its settlement status.

The decisive blocker is official: the NEAR Intents FAQ says there is **no
testnet deployment and no plans for one**. The API status documentation also
identifies the served network as mainnet. It cannot be used for this project’s
testnet-only, zero-real-money milestone without changing the product boundary.

Sources: [supported chains and tokens](https://docs.near-intents.org/resources/chain-support), [1Click API overview](https://docs.near-intents.org/integration/distribution-channels/1click-api/about-1click-api), [1Click quote/status flow](https://docs.near-intents.org/integration/distribution-channels/1click-api/quickstart/making-a-request), [API network scope](https://docs.near-intents.org/integration/agent-api/network-and-quotas), and [official testnet FAQ](https://docs.agentsonintents.com/resources/faqs).

## 6. Fastest safe route and live verification plan

The recommended route is **not nativeDrop**. After fresh approval, adapt the
official generic Solana OApp and use a value-bearing `lzReceive` path:

1. Install and pin the official Solana/Anchor toolchain; compile the minimal
   program and record its ELF size and deployment rent.
2. Deploy only to Solana Devnet, initialize Store/peer/receive-type accounts,
   configure the Stellar-to-Solana libraries, DVNs, confirmations and Executor,
   and read every setting back. Do not touch Arbitrum or BNB.
3. Use a fresh externally supplied on-curve recipient whose Devnet account is
   absent or has zero SOL. Query the current zero-data rent minimum and choose a
   refill above it with enough remaining lamports for a useful transaction.
4. Obtain a fresh quote and state-aware Soroban simulation bound to source,
   destination, peer, payload, recipient, amount, options and ledger. Stop on
   stale state, unknown TTL/rent, recipient drift or fee-cap failure.
5. Authorize exactly one Stellar send. Record source hash, GUID, destination
   signature, receiver event, recipient balance delta, program/Executor balance
   delta, Endpoint consumed state and final recipient owner.
6. Wait on the original GUID if delayed. Inspect and retry only through the
   protocol’s stored-message recovery path; never resend the source payment.
7. Perform a read-only duplicate scan over the GUID and recipient before any
   frontend enablement. Only then add a disabled-until-verified Solana route
   adapter. Do not make SOL stablecoin Pay or Receive appear supported.

Until that sequence passes, Solana remains **unsupported in Tacenda**. The
transport primitive is real, but nativeDrop is not an exact-once delivery
mechanism and NEAR Intents is not available on the required testnet.

## BNB read-only economics retained

No BNB transaction was broadcast during this audit. The existing route remains
unchanged:

| Preset | Native BNB | LayerZero quote | Resource | Inclusion | Maximum source spend |
| --- | ---: | ---: | ---: | ---: | ---: |
| Emergency | `0.000005` | `1.3666074 XLM` | `0.0029786 XLM` | `0.0000100 XLM` | `1.3695960 XLM` |
| Small reserve | `0.000010` | `1.3936976 XLM` | `0.0029786 XLM` | `0.0000100 XLM` | `1.3966862 XLM` |
| Larger refill | `0.000020` | `1.4478780 XLM` | `0.0029786 XLM` | `0.0000100 XLM` | `1.4508666 XLM` |

The historical BNB run spent `1.5198996 XLM`: `0.0222544` configuration,
`1.3666074` LayerZero quote and `0.1310378` actual Stellar source fee. The quote
was the largest component. These are Testnet observations, not mainnet pricing.
