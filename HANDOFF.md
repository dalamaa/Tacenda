# Tacenda handoff

Checkpoint: 2026-12-28
Branch: `milestone-receive-privately`
Network and budget: Stellar/Circle Testnets only, $0

## Receive Privately independent receiving checkpoint

The remaining receiving alternative is source-integrated but not live-verified. `frontend/src/lib/spp.ts` now opens a delegated SPP deposit session with `userAddress=existing primary` and `signerAddress=fresh receiving G`; `frontend/src/lib/cctp-runtime.ts` forwards inbound CCTP to that receiving G and deposits the full arrival; `frontend/src/lib/payoutIdentity.ts` persists each request-bound receiving key only in encrypted browser storage and supports encrypted recovery with the existing primary identity; `frontend/src/lib/receivingRequest.ts` creates a genuine-G application request without fake muxed addresses.

The installed SDK explicitly supports the boundary and `transferToKeys`, but the receiving signer need not register privacy keys because the primary note owner’s stored keys encrypt the output note. A private transfer to the primary is therefore unnecessary for the direct route. If a separate transfer is used, the SDK exposes only encrypted note outputs and a zero external amount; the exact SPP-to-SPP live confidentiality result remains unverified here.

Read-only preflight found only the known payer `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`, with Base `8.359794 USDC` / `0.008996494222369313 ETH` and Arbitrum `19.679191 USDC` / `0.00999098824918485 ETH`. The current Fast quote is `1.3` bps. The exact requested test needs two distinct payers with at least Base `0.200026 USDC` plus gas and Arbitrum `0.300039 USDC` plus gas. No second payer was available, so no burn, forward, deposit, withdrawal or settlement was submitted.

Fee semantics are verified rather than defective: SPP's SDK `deposit(amount)` argument is the desired private-note amount, and the deployed pool adds `1000` seven-decimal units to public `ext_amount`. Historical envelopes show public `ext_amount` equal to the CCTP arrival and private `public_amount` one fee lower. The receiving path reserves exactly one fee, matching the existing Pay path; no Pay change was needed.

Targeted checks: `npm run test:receive` 4/4, `npm run test:receive-request` 1/1, `npm run test:spp` 4/4, `npm run test:cctp` 8/8, TypeScript and `git diff --check`. Browser storage, OPFS, existing notes and payment history were not cleared or modified. The next live step is exactly the two-payer receiving test in `TESTING.md`; it requires the second payer and manual wallet authorization.

This file is the durable starting point for the next Codex session. Read it after `rules.md`, `STATUS.md` and `README.md`. It records the current implementation boundary, verified evidence, limitations and next milestone. Do not infer stronger claims from the existence of a working UI.

## Product purpose and user experience

Tacenda is a Stellar-centered cross-chain privacy application with three pillars:

1. Receive Privately: receive supported value into a genuine Stellar confidential balance where the selected Stellar address primitive and payer operation support it.
2. Pay Privately: allocate real USDC from supported connected wallets, settle through Stellar confidential state and deliver the requested amount to a merchant on Base Sepolia or Arbitrum Sepolia.
3. Prove When Needed: provide protocol-supported, transaction-scoped disclosure when implemented; account-scoped auditor access is not transaction-scoped disclosure.

The current live Testnet route is an application-managed SPP funding identity and independent payout identity around Circle CCTP. Customers use the existing checkout and Vault surfaces; they do not manage a second wallet manually. The application stores Stellar signing material only in passphrase-encrypted browser storage. Server relayers pay narrowly scoped fees or destination gas and never receive customer spending keys.

## Hackathon alignment and non-negotiable boundaries

The relevant judging standard is independently verifiable working product evidence. The product constitution in `rules.md` remains authoritative:

- Stellar is the settlement and privacy core.
- Base Sepolia and Arbitrum Sepolia are the approved external Testnet routes.
- USDC is the v1 settlement asset; no silent substitution with XLM is allowed.
- Live mode fails closed on missing execution or reconciliation evidence.
- Confidential balances and proofs are not anonymity or guaranteed unlinkability.
- No new bridge, chain, mixer, custom cryptography, payment controller, persistent spending policy or unrelated financial feature is in scope.
- Testnet transactions require explicit authorization; no Mainnet funds are permitted.

The intended evidence standard is three independent successful end-to-end executions, preferably with varied amounts, payers, recipients and funding priorities. The current checkpoint has one complete execution, so the full reliability claim is still open.

## Current verified result

### Final fragmented execution — one complete payment

Status: **REAL AND VERIFIED — two genuine source contributions; repeatability pending**.

The final payment used funding wallet `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`, sources Base Sepolia and Arbitrum Sepolia, destination Base Sepolia, recipient `0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4`, and exact settlement `0.500000 USDC`. Actual source execution was Base `0.439991` gross / `0.000057` fee / `0.439934` net and Arbitrum `0.060375` gross / `0.000007` fee / `0.060368` net. The total gross debit was `0.500366 USDC`, total Circle fees `0.000064 USDC`, and net Stellar arrival `0.500302 USDC`.

Evidence chain:

| Stage | Transaction |
| --- | --- |
| Base inbound burn | [0x92f340…d6b0a](https://sepolia.basescan.org/tx/0x92f3402f0826d58358febead83f21d7601db317d84832bfd372a34f2facd6b0a) |
| Arbitrum inbound burn | [0x7a28c8…d70e8](https://sepolia.arbiscan.io/tx/0x7a28c8c7690aa64137f71174085775bb3d67a3c5c04407d548a8449b3a6d70e8) |
| Stellar inbound forwards | [4a2f44…d417](https://stellar.expert/explorer/testnet/tx/4a2f44ae79afb3803345f773a92206c93b3fde9c4c276defa56417854babd417), [3064bc…c48b](https://stellar.expert/explorer/testnet/tx/3064bc017fcad4ae81f9881110aa2d174c6a195fc32f67ac090826ddaa3ec48b) |
| SPP deposits | [ccb3d0…18fc](https://stellar.expert/explorer/testnet/tx/ccb3d0623ae7964eb9e266bff809b05fd62357209aaa5c003fbc0256c44818fc), [fb0048…25e1](https://stellar.expert/explorer/testnet/tx/fb004811d2ab503c8f439daa1b554fa4964de52205fa62d5fe51f7aac28425e1) |
| SPP withdrawal | [b9be32…c380](https://stellar.expert/explorer/testnet/tx/b9be324054e11da8beddb90e99b4fd5056dbc089dda0daa21a086c570bd2c380) to fresh payout `GDJG6RFOYMTV7FNVSS4P66WLUFS4HPDNO67WDAQ4DT5AJKSV7E525N6V` |
| Outbound Stellar CCTP burn | [6087d4…9f15](https://stellar.expert/explorer/testnet/tx/6087d46ea8fd00ab2e921227df43c77b5d3f0f9c16924eda4385c99c51945f15) |
| Base destination mint | [0x84a4c2…ba25](https://sepolia.basescan.org/tx/0x84a4c219236ea27f9ae83753f2d87f8ab4ed9373d03ed9d46b153e5a7b19ba25) |

The destination receipt succeeded and transferred exactly `0.500000 USDC` to the fresh recipient. No Arbitrum destination relayer funding was used. This is one complete execution and does not satisfy the constitution’s three-execution repeatability standard.

Strict-utilization verdict for this historical execution: **FAIL**. The exact Base ceiling was `439989` units (`0.439989 USDC`) from the live `8.799785 USDC` balance, but the reviewed debit was `439990` and the confirmed burn was `439991`. The receipt and signer-separation evidence remain valid; strict-cap compliance does not.

### Preserved prior single-source result

Status: **REAL AND VERIFIED — one complete payment; repeatability pending**.

The successful route was:

`Arbitrum Sepolia → Circle CCTP → Stellar mint/forward → SPP deposit → SPP private withdrawal → Stellar CCTP → Base Sepolia`

The merchant `0xbAf228755E5D97112F6EfBf79E03d179eE534fdA` received exactly `0.130000 USDC` in:

- [Final Base Sepolia settlement](https://sepolia.basescan.org/tx/0x49f44a507d4195b0a1ea01f945b33adbeb5678a9d0dc9262fbc965da48a95370)

Evidence chain:

| Stage | Transaction |
| --- | --- |
| Arbitrum inbound burn | [0x891acb…bb23](https://sepolia.arbiscan.io/tx/0x891acb89a8de77e16fe59f7188dbf832f54da445b8d72e91fe3240044a42bb23) |
| Stellar inbound mint/forward | [6bad974c…ce9d](https://stellar.expert/explorer/testnet/tx/6bad974cf5024e4e383e48cb46ccaf5063fd788a25e03c179b1a8a4ec468ce9d) |
| SPP deposit | [d5d5cac1…d9f8](https://stellar.expert/explorer/testnet/tx/d5d5cac19a114381acb09201ed033b732e7bbe81e59dbc915fd5901289f4d9f8) |
| SPP withdrawal | [b0984a74…508a](https://stellar.expert/explorer/testnet/tx/b0984a74be0d9cbb3851e91b2368368e7051a35c7ed89a63490f54ffdf9508a4) |
| Stellar outbound CCTP burn | [04fea03c…adfc](https://stellar.expert/explorer/testnet/tx/04fea03cd3bb0ca31e46c9a23119416030af6b6ac78220b0b0c53dc7a495adfc) |
| Base destination mint | [0x49f44a…5370](https://sepolia.basescan.org/tx/0x49f44a507d4195b0a1ea01f945b33adbeb5678a9d0dc9262fbc965da48a95370) |

The final Base receipt is a successful CCTP `receiveMessage`, its nonce is consumed, and its USDC `Transfer` to the merchant is `130000` base units. The destination transaction was submitted by the configured permissionless gas relayer. This proves on-chain settlement; it is not a browser event log or a claim that every checkout is error-free.

## Privacy result and the first failed privacy test

The primary funding wallet used in the tested route was `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`.

The fresh SPP funding identity was:

`GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX`

The fresh payout identity was:

`GB3DQFALFKITVG5MHMCOLSTLZDDEQCZV3XN465OZUYNHGOAEQDINTV2K`

The withdrawal transaction `b098…508a` has the payout identity as its transaction source and inherited operation source, with source-account Soroban authorization. Its recipient is also the payout identity. Raw envelope bytes, authorization entries, contract arguments and public events contain no funding identity. The outbound CCTP burn `04fea…adfc` is likewise sourced and authorized by the payout identity.

The first privacy attempt used the funding identity as both private-note owner and withdrawal signer. That created a deterministic public edge from the SPP withdrawal to the funding identity and failed the primary-wallet privacy requirement. Signer separation corrected that specific failure; it did not create anonymity.

From the merchant transaction, an observer can deterministically follow the payout branch back through CCTP and SPP. The observer cannot deterministically continue from the withdrawal to the funding identity or the primary EVM wallet because the SPP deposit and withdrawal use separate nullifiers/commitments and the withdrawal envelope does not reference the funding address. The funding identity is still public in the inbound/deposit branch. Amounts, timestamps, public entry/exit records, address histories, pool size and external knowledge remain correlation risks. The tested verdict is **PASS for the narrow primary-wallet deterministic-link criterion; PARTIAL for overall privacy**.

## Architecture and exact implementation paths

| Area | Current path and boundary |
| --- | --- |
| SPP browser integration | `frontend/src/lib/spp.ts`; upstream `stellar-private-payments@0.5.0`, encrypted OPFS storage, pinned workers/circuits, configured USDC deployment, `Client.account`, explicit privacy-key derivation, pool deposit/withdrawal and selective-disclosure context. |
| App-managed identities | `frontend/src/lib/payoutIdentity.ts`; encrypted AES-GCM/PBKDF2 browser records, funding identity for `userAddress`/note ownership, fresh payout identity for withdrawal and outbound CCTP signing. |
| Payment UI and recovery | `frontend/src/components/SpendPrivatelyTab.tsx`; persisted payment stages, exact source hashes, payout binding, read-only completed-payment reconciliation, resume without repeating completed stages and encrypted identity backup/restore controls. |
| CCTP execution | `frontend/src/lib/cctp-runtime.ts` and `frontend/src/lib/cctp.mjs`; exact integer fee gross-up, Fast inbound quote selection where supported, approval receipt/allowance re-read, resumable Iris attestation, Stellar forwarding, SPP settlement and destination nonce checks. |
| Destination gas relayer | `frontend/src/app/api/relayer/cctp-destination/route.ts`; validates attested message, domains, merchant, nonce and gas before a narrow `receiveMessage`; no customer key. |
| Fee-only Stellar relayer | `frontend/src/app/api/relayer/smart-account/route.ts`; allowlists supported contract calls and pays fees only. |
| Single development server | `frontend/scripts/dev-single.sh`; refuses an occupied port and starts exactly one Next.js listener on IPv4 `127.0.0.1:3001`. |
| Focused checks | `frontend/scripts/spp-separation.test.mjs`, `cctp-regression.test.mjs`, `pay-regression.test.mjs`, `confidential-regression.test.mjs`, `external-wallet-regression.test.mjs`, `smart-account-adapter.test.mjs`. |
| Test-only boundary experiment | `contracts/src/payment_intent_boundary.rs`; explicitly records Soroban auth propagation and the amount-binding gap. It is not a production payment controller. |

Verified SPP deployment configuration:

- Pool: `CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX`
- USDC SAC: `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`
- Classic issuer: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
- SPP fee: `1000` seven-decimal base units (`0.0001 USDC`) per pool operation
- App origin: `http://localhost:3001`

The six SPP deployment transactions and contract addresses remain documented in `STATUS.md`. No new pool or circuit is part of this checkpoint.

## Identity backup and recovery requirements

Never commit or print a seed, secret, passphrase, plaintext backup or browser-storage export. The app-managed identity records are encrypted with the existing Vault passphrase and keyed by their exact storage locator. Readiness for a new payment must not be confirmed until:

1. the funding identity and fresh payout identity are restored from the current origin;
2. both public addresses match their payment binding;
3. the SPP SDK derives and retrieves privacy keys for both required identities;
4. local encrypted-record integrity and address binding have been verified without exposing plaintext keys; encrypted backup export/restore remains available as explicit disaster-recovery tooling;
5. the pending payment record names the exact payout identity and cannot silently generate a replacement.

Preserve the older incomplete `0.10 USDC` payment, the completed `0.13 USDC` evidence and all existing notes. Do not clear localStorage, IndexedDB, OPFS or WebAuthn records as a recovery shortcut.

## Targeted verification at this checkpoint

All of the following passed locally:

- `npm run test:spp` — 4/4
- `npm run test:cctp` — 8/8
- `npm run test:pay` — 5/5
- `npm run test:confidential` — 10/10
- `npm run test:external` — 4/4
- `npm run test:smart-account` — 3/3
- `npx tsc --noEmit --incremental false --pretty false`
- `cargo test --manifest-path contracts/Cargo.toml` — 7/7 contract tests
- `git diff --check`

These are focused source/contract checks. They do not establish browser reload repeatability, three independent end-to-end executions, or error-free checkout. No transaction was submitted by these checks.

No tracked private keys, passphrases, encrypted customer backups, browser-storage databases, environment files or runtime credentials were found. `.env`, `.env*.local`, `.next`, `target` and TypeScript build-info files are ignored. Public SPP circuit/worker assets and deployment manifests are protocol artifacts, not credentials.

## Known limitations and unresolved work

- One complete private payment is verified; the required three independent executions are not complete.
- Fragmented multi-chain funding has one complete live execution; three-execution repeatability is not complete.
- The prior checkout encountered duplicate execution/allowance behavior; the guard and exact allowance confirmation are corrected, but this must not be described as an entirely error-free historical checkout.
- Timing, amount, address histories, public CCTP entry/exit and the small Testnet pool permit correlation.
- Receive Privately does not yet expose a genuine validated muxed contract invoice route.
- Prove When Needed does not yet expose full transaction-scoped selective disclosure.
- Passkey smart-account live authorization and some browser persistence/reload gates remain separate from the completed SPP payment evidence.
- Testnet Circle issuer/revocation and deployment-admin trust warnings remain documented in `STATUS.md`.

## Phase A fragmented-funding feasibility checkpoint — 2026-12-27

This is the historical read-only preflight that preceded the final execution. It was **GO for the existing two-source route** and **not yet cleared for live funding** at the time. The current funding wallet had `8.799785 USDC` on Base Sepolia and `19.739566 USDC` on Arbitrum Sepolia, with native Testnet gas on both. Circle quoted Fast inbound at `1.3` bps and zero Standard outbound fee. The configured destination relayer had Base gas but zero Arbitrum gas, so Base was selected.

The proposed scenario is `0.500000 USDC` to a fresh unused Base Sepolia merchant address, with smallest-balance-first priority, a strict `5%` Dust-Sweep ceiling and adaptive increase disabled. The corrected planned gross debits are Base `0.439989 USDC` and Arbitrum `0.060375 USDC`; the detailed fee/note accounting and current allowance evidence are in `STATUS.md`. The existing Arbitrum allowance covers its planned debit, so only the Base exact approval is expected. Do not fund the Arbitrum destination relayer; this test settles on Base.

The existing implementation already persisted and resumed each source stage, prevented duplicate execution, used the funding identity for SPP note ownership and bound a new payout identity to the outbound withdrawal/burn. The final evidence above supersedes this preflight plan with actual hashes, fees and settlement.

## Strict allocation correction — 2026-12-27

The root cause was a unit-boundary mismatch: live ERC-20 balances were rounded to four decimals before planning, and a reviewed net contribution was grossed up again by the CCTP runner. The implementation now preserves raw token base units, computes fee/cap math with `bigint`, floors the five-percent cap, redistributes exact remainder only across eligible sources, and fails closed when the plan is insufficient.

Each new EVM source burn is bound to the reviewed gross debit, maximum cap, raw balance and fee quote. The runtime re-reads the live balance and fee quote, rejects stale plans or a gross/net mismatch before submitting, and checks the confirmed burn gross against the snapshot for safe recovery. Adaptive increase remains opt-in and cannot silently raise utilization.

Corrected read-only plan for the preserved balances: Base `0.439989` gross / `0.000057` fee / `0.439932` net; Arbitrum `0.060375` gross / `0.000007` fee / `0.060368` net. The combined `0.500300` arrival covers both `0.000100` SPP deposit fees, the exact `0.500000` settlement and the `0.000100` withdrawal fee. `test:dust` `7/7`, `test:cctp` `8/8` and TypeScript pass. No financial transaction was initiated; the historical strict-cap FAIL is preserved rather than repaired by another payment.

## Pay Privately UX correction — 2026-12-27

The Pay Privately workflow was compacted without changing the verified payment architecture. Payment creation now uses a single-select destination, keeps recipient/source planning visible, moves Dust-Sweep controls into collapsible funding preferences and uses `Review payment` as the primary action. Existing Vault unlock, identity preparation, local encrypted-record integrity/address verification and optional encrypted-backup export/restore appear only in a preparation dialog when needed; preparation never submits customer funding.

Only unresolved active payments show progress. Hashes are collapsed under transaction details, completed evidence is preserved in compact payment history, and settlement provides a receipt with `New payment`. Unresolved payment records remain recoverable. Static UI assertions, pay tests `5/5`, TypeScript, production build and diff checks passed. Rendered browser inspection at 100%/75% remains a manual gate. No financial transaction was initiated.

## Development asset recovery — 2026-12-27

The unstyled localhost page was a generated-artifact collision: `next build` ran against the shared `.next` directory while `next dev` was active, leaving development manifests pointing at missing/mismatched production assets. The dev listener was gracefully stopped, only `frontend/.next` was cleared, and `npm run dev` was restarted from `frontend/` via `scripts/dev-single.sh` on `127.0.0.1:3001`. CSS and JavaScript asset checks now return HTTP `200` with correct content types, and the served page chunk contains the corrected Pay Privately markers. Browser storage, identities, payment records and credentials were untouched; no transaction was initiated.

## Environment and startup

```bash
cd frontend
npm install
cp .env.example .env.local   # populate only approved Testnet values; never commit .env.local
npm run dev                  # fixed at http://localhost:3001
```

`dev-single.sh` fails clearly if port 3001 is occupied; it does not silently switch origins. Preserve the browser origin because encrypted app storage and SDK OPFS state are origin-scoped. The destination relayer private key, if configured, remains server-side and is never a browser or customer credential.

## Next milestone and acceptance criteria

The next milestone is **focused fragmented multi-chain funding through the existing private-payment architecture**. Do not implement it during checkpoint maintenance. When explicitly started, it must:

1. use the existing smallest-fragment-first allocator and Dust-Sweep preferences;
2. preserve exact source debit, Circle fee, SPP fee, withdrawal fee and merchant amount accounting;
3. keep the funding identity as note owner and a fresh payout identity as withdrawal signer;
4. persist every confirmed stage and never repeat a completed burn, mint, deposit, withdrawal or destination mint;
5. complete the authorized Testnet scenarios with independently verified hashes, ledgers, receipts and final balances;
6. inspect the resulting public graph and report deterministic links separately from amount/timing correlation;
7. record results in `TESTING.md` before any stronger product claim is made.

## Explicitly prohibited scope expansion

Do not add a custom controller, new proof circuit, privacy protocol, mixer, bridge, chain, token, merchant wallet requirement, unlimited allowance, server-held customer key, broad refactor, UI redesign, production deployment, Mainnet operation, push or merge without explicit authorization.
