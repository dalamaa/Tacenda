# Tacenda Milestone 1B Testing

Checkpoint date: 2026-12-31
Network: Stellar Testnet only
Status: **PARTIAL — payment/Vault correction release verified; customer wallet/Vault acceptance and Receive checkout-to-Vault remain open**

## Pay workspace correction verification — 2026-12-31

| Check | Result | Evidence / boundary |
| --- | --- | --- |
| Overall operation progress | PASS | Execution-derived operation plan persists and renders `Operation x of y — label` plus internal authorization, submission, confirmation and cross-chain delivery stages. |
| Recovery diagnostics | PASS | Permanent safe-metadata panel removed from normal Pay; contextual recovery card remains for orphaned/unfinished payments. |
| Explicit Vault selection | PASS | Fresh drafts exclude `stellar-vault`; unlock/discovery does not mutate selection; active reviewed snapshots preserve excluded sources and caps. |
| Focused correction checks | PASS — 31/31 | Pay, lifecycle, persistence and UI workflow checks. |
| Full frontend regression bundle | PASS — 162/162 | Includes live read-only Testnet pre-signing envelope and disposable SPP browser storage; no signature or broadcast. |
| TypeScript / production build | PASS | `tsc --noEmit --incremental false` and `npm run build`; only the existing Freighter deprecation warning. |
| Preserved customer browser | PARTIAL | Existing Tacenda `localhost:3001` tab and server response verified the corrected Pay surface; no storage/identity/transaction mutation. Rendered 100%/75% capture remains pending. |

## Final local reliability verification — 2026-12-31

| Check | Result | Evidence / boundary |
| --- | --- | --- |
| Full deterministic frontend regression bundle | PASS — 158/158 tests | `node --test scripts/*.test.mjs` passed with one local Next.js server, including the read-only Gas Station signing-boundary envelope (`broadcast:false`) and disposable SPP worker/storage browser regression. |
| TypeScript | PASS | `npx tsc --noEmit --incremental false` completed without errors. |
| Production build | PASS | `npm run build` completed with the existing `@stellar/freighter-api` deprecation warning only; the dev server was stopped before building. |
| Working-tree formatting | PASS | `git diff --check` completed without errors. |
| Financial and browser-state boundary | PRESERVED | No wallet signature, transaction broadcast, deployment, Payment #2 reconstruction, customer Pay/Receive journey or customer-surface viewport inspection occurred in this pass. |

## Final acceptance responsive and mobile audit — 2026-12-31

| Check | Result | Evidence / boundary |
| --- | --- | --- |
| Responsive Pay / Receive / Vault / Activity | REAL AND VERIFIED — isolated rendered Chrome | 360px, 390px and 430px viewport checks; no horizontal overflow after the targeted `min-w-0` and header-wrap fixes. See [`MOBILE_COMPATIBILITY_AUDIT_2026-12-31.md`](docs/MOBILE_COMPATIBILITY_AUDIT_2026-12-31.md). |
| Wallet picker at 360px | REAL AND VERIFIED — isolated rendered Chrome | Picker is reachable and contained; its panel now scrolls within the viewport when needed. |
| Connected-wallet rows and Gas Station at 360px | REAL AND VERIFIED — isolated Demo Simulator render | Connected signer rows no longer create the 20px overflow found in the first pass; Gas Station overlay fits and scrolls naturally. No transaction was submitted. |
| Gas Station integration regression | PASS — 12/12 | The only failure was an obsolete source-shape assertion for `new Address(sourceAccount)`; it now checks the current validated account `ScAddress` boundary without weakening route or fee invariants. |
| Transaction confirmation dialog | IMPLEMENTED BUT UNVERIFIED in a populated mobile render | Source provides bounded height and internal scrolling; no live or simulated receipt was manufactured for this audit. |
| MetaMask Mobile detection / signing / typed-data authorization | IMPLEMENTED BUT UNVERIFIED on a physical mobile wallet | Source uses EIP-6963/EIP-1193 discovery, account and chain binding, `eth_sendTransaction` and `eth_signTypedData_v4`; no MetaMask Mobile prompt or signature was exercised. |
| SPP WebAssembly / workers / encrypted storage on mobile | IMPLEMENTED BUT UNVERIFIED on a physical mobile browser | Source and desktop Brave recovery use the pinned SDK, encrypted OPFS and COOP/COEP headers; mobile Safari/Chrome/MetaMask in-app storage portability remains untested. |
| Mobile Testnet customer acceptance | NOT TESTED | No physical device, mobile wallet connection or mobile financial transaction was available or authorized. |
| Final deterministic frontend regression bundle | PASS — 158/158 tests | Includes Pay, Receive, wallet connection, SPP storage/recovery, confidential, CCTP, Gas Station, receipt and UI feedback checks. The live envelope test reached the signing boundary with `broadcast:false`; no transaction was submitted. |

## Gas Station application integration — 2026-12-29

| Check | Result | Evidence / boundary |
| --- | --- | --- |
| Browser route and deployment pinning | PASS | `frontend/src/lib/gasStation.ts` pins Stellar Testnet → Arbitrum Sepolia, the deployed source OApp/receiver and the revised value-bearing `lzReceive` path; no browser `nativeDrop` path is present. |
| Customer authorization | PASS | Freighter supplies the public Stellar G-account and signs the freshly re-quoted prepared transaction; the protected SPP note owner is rejected as a funding identity. |
| State-aware quote | PASS | LayerZero quote, Soroban simulation, `getLedgerEntries` TTL inspection, Horizon reserve and exact/max XLM expenditure are bound into the review fingerprint. |
| Delivery reconciliation | PASS | Source GUID, receiver event, recipient, amount, consumed GUID and exact native balance delta are checked; missing or discrepant evidence stops without resend. |
| Browser integration regression | PASS | `npm run test:gas-station`, `6/6`. |
| Related frontend regressions | PASS | `npm run test:gas-preflight`, `6/6`; `npm run test:pay`, `6/6`; `npx tsc --noEmit`; guarded `npm run build`; `git diff --check`. |
| Preserved isolated Gas Station evidence | PASS | LayerZero preflight `21/21`; revised receiver `forge test --use solc --offline -vv`, `7/7`. |
| Live transaction / deployment | NOT RUN | No wallet prompt, financial transaction, contract deployment or redeployment was authorized or performed in this work. |
| Rendered browser verification | PENDING | No browser session was available; inspect portfolio/refuel, Pay shortfall handoff, Freighter prompt, active tracking, Return to Pay, keyboard focus and 100%/75% zoom manually. |

## LayerZero custom OApp readiness — 2026-12-29

| Check | Result | Evidence |
| --- | --- | --- |
| State-aware expenditure boundary | READ-ONLY PASS | `getLedgerEntries` TTL lookup, signed resource/inclusion binding and separate restoration-boundary policy; `npm run test:preflight` `21/21`. |
| Custom Stellar OApp | COMPILED / DEPLOYMENT BLOCKED | WASM install simulation minimum `4.0283888 XLM`; constructor simulation requires the install to exist on-chain. |
| Custom EVM OApp | COMPILED / DEPLOYMENT BLOCKED | `eth_estimateGas` `0x11bc8d`; dedicated deployer has `0x0` Arbitrum Sepolia ETH. |
| Custom peer/config plan | PREPARED, NOT LIVE | Predicted addresses, peer bytes32 and EVM calldata are recorded in [`custom-oapp-readiness-2026-12-29.md`](poc/layerzero-gas-station/evidence/custom-oapp-readiness-2026-12-29.md). |
| Custom deployment | NO-GO | No approval, exact cumulative fee bound or custom LayerZero quote yet; no transaction was signed or broadcast. |

## Final Standard payment verification — 2026-12-28

| Check | Result | Evidence |
| --- | --- | --- |
| Existing approval reuse | PASS | Approval `0xfcf40e74501f69a5642e38ff12600f849dab2db57833e864cfda25d1661fa2e3` succeeded for `1.200000 USDC`; no new approval event; remaining allowance `0.617914 USDC`. |
| Arbitrum CCTP burn | REAL AND VERIFIED | `0x6139bc597234c91c94125203f2cbd654e25e239808f7607b28c56894f7b02d1a`; gross `0.582086 USDC`; one payer-bound burn found. |
| Circle attestation / Base mint | REAL AND VERIFIED | Iris complete, Fast finality, fee `0.000075`, net `0.582011`; Base mint `0x856203a097909f55e623f25ed150607dbda32f1c6fe187dcd082c72350340e35`. |
| Merchant receipt | REAL AND VERIFIED | Base transfer `0x33669c70b60499c1666cb23fb0c6b5aaa54890bff9d26002723922b5b55b8a86`; exactly `1.000000 USDC` to the reviewed recipient; one matching transfer found. |
| Complete source accounting | PASS | Base same-network `0.417989` + Arbitrum gross `0.582086` = `1.000075` gross; less `0.000075` fee = exact `1.000000` merchant net. |
| Strict five-percent allocation | PASS | Base pre-mint `8.359794`, exact floor cap `0.417989`, contribution `0.417989`; Arbitrum pre-burn `19.379152`, cap `0.968957`, burn `0.582086`. |
| SPP/Vault involvement | PASS — not involved | Standard receipt contains only EVM/CCTP evidence; no SPP pool, Vault note, private transfer or confidential operation is present. |
| Targeted implementation checks | PASS | Receipt regression `1/1`, Pay `6/6`, wallet connection `4/4`, TypeScript and `git diff --check`. |

The receipt correction preserves the completed payment and history record. It derives the destination same-network row from the immutable reviewed plan and the CCTP row from the confirmed receipt, with exact integer units; it does not create a synthetic transaction or submit anything. Deferred UX issues are tracked for Milestone 7E. Milestone 7C — Vault is the next authorized milestone and has not started.

## Receive Privately independent receiving checkpoint — 2026-12-28

| Check | Result | Evidence / boundary |
| --- | --- | --- |
| Independent receiving SDK boundary | SOURCE PASS | `Client.account` supports `userAddress` distinct from `signerAddress`; the new runtime keeps the existing primary as note owner and fresh G as deposit signer. |
| Genuine application-layer request | SOURCE PASS | `receivingRequest.ts` validates a real Stellar G with `StrKey.isValidEd25519PublicKey`; no fake muxed address is generated. |
| Encrypted receiving identity | SOURCE PASS | Request-bound AES-GCM/PBKDF2 local record plus primary+receiving encrypted backup/restore; mismatch refuses replacement. |
| CCTP → receiving G → SPP | SOURCE PASS | `executeEvmToSppReceiving` forwards to the fresh G, subtracts exactly one deployed pool fee, and calls `pool.deposit(noteAmount)` after `client.sync()`; public `ext_amount` remains the exact arrival. |
| Explicit-key private transfer | SOURCE PASS | Installed SDK `0.5.0` exposes `transferToKeys(note_public_key_hex, encryption_public_key_hex, amount)`; wrapper validates two 32-byte keys. |
| Targeted checks | PASS | `test:receive` 4/4, `test:receive-request` 1/1, `test:spp` 4/4, `test:cctp` 8/8, TypeScript and `git diff --check`. |
| Two independent funded payers | BLOCKED | Only the existing payer `0x5326…ff98` was found. Do not reuse it for both clients. |
| Live receiving and consolidation | NOT RUN | Requires a second distinct payer and manual wallet authorization; no new financial transaction was submitted. |

Current read-only balances for the known payer: Base `8.359794 USDC` / `0.008996494222369313 ETH`; Arbitrum `19.679191 USDC` / `0.00999098824918485 ETH`. Current Fast inbound quote is `1.3` bps on both routes. Minimum gross source amounts for net arrivals are Base `0.200026 USDC` → `0.200000` and Arbitrum `0.300039 USDC` → `0.300000`, before native gas.

Fee finding: no defect was confirmed. The SDK/deployed pool defines the `deposit` argument as the desired private-note amount and adds the `0.0001000 USDC` fee to public `ext_amount`. Historical deposit envelopes show public `ext_amount` exactly equal to CCTP arrival and private `public_amount` one fee lower. The independent receiving path mirrors the existing correct one-fee reservation.

### Minimum live test, when the blocker is cleared

Use two distinct funded EVM addresses: Client A on Base sends gross `0.200026 USDC` at the current Fast quote to fresh receiving G `R1`; Client B on Arbitrum sends gross `0.300039 USDC` to a different fresh receiving G `R2`. Confirm both Iris attestations and Stellar forwards, run two delegated SPP deposits with the existing primary note owner, verify two new notes and a `0.4998000 USDC` private balance increase (`0.2000000 - 0.0001000` plus `0.3000000 - 0.0001000`), then use the existing Pay flow for a fresh Base merchant at `0.490000 USDC`. Reconcile every source, forward, deposit, private withdrawal and destination receipt; stop on any partial stage and resume the confirmed hash rather than reburning.

## Final fragmented payment evidence — 2026-12-27

| Stage | Evidence | Result |
| --- | --- | --- |
| Base Sepolia source | [`0x92f340…d6b0a`](https://sepolia.basescan.org/tx/0x92f3402f0826d58358febead83f21d7601db317d84832bfd372a34f2facd6b0a) | `0.439991` gross burn; `0.000057` Circle fee; `0.439934` net arrival |
| Arbitrum Sepolia source | [`0x7a28c8…d70e8`](https://sepolia.arbiscan.io/tx/0x7a28c8c7690aa64137f71174085775bb3d67a3c5c04407d548a8449b3a6d70e8) | `0.060375` gross burn; `0.000007` Circle fee; `0.060368` net arrival |
| Stellar CCTP forwards | [`4a2f44…d417`](https://stellar.expert/explorer/testnet/tx/4a2f44ae79afb3803345f773a92206c93b3fde9c4c276defa56417854babd417), [`3064bc…c48b`](https://stellar.expert/explorer/testnet/tx/3064bc017fcad4ae81f9881110aa2d174c6a195fc32f67ac090826ddaa3ec48b) | Both successful; source identity received the two arrivals |
| SPP deposits | [`ccb3d0…18fc`](https://stellar.expert/explorer/testnet/tx/ccb3d0623ae7964eb9e266bff809b05fd62357209aaa5c003fbc0256c44818fc), [`fb0048…25e1`](https://stellar.expert/explorer/testnet/tx/fb004811d2ab503c8f439daa1b554fa4964de52205fa62d5fe51f7aac28425e1) | Both successful; `0.000100 USDC` pool fee per deposit |
| SPP withdrawal and payout identity | [`b9be32…c380`](https://stellar.expert/explorer/testnet/tx/b9be324054e11da8beddb90e99b4fd5056dbc089dda0daa21a086c570bd2c380) | Exact `0.5000000 USDC` withdrawal to fresh payout `GDJG6RFOYMTV7FNVSS4P66WLUFS4HPDNO67WDAQ4DT5AJKSV7E525N6V` |
| Stellar outbound CCTP | [`6087d4…9f15`](https://stellar.expert/explorer/testnet/tx/6087d46ea8fd00ab2e921227df43c77b5d3f0f9c16924eda4385c99c51945f15) | Circle Iris complete; destination domain 6; amount `500000`; fee `0` |
| Base destination settlement | [`0x84a4c2…ba25`](https://sepolia.basescan.org/tx/0x84a4c219236ea27f9ae83753f2d87f8ab4ed9373d03ed9d46b153e5a7b19ba25) | Successful receipt; exactly `0.500000 USDC` to `0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4`, the existing Standard merchant rather than a fresh recipient |

This is one verified execution, not a repeatability claim. The actual source total was `0.500366 USDC`, actual Circle fees were `0.000064 USDC`, and net Stellar arrival was `0.500302 USDC`; the difference from the earlier quote-plan ceiling is recorded as execution evidence rather than rewritten history. No Arbitrum destination relayer funding was used.

Strict-utilization verdict for the historical execution: **FAIL**. Base `8.799785 USDC × 5%` floors to `439989` units (`0.439989 USDC`), while the reviewed debit was `439990` and the confirmed burn was `439991`. The exact settlement remains verified; this record is not strict-cap evidence.

This file separates the Milestone 1B frontend integration from the previously verified Milestone 1 foundation. The foundation transactions in `README.md` were executed by the isolated SDK flow, not by this Tacenda browser surface, and do not count as Milestone 1B repeatability evidence.

## Fragmented funding Phase A read-only feasibility (historical)

| Check | Result | Evidence / boundary |
| --- | --- | --- |
| Two-source allocator feasibility | REAL AND VERIFIED read-only | Current wallet reads: Base `8.799785 USDC`, Arbitrum `19.739566 USDC`; a `0.500000 USDC` target at `5%` per-source utilization produces non-empty Base and Arbitrum allocations using the existing smallest-first planner. |
| Circle source/destination quotes | REAL AND VERIFIED read-only | Fast Base/Arbitrum → Stellar `1.3` bps; Standard Stellar → Base/Arbitrum `0` bps from Circle Iris sandbox fee endpoints. |
| Source allowance preflight | REAL AND VERIFIED read-only | Base TokenMessenger allowance `0`, so an exact `0.439989 USDC` approval is expected; Arbitrum allowance `0.130000 USDC` covers the corrected exact `0.060375 USDC` debit, so no Arbitrum approval is expected unless it changes before execution. |
| Native gas snapshot | IMPLEMENTED LOCALLY; bounded read-only Testnet probe PASS; browser verification pending | The portfolio returns separate Base/Arbitrum ETH statuses and classic Stellar XLM balance/reserve/available-after-reserve values. The reviewed EVM plan aggregates exact approval/burn/merchant legs, includes Base L1 data fees, applies a 20% reserve, blocks unknown/insufficient sources before allocation and rechecks before execution. Soroban resource, SPP, trustline/future-payout and full Stellar route readiness remain partial. |
| Browser 5% Dust-Sweep control | IMPLEMENTED; TypeScript check passed | The existing planner already clamps to 5-point increments; the Pay UI now exposes `5%` alongside the existing ceilings. Active-browser selection remains unverified until the user performs the preflight. |
| Fresh payout identity and encrypted backup | SUPERSEDED BY FINAL EVIDENCE | The completed payment used a fresh payout identity bound to the exact withdrawal and outbound burn; local backup integrity is source-verified and manual export/restore remains available. |
| Live fragmented payment | REAL AND VERIFIED — one execution | See the final fragmented payment evidence above. |

Historical Phase A plan: fresh unused Base Sepolia merchant address, `0.500000 USDC`, smallest-first priority, `5%` strict utilization and adaptive increase off. The final execution evidence above supersedes the quote-plan values with actual burns, fees, arrivals, hashes and settlement.

## Pay Privately UX correction

| Check | Result | Evidence / boundary |
| --- | --- | --- |
| Compact payment creation | IMPLEMENTED; targeted source check passed | Single-select destination, retained recipient fields and source selection, visible contribution plan, collapsible funding preferences, compact amount/debit/fee summary, and `Review payment` primary action. |
| Preparation gate | IMPLEMENTED; targeted source check passed | Existing Vault unlock, existing identity preparation and automatic encrypted-record/address integrity verification are grouped in a compact dialog; encrypted backup export/restore remains available for disaster recovery, and preparation cannot submit customer USDC. |
| Review authorization summary | IMPLEMENTED; TypeScript/build passed | The review dialog shows the exact source debits and a dynamic allowance-check / exact-approval-if-short / CCTP-burn sequence, plus SPP signer and destination-relayer boundaries. |
| Active progress and recovery | IMPLEMENTED; targeted source check passed | Only unresolved active payments show progress; hashes are collapsed; existing resume and read-only recovery paths remain available. |
| Completed payment history | IMPLEMENTED; targeted source check passed | Completed records move to compact history, preserve transaction hashes/explorer links, show a receipt and reset to a clean form through `New payment`; unresolved records are retained. |
| TypeScript / pay regression / build | PASS | `npm exec tsc -- --noEmit --incremental false --pretty false`; `npm run test:pay` `5/5`; `npm run build` passed with the existing Freighter deprecation warning. |
| Rendered browser verification | PENDING | No browser inspection session was available; 100% and 75% zoom behavior still requires the user's active browser. |

The UX correction remains presentation/workflow-only. The subsequent strict-allocation correction preserves SPP privacy, signer separation, identity persistence, backup format and recovery logic, while tightening only raw-unit allocation and CCTP plan binding. No financial transaction was initiated.

## Strict allocation correction

| Check | Result | Evidence / boundary |
| --- | --- | --- |
| Raw live balance preservation | PASS | ERC-20 discovery carries exact base units instead of four-decimal display values. |
| Exact cap and fee arithmetic | PASS | `8.799785 × 5%` floors to `439989`; CCTP gross-up uses the smallest valid debit under floor fee rounding. |
| Redistribution / insufficient funds | PASS | `npm run test:dust` `7/7`; capped sources redistribute exact remainder, adaptive-off does not increase utilization, and insufficient plans return empty. |
| Reviewed snapshot enforcement | PASS | New burns bind gross debit, cap, balance and fee quote; stale balance/quote or mismatched attested gross fails closed before continuation. |
| Corrected read-only plan | PASS | Base `0.439989` gross / `0.000057` fee; Arbitrum `0.060375` gross / `0.000007` fee; `0.500300` net arrival covers SPP fees, exact withdrawal and destination settlement. |
| Historical live payment strict ceiling | FAIL; preserved | Confirmed Base burn was `0.439991`, two units above the exact cap. No new transaction was submitted to repair it. |

Targeted checks: `npm run test:dust` `7/7`, `npm run test:cctp` `8/8`, and `npm exec tsc -- --noEmit --incremental false --pretty false` passed. This correction does not claim a new live payment or three-run repeatability.

## Automated checks

### Durable checkpoint execution evidence

| Scenario | Result | Evidence / boundary |
| --- | --- | --- |
| Arbitrum Sepolia → Stellar SPP → Base Sepolia payment | REAL AND VERIFIED — one execution | Inbound burn `0x891acb89a8de77e16fe59f7188dbf832f54da445b8d72e91fe3240044a42bb23`, SPP deposit `d5d5cac19a114381acb09201ed033b732e7bbe81e59dbc915fd5901289f4d9f8`, withdrawal `b0984a74be0d9cbb3851e91b2368368e7051a35c7ed89a63490f54ffdf9508a4`, outbound burn `04fea03cd3bb0ca31e46c9a23119416030af6b6ac78220b0b0c53dc7a495adfc`, destination `0x49f44a507d4195b0a1ea01f945b33adbeb5678a9d0dc9262fbc965da48a95370`; merchant received exactly `0.130000 USDC`. |
| SPP signer separation | PASS — one live withdrawal plus source checks | Funding identity remains `userAddress`; fresh payout identity is transaction source, Soroban authorization signer, withdrawal recipient and outbound CCTP signer. `npm run test:spp`, 4/4. |
| Allowance and duplicate-execution guard | PASS — targeted implementation checks | Exact live allowance is read before approval, approval receipt is awaited, allowance is re-read before burn, and the payment runner rejects concurrent execution. `npm run test:cctp`, 8/8, plus the preserved authorization-failure reconciliation in `STATUS.md`. |
| Recovery and duplicate destination mint prevention | PASS — targeted checks | Existing hashes remain resumable; consumed `MessageTransmitter.usedNonces(bytes32)` is treated as already settled. `npm run test:spp`, 4/4; `npm run test:confidential`, 10/10. |
| Repeatability / fragmented funding | NOT VERIFIED | The route has one genuine execution. The constitution requires at least three independent executions before full workflow reliability is claimed. |

| Check | Result | Evidence |
| --- | --- | --- |
| Official SDK dependency | PASS | `stellar-confidential-token-sdk` pinned to commit `aad17069714713bcb36fa376d0f2a87743e8e2a7` |
| Smart Account Kit XDR/deployment boundary | PASS | `npm run test:smart-account`, 2/2; actual SDK14 confidential `ScVal`s reproduce the foreign-class serializer failure before re-encoding, and an SDK17 `CreateContractV2` host function survives the fee-only route's SDK17 XDR construction and serialization |
| Smart-account deployment simulation | READ-ONLY PASS | Official kit `buildDeployTransaction()` with a synthetic credential produced one `CreateContractV2` authorization entry on Stellar Testnet; the sponsor route prepared the transaction successfully; nothing was signed or submitted |
| Passkey failure recovery | SOURCE PASS / MANUAL PENDING | Pending/failed credentials are resumed through `kit.credentials.deploy()`; occupied or ambiguous records stop setup before a new WebAuthn credential; browser reuse of Michael's Apple Passwords credential remains manual |
| TypeScript | PASS | `cd frontend && npx tsc --noEmit` |
| Existing pay regression suite | PASS | `npm run test:pay`, 5/5 |
| Confidential regression suite | PASS | `npm run test:confidential`, 10/10; fail-closed routes, encrypted identity material, registered-root derivation matching, staged recovery, actual SDK XDR serialization and isolated balance-read failure coverage |
| CCTP route regression suite | PASS | `npm run test:cctp`, 8/8; official route domains/contracts, ABI selectors, Stellar forwarder hook, Fast/Standard quote selection, caller-inclusive Soroban burn method, fee gross-up, attestation parsing, public-forward relayer boundary and invalid-address rejection |
| SPP signer-separation targeted checks | PASS — one live execution | `npm run test:spp`, 4/4; funding `userAddress`, fresh payout `signerAddress`, exact payment binding, encrypted-record integrity/address binding and consumed destination nonce handling are source-checked. The final withdrawal and outbound burn used the fresh payout identity. |
| Destination mint idempotence | PASS / LIVE PENDING | Browser and server check EVM `MessageTransmitter.usedNonces(bytes32)` before relaying; an already-consumed nonce is treated as settled. No new destination transaction was submitted. |
| Production build | PASS | `npm run build`; existing `@stellar/freighter-api` deprecation warning only |
| Browser prover packaging | PASS | Pinned `@aztec/bb.js` browser assets copied to `frontend/public/confidential-bb/`; COOP/COEP headers configured |
| Diff hygiene | PASS | `git diff --check` |
| Soroban contract tests | PASS at Milestone 1 checkpoint | `contracts/cargo test --offline`, 4/4; no rebuild performed for 1B |

## 1B implementation matrix

| Capability | Status | Implementation/evidence |
| --- | --- | --- |
| Freighter Stellar Testnet connection | BROWSER-VERIFIED for the reported sequence | `walletPersistence.ts`; real Alice and Bob G addresses were used for the live confidential operations |
| Confidential identity creation | IMPLEMENTED BUT UNVERIFIED | `confidentialWallet.ts`; a browser-generated root is encrypted with AES-GCM/PBKDF2 before storage |
| Identity recovery | BROWSER-VERIFIED for Alice and Bob | Original identities recovered independently; incorrect passphrase rejected and correct passphrase unlocked the existing identity. Registered-account recovery still stages and verifies before persistence |
| Permissionless token configuration and registration | CONFIGURATION REAL AND VERIFIED / REGISTRATION UNVERIFIED | The deployed token reads `policy: null` with `sac_passthrough: true` after transaction `502308237385e8a7f8ff8d7ca43b85d974a3d2510a548f9c7b24dfa05d2e1589` at ledger `6459059`; customer registration still requires the user's passkey or Freighter authorization and remains to be run for the new C account. |
| Public USDC balance | BROWSER-VERIFIED for the reported sequence | Final Horizon reads: Alice `19.5200000`, Bob `0.1000000` |
| Confidential state recovery | BROWSER-VERIFIED for the reported sequence | StateEngine recovery returned Alice `0.2300000`, Bob `0.1500000`, both receiving balances `0`, and commitment consistency at ledger `6453500`; persistence after reload remains pending |
| Deposit + merge | PARTIAL | Bob's and Alice's merges are browser-observed and chain-confirmed; the browser deposit path remains pending |
| Confidential transfer | BROWSER-VERIFIED for two transfers | Alice → Bob `0.1000000` and Bob → Alice `0.0500000`; browser success was reported and both transactions are confirmed on Testnet |
| Withdrawal | BROWSER-VERIFIED for the reported sequence | Alice withdrew `0.0200000` USDC; browser success was reported and the successful transaction is confirmed on Testnet |
| Invalid proof rejection | IMPLEMENTED BUT UNVERIFIED in browser | Official prover verifies locally and refuses submission when verification is false; the prior Milestone 1 on-chain control remains separately recorded |
| Duplicate/partial execution handling | IMPLEMENTED BUT UNVERIFIED | Each SDK invocation is awaited to confirmed status; no local balance is changed until refresh and commitment consistency succeed |
| Simulator separation | SOURCE-VERIFIED; browser panel pending | Live confidential controls require Freighter + Live Testnet; legacy API routes now return sanitized HTTP 410 and never simulate/fabricate settlement |
| External-wallet smart account | IMPLEMENTED BUT UNVERIFIED LIVE | Official kit deployment/connect/execute adapter, SDK17 relayer boundary, safe retry and fee-only relayer are wired; permissionless token configuration is verified, but live C-account authorization and registration have not been run |

## Corrected product scope and cross-chain route matrix

Tacenda is a cross-chain privacy application with Stellar confidential settlement at its core. The current executable candidates are Base Sepolia and Arbitrum Sepolia through official Circle CCTP. Solana is conditional on an exact tested route; BNB, Tron and USDT are unsupported. No CCTP transaction was authorized or broadcast during this checkpoint.

| Capability | Status | Evidence / remaining gate |
| --- | --- | --- |
| Base Sepolia → Stellar CCTP → confidential vault | IMPLEMENTED BUT UNVERIFIED | Browser code constructs approval, `depositForBurn` with Stellar `CctpForwarder` hook, Iris polling, forwarder mint and separate confidential deposit. Requires manual wallet authorization, Testnet USDC/native gas and stage-by-stage reconciliation. |
| Arbitrum Sepolia → Stellar CCTP → confidential vault | IMPLEMENTED BUT UNVERIFIED | Same as Base, with Arbitrum domain/token constants. |
| Confidential vault → Base/Arbitrum merchant | IMPLEMENTED BUT UNVERIFIED | Withdraws from Stellar, burns through CCTP, waits for attestation and uses the application gas relayer for open destination `receiveMessage`; a valid merchant EVM address and funded destination relayer are required. |
| Fragmented funding | REAL AND VERIFIED — one execution | The final payment used smallest-fragment-first planning with a strict `5%` ceiling and adaptive increase disabled. Three-run repeatability and partial-failure coverage remain open. |
| Stellar muxed invoice receive | UNSUPPORTED | Current preview does not create a genuine validated `W...` muxed contract address or an invoice deposit transaction. |
| Transaction-scoped selective disclosure | RESEARCHED FUTURE FEATURE | The current Pay/Receive/Vault product does not expose this capability; account-scoped auditor access is not transaction-scoped disclosure. |

Privacy graph review: source funding, burn/mint, Stellar arrival, confidential deposit/transfer/withdrawal, smart-account deployment/funding, sponsorship, merchant settlement, timing, amounts and invoice reuse all remain relevant links. Address and protocol records are directly exposed; repeated address/amount/timing relationships may be deterministic or probabilistic. Confidential balance protection is not an anonymity claim.

## Test 3 read-only reconciliation

The user-reported continuation was independently reconciled without submitting a transaction. Horizon returned Alice public `19.4200000` USDC and Bob public `0.1200000` USDC. A pinned-SDK Soroban simulation returned `4,600,000` backing units (`0.4600000` USDC) at ledger `6454678`. Using the existing recovery roots in memory only, StateEngine replay returned Alice spendable `2,800,000` / receiving `0`, Bob spendable `1,800,000` / receiving `0`, both registered and commitment-consistent through ledger `6454673`. Accounting conserves the original `20.0000000` USDC.

| Operation | Transaction | Ledger | Fee |
| --- | --- | ---: | ---: |
| Alice deposit `0.1000000` | `27afbbf86050bc4c6ce5625506398166417d51aea1ce62cdeea19fd7521b2329` | 6454183 | `0.0012852 XLM` |
| Alice merge | `9524967848f26428cd32a7958f3f80e510efb5a62a12dee76e05db2fd2b8007d` | 6454185 | `0.0006237 XLM` |
| Additional Alice merge in public history | `e7fe744871861a632a6a9dba2d064f50408505e9b44b00947030e2c21db89688` | 6454190 | `0.0006143 XLM` |
| Alice → Bob transfer `0.0500000` | `40e56a31e21678b878207224753c9267b4baacbb954d39460a40c669b5cbbc1e` | 6454204 | `0.0105675 XLM` |
| Bob merge | `7914c9cedeef53d7ae80a9df271127c047888119c7d6bf091f2bb825a7173d6e` | 6454215 | `0.0006237 XLM` |
| Bob withdrawal `0.0200000` | `15c54200de4708bc31e6a2d53223582c9228b513eab0ba005b205746e8e910df` | 6454221 | `0.0103394 XLM` |

The extra Alice merge is recorded rather than omitted; the decoded public Soroban function was `merge`. Browser persistence/reload evidence for this Test 3 continuation remains separate and is not inferred from the read-only replay.

## Read-only recovery investigation evidence

At latest verified ledger `6453070`, Horizon and Soroban RPC report:

| Account | Public Circle USDC | Confidential spendable | Receiving | Registered-key/root result | State consistency |
| --- | ---: | ---: | ---: | --- | --- |
| Alice | `19.5000000` | `0.3000000` (`3,000,000` units) | `0.0000000` | 32-byte raw root matches registered `Y` and `PVK` | `ok: true` |
| Bob / recipient2 | `0.1000000` | `0.1000000` (`1,000,000` units) | `0.0000000` | 32-byte raw root matches registered `Y` and `PVK` | `ok: true` |

The exact public asset is `USDC` with issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`; the SAC is `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`. The confidential token is `CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW`, and its underlying SAC balance is `0.4000000` USDC (`4,000,000` units). The seven relevant token events were available from ledger `6450000` through the current RPC head, with a resume cursor; no new transaction was submitted during this investigation.

The apparent `15/3` and `1/1` prior balances were documentation errors. The original script labels said 5/2/1 USDC, but the submitted integer amounts were `5,000,000`, `2,000,000` and `1,000,000` in a seven-decimal asset: `0.5000000`, `0.2000000` and `0.1000000`. The current chain therefore correctly shows Alice public `20.0000000 → 19.5000000`, Bob public `0 → 0.1000000`, Alice confidential `0.3000000` and Bob final confidential `0.1000000`.

The import error was caused by derivation, not by missing events or incompatible roots. The original Milestone 1 script used each 32-byte backup directly as the `sk` argument to `deriveKeys`; the browser always used `deriveSk(root, token, account)`. Both direct candidates match the registered on-chain `Y` and `PVK`; both browser-style candidates fail. The browser then attempted event replay with the wrong keys and raised `StateDivergedError`, which was previously collapsed into one ambiguous message.

The targeted correction in `frontend/src/lib/confidentialWallet.ts` selects the candidate matching the registered account before replay, keeps the original identity intact, delays imported-root persistence until the match succeeds, and distinguishes invalid backup format, identity mismatch, contract/network mismatch, event retrieval failure, event recovery failure and local-storage failure. This is source-, read-only-Testnet- and browser-sequence verified; persistence after a reload remains a separate pending check.

## Storage recovery investigation and targeted correction

The browser error `Local storage failure: saved confidential state is unreadable.` had two confirmed causes in the existing implementation:

1. `EncryptedStateStore.save()` serialized bigint openings as decimal strings ending in `n`, while `reviveState()` passed those strings directly to `BigInt()`. For example, `BigInt("3000000n")` throws on the next load. The official SDK's `0x...` encoding and the already-written trailing-`n` records are now both accepted; new encrypted state uses the SDK-compatible `0x...` form.
2. Import constructed the normal persistent `StateStore` before recovery. `StateEngine.sync()` loads that record before replaying events, so malformed state or a passphrase-mismatched state could stop recovery before the verified backup was saved.

Registered-account import now uses an in-memory staging store, derives and matches the registered on-chain keys, replays and verifies events, then asks for confirmation if an account record already exists. Only after confirmation does it commit the encrypted root and recovered state. A failed replay, cancelled confirmation or failed local commit does not intentionally replace the previous record; local commit failures attempt to restore both prior records. The known SDK `ctd:state:<G-address>` legacy state namespace is read for migration and removed after a successful encrypted save. Incorrect/failed unlock authentication and incompatible storage schemas now have separate actionable error prefixes where the browser can distinguish them.

This correction is covered by `npm run test:confidential` (10/10), TypeScript compilation and the production build. The browser recovery sequence is now recorded below; persistence after reload and the remaining Milestone 1B exit gates are still pending.

## XDR serialization and balance retrieval correction

The original browser error was reproduced at the backing SAC read, not in event recovery or the public Horizon
query. Tacenda directly loaded `@stellar/stellar-sdk@17.5.0`, while the pinned
`stellar-confidential-token-sdk` loaded a nested `@stellar/stellar-sdk@14.6.1`. The call path was:

`refreshConfidentialRuntime()` → `readBackingUsdc()` → `ChainClient.simulate()` → SDK `Contract.call()` serialization.

The frontend's SDK 17 `new Address(CONFIDENTIAL_TOKEN_ID).toScVal()` created a valid-looking address object from
the wrong XDR class instance. The SDK 14 serializer then reported:

`XDR Write Error: AAAAEgAAAAGf5EsaDpIuq8M9H9tfCFNnVoadROURVZGfnAuyBUY6YA== has union name undefined, not ScVal: {"address":"CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW"}`

Using the SDK 14 `Address` with the SDK 14 `Contract` serialized successfully. The direct dependency is now
pinned to `14.6.1`, the lockfile has no nested confidential-SDK copy, and the regression test constructs the
real `Address`, `ScVal` and `Contract.call()` objects before serializing them. The official SDK builders for
register, deposit, merge, confidential transfer and withdrawal were also inspected; they use the SDK's own
XDR imports, and now share the deduplicated instance.

The old `Promise.all` made this one backing-read failure reject the entire refresh, so the panel displayed dashes
for public, confidential, receiving, backing and ledger together. The refresh now uses `Promise.allSettled`.
Public and backing read failures remain nullable and display as `—` with an explicit warning; verified recovered
confidential and receiving state is not replaced with zero or synthetic data.

Read-only Testnet verification after the correction returned:

| Item | Alice | Bob / recipient2 |
| --- | ---: | ---: |
| Public USDC | `19.5000000` | `0.1000000` |
| Confidential spendable USDC | `0.3000000` | `0.1000000` |
| Receiving USDC | `0.0000000` | `0.0000000` |
| Registered | yes | yes |
| StateEngine synced ledger | `6453070` | `6453070` |

The SAC backing balance was `0.4000000` USDC. This was read through the corrected SDK argument construction;
no new transaction, registration, deployment or browser storage reset was performed.

## Manual browser evidence — progress checkpoint

The user manually observed Alice and Bob recovering their original identities, rejected an incorrect passphrase,
accepted the correct passphrase, and completed this live sequence. Horizon confirmed every transaction as a
successful Soroban `invoke_host_function`; the amounts and labels below come from the browser report and the
ordering of the two holder histories.

| Operation | Transaction | Ledger | Fee |
| --- | --- | ---: | ---: |
| Alice → Bob confidential transfer, `0.1000000` USDC | `7781b7c439c22ede92c9716bc94455b6b8a7da15945f8bb789fa74c29c0e1982` | 6453232 | `0.0105661 XLM` |
| Bob merge | `0002fba23f11ef0369113e288b8163333762135982c82a6a73bf9881a7c87c1d` | 6453288 | `0.0006237 XLM` |
| Bob → Alice confidential transfer, `0.0500000` USDC | `13321702a814ff8effb703aec695d9b4e95f06e5c01031a1618f8ceeb93378da` | 6453315 | `0.0105677 XLM` |
| Alice merge | `b75cee6cb78eee1c2799914907a64ebddace014c872bde262030ddb81b4ff6b8` | 6453327 | `0.0006237 XLM` |
| Alice withdrawal, `0.0200000` USDC | `c4398e2c8e27e9d273af24c9350f340aca310eee2928a340658ec8af1cccb6b5` | 6453342 | `0.0103382 XLM` |

Read-only Horizon/Soroban reconciliation at ledger `6453500` returned:

| Account | Public USDC | Confidential spendable | Receiving | Registered |
| --- | ---: | ---: | ---: | ---: |
| Alice | `19.5200000` | `0.2300000` | `0.0000000` | yes |
| Bob / recipient2 | `0.1000000` | `0.1500000` | `0.0000000` | yes |

The shared confidential-token backing SAC balance was `0.3800000` USDC. This sequence is one chained browser
execution, not three independent workflow executions, so the repeatability requirement remains open.

## UX scope correction

- Merge is now above deposit and withdrawal; Vault displays spendable, receiving and total confidential holdings separately; deposit, withdrawal and transfer have separate amount inputs.
- Pay Privately now exposes destination chain/address, amount, discovered sources, fee quote, funding plan, authorization readiness, execution progress and collapsed advanced privacy details. It is implemented but awaits manual wallet authorization and Testnet reconciliation.
- Remaining future work: a genuine Receive Privately invoice route, transaction-specific selective disclosure, smart-account presentation and recovery UI for partial cross-chain execution.

## Required manual evidence matrix

No row below is marked passed until it has a browser-observed result with a real transaction hash, ledger, proof result and post-operation chain refresh.

| Scenario | Required observation | Status |
| --- | --- | --- |
| 1. Fresh identity registration | Freighter approval, local register proof verified, registration hash/ledger, reload recovery | NOT RUN — existing identities were recovered instead |
| 2. Public USDC deposit | Exact Horizon public balance decrease, deposit + merge hashes/ledgers, confidential balance increase | PENDING — browser deposit not yet verified |
| 3. Confidential transfer | Browser proof verified, transfer hash/ledger, sender refresh, recipient receiving refresh | PASS for the reported Alice → Bob and Bob → Alice sequence; repeatability remains pending |
| 4. Receiving merge | Recipient Freighter approval, merge hash/ledger, receiving → spendable transition | PASS for Bob and Alice in the reported sequence |
| 5. Public withdrawal | Browser proof verified, withdrawal hash/ledger, public balance increase, confidential decrease | PASS for the reported Alice withdrawal |
| 6. Reload/event recovery | Clear runtime state, unlock encrypted identity, replay events, commitment consistency = true | PENDING — correct unlock was observed, persistence after reload remains to be recorded |
| 7. Invalid amount/address | No transaction and sanitized validation error | NOT RUN in browser; source validation is implemented |
| 8. Insufficient public/confidential funds | No transaction and no UI balance mutation | NOT RUN in browser; preflight checks are implemented |
| 9. Unauthorized account | No transaction and protocol authorization error | NOT RUN in browser; the retired per-account allowlist preflight is no longer part of the live path |
| 10. Duplicate retry | Same confirmed result is not replayed as a new UI settlement | NOT RUN in browser; 1B wallet refresh is confirmation-based |
| 11. Simulator separation | No request to `/api/pay` or relayer endpoints | SOURCE PASS; browser network-panel confirmation remains outstanding |

The constitution requires at least three independent successful frontend executions (four preferred), varying amounts and conditions. The current evidence is one chained browser execution and does not satisfy that repeatability gate.

## CCTP manual verification gate

**SOURCE PASS / LIVE AUTHORIZATION NOT RUN.** Focused checks verify that new Base/Arbitrum inbound payments select Fast Transfer when Circle quotes it and otherwise use Standard, while Stellar outbound remains Standard. The public Stellar `mint_and_forward` call is submitted through the existing fee-only relayer with `auth: []`; confidential proof operations and Stellar outbound burn/allowance remain wallet-authorized, while the open destination `receiveMessage` call is submitted by `/api/relayer/cctp-destination` after message/merchant validation and a native-gas check. A manual Testnet payment is still required to prove the full route and reconcile every hash.

## External-wallet onboarding gate

**SOURCE PASS / LIVE AUTHORIZATION NOT RUN.** With an OKX or MetaMask-only session, confirm that:

1. Base/Arbitrum USDC discovery remains visible and the connected-assets list contains no Stellar XLM unless an explicit Stellar `G...` address was connected.
2. The Pay Privately action reads **Set up private payments** and opens Vault; it does not request an EVM signature or pretend that the EVM address unlocks the confidential account.
3. Vault identifies the external wallet as a funding source. Use the direct **Set up Passkey Smart Account** action only when ready for the manual WebAuthn ceremony; the account deployment is fee-sponsored only and must not receive payment principal. If the prior Apple Passwords credential is offered, reuse it; do not create a second credential.
4. The active contract link resolves to the deployed Confidential USDC token `CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW`.
5. Dust-Sweep preferences persist after reload. Test a strict 25% ceiling, then enable adaptive mode and confirm any increase is exactly 5 percentage points at a time and never exceeds 100%.

Record the relayer stage and any returned Testnet transaction hash. The browser reads the complete C address and creation hash from the official kit deployment record. Michael can now use the already connected passkey session, open Vault, click **Create & register**, and approve the manual passkey authorization for confidential identity registration. No administrator admission or allowlist secret is required.

For privacy verification, record that the EVM funding address, CCTP burn, C-account recipient, timing and amounts remain correlatable. Passkeys do not provide unlinkability. A separate, independently funded EVM source address is the smallest supported operational separation from Michael's primary wallet; do not claim that separation was performed unless it is actually used.

No transaction is required to run the automated checks. Before a future manual route test, configure and fund the dedicated destination relayer with free Testnet native gas; the customer still must approve each source and Stellar wallet request, but no destination EVM wallet prompt should occur. Record source wallet/chain, exact USDC contract, source approval hash, burn hash, Circle attestation, Stellar forwarder/mint hash, confidential deposit hash, withdrawal/burn hash, destination `receiveMessage` hash, ledgers, actual fees and final balances. Stop and recover explicitly after any partial stage; do not show a completed payment after only a burn or only a Stellar arrival. Native gas and USDC must come from free Testnet sources if the user separately authorizes that activity. Never paste wallet seeds, private keys or recovery roots into the app issue log or chat.

## Manual continuation instructions

1. Install/open Freighter and switch it to Stellar Testnet.
2. Run `cd frontend && npm run dev`, then open the local app. Keep the header in **Live Testnet** mode.
3. Connect Freighter for the existing Alice/Bob flow. Only a real G address is accepted by this Freighter path; the separate passkey C-account flow is covered by the external-wallet gate above.
4. Open **Vault**. For an already-registered account, use **Unlock identity** if its encrypted backup is valid, or use **Import backup** with a private backup entered directly into the browser. If a record already exists, confirm the replacement only after the import has completed verification. Never paste a root or seed into chat.
5. Use a small amount such as `0.1000000` USDC. Capture the operation hashes and ledger numbers shown by the panel and the before/after Horizon balance.
6. Repeat the operation matrix with separate executions. Refresh the page between at least two sequences and confirm that event recovery reports a verified commitment before spending again.

The current Alice and recipient2 balances are tied to the original roots created by the earlier isolated SDK flow. Those roots are not committed to the repository and are intentionally not exposed by this integration. The roots were verified privately against their registered on-chain keys and can now be imported without generating replacement identities. The browser import passphrase is a new local password used to encrypt the imported root and recovered state in that browser; it is not a passphrase embedded in the raw root backup.

## Exact next manual recovery steps

No transaction is required for this verification.

1. Keep the app at `http://localhost:3002` in **Live Testnet** mode. Do not choose Create & register.
2. In Brave, connect Alice and confirm the header address is `GBKRLVL45T73RYFW3NX4LVXSDQDVDICU5HRW3PLVTLXAP5UV5YI5RCYC`.
3. Open Vault → **Import backup**. Set a new private browser recovery passphrase, then paste the contents of `/private/tmp/tacenda-milestone1/alice-root.hex` directly into the field from a trusted local editor. Do not print, save, or send the root. Click **Import, verify & unlock**.
4. If the replacement confirmation appears, accept it only after the recovery action has reached the confirmation step. Expected result: `Confidential identity recovered and event state verified against the on-chain commitment.` The panel should show public `19.5000000`, confidential `0.3000000`, receiving `0.0000000`, the deployed token, `Events: verified`, and no Freighter approval request.
5. Refresh Alice's tab, choose **Unlock identity**, and use the new browser passphrase. Confirm the same balances and verified event state; this proves the recovered encrypted root and state persist. Do not clear local storage.
6. In Vivaldi, connect Bob and confirm `GBAN6WPUFATGXVZZXMSTA3DYEP52YM3BL2RR57EQTB3LAOSKJT72J6TG`. Repeat with `/private/tmp/tacenda-milestone1/recipient2-root.hex` and a separate local browser passphrase. Accept the replacement confirmation only after verification. Expected values are public `0.1000000`, confidential `0.1000000`, receiving `0.0000000`, and `Events: verified`.
7. Refresh Bob's tab, choose **Unlock identity**, and confirm the same balances and verified event state. Do not use Create & register.
8. Before any financial operation, test one wrong unlock passphrase and one malformed or unrelated backup. Expected errors should identify unlock failure or identity/backup mismatch, and the existing verified record must remain available. Cancel one replacement confirmation and confirm the prior record is still unlockable.
9. Record the exact UI result or sanitized error text for persistence, malformed backup, cancelled replacement and simulator network-panel checks. Do not create additional transactions for this checkpoint.

No new financial transaction was submitted by this checkpointing pass. The local checkpoint records the partial browser evidence; Milestone 1B remains open until the remaining gates above are complete.

## Isolated LayerZero gas-station state-aware preflight — 2026-12-29

This matrix is deterministic/read-only evidence for the isolated PoC. It does
not change the main Tacenda application or count as a new financial execution.

| Boundary | Evidence | Result |
| --- | --- | --- |
| Warm-state resource fee | `minResourceFee`, resource limits and five RPC state changes | PASS — expected/max fee separated |
| Archived footprint | `restored` fixture plus `restorePreamble` fee | PASS — separate restoration authorization required |
| TTL extension | explicit `ttl_extended` fixture | PASS — detected |
| High rent | successful Test A fee fixture | PASS — `13.8099624 XLM` resource, `13.8031028 XLM` rent |
| Insufficient reserve | deterministic reserve arithmetic | PASS — NO-GO |
| Unknown RPC | missing state/resource fields | PASS — fail-closed |
| Stale quote / fee increase | binding expiry, ledger drift and quote mutation | PASS — invalidated |
| Recipient/amount change | binding mutation | PASS — invalidated |
| Duplicate submission | submission guard | PASS — blocked |
| Pending delivery | recovery state | PASS — no automatic resend |
| DELIVERED without gas credit | native balance delta check | PASS — recovery required |
| Mainnet route | route/EID/RPC rejection | PASS — rejected |
| Live current RPC | fresh quote + exact simulation | NO-GO — TTL/rent data not exposed |

`npm run test:preflight` passes `18/18`. Test A was not repeated; Test B
remains pending. Full evidence is in
[`poc/layerzero-gas-station/evidence/state-aware-preflight-2026-12-29.md`](poc/layerzero-gas-station/evidence/state-aware-preflight-2026-12-29.md).
