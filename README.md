# Tacenda — Two-Way Personal Financial Privacy on Stellar

> Get paid privately, spend privately, and prove when needed — with Stellar as the financial privacy layer.

## Audit status

This repository is a Testnet-only prototype. The official OpenZeppelin Confidential Tokens Milestone 1 foundation has now been exercised with a genuine user-funded Testnet USDC flow, but the current Tacenda application source is **not yet wired to that foundation** and does not itself implement a genuine user-funded USDC receive/spend flow.

The current `/api/pay` route submits sponsor-funded native XLM payments through Horizon. It does not move Base Sepolia or Arbitrum Sepolia funds, does not call the `private_shield` Soroban contract, and does not settle USDC. The UI route label is therefore design intent, not evidence of a completed confidential USDC payment.

Audit date: 2026-12-26 · Base HEAD: `f440f8d` · Milestone 0: complete · Milestone 1 foundation: complete · Hackathon: Stellar Hacks — Full Orbit · Budget: $0 · Network: Testnet only.

## Product vision

Tacenda is for freelancers, remote workers and everyday crypto users who want to reduce unnecessary net-worth exposure, financial pressure and fragmentation across stablecoin balances without using centralized banks.

The three product pillars are intentionally retained:

1. **Receive Privately** — create a genuine Stellar muxed invoice/contract-address flow, accept supported USDC from Stellar and approved external sources, and place received value into a confidential token balance without exposing unrelated activity.
2. **Pay Privately** — discover actual supported stablecoin balances, use smallest-fragment-first allocation, move only the amount required for a checkout through Stellar confidential-token infrastructure, and settle through a one-time passkey-controlled smart-account path where technically supported.
3. **Prove When Needed** — provide genuine auditor access or transaction-scoped selective disclosure for a specific invoice or payment without presenting an ordinary app credential as a cryptographic view key.

These are product goals. The implementation status below is the authoritative distinction between goals and evidence.

## Current implementation audit

| Capability | Status | Evidence and limitation |
| --- | --- | --- |
| Custom Soroban `private_shield` source | IMPLEMENTED BUT UNVERIFIED | `contracts/src/lib.rs` exposes invoice, vault, `burner_pay` and `verify_view_key` entry points; tests use `env.mock_all_auths()`. The contract stores a plaintext `shielded_amount` and a single commitment; it is not the official Confidential Tokens implementation. |
| Custom contract unit tests | REAL AND VERIFIED | The narrow Homebrew `libgit2` repair restored Cargo; `cargo test --offline` passes 4/4 custom tests. This does not validate the official Confidential Tokens stack. |
| Official OpenZeppelin Confidential Tokens v0.8.0 SDK | REAL AND VERIFIED locally | SDK commit `aad17069714713bcb36fa376d0f2a87743e8e2a7` builds; its fast suite passes; real local UltraHonk proving and verification passes for 5 operation circuits. The SDK is unaudited and Testnet-only. |
| Official v0.8.0 Soroban contracts | REAL AND VERIFIED ON TESTNET | The official verifier, auditor, factory, allowlist and confidential-token WASMs built with rustup `1.101.0` are deployed against the verified Circle USDC SAC. All six verifier VKs were registered, and a genuine 20 USDC faucet-funded holder flow completed: 5 USDC deposit, 2 USDC confidential transfer, 1 USDC withdrawal, event recovery and backing-asset conservation. |
| Portfolio discovery | IMPLEMENTED BUT UNVERIFIED | `/api/portfolio` performs read-only RPC/explorer scans and caches results for 30 seconds. It recognizes broad stablecoin symbols and does not prove that each asset has a supported CCTP or settlement route. |
| Pay configuration validation | REAL AND VERIFIED | `frontend/src/app/api/pay/config.mjs` validates Stellar public keys, contract IDs, raw secret seeds and sponsor-key matching. The pay regression suite passes 5/5. |
| Pay retry/deduction guards | REAL AND VERIFIED | Deterministic burner derivation, Horizon memo lookup, idempotent replay handling and failed-settlement deduction guards are covered by `npm run test:pay`. These controls protect the current XLM path; they do not create cross-chain or USDC execution. |
| Current `/api/pay` execution | REAL AND VERIFIED as XLM only | `frontend/src/app/api/pay/route.ts` creates a classic burner account and uses `Operation.payment` with `Asset.native()` for both legs. The sponsor funds the principal. `TESTNET_USDC_SAC` is validated but not used. |
| Previous 79-character sponsor failure | REAL AND VERIFIED from the reported failure path | The invalid value reached `Keypair.fromSecret`; validation now rejects it before transaction construction. The prior failure occurred before submission, and no transaction was associated with that failed attempt. |
| Stellar Muxed invoice UI | SIMULATED | `formatMuxedAddress()` creates unchecked synthetic text; the SDK reports the generated `M...` value is invalid. Invoice creation is local state and does not call `create_muxed_invoice`. |
| Soroban invoice deposit | IMPLEMENTED BUT UNVERIFIED / not used by normal UI | `/api/relayer/inbound` can call `deposit_invoice` only through `invokePrivateShieldSponsored`; source validation checks transaction success but not the asset, amount, destination or invoice. Blank hashes become `sim_...`. |
| Auditor view key | SIMULATED | `verifyAuditorViewKey()` compares a browser SHA-256 hash. It does not generate or verify an official confidential-token auditor key or selective-disclosure proof. |
| Passkey smart account | UNSUPPORTED | The passkey UI stores a hardcoded placeholder address in `connectWalletWithPersistence`. No WebAuthn ceremony or `stellar/smart-account-kit` integration exists. |
| Ephemeral burner smart account | UNSUPPORTED in the live product path | The current burner is a deterministic Ed25519 classic account derived from the sponsor seed. It is not a Soroban smart account, and the current pay route never calls `burner_pay`. |
| External source authorization/transfers | UNSUPPORTED | EVM/Solana connectors request accounts and scan balances; no source-chain USDC approval, burn, transfer, CCTP attestation or user-signed source transaction is executed. |
| CCTP | UNSUPPORTED | No Circle CCTP contracts, Iris attestation handling or destination mint/forward call exists in the repository. The outbound relayer returns a SHA-256-derived external hash for non-Stellar destinations. |
| Real Stellar USDC receive/spend | UNSUPPORTED | Testnet USDC identity is verified, but no official Tacenda wrapper is deployed and no user-funded deposit or confidential transfer was submitted. The current live pay route still transfers XLM from the sponsor. |
| LocalStorage balance deductions | SIMULATED | `walletPersistence.ts` applies session deductions to displayed portfolio values. This is acceptable only for an isolated simulator; it is not chain reconciliation. |
| Demo Simulator isolation | UNSUPPORTED / misleading today | The UI defaults to `simulator`, but `SpendPrivatelyTab` still calls `/api/pay`; the mode is not sent to the API and does not prevent live network calls. The sample wallet values are fictional, but the checkout path is not isolated. |
| Live XLM smoke evidence | REAL AND VERIFIED as XLM only | See the transaction table below. These transactions are not evidence of USDC, CCTP, confidential-token or Base Sepolia movement. |

### Actual source map

| File | What it actually does |
| --- | --- |
| `contracts/src/lib.rs` | Custom Soroban contract entry points. |
| `contracts/src/confidential_vault.rs` | Stores `shielded_amount` as readable contract state, transfers the configured token, and hashes a view-key string. |
| `contracts/src/burner_spend.rs` | Debits the custom numeric balance and transfers the underlying token to a burner and merchant; requires both addresses to authorize. |
| `frontend/src/lib/stellar.ts` | Generates synthetic invoice/burner strings, local SHA-256 “proofs”, and calls the relayer/pay APIs. |
| `frontend/src/app/api/pay/route.ts` | Validates input, creates a classic burner, sends sponsor XLM to it, then sends XLM to the merchant or configured bridge address. |
| `frontend/src/app/api/relayer/inbound/route.ts` | Accepts a claimed source transaction, weakly checks success, creates a new local commitment, and invokes the custom contract or its simulation fallback. |
| `frontend/src/app/api/relayer/outbound/route.ts` | Invokes the custom contract or simulation fallback; for non-Stellar destinations it hashes metadata into a fabricated external-chain hash. |
| `frontend/src/app/api/portfolio/route.ts` | Performs keyless read-only discovery. Discovery is not authorization and does not make an asset executable. |
| `frontend/src/lib/walletPersistence.ts` | Connects injected wallets, stores session data, applies local deductions and uses a placeholder for passkeys. |
| `frontend/src/components/ReceivePrivatelyTab.tsx` | Creates local invoice objects; permits blank source hashes and labels the resulting flow as relayed/shielded. |
| `frontend/src/components/SpendPrivatelyTab.tsx` | Computes a smallest-fragment-first display allocation, but sends only source metadata to `/api/pay`; it does not transfer those sources. |
| `frontend/src/app/page.tsx` | Defaults to simulator mode and mutates local demo/live display balances after receipt callbacks. |

## Existing Stellar artifacts and evidence

These references are preserved as useful Testnet artifacts. The two checkout transactions are native XLM smoke tests only.

| Artifact | Address or hash | Explorer |
| --- | --- | --- |
| `private_shield` deployment reported by the repository | `CBZAUA6QIWW7LKHBJYV5OFQ5ZVDE6Y2IOHCFQZKB5AZKH2QWRVEUZX3I` | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CBZAUA6QIWW7LKHBJYV5OFQ5ZVDE6Y2IOHCFQZKB5AZKH2QWRVEUZX3I) |
| Init transaction | `4ede39bc51cefdb315becb9b812f007096cf4362362d9373648a2e7fffeebb21` | [Stellar Expert](https://stellar.expert/explorer/testnet/tx/4ede39bc51cefdb315becb9b812f007096cf4362362d9373648a2e7fffeebb21) |
| Testnet USDC SAC | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA) |
| Classic Testnet USDC issuer | `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` | — |
| Deployer / sponsor public key | `GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5` | [Stellar Expert](https://stellar.expert/explorer/testnet/account/GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5) |
| Shield smoke transaction | `8622ee853d3bf6274b03934d3c107478c60ff72940b63bfbdb14a281fba41f28` · ledger `6449629` | [Stellar Expert](https://stellar.expert/explorer/testnet/tx/8622ee853d3bf6274b03934d3c107478c60ff72940b63bfbdb14a281fba41f28) |
| Burner smoke transaction | `4ee550aaa962dee9d07776d95a043e64bf0a6f0f6d5d341a0b0289826574aa49` · ledger `6449630` | [Stellar Expert](https://stellar.expert/explorer/testnet/tx/4ee550aaa962dee9d07776d95a043e64bf0a6f0f6d5d341a0b0289826574aa49) |

The smoke payment used a sponsor-funded native XLM principal. It did not move Base Sepolia USDC, Arbitrum Sepolia USDC or Stellar USDC, and it did not invoke `private_shield`.

## Official feasibility findings

### Confidential Tokens

The current official Stellar privacy direction is the OpenZeppelin `stellar-confidential` architecture. The official documentation currently describes the v0.8.0 on-chain contracts and circuits as audited, while the TypeScript SDK and demo remain active, unaudited and Testnet-only. The SDK requires client-side key management, event recovery and browser proof generation; the documented recipe pins the circuits and proving dependencies, and reports roughly 1–2 seconds for Node proofs on a laptop. Browser bundling/cross-origin isolation and real proof latency remain untested in this repository.

- [Confidential Token overview](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/confidential)
- [Build with the SDK on Testnet](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/build-with-the-sdk)
- [Wallet integration](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/wallet-integration)
- [Auditing](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/auditing)
- [Selective disclosure](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/selective-disclosure)
- [Official Stellar contract repository](https://github.com/OpenZeppelin/stellar-contracts)

The library can wrap a SEP-41 token, and the Stellar Asset Contract is compatible with the documented underlying-token requirements. It still requires a verifier registry, auditor registry, confidential-token deployment, account registration, client-side proving and durable event/state recovery. The current custom `private_shield` contract has none of those official integrations, so it should not be described as a genuine Confidential Token deployment.

The official privacy boundary is meaningful but limited: balances and transfer amounts inside the wrapper are hidden by commitments and proofs, while addresses, operation types, timing, deposits, withdrawals and public metadata remain visible. Underlying-token deposits and withdrawals remain traceable, so correlation through addresses, amounts and timing is still possible. This is confidentiality, not complete anonymity or unlinkability.

Auditor access is account-scoped: an auditor key can see the operations for accounts bound to that auditor. Official selective disclosure is a separate off-chain proof layer bound to an event, recipient and nonce. It is not equivalent to exporting a viewing key, and the current SHA-256 `verifyAuditorViewKey()` function does not implement either mechanism.

**Feasibility:** REALISTIC on Testnet, but not a drop-in change. The smallest credible path is to wrap the existing Testnet USDC SAC with the official stack, register a real account and auditor, integrate the pinned client SDK/provers, recover openings from events, and retire or narrow the custom numeric vault rather than calling it confidential.

### Muxed accounts versus muxed contract addresses

Stellar’s official documentation distinguishes an `M...` muxed account (a virtual ID over a base `G...` account) from the newer muxed contract-address type. The current SDK documentation describes muxed contract addresses as `W...` values under Protocol 30, while `M...` remains the muxed account form. Either form is an address encoding, not a privacy guarantee by itself.

The current `formatMuxedAddress()` function returns `M` plus random-looking characters and does not use the SDK’s constructor or checksum. A direct SDK validation check reports the generated value as invalid. It is not a deployed contract address and is not an on-chain invoice. A real implementation must choose the correct address type, derive it from a real base/contract address and ID, validate it, and ensure the payer and receiving contract support the relevant operation.

### Circle CCTP

Circle’s current CCTP documentation lists the relevant Testnet domains and standard transfer support:

| Network | CCTP domain | Official Testnet USDC / contract note |
| --- | ---: | --- |
| Base Sepolia | 6 | USDC `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| Arbitrum Sepolia | 3 | USDC `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d` |
| Stellar Testnet | 27 | Standard CCTP supported; Stellar uses Soroban contracts and seven-decimal USDC precision |

Relevant official Stellar Testnet CCTP contracts are:

- `TokenMessengerMinter`: `CDNG7HXAPBWICI2E3AUBP3YZWZELJLYSB6F5CC7WLDTLTHVM74SLRTHP`
- `MessageTransmitter`: `CBJ6MTCKKZG73PMDZCJMSFRD7DQEMI4FKDH7CGDSV4W6FHCRBCQAVVJY`
- `CctpForwarder`: `CA66Q2WFBND6V4UEB7RD4SAXSVIWMD6RA4X3U32ELVFGXV5PJK4T4VSZ`

See Circle’s [supported blockchains](https://developers.circle.com/crosschain-transfers/supported-blockchains), [CCTP on Stellar](https://developers.circle.com/cctp/references/stellar) and [Stellar contracts](https://developers.circle.com/cctp/references/stellar-contracts).

The route is feasible, but the current repository has no CCTP integration. A genuine source flow requires user authorization, the exact native USDC contract, source-chain gas, `depositForBurn`, finality and an Iris attestation. On Stellar, Circle requires `CctpForwarder` for account, muxed-account or contract recipients because raw CCTP message addresses do not carry the Stellar type marker. CCTP mint/forward and a confidential-token deposit are separate authorized operations unless a purpose-built, reviewed adapter composes them. A CCTP arrival alone does not update a confidential-token commitment.

### Real Stellar USDC settlement

The smallest genuine route is:

1. Establish a real Stellar account or passkey smart account with the required USDC authorization and XLM for fees/reserves (or a documented fee sponsor).
2. Register the account with the official confidential token and keep the client-side spending/viewing keys and balance openings safely recoverable.
3. Deposit the exact Testnet USDC SAC amount into the confidential token and confirm the on-chain event/state.
4. Generate and submit a real proof for the confidential transfer/spender/withdrawal path, then pay the merchant in USDC.
5. Verify the final token balance, destination asset, amount, ledger and receipt before updating UI state.

For external funding, run CCTP first, verify the Stellar arrival, then perform the confidential deposit. The current `/api/pay` route does none of these steps and instead moves sponsor XLM.

### Passkey smart accounts and burners

The official [Stellar Smart Account Kit](https://github.com/stellar/smart-account-kit) provides WebAuthn passkey authentication, OpenZeppelin Stellar smart accounts, policy controls and optional fee sponsorship. Its repository warns that the SDK, relayer proxy and indexer integration are unaudited even when underlying contracts have a separate audit. The current Tacenda code does not use it: the passkey option stores a hardcoded placeholder address and never runs WebAuthn.

A random or deterministic Ed25519 burner keypair is not a passkey-controlled smart account. A one-time burner can be evaluated as a real smart-account/spender policy with an exact amount, expiry and replay protection, but the contract authorization, proof, fee sponsorship and merchant transfer must be tested on Testnet. Atomicity across independent EVM/Solana/Stellar chains cannot be assumed.

### Dust-Sweep checkout

The current smallest-fragment-first algorithm is a display allocation in `SpendPrivatelyTab.tsx`. It sends `{ chainId, symbol, label, amountUsdc }` metadata to `/api/pay`; it never signs or submits a source-chain transfer. Discovery also accepts broad stablecoin symbols, including tokens that are not approved v1 USDC routes. Therefore:

- allocation: IMPLEMENTED BUT UNVERIFIED as a calculation;
- source transfer: UNSUPPORTED;
- fee/minimum handling: UNSUPPORTED;
- transfer reconciliation and actual balance refresh after pay: UNSUPPORTED;
- partial failure recovery across chains: UNKNOWN;
- duplicate prevention: IMPLEMENTED BUT UNVERIFIED for the current Stellar XLM memo path only.

The credible implementation must first restrict the spendable set to exact supported USDC contracts, obtain user signatures for each source, wait for receipts, reconcile actual balances, and only then credit or spend the Stellar confidential balance. No cross-chain atomicity should be claimed.

## Local setup

Portfolio discovery and the UI can be inspected locally. The current live `/api/pay` smoke path requires a server-side `STELLAR_SPONSOR_SECRET` containing a raw 56-character Stellar `S...` seed; never place it in browser code, JSON, XDR or source control. It authorizes sponsor-funded XLM smoke payments only and is not a user-funding implementation.

```bash
git clone https://github.com/dalamaa/Tacenda.git
cd Tacenda/frontend
cp .env.example .env.local
npm install
npm run dev
```

Use the explicit Demo Simulator only for UX inspection. Until simulator isolation is fixed in an authorized implementation milestone, do not treat its checkout as a dry run or as financial evidence.

## Milestones 0–1 verification

Milestone 0 is **COMPLETE**: the exact Cargo failure was a Homebrew `libgit2` → `libllhttp.9.4.dylib` linkage mismatch. Reinstalling only `libgit2` restored Cargo; `cargo test --offline` passes 4/4 custom contract tests.

Milestone 1 is **COMPLETE FOR THE OFFICIAL TESTNET FOUNDATION**. OpenZeppelin `stellar-contracts` v0.8.0 was inspected at commit `ddc327eb92d63709436da3a8455f641c2d5476c5`, and the pinned SDK at commit `aad17069714713bcb36fa376d0f2a87743e8e2a7` generated and locally verified the required proofs. The official foundation is deployed and all six verifier keys are registered. Alice’s 20 USDC faucet payment is confirmed in ledger `6451047`; the live flow deposited 5 USDC, transferred 2 confidential USDC to recipient2, withdrew 1 USDC, recovered both states from events and conserved the backing asset. Tacenda’s frontend remains intentionally unconnected to this Milestone 1 foundation; that is future product integration work, not evidence of a failed foundation test.

### Milestone 1 recovery evidence

| Component | Testnet ID / evidence |
| --- | --- |
| Verifier | `CDS2JS5WCLUZYLRJR4XUWJIARQNPNQ5UIE42OBPB3OIXFP5TL5W2C7GW` · deploy tx `417d6caec35a00d96d3d124db3c9bc4b716c32f8045cf175a0c68b9c1801068a` |
| Auditor registry | `CCZ75CJFVDQQAYBJY63VD4WY7N64NRMLWNYR4XKE77IZL4FAYZIYE7AL` · deploy tx `b5162edfce51c6f85fefa914193d91fa44b958b086cafe320bb8e8a122270288` · random key registration tx `ed871d07d52661d7f23de89b5b10ee682099ce7524e76e67549098652edda0db` |
| Factory | `CAZSW224WXM7547CETUPVWGP4HYB44TLG5QEBOFQ7XNJALWPEUNYMBIC` · deploy tx `00f6a30296727138a96051a56435e45af8d711d08caf98a431d7459742cef02c` |
| Allowlist | `CAYQKHJ2PP37Z6ADSD27I7O2Q2GACC2SCU6BPVFHVF76VIJTZLPCDACS` |
| Confidential USDC token | `CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW` · factory tx `701f708dd700699738b6625023a3f38331011b09122b138de33f2486ba463a76` |
| Underlying asset | Circle Testnet USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` |
| Holder setup | Alice allowlist tx `33064fc7a8a7409e096b41fd6c52a2b963720c9226bf5fb7ec2bc4f0d4009eeb`; Alice USDC trustline tx `2e15c218c5a1cbd569581fd5ec25ce9cc83a0693b672118d2ecb0929dccf6052` · ledger `6450782`; recipient2 allowlist tx `a66a3e8fc07fae0102506d20cd921ac770488621ce4301ec1d3baf405b158135`; recipient2 trustline tx `6383b0b72ef85b21092f13389f3991a8611ee5201bce952c6b560b98072f58b3` · ledger `6450885` |
| Verifier VK registrations | Register `2a849f6ab42bb7bb8a48878237df30e0ca9ff0d5712de64f9e3ebc94941b9118` · ledger `6451171`; Withdraw `d8a178446c32a0142dd015f6fe84d1bba735490c6cdbf7176c2f0a0fe9d6b535` · `6451172`; Transfer `9580ed83aac0747b8cb7403d6afef1e48a4a4c33ef5ffef6d25ee77c5dfa09e5` · `6451173`; Spender transfer `d8dc3f8f0e7353d3d613b1074532869613f798eaf9edcf53416b5d1201608036` · `6451174`; Set spender `74082fbaf6b4451b50d87aea4167f74ea4529d429d9f7ddbd090c63e795cb3d5` · `6451175`; Clawback `0a88a6bd1574dc3da52f3985daf65b95f2d23a1f2dae72896833afed4d7b44ef` · `6451176` |

Alice’s faucet funding is confirmed: `20.0000000 USDC` from issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`, transaction `28d30898af246f443fa2355c3391c9f573c1ea6345879d722b79de56bf639a43`, ledger `6451047`. The live Milestone 1 flow used only 5 USDC for deposit, 2 USDC for confidential transfer and 1 USDC for public withdrawal.

### Live Milestone 1 holder-flow evidence

| Operation | Transaction | Ledger | Verified result |
| --- | --- | ---: | --- |
| Register Alice | `12a6d7d04afb80e0b880b131b9058b7eeae98f38bd0b7656251e03c1df75b7d8` | 6451181 | Register proof locally verified and accepted on-chain |
| Register recipient2 | `dc401b27f062b538bddb99cd1cae45914791c969b03fb7032805071951a6b214` | 6451183 | Register proof locally verified and accepted on-chain |
| Deposit Alice → confidential balance | `4b7b235fd68928b6f4cecd0b156429067e9314af54a2baee5df030f1b07163a0` | 6451185 | 5.0000000 USDC moved from Alice’s public balance |
| Merge Alice | `90ca5413c825a6f0b09215abcaacced2ac8125b505f5fef9952ef050d0bd9201` | 6451186 | Alice spendable confidential opening = 5.0000000 USDC |
| Confidential transfer Alice → recipient2 | `d2e62620bb050b2fd967a2fcc669e806fd2612a128e4ac3f0ced7f335f8783ab` | 6451188 | 2.0000000 USDC transferred; Alice = 3.0000000, recipient2 receiving = 2.0000000 |
| Merge recipient2 | `6ce71004b3ed9eb77975dfca2205ccbda46399ae96d9676aade1662b27afab88` | 6451189 | Recipient2 spendable confidential opening = 2.0000000 USDC |
| Withdraw recipient2 → public | `0d75df7ed9978b05dddef1c6c3f4c1246b62907439ada452dc9fcd6ed3f6c501` | 6451191 | 1.0000000 USDC withdrawn; recipient2 confidential balance = 1.0000000 USDC |

Public/backing accounting was conserved in 7-decimal USDC units: Alice public `20.0000000 → 15.0000000`, recipient2 public `0 → 1.0000000`, and the confidential token’s underlying SAC balance `0 → 4.0000000`. The sum remained `20.0000000 USDC`. Event recovery returned Alice spendable `3.0000000` and recipient2 spendable `1.0000000`; both SDK consistency checks passed against on-chain commitments. A proof with one corrupted byte was rejected before submission with contract error `3506` (`Zero-knowledge proof verification failed`); it has no transaction hash.

The verified Testnet USDC identity is classic `USDC` issued by `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`; its SAC is `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`. The user-funded USDC and confidential-token operations are now visible on-chain and recorded above. The official foundation flow is complete; the Tacenda application is still not integrated with it.

The official privacy boundary remains: addresses, operation types, timing and deposits/withdrawals are public; confidential-token balances and private transfer amounts are commitment-backed and verified by client-generated proofs. Auditor access is account-scoped, while selective disclosure is a separate event-bound off-chain proof mechanism. This is confidentiality, not total anonymity or guaranteed unlinkability.

## Verification commands

```bash
cd frontend
npm run test:pay
npm run build

cd ../contracts
cargo test --offline
```

Audit checkpoint results: `npm run test:pay` passed 5/5; `npm run build` passed with the existing Freighter deprecation warning; `cargo test --offline` passed 4/4 after the `libgit2` repair; the official SDK build and local proof tests passed. The five official v0.8.0 WASMs built successfully, all six verifier VKs were registered, and the foundation executed the genuine user-funded Testnet flow recorded above. No frontend or Milestone 2 implementation was performed.

## Recommended milestones

1. **Fail-closed and isolate modes:** prevent simulator calls from reaching live APIs; remove fabricated hashes and local live-mode deductions; validate all address types and receipt fields.
2. **Receive native Stellar USDC:** implement a real invoice mapping with a valid supported muxed address type, user-authorized USDC deposit and on-chain reconciliation.
3. **Adopt official Confidential Tokens:** deploy the v0.8.0 verifier/auditor/token stack on Testnet, integrate client proofs and event recovery, and document the actual privacy boundary.
4. **Add Base/Arbitrum CCTP:** implement exact-token source authorization, burn, attestation, Stellar `CctpForwarder` delivery and a separate confidential deposit; verify every stage.
5. **Add passkey-controlled spend:** integrate the Smart Account Kit only after the confidential USDC path works, then test capped one-time spending, fee sponsorship, merchant settlement, retries and recovery.
6. **Evidence pass:** repeat the complete live Testnet flow with before/after balances, source and Stellar hashes, ledgers, asset/amount checks and explorer links. Do not submit a demo claim until every claimed route is independently verifiable.

## Scope

No mixers, custom shared pools, fiat/bank integrations, extra bridges, DEX routing, bots, lending, unrelated chain expansion or major UI redesign are part of v1. See [`rules.md`](rules.md), [`AGENTS.md`](AGENTS.md) and [`STATUS.md`](STATUS.md).
