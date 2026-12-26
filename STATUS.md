# Tacenda project status

Checkpoint date: 2026-12-26
Branch: `main`
Base HEAD: `f440f8d fix: validate sponsor config and make Stellar checkout idempotent`
Hackathon deadline: 2026-12-29
Network/budget: Testnet only / $0

## Working tree

The checkpoint updates are in `README.md` and this file. Existing uncommitted changes in `AGENTS.md` and `rules.md`, plus the pre-existing deletion of `frontend/README.md`, are preserved and excluded from this checkpoint commit. No application or contract source was modified. The existing official foundation was used without rebuilding or redeploying; six missing verifier VK registrations and the authorized holder-flow transactions were submitted on Testnet.

## Current authorized task

Milestones 0 and 1 are authorized: repair the local contract-development environment and establish the official OpenZeppelin Stellar Confidential Tokens foundation. CCTP, muxed invoices, passkeys, UI redesign, frontend deployment, commit and push remain out of scope.

## Last completed milestone

Commit `f440f8d` addressed the previously reported 79-character `STELLAR_SPONSOR_SECRET` failure. It added SDK configuration validation, sanitized stage errors, deterministic burner derivation, Horizon memo-based replay detection, partial-execution reporting and frontend deduction/duplicate guards.

The reported failure occurred at `Keypair.fromSecret(sponsorSecret)` before transaction submission. The invalid value was a 79-character environment value; the required value is a raw 56-character Stellar `S...` seed. The merchant address in that incident was valid. No transaction was associated with the failed attempt.

## Evidence and test results

### REAL AND VERIFIED

- `npm run test:pay` passed 5/5.
- `npm run build` passed. Next.js emitted the existing `@stellar/freighter-api` deprecation warning.
- `git diff --check` passed after the documentation edits.
- Milestone 0 environment repair: Homebrew `libgit2` 1.9.7_2 referenced missing `libllhttp.9.4.dylib`; reinstalling only `libgit2` upgraded that package to 1.9.8 and restored Cargo execution. No incompatible symlink was created.
- After the repair, `contracts/cargo test --offline` passed 4/4 custom contract tests and 0/0 doc tests.
- `frontend/src/app/api/pay/config.mjs` validates public keys, contract IDs, secret-seed format and sponsor-key matching without printing secret contents.
- The current `/api/pay` route can submit native XLM Horizon transactions when configured. Its code uses `Asset.native()` for sponsor → burner and burner → destination.
- Pre-existing Testnet smoke evidence, verified in the prior milestone as XLM only:
  - shield leg `8622ee853d3bf6274b03934d3c107478c60ff72940b63bfbdb14a281fba41f28`, ledger `6449629`;
  - burner leg `4ee550aaa962dee9d07776d95a043e64bf0a6f0f6d5d341a0b0289826574aa49`, ledger `6449630`.

### IMPLEMENTED BUT UNVERIFIED

- `contracts/src/lib.rs` contains custom Soroban invoice, vault, burner and view-key entry points.
- The custom contract has unit-test source and snapshots, but those tests were not run in this environment.
- `/api/portfolio` contains read-only multi-chain discovery and 30-second caching.
- `/api/pay` contains deterministic-burner and Horizon memo idempotency logic for the current XLM path.
- `SpendPrivatelyTab.tsx` contains a smallest-fragment-first allocation calculation.
- The repository includes a deployed-contract ID and SAC ID as reported artifacts; this audit did not independently re-query the network because the local environment could not resolve the public RPC host.
- OpenZeppelin `stellar-contracts` v0.8.0 source and examples were inspected at commit `ddc327eb92d63709436da3a8455f641c2d5476c5`.
- The official SDK source at commit `aad17069714713bcb36fa376d0f2a87743e8e2a7` compiled in an isolated temporary checkout. Its fast suite passed, and its real proving test generated and locally verified register, withdraw, transfer, set-spender and spender-transfer proofs against the pinned VKs.
- Horizon read-only verification confirmed the Testnet USDC issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`; Stellar CLI derivation confirmed SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.
- The official v0.8.0 deployment guide is a build-and-deploy recipe; it does not publish reusable Testnet contract IDs. Tacenda has deployed its own official v0.8.0 verifier, auditor registry, factory, allowlist and confidential-token suite against the verified Circle USDC SAC. A third-party deployment candidate was not used because read-only Soroban checks did not establish that its advertised contracts existed on Testnet.

### SIMULATED

- `formatMuxedAddress()` and `generateEphemeralBurnerAddress()` generate strings without SDK construction/checksum validation. The generated M address was directly checked with the Stellar SDK and was invalid.
- Invoice creation is browser state, not a call to `create_muxed_invoice`.
- `verifyAuditorViewKey()` is a local SHA-256 equality check, not official auditor-key or selective-disclosure verification.
- `executePrivateCheckout()` sends source metadata and hashes to `/api/pay`; it does not transfer source-chain funds.
- `walletPersistence.ts` stores session deductions and applies them to displayed balances.
- The sample fragmented wallet uses fictional balances.
- `invokePrivateShieldSponsored()` has a ledger-anchored simulated-hash fallback after missing/failed sponsor execution.
- `/api/relayer/outbound` derives a fake external-chain hash for non-Stellar destinations.

### UNSUPPORTED

- OpenZeppelin/Stellar official Confidential Tokens integration into Tacenda, browser proof generation, commitment openings and event recovery.
- Real user-funded Stellar USDC receive and spend.
- Base Sepolia or Arbitrum Sepolia USDC source authorization, transfers or CCTP burns.
- Circle Iris attestation retrieval and Stellar `CctpForwarder` delivery.
- Passkey/WebAuthn smart accounts. The passkey connector stores a placeholder address.
- A real passkey-controlled one-time burner and merchant USDC settlement.
- Post-settlement chain balance refresh and source-transfer reconciliation.
- An isolated Demo Simulator. The UI defaults to simulator mode, but checkout still calls the live `/api/pay` route because mode is not passed to the API.

### UNKNOWN

- Independent current deployment state and source verification of the reported `private_shield` contract.
- Browser proof performance and cross-origin-isolation requirements in this app.
- The exact final UX and recovery policy for a multi-source partial failure.
- Whether a future CCTP delivery can be composed with a confidential deposit without a separate user-authorized transaction; official docs indicate separate operations unless a reviewed adapter is built.

## Technical findings

### Contract and privacy

The custom contract stores a readable `shielded_amount` and updates one `BytesN<32>` commitment. It does not use `stellar-confidential`, Pedersen commitments, the official verifier registry, auditor registry, Noir/UltraHonk proofs or client-side opening recovery. Its tests call `env.mock_all_auths()`, so they do not demonstrate real wallet authorization.

The official OpenZeppelin v0.8.0 stack is feasible on Testnet and wraps SEP-41 assets, including SAC-compatible assets, but requires deployment and a client SDK. It hides balances and transfer amounts inside the wrapper, not addresses, timing, operation types, deposits, withdrawals or all graph correlation. Official auditors are account-scoped; selective disclosure is a separate event/recipient/nonce-bound off-chain proof layer.

### Addressing

The current frontend’s synthetic `M...` string is not a valid Stellar muxed account. It is not a muxed contract address and is not linked to the Soroban invoice mapping. Official Stellar documentation distinguishes `M...` muxed accounts from the newer `W...` muxed contract address type. Any implementation milestone must choose the correct type and use the SDK’s constructor/validator.

### CCTP

Circle’s current docs list Base Sepolia (domain 6), Arbitrum Sepolia (domain 3) and Stellar (domain 27) for standard CCTP USDC transfers. The exact Base and Arbitrum Testnet USDC contracts and Stellar `TokenMessengerMinter`, `MessageTransmitter` and `CctpForwarder` IDs are documented in `README.md`. The repository has no CCTP code. A valid flow needs source wallet signatures, source gas, burn, finality, Iris attestation, Stellar forwarder delivery and then a separate confidential deposit/state update.

### Payment execution and accounting

`/api/pay` validates a merchant only when the destination is Stellar, sends native XLM from the configured sponsor, and sends non-Stellar requests to the configured Stellar bridge address. It labels that leg but does not execute an external bridge. The `sources` values are not authorization and not proof of movement.

`handleBurnerPaid()` applies LocalStorage deductions only after a receipt passes the current hash-shape guard and duplicate ID check. This is a useful UI safety guard but not financial reconciliation. The current route has no source-chain balance refresh and no real USDC receipt verification.

### Recovery environment

- Free space was `9.7G` before cleanup and `12G` after deleting the verified regenerable repository `target/` directory. It is currently approximately `12G`.
- The active toolchain is rustup `1.101.0-aarch64-apple-darwin` with Cargo, rustfmt, clippy and `wasm32v1-none`; a dependency-free `cdylib` compiled to a valid WebAssembly module.
- No Cargo cache, rustup data, wallets or user files were deleted. The official SDK source and proof artifacts were preserved; its dependencies were restored from the lockfile for the live client workflow.

### Milestone 1 Testnet deployment evidence

- Verifier: `CDS2JS5WCLUZYLRJR4XUWJIARQNPNQ5UIE42OBPB3OIXFP5TL5W2C7GW`; deploy tx `417d6caec35a00d96d3d124db3c9bc4b716c32f8045cf175a0c68b9c1801068a`.
- Auditor registry: `CCZ75CJFVDQQAYBJY63VD4WY7N64NRMLWNYR4XKE77IZL4FAYZIYE7AL`; deploy tx `b5162edfce51c6f85fefa914193d91fa44b958b086cafe320bb8e8a122270288`; random auditor-key registration tx `ed871d07d52661d7f23de89b5b10ee682099ce7524e76e67549098652edda0db`.
- Factory: `CAZSW224WXM7547CETUPVWGP4HYB44TLG5QEBOFQ7XNJALWPEUNYMBIC`; deploy tx `00f6a30296727138a96051a56435e45af8d711d08caf98a431d7459742cef02c`.
- Allowlist: `CAYQKHJ2PP37Z6ADSD27I7O2Q2GACC2SCU6BPVFHVF76VIJTZLPCDACS`.
- Confidential USDC token: `CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW`; factory transaction `701f708dd700699738b6625023a3f38331011b09122b138de33f2486ba463a76`.
- Circle Testnet USDC SAC: `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.
- Alice and recipient2 have real USDC trustlines. Alice’s trustline transaction is `2e15c218c5a1cbd569581fd5ec25ce9cc83a0693b672118d2ecb0929dccf6052` in ledger `6450782`; recipient2’s trustline was accepted in ledger `6450885`.
- Alice’s Circle faucet payment is confirmed as `20.0000000 USDC`, transaction `28d30898af246f443fa2355c3391c9f573c1ea6345879d722b79de56bf639a43`, ledger `6451047`, with the exact verified issuer. The faucet-funded amount was preserved except for the authorized 5 USDC deposit and subsequent 1 USDC public withdrawal.
- The six verifier VK registrations succeeded on the existing verifier: register `2a849f6ab42bb7bb8a48878237df30e0ca9ff0d5712de64f9e3ebc94941b9118` (ledger `6451171`), withdraw `d8a178446c32a0142dd015f6fe84d1bba735490c6cdbf7176c2f0a0fe9d6b535` (`6451172`), transfer `9580ed83aac0747b8cb7403d6afef1e48a4a4c33ef5ffef6d25ee77c5dfa09e5` (`6451173`), spender transfer `d8dc3f8f0e7353d3d613b1074532869613f798eaf9edcf53416b5d1201608036` (`6451174`), set spender `74082fbaf6b4451b50d87aea4167f74ea4529d429d9f7ddbd090c63e795cb3d5` (`6451175`), and clawback `0a88a6bd1574dc3da52f3985daf65b95f2d23a1f2dae72896833afed4d7b44ef` (`6451176`).

### Live holder-flow evidence

- Alice registration: `12a6d7d04afb80e0b880b131b9058b7eeae98f38bd0b7656251e03c1df75b7d8` · ledger `6451181`.
- Recipient2 registration: `dc401b27f062b538bddb99cd1cae45914791c969b03fb7032805071951a6b214` · ledger `6451183`.
- Alice deposited 5 USDC: `4b7b235fd68928b6f4cecd0b156429067e9314af54a2baee5df030f1b07163a0` · ledger `6451185`; Alice merge: `90ca5413c825a6f0b09215abcaacced2ac8125b505f5fef9952ef050d0bd9201` · ledger `6451186`.
- Alice transferred 2 confidential USDC to recipient2: `d2e62620bb050b2fd967a2fcc669e806fd2612a128e4ac3f0ced7f335f8783ab` · ledger `6451188`; Alice’s recovered spendable balance was 3 USDC.
- Recipient2 merge: `6ce71004b3ed9eb77975dfca2205ccbda46399ae96d9676aade1662b27afab88` · ledger `6451189`; recipient2’s recovered spendable balance was 2 USDC.
- Recipient2 withdrew 1 USDC publicly: `0d75df7ed9978b05dddef1c6c3f4c1246b62907439ada452dc9fcd6ed3f6c501` · ledger `6451191`; recipient2’s final confidential balance was 1 USDC.
- Public/backing accounting conserved 20 USDC: Alice public `20 → 15`, recipient2 public `0 → 1`, and the confidential token’s underlying SAC balance `0 → 4`. Both `StateEngine` event-recovery consistency checks passed. Register, transfer and withdrawal proofs were locally verified before submission. A one-byte-corrupted proof was rejected in simulation with error `3506`; no transaction was submitted for that rejection.

## Current blockers

1. The official Milestone 1 foundation is complete, but the receive and spend paths are not connected to the Tacenda frontend. The app must not claim this live flow until a future authorized integration milestone wires the SDK and state recovery into the UI.
2. CCTP, passkey smart accounts and simulator isolation remain future milestones.

## Recommended next milestone

## Milestone status

- **Milestone 0 — Development Environment: COMPLETE.** The narrow `libgit2` repair restored Cargo and the existing contract suite passes.
- **Milestone 1 — Official Confidential Tokens Foundation: COMPLETE.** The official v0.8.0 architecture, SDK, artifacts, WASM build, verifier-key registry, Testnet deployment, user-funded 5 USDC deposit, 2 USDC proof-backed confidential transfer, 1 USDC withdrawal, event recovery, invalid-proof rejection and backing-asset conservation are verified. Tacenda frontend integration remains out of scope.

## Recommended next milestone

Do not connect this verified foundation to the Tacenda UI until a separately authorized integration milestone implements client-side key persistence, proof generation, event recovery and public/backing balance reconciliation.

## Official references

- [Stellar Hacks — Full Orbit details](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail)
- [Stellar muxed accounts and muxed contract addresses](https://developers.stellar.org/docs/build/guides/transactions/pooled-accounts-muxed-accounts-memos)
- [OpenZeppelin Confidential Token](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/confidential)
- [OpenZeppelin Confidential Token Testnet SDK walkthrough](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/build-with-the-sdk)
- [OpenZeppelin auditing](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/auditing)
- [OpenZeppelin selective disclosure](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/selective-disclosure)
- [Stellar Smart Account Kit](https://github.com/stellar/smart-account-kit)
- [Circle CCTP supported blockchains](https://developers.circle.com/crosschain-transfers/supported-blockchains)
- [Circle CCTP on Stellar](https://developers.circle.com/cctp/references/stellar)
- [Circle CCTP Stellar contracts](https://developers.circle.com/cctp/references/stellar-contracts)
