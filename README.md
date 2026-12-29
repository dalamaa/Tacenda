# Tacenda — Cross-Chain Personal Financial Privacy with Stellar Settlement

> Receive privately, pay privately, and prove when needed — with Stellar as the confidential settlement layer.

## Final settlement checkpoint — 2026-12-29

Tacenda is a Testnet-only application for people who receive or spend stablecoins across chains but want the settlement step to pass through Stellar confidential state. A customer can inspect a supported wallet, allocate exact Base Sepolia and Arbitrum Sepolia USDC fragments, and choose a Standard destination payment or the verified SPP private-settlement route. The main application now presents the three customer actions as **Pay**, **Receive** and **Vault**.

### What is actually verified

- **Private fragmented payment:** Base Sepolia + Arbitrum Sepolia → Circle CCTP → Stellar SPP → fresh payout identity → Base Sepolia. The verified merchant receipt is exactly `0.500000 USDC`; the evidence graph is documented below.
- **Standard fragmented payment:** Arbitrum CCTP burn `0.582086 USDC` plus the reviewed Base contribution `0.417989 USDC` → one exact Base merchant transfer of `1.000000 USDC`. This route did not use SPP or the Vault.
- **Receiving:** the existing two-client SPP Testnet walkthrough is linked from the main Receive screen at [`/receive-test`](http://localhost:3001/receive-test). The main invoice preview remains clearly unavailable and creates no synthetic evidence.
- **Vault:** the existing local SPP holdings remain at the preserved localhost origin. The reported `0.4998040 USDC` balance and nine-note snapshot must be unlocked in that browser; this repository does not contain the passphrase or browser storage.

### Verified private-only withdrawal

The customer-authorized private-only payment to `0x9AF1473a4364E4BcA96bF8E4cAA7a1506100dB3f` on Base Sepolia delivered exactly `0.490000 USDC`. The evidence graph is [SPP withdrawal](https://stellar.expert/explorer/testnet/tx/3ab2c316b460dcce15cb326808677f8d8e61b4791b99f13abe338ad16e17d11f) → [outbound Stellar CCTP burn](https://stellar.expert/explorer/testnet/tx/55f9f1d39ac8b21a6ade2a1cba3f85f4e7af8aba5ed133905acf98fe701eba31) → [complete Circle attestation](https://iris-api-sandbox.circle.com/v2/messages/27?transactionHash=55f9f1d39ac8b21a6ade2a1cba3f85f4e7af8aba5ed133905acf98fe701eba31) → [Base CCTP mint](https://sepolia.basescan.org/tx/0xfaba5d75a3779472451c2b443be221cb90988151f366e6e62f54f92fc8ed27dd). The mint directly credited the recipient; there was no second merchant transfer. The SPP pool fee was `0.0001000 USDC`, outbound CCTP `feeExecuted` was zero, and the reviewed total source debit was `0.4901000 USDC`, leaving an expected `0.0097040 USDC` from the reported `0.4998040 USDC` private balance.

The fresh payout identity was the Stellar burn transaction source (`GBX7A57…NL6U`), while the preserved primary note owner was not the burn signer. This is a narrower tested separation, not anonymity: public amounts, timing, pool activity and the payout-to-recipient graph remain correlation risks. The local Vault balance and encrypted browser records remain origin-local and were not reset.

### Testnet contracts and evidence

| Component | Verified identifier |
| --- | --- |
| SPP USDC pool | `CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX` |
| Confidential USDC token | `CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW` |
| Circle Testnet USDC SAC | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` |
| Stellar CCTP TokenMessengerMinter | `CDNG7HXAPBWICI2E3AUBP3YZWZELJLYSB6F5CC7WLDTLTHVM74SLRTHP` |
| Stellar CCTP forwarder | `CA66Q2WFBND6V4UEB7RD4SAXSVIWMD6RA4X3U32ELVFGXV5PJK4T4VSZ` |

Key verified transactions include the private SPP deposits [`ccb3d062…`](https://stellar.expert/explorer/testnet/tx/ccb3d0623ae7964eb9e266bff809b05fd62357209aaa5c003fbc0256c44818fc) and [`fb004811…`](https://stellar.expert/explorer/testnet/tx/fb004811d2ab503c8f439daa1b554fa4964de52205fa62d5fe51f7aac28425e1), SPP withdrawal [`b9be3240…`](https://stellar.expert/explorer/testnet/tx/b9be324054e11da8beddb90e99b4fd5056dbc089dda0daa21a086c570bd2c380), outbound Stellar burn [`6087d46e…`](https://stellar.expert/explorer/testnet/tx/6087d46ea8fd00ab2e921227df43c77b5d3f0f9c16924eda4385c99c51945f15), and the Standard route’s Arbitrum burn [`0x6139bc…`](https://sepolia.arbiscan.io/tx/0x6139bc597234c91c94125203f2cbd654e25e239808f7607b28c56894f7b02d1a), Base mint [`0x856203…`](https://sepolia.basescan.org/tx/0x856203a097909f55e623f25ed150607dbda32f1c6fe187dcd082c72350340e35), and merchant transfer [`0x33669c…`](https://sepolia.basescan.org/tx/0x33669c70b60499c1666cb23fb0c6b5aaa54890bff9d26002723922b5b55b8a86).

### Run and demo

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3001`. Use **Receive → receiving walkthrough** for the verified receiving demo, **Vault** to unlock the existing SPP identity and inspect synchronized notes, and **Pay** to review either Standard or Private. For the final private-withdrawal demonstration, preserve the existing localhost storage, unlock the Vault, confirm the fresh payout signer, enter `0.490000`, Base Sepolia and the requested recipient, review the displayed fees and signer, then authorize only the wallet prompts you intend to submit. Record the SPP withdrawal, Stellar burn, Circle attestation, Base mint and merchant receipt before calling it settled.

Do not copy `.env` values into the repository or recording. Public configuration is documented by identifier only; server-side relayer keys and local encrypted identities remain private.

### Limitations and rubric map

The SPP browser SDK is pinned and experimental; the reported generated-WASM `AbortError` still requires clean-console verification in the customer’s actual Chrome profile. The Vercel origin cannot access localhost OPFS, encrypted identities or the private balance. The main invoice route is unavailable and the receiving walkthrough is a controlled Testnet harness. The verified `0.490000 USDC` withdrawal still has public address, amount, timing, CCTP burn/mint and pool-activity correlation risks; Tacenda makes no anonymity or universal unlinkability claim.

The official [Stellar Hacks: Full Orbit submission page](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail) scores **Working product (30)**, **Innovation (25)**, **Market fit (25)** and **Code quality (20)**. Tacenda maps its evidence as follows:

- **Working product:** deployed Testnet app, verified Standard and private transaction graphs, exact receipts, focused regression tests and run instructions.
- **Innovation:** SPP confidential settlement combined with Circle CCTP and a fresh app-managed payout identity for cross-chain payment privacy.
- **Market fit:** a concrete workflow for freelancers, remote workers and stablecoin users who need to pay a merchant from fragmented balances without exposing the direct funding-to-payout path as the settlement design.
- **Code quality:** pinned dependencies, fail-closed authorization/recovery, integer accounting, preserved checkpoints, public source, explicit evidence labels and documented limitations.

The final checkpoint is commit `54359252ce4847dfab8f46d4e0f1d4c45fd284bb`, pushed to `main` and `milestone-receive-privately`. Vercel deployment [`7sxqdEYHiBod2e4geuQV5bm3t393`](https://vercel.com/lammics-9899/tacenda/7sxqdEYHiBod2e4geuQV5bm3t393) succeeded. The public production alias is [`https://tacenda-theta.vercel.app/`](https://tacenda-theta.vercel.app/). Deployment status and the remaining runtime limitations are recorded in `STATUS.md` and `HANDOFF.md`.

## Working private-payment checkpoint — 2026-12-27

Tacenda has one independently reconciled fragmented Testnet payment through the intended route:

`Base Sepolia + Arbitrum Sepolia → Stellar SPP → Base Sepolia`

The fresh Base Sepolia recipient received exactly `0.500000 USDC` in [the final destination mint](https://sepolia.basescan.org/tx/0x84a4c219236ea27f9ae83753f2d87f8ab4ed9373d03ed9d46b153e5a7b19ba25). The inbound burns were [Base](https://sepolia.basescan.org/tx/0x92f3402f0826d58358febead83f21d7601db317d84832bfd372a34f2facd6b0a) and [Arbitrum](https://sepolia.arbiscan.io/tx/0x7a28c8c7690aa64137f71174085775bb3d67a3c5c04407d548a8449b3a6d70e8); the SPP deposits were [Base](https://stellar.expert/explorer/testnet/tx/ccb3d0623ae7964eb9e266bff809b05fd62357209aaa5c003fbc0256c44818fc) and [Arbitrum](https://stellar.expert/explorer/testnet/tx/fb004811d2ab503c8f439daa1b554fa4964de52205fa62d5fe51f7aac28425e1), followed by [one SPP withdrawal](https://stellar.expert/explorer/testnet/tx/b9be324054e11da8beddb90e99b4fd5056dbc089dda0daa21a086c570bd2c380) and [the outbound Stellar burn](https://stellar.expert/explorer/testnet/tx/6087d46ea8fd00ab2e921227df43c77b5d3f0f9c16924eda4385c99c51945f15).

The tested privacy property is narrower than anonymity: the fresh payout identity signed the SPP withdrawal and outbound burn, while the funding identity remained the private-note owner and did not occur in the withdrawal envelope, authorization entries, contract arguments or events. This removes the deterministic withdrawal-to-funding edge observed in the first privacy attempt. Amount, timing, public entry/exit records and the small pool remain correlation risks. See [`HANDOFF.md`](HANDOFF.md), [`STATUS.md`](STATUS.md) and [`TESTING.md`](TESTING.md) for evidence labels and limitations.

This is one verified fragmented execution, not a claim of error-free checkout or three-run repeatability. The earlier `0.130000 USDC` single-source evidence remains preserved in the historical records; no new architecture is part of this checkpoint.

### Standard fragmented payment verification — 2026-12-28

The separate Standard route has one independently reconciled Base Sepolia payment: merchant `0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4` received exactly `1.000000 USDC` in [one merchant transfer](https://sepolia.basescan.org/tx/0x33669c70b60499c1666cb23fb0c6b5aaa54890bff9d26002723922b5b55b8a86). The [Arbitrum CCTP burn](https://sepolia.arbiscan.io/tx/0x6139bc597234c91c94125203f2cbd654e25e239808f7607b28c56894f7b02d1a) was `0.582086 USDC` gross, Circle's verified fee was `0.000075`, and the [Base mint](https://sepolia.basescan.org/tx/0x856203a097909f55e623f25ed150607dbda32f1c6fe187dcd082c72350340e35) delivered `0.582011` net. The destination-chain contribution was `0.417989`, so the corrected receipt is `1.000075` gross source debit, `0.000075` fee and `1.000000` net. This Standard execution did not use SPP or Vault. It is one verified execution; repeatability and remaining UX defects are tracked in `STATUS.md` and `HANDOFF.md`.

### Strict allocation correction — 2026-12-27

The preserved fragmented payment settled correctly, but its strict five-percent Base ceiling was exceeded: the exact cap was `0.439989 USDC`, while the reviewed debit was `0.439990` and the confirmed burn was `0.439991`. That historical execution is therefore a strict-cap **FAIL**, not rewritten as a pass.

The current implementation carries raw ERC-20 units, performs cap and fee math with integers, binds each new CCTP burn to the reviewed gross debit/cap/balance/fee quote, rejects stale balances or quotes, and redistributes only to another eligible source when permitted. The corrected read-only plan is Base `0.439989` gross plus Arbitrum `0.060375` gross, with exact source fees `0.000057` and `0.000007` respectively. No new financial transaction was initiated. Targeted checks pass: `test:dust` `7/7`, `test:cctp` `8/8`, and TypeScript compilation.

## Audit status

This repository is a Testnet-only prototype. The official OpenZeppelin Confidential Tokens Milestone 1 foundation has been exercised with a genuine user-funded Testnet USDC flow. The Milestone 1B frontend wallet integration and upstream USDC SPP pool deployment are implemented, and one complete fragmented SPP customer payment is independently reconciled; three-run repeatability and error-free checkout remain unverified.

The legacy `/api/pay` route fails closed with HTTP 410. The current browser surface includes the existing Base Sepolia/Arbitrum Sepolia CCTP → Confidential Token → CCTP route and a configuration-gated SPP route: CCTP → deployed SPP USDC pool → funding identity as note owner → fresh independent payout identity as withdrawal signer/recipient → CCTP. Public Stellar CCTP forwarding is fee-relayed without an unnecessary customer signature, and open destination `receiveMessage` calls can use the narrow application gas relayer; payout allowance/burn and SPP proof operations remain browser-authorized. The first SPP setup click performs only Testnet identity setup and stops before customer USDC funding. The SPP payout record is encrypted, bound to the pending payment and can be exported/restored as an opaque encrypted backup. Destination mint recovery checks the CCTP nonce before relaying, so an already-completed mint is not retried.

Audit date: 2026-12-27 · Checkpoint: current local Git HEAD · Milestone 0: complete · Milestone 1 foundation: complete · Milestone 1B: partial · SPP pool deployment: verified on Testnet · Cross-chain route: one fragmented payment verified, repeatability pending · Hackathon: Stellar Hacks — Full Orbit · Budget: $0 · Network: Testnet only.

## Product vision

Tacenda is for freelancers, remote workers and everyday crypto users who want to reduce unnecessary net-worth exposure, financial pressure and fragmentation across stablecoin balances without using centralized banks.

The three product pillars are intentionally retained:

1. **Receive Privately** — create a genuine Stellar muxed invoice/contract-address flow, accept supported USDC from Stellar and approved external sources, and place received value into a confidential token balance without exposing unrelated activity.
2. **Pay Privately** — discover actual supported stablecoin balances from one connected wallet, use smallest-fragment-first allocation, move only the amount required for a checkout through Stellar confidential-token infrastructure, and settle through the supported connected Stellar signer path.
3. **Prove When Needed** — provide genuine auditor access or transaction-scoped selective disclosure for a specific invoice or payment without presenting an ordinary app credential as a cryptographic view key.

These are product goals. The implementation status below is the authoritative distinction between goals and evidence.

## Corrected product scope

Tacenda is a cross-chain privacy application, not a Stellar-to-Stellar-only wallet. Stellar remains the indispensable confidential settlement and privacy core.

- **Receive Privately:** a genuine Stellar muxed contract invoice is supported only where the exact `W...` address type, payer operation and deposit mapping are implemented and verified. The current invoice preview is explicitly unsupported and creates no on-chain evidence.
- **Pay Privately:** the route accepts genuine Base Sepolia and Arbitrum Sepolia USDC sources, quotes official Circle CCTP fees, plans exact fragmented funding, and uses the deployed SPP USDC pool to withdraw to an independent app-managed encrypted payout G address before merchant settlement. One Base + Arbitrum → Stellar SPP → Base payment is verified; three-execution repeatability and error-free checkout remain open. A merchant only supplies an address; no merchant wallet or Tacenda account is required. This reduces the direct funding-to-payout link but does not claim anonymity or guaranteed unlinkability.
- **Prove When Needed:** current navigation and state/receipt evidence are present; transaction-specific selective disclosure is not yet wired. No global auditor or anonymity claim is made.

The privacy graph includes source funding, burn/mint, Stellar arrival, confidential deposit/transfer/withdrawal, smart-account deployment/funding, fee sponsorship, merchant settlement, timing, amounts and invoice reuse. Some links are direct, some deterministic, and some probabilistic. Confidential balances reduce amount exposure inside the wrapper; they do not hide addresses, timing, operation types or all cross-chain correlation.

## Current implementation audit

| Capability | Status | Evidence and limitation |
| --- | --- | --- |
| Custom Soroban `private_shield` source | IMPLEMENTED BUT UNVERIFIED | `contracts/src/lib.rs` exposes invoice, vault, `burner_pay` and `verify_view_key` entry points; tests use `env.mock_all_auths()`. The contract stores a plaintext `shielded_amount` and a single commitment; it is not the official Confidential Tokens implementation. |
| Custom contract unit tests | REAL AND VERIFIED | The narrow Homebrew `libgit2` repair restored Cargo; `cargo test --offline` passes 4/4 custom tests. This does not validate the official Confidential Tokens stack. |
| Official OpenZeppelin Confidential Tokens v0.8.0 SDK | REAL AND VERIFIED locally | SDK commit `aad17069714713bcb36fa376d0f2a87743e8e2a7` builds; its fast suite passes; real local UltraHonk proving and verification passes for 5 operation circuits. The SDK is unaudited and Testnet-only. |
| Official v0.8.0 Soroban contracts | REAL AND VERIFIED ON TESTNET | The official verifier, auditor, factory and confidential-token WASMs built with rustup `1.101.0` are deployed against the verified Circle USDC SAC. The token compliance policy was rotated to `None` while preserving `sac_passthrough`; all six verifier VKs were registered, and the faucet-funded holder flow completed with `0.5000000` USDC deposited, `0.2000000` USDC transferred confidentially, `0.1000000` USDC withdrawn, event recovery and backing-asset conservation. |
| Official Confidential Tokens frontend wallet | PARTIAL — browser sequence verified | `frontend/src/lib/confidentialWallet.ts` and `ConfidentialWalletPanel.tsx` use the pinned SDK, browser UltraHonk assets, Freighter signing, encrypted local openings, StateEngine recovery, exact public/backing reads and proof verification. Identity recovery, two confidential transfers, two merges and one withdrawal are browser-evidenced; deposit, persistence/reload, repeatability and remaining negative checks remain open. |
| Portfolio discovery | IMPLEMENTED BUT UNVERIFIED | `/api/portfolio` performs read-only RPC/explorer scans and caches results for 30 seconds. It recognizes broad stablecoin symbols and does not prove that each asset has a supported CCTP or settlement route. |
| Pay configuration validation | REAL AND VERIFIED | `frontend/src/app/api/pay/config.mjs` validates Stellar public keys, contract IDs, raw secret seeds and sponsor-key matching. The pay regression suite passes 5/5. |
| Pay retry/deduction guards | REAL AND VERIFIED | Deterministic burner derivation, Horizon memo lookup, idempotent replay handling and failed-settlement deduction guards are covered by `npm run test:pay`. These controls protect the current XLM path; they do not create cross-chain or USDC execution. |
| Current `/api/pay` execution | FAIL-CLOSED | The legacy route returns sanitized HTTP 410 and cannot create sponsor-funded XLM or simulated settlement. The old implementation remains unreachable for historical context only. |
| Previous 79-character sponsor failure | REAL AND VERIFIED from the reported failure path | The invalid value reached `Keypair.fromSecret`; validation now rejects it before transaction construction. The prior failure occurred before submission, and no transaction was associated with that failed attempt. |
| Stellar Muxed invoice UI | SIMULATED | `formatMuxedAddress()` creates unchecked synthetic text; the SDK reports the generated `M...` value is invalid. Invoice creation is local state and does not call `create_muxed_invoice`. |
| Soroban invoice deposit | IMPLEMENTED BUT UNVERIFIED / not used by normal UI | `/api/relayer/inbound` can call `deposit_invoice` only through `invokePrivateShieldSponsored`; source validation checks transaction success but not the asset, amount, destination or invoice. Blank hashes become `sim_...`. |
| Auditor view key | SIMULATED | `verifyAuditorViewKey()` compares a browser SHA-256 hash. It does not generate or verify an official confidential-token auditor key or selective-disclosure proof. |
| Passkey smart account | IMPLEMENTED; LIVE DEPLOYMENT OBSERVED / REGISTRATION UNVERIFIED | `smart-account-kit@0.11.1`, the published Testnet account/verifier configuration, SDK17 relayer boundary, IndexedDB persistence, safe pending-credential retry, confidential-SDK XDR adapter and fee-only relayer are wired. The deployed token now permits new C-account participation without administrator admission; confidential registration and live C-account authorization remain pending; Freighter remains supported for Alice/Bob. |
| Ephemeral burner smart account | UNSUPPORTED in the live product path | The current burner is a deterministic Ed25519 classic account derived from the sponsor seed. It is not a Soroban smart account, and the current pay route never calls `burner_pay`. |
| External source authorization/transfers | REAL AND VERIFIED for one fragmented execution | EVM connectors requested the connected funding wallet's authorization for the exact Base and Arbitrum USDC burns. The final receipts and amounts are recorded above; repeatability remains open. |
| CCTP | REAL AND VERIFIED for one fragmented execution; repeatability pending | `frontend/src/lib/cctp.mjs` contains pure ABI/route/fee/attestation helpers; `frontend/src/lib/cctp-runtime.ts` performs wallet-authorized EVM burns, fee-relayed public Stellar forwarding, SPP deposit/withdrawal and outbound burn, then calls the narrow permissionless destination-mint relayer. |
| SPP browser integration | REAL AND VERIFIED for one fragmented execution; repeatability pending | `frontend/src/lib/spp.ts` uses the upstream `stellar-private-payments@0.5.0` browser facade, custom deployed USDC manifest, encrypted storage, upstream workers/circuits, `Client.account`, `PrivatePool.deposit/withdraw` and full-context note-scoped disclosure. The deposits, withdrawal and resulting destination settlement are independently reconciled. |
| App-managed funding/payout identities | REAL AND VERIFIED for one fragmented execution; repeatability pending | `frontend/src/lib/payoutIdentity.ts` generated distinct browser-only Stellar G identities, encrypted them through the existing Vault storage, and bound the fresh payout identity to the withdrawal and outbound burn. |
| External-wallet onboarding | IMPLEMENTED BUT UNVERIFIED | OKX/MetaMask discovery and funding planning are real. The connected EVM wallet is a funding source; the existing supported Stellar signer/session still authorizes confidential operations. The UI routes the user to explicit setup instead of pretending that an EVM connection unlocks the vault. |
| Real Stellar USDC wallet operations | PARTIAL — browser sequence verified | The Vault surface has browser evidence for identity recovery, confidential transfer, merge, withdrawal, event recovery and public/backing reconciliation with real Freighter accounts. Test 3 is independently reconciled read-only; browser persistence/reload, repeatability and remaining negative checks remain open. |
| LocalStorage balance deductions | SIMULATED | `walletPersistence.ts` applies session deductions to displayed portfolio values. This is acceptable only for an isolated simulator; it is not chain reconciliation. |
| Demo Simulator isolation | IMPLEMENTED BUT UNVERIFIED IN BROWSER | Live confidential operations require Live Testnet mode and a real Freighter G address. The sample wallet is explicitly simulator-only; legacy settlement APIs fail closed. Browser network-panel confirmation remains part of the manual gate. |
| Live XLM smoke evidence | REAL AND VERIFIED as XLM only | See the transaction table below. These transactions are not evidence of USDC, CCTP, confidential-token or Base Sepolia movement. |
| Adaptive Dust-Sweep controls | REAL AND VERIFIED for one execution; repeatability pending | Funding priority, persisted utilization ceilings and optional automatic five-percentage-point increases are available in the planner. The final payment used smallest-first, a strict `5%` ceiling and adaptive increase disabled; broader repeatability remains open. |

### Actual source map

| File | What it actually does |
| --- | --- |
| `contracts/src/lib.rs` | Custom Soroban contract entry points. |
| `contracts/src/confidential_vault.rs` | Stores `shielded_amount` as readable contract state, transfers the configured token, and hashes a view-key string. |
| `contracts/src/burner_spend.rs` | Debits the custom numeric balance and transfers the underlying token to a burner and merchant; requires both addresses to authorize. |
| `frontend/src/lib/stellar.ts` | Generates synthetic invoice/burner strings, local SHA-256 “proofs”, and calls the relayer/pay APIs. |
| `frontend/src/app/api/pay/route.ts` | Legacy sponsor-funded XLM checkout retained for history but exported as a sanitized HTTP 410 fail-closed route in Milestone 1B. |
| `frontend/src/lib/confidentialWallet.ts` | Browser-only official SDK runtime: encrypted identity/openings, Freighter or adapted smart-account authorization, browser proof generation/verification, StateEngine recovery and exact Horizon/SAC balance checks. |
| `frontend/src/lib/payoutIdentity.ts` | App-managed browser-only Stellar G keypair: encrypted recovery, account/trustline transaction builders, local Soroban signer and verified Horizon balance reads. |
| `frontend/src/lib/spp.ts` | Upstream SPP v0.5.0 browser adapter: encrypted note storage, deployed custom manifest, worker/circuit URLs, G signer binding, pool deposit/withdrawal and full-context note-scoped disclosure. |
| `frontend/src/lib/smartAccountAdapter.ts` | Minimum official Smart Account Kit adapter: Testnet passkey account setup/restore, SDK14→SDK17 ScVal boundary conversion and fee-only relayer execution. |
| `frontend/src/components/ConfidentialWalletPanel.tsx` | Live Vault controls for registration, deposit/merge, confidential transfer, withdrawal, recovery status and explorer links. |
| `frontend/public/confidential-bb/` | Pinned browser Barretenberg assets required for local UltraHonk proving; no keys or openings are stored there. |
| `frontend/public/spp-v5/` | Upstream SPP v0.5.0 workers, committed Testnet circuit artifacts and the deployed USDC manifest; no custom circuit or verifier is present. |
| `frontend/src/app/api/relayer/inbound/route.ts` | Accepts a claimed source transaction, weakly checks success, creates a new local commitment, and invokes the custom contract or its simulation fallback. |
| `frontend/src/app/api/relayer/outbound/route.ts` | Invokes the custom contract or simulation fallback; for non-Stellar destinations it hashes metadata into a fabricated external-chain hash. |
| `frontend/src/app/api/portfolio/route.ts` | Performs keyless read-only discovery. Discovery is not authorization and does not make an asset executable. |
| `frontend/src/lib/walletPersistence.ts` | Persists EVM funding plus passkey or Freighter session identity; keeps sample balances simulator-only and never treats EVM discovery as Stellar authorization. |
| `frontend/src/components/ReceivePrivatelyTab.tsx` | Creates local invoice objects; permits blank source hashes and labels the resulting flow as relayed/shielded. |
| `frontend/src/components/SpendPrivatelyTab.tsx` | Pay Privately interface for real Base/Arbitrum source planning, official CCTP fee quotes and configuration-gated SPP execution; legacy payments retain their existing recovery path and no local live deductions are used. |
| `frontend/src/app/page.tsx` | Provides Receive Privately, Pay Privately, Prove When Needed and Vault navigation; simulator deductions remain isolated from live wallet state. |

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

The route is feasible and the browser route foundation is now present, but it remains **IMPLEMENTED BUT UNVERIFIED**. A genuine source flow requires user authorization, the exact native USDC contract, source-chain gas, `depositForBurn`, finality and an Iris attestation. On Stellar, Circle requires `CctpForwarder` for account, muxed-account or contract recipients because raw CCTP message addresses do not carry the Stellar type marker. CCTP forwarding and confidential-token deposit are separate state transitions; the public forward is fee-relayed, while the confidential deposit remains wallet-authorized. A CCTP arrival alone does not update a confidential-token commitment.

New Base/Arbitrum inbound payments prefer Fast Transfer (`minFinalityThreshold = 1000`) when Circle returns a valid Fast quote and fall back to Standard (`2000`) otherwise. Stellar → Base/Arbitrum remains Standard. Circle's current Testnet fee API returned `0 bps` for Standard and `1.3 bps` for Fast on Base/Arbitrum → Stellar; Stellar → Base/Arbitrum returned `0 bps` for both thresholds. The browser persists a confirmed burn hash before Iris polling, displays actual status/elapsed time/last successful check and confirmed hashes, and can resume the existing burn without repeating approval or burn. Circle's published attestation averages are approximately 15–19 minutes for Standard Base/Arbitrum sources, 8 seconds for Fast Base/Arbitrum sources and 5 seconds for Standard Stellar sources. No CCTP transaction is claimed by this correction.

### Real Stellar USDC settlement

The smallest genuine route is:

1. Establish a real Stellar account or passkey smart account with the required USDC authorization and XLM for fees/reserves (or a documented fee sponsor).
2. Register the account with the official confidential token and keep the client-side spending/viewing keys and balance openings safely recoverable.
3. Deposit the exact Testnet USDC SAC amount into the confidential token and confirm the on-chain event/state.
4. Generate and submit a real proof for the confidential transfer/spender/withdrawal path, then pay the merchant in USDC.
5. Verify the final token balance, destination asset, amount, ledger and receipt before updating UI state.

For external funding, run CCTP first, verify the Stellar arrival, then perform the confidential deposit. The current `/api/pay` route does none of these steps and instead moves sponsor XLM.

### Passkey smart accounts and burners

The official [Stellar Smart Account Kit](https://github.com/stellar/smart-account-kit) provides WebAuthn passkey authentication, OpenZeppelin Stellar smart accounts, policy controls and optional fee sponsorship. Tacenda uses its core kit for Testnet account deployment, connection and smart-account-mediated contract calls. The fee-only relayer now uses the kit's SDK17 XDR class end to end; the confidential SDK14→SDK17 `ScVal` conversion remains explicit at the contract-call boundary. `npm run test:smart-account` covers both boundaries, and a read-only Testnet deployment simulation passes. Michael's browser deployment is observed; the exact C address and creation hash are recovered from the official IndexedDB record, while live C-account authorization remains unverified.

The kit persists a new credential before attempting deployment. If a relayer failure occurs, Tacenda resumes the stored pending/failed credential and refuses to create another credential when the derived address is occupied or the browser has ambiguous incomplete records. The Vault panel exposes a direct passkey setup action and keeps the connected EVM wallet as a funding source only. Setup does not require a merchant address and does not claim unlinkability.

The deployed Confidential Token's compliance configuration was rotated on Stellar Testnet to `{"policy":null,"sac_passthrough":true}` in transaction `502308237385e8a7f8ff8d7ca43b85d974a3d2510a548f9c7b24dfa05d2e1589` (ledger `6459059`). New-user onboarding no longer calls an administrator admission route; a C address still requires its own passkey authorization and confidential registration proof. Passkey control also does not provide unlinkability: the EVM funding address, CCTP burn, C recipient, timing and amount remain correlatable. The smallest supported correction is operational separation with a separately funded external EVM source address; it is not a cryptographic guarantee and was not performed here.

A random or deterministic Ed25519 burner keypair is not a passkey-controlled smart account. No burner, custom spending policy or payment-intent controller is required by the supported Pay flow. Atomicity across independent EVM/Solana/Stellar chains cannot be assumed.

### Dust-Sweep checkout

`SpendPrivatelyTab.tsx` now restricts executable planning to discovered Base Sepolia and Arbitrum Sepolia USDC contracts plus the verified Stellar confidential vault. It quotes Circle fees, uses smallest-fragment-first or largest-first preferences, calculates gross source debits and net settlement amounts separately, and asks the connected wallet to authorize each exact source burn. It then waits for receipts and Iris attestation before the Stellar confidential deposit and destination settlement steps; the final open `receiveMessage` is submitted by the application gas relayer and does not prompt a customer or merchant wallet. This route is **REAL AND VERIFIED for one fragmented execution**; three-run repeatability and atomicity across independent chains are not claimed.

- allocation and fee gross-up: REAL AND VERIFIED for the recorded execution;
- source transfer and approval: REAL AND VERIFIED for the recorded execution, wallet-authorized only;
- source/Stellar/destination reconciliation: REAL AND VERIFIED for the recorded execution;
- partial failure recovery across chains: INCOMPLETE — the UI stops at the failing stage and requires manual recovery;
- duplicate prevention and live accounting: FAIL-CLOSED SOURCE COVERAGE; no local live-mode deduction is used.

## Local setup

Portfolio discovery and the UI can be inspected locally. Live Milestone 1B wallet operations require either Freighter with a real Stellar G address or the manual passkey flow with a deployed C address. No sponsor secret is required by the browser confidential wallet, and no signing seed or confidential root is sent to the backend; the passkey relayer receives only XDR and uses its sponsor for fees.

```bash
git clone https://github.com/dalamaa/Tacenda.git
cd Tacenda/frontend
cp .env.example .env.local
npm install
npm run dev
```

The development server is pinned to `http://localhost:3001` and should be started through `scripts/dev-single.sh` via the existing `npm run dev` script. Stop it before running `npm run build`; never let `next build` and `next dev` share a live `.next` directory. If generated artifacts collide, clear only `frontend/.next`, restart the single server, and preserve all browser storage and payment records.

Use the explicit Demo Simulator only for UX inspection. It has fictional balances and cannot execute the live confidential wallet; the legacy checkout and relayer endpoints fail closed rather than acting as a dry run.

## Milestones 0–1 verification

Milestone 0 is **COMPLETE**: the exact Cargo failure was a Homebrew `libgit2` → `libllhttp.9.4.dylib` linkage mismatch. Reinstalling only `libgit2` restored Cargo; `cargo test --offline` passes 4/4 custom contract tests.

Milestone 1 is **COMPLETE FOR THE OFFICIAL TESTNET FOUNDATION**. OpenZeppelin `stellar-contracts` v0.8.0 was inspected at commit `ddc327eb92d63709436da3a8455f641c2d5476c5`, and the pinned SDK at commit `aad17069714713bcb36fa376d0f2a87743e8e2a7` generated and locally verified the required proofs. The official foundation is deployed and all six verifier keys are registered. Alice’s 20 USDC faucet payment is confirmed in ledger `6451047`; the isolated foundation flow deposited `0.5000000` USDC, transferred `0.2000000` confidential USDC to recipient2, withdrew `0.1000000` USDC, recovered both states from events and conserved the backing asset. The separate 1B frontend now has partial browser evidence, but its full exit gate remains open.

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

Alice’s faucet funding is confirmed: `20.0000000 USDC` from issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`, transaction `28d30898af246f443fa2355c3391c9f573c1ea6345879d722b79de56bf639a43`, ledger `6451047`. The original script’s seven-decimal unit values moved `0.5000000` USDC into the confidential balance, transferred `0.2000000` confidential USDC and withdrew `0.1000000` USDC publicly.

### Live Milestone 1 holder-flow evidence

| Operation | Transaction | Ledger | Verified result |
| --- | --- | ---: | --- |
| Register Alice | `12a6d7d04afb80e0b880b131b9058b7eeae98f38bd0b7656251e03c1df75b7d8` | 6451181 | Register proof locally verified and accepted on-chain |
| Register recipient2 | `dc401b27f062b538bddb99cd1cae45914791c969b03fb7032805071951a6b214` | 6451183 | Register proof locally verified and accepted on-chain |
| Deposit Alice → confidential balance | `4b7b235fd68928b6f4cecd0b156429067e9314af54a2baee5df030f1b07163a0` | 6451185 | `0.5000000` USDC moved from Alice’s public balance |
| Merge Alice | `90ca5413c825a6f0b09215abcaacced2ac8125b505f5fef9952ef050d0bd9201` | 6451186 | Alice spendable confidential opening = `0.5000000` USDC before the later transfer |
| Confidential transfer Alice → recipient2 | `d2e62620bb050b2fd967a2fcc669e806fd2612a128e4ac3f0ced7f335f8783ab` | 6451188 | `0.2000000` USDC transferred; Alice = `0.3000000`, recipient2 receiving = `0.2000000` |
| Merge recipient2 | `6ce71004b3ed9eb77975dfca2205ccbda46399ae96d9676aade1662b27afab88` | 6451189 | Recipient2 spendable confidential opening = `0.2000000` USDC |
| Withdraw recipient2 → public | `0d75df7ed9978b05dddef1c6c3f4c1246b62907439ada452dc9fcd6ed3f6c501` | 6451191 | `0.1000000` USDC withdrawn; recipient2 confidential balance = `0.1000000` USDC |

Public/backing accounting was conserved in 7-decimal USDC units: Alice public `20.0000000 → 19.5000000`, recipient2 public `0 → 0.1000000`, and the confidential token’s underlying SAC balance `0 → 0.4000000`. The sum remained `20.0000000 USDC`. Event recovery returned Alice spendable `0.3000000` and recipient2 spendable `0.1000000`; both SDK consistency checks passed against on-chain commitments. A proof with one corrupted byte was rejected before submission with contract error `3506` (`Zero-knowledge proof verification failed`); it has no transaction hash.

The verified Testnet USDC identity is classic `USDC` issued by `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`; its SAC is `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`. The user-funded USDC and confidential-token operations are visible on-chain and recorded above. The official foundation flow is complete; the 1B browser integration has partial live evidence and remains open for its remaining gates.

### Milestone 1B browser progress checkpoint

Alice and Bob independently recovered their original confidential identities in the browser. An incorrect
passphrase was rejected and the correct passphrase unlocked the existing identity. The following browser-observed
sequence was confirmed read-only through Horizon as successful Soroban `invoke_host_function` transactions:

| Operation | Transaction | Ledger | Fee |
| --- | --- | ---: | ---: |
| Alice → Bob confidential transfer, `0.1000000` USDC | `7781b7c439c22ede92c9716bc94455b6b8a7da15945f8bb789fa74c29c0e1982` | 6453232 | `0.0105661 XLM` |
| Bob merge | `0002fba23f11ef0369113e288b8163333762135982c82a6a73bf9881a7c87c1d` | 6453288 | `0.0006237 XLM` |
| Bob → Alice confidential transfer, `0.0500000` USDC | `13321702a814ff8effb703aec695d9b4e95f06e5c01031a1618f8ceeb93378da` | 6453315 | `0.0105677 XLM` |
| Alice merge | `b75cee6cb78eee1c2799914907a64ebddace014c872bde262030ddb81b4ff6b8` | 6453327 | `0.0006237 XLM` |
| Alice withdrawal, `0.0200000` USDC | `c4398e2c8e27e9d273af24c9350f340aca310eee2928a340658ec8af1cccb6b5` | 6453342 | `0.0103382 XLM` |

Read-only StateEngine, Horizon and SAC reconciliation at ledger `6453500` returned Alice public `19.5200000`,
confidential `0.2300000`, receiving `0`; Bob public `0.1000000`, confidential `0.1500000`, receiving `0`;
and shared backing `0.3800000` USDC. This is one chained browser execution, not the three independent
executions required for full Milestone 1B completion. Browser deposit, persistence/reload, remaining negative
checks and simulator network-panel evidence remain open.

Pending UX improvements are recorded but intentionally not implemented in this checkpoint: move merge above
deposit and withdrawal; distinguish spendable, pending incoming and total confidential holdings; separate transfer
and deposit/withdrawal amount inputs; connect Spend Money Privately to the verified confidential payment engine;
and move protocol details into expandable advanced information.

The official privacy boundary remains: addresses, operation types, timing and deposits/withdrawals are public; confidential-token balances and private transfer amounts are commitment-backed and verified by client-generated proofs. Auditor access is account-scoped, while selective disclosure is a separate event-bound off-chain proof mechanism. This is confidentiality, not total anonymity or guaranteed unlinkability.

## Verification commands

```bash
cd frontend
npx tsc --noEmit
npm run test:pay
npm run test:confidential
npm run test:cctp
npm run build

cd ../contracts
cargo test --offline
```

The current focused checkpoint passes TypeScript compilation, the CCTP route regression suite (8/8), the smart-account adapter checks (3/3), the external-wallet checks (4/4) and `git diff --check`. No deployment, production build or financial transaction was run for this correction. The browser sequence is partially evidenced; cross-chain wallet authorization, persistence/reload, repeatability, remaining negative checks and browser network-panel evidence remain open.

## Milestone 1B frontend integration checkpoint

Milestone 1B is **PARTIAL**. The Vault tab uses the pinned OpenZeppelin v0.8.0 SDK with browser-side UltraHonk proving, Freighter transaction signing, encrypted passphrase-protected identity/opening storage, event-based StateEngine recovery, exact issuer-checked public USDC reads, confidential balance reads and SAC backing checks. The browser UI reports proof verification, confirmed transaction hashes, ledgers and Stellar Expert links.

The implementation supports the original Alice/recipient2 confidential roots without replacing them: those private roots remain outside the repository, and the browser selects the registered on-chain key derivation before replaying events. The previous browser checkpoint ended at Alice public `19.5200000` / confidential `0.2300000` and Bob public `0.1000000` / confidential `0.1500000`, with `0.3800000` USDC backing. The subsequent Test 3 read-only reconciliation returned Alice public `19.4200000` / confidential `0.2800000`, Bob public `0.1200000` / confidential `0.1800000`, and `0.4600000` backing; it conserved `20.0000000` USDC. At least three independent successful browser executions, reload persistence, remaining failure cases, cross-chain stage reconciliation and simulator network isolation remain required before the broader product can be marked complete. See [`TESTING.md`](TESTING.md) for the evidence matrix and continuation steps.

## Recommended milestones

1. **Verify the CCTP route manually:** authorize one Base and one Arbitrum Testnet execution, record every source/attestation/Stellar/destination hash and recover partial stages explicitly.
2. **Finish Receive Privately:** implement a genuine validated Stellar muxed contract address/invoice route where the protocol and payer operation support it.
3. **Finish Prove When Needed:** wire transaction-specific official selective disclosure and distinguish it from account-scoped auditor access.
4. **Complete passkey-controlled spend:** obtain manual WebAuthn/deployment and confidential registration authorization, then verify the supported merchant settlement, fee sponsorship, retries and recovery path.
5. **Evidence pass:** repeat each complete live Testnet flow at least three times with varied amounts, sources and merchants. Do not make an anonymity or full-route claim until the privacy graph and stage-by-stage reconciliation are documented.

## Scope

No mixers, custom shared pools, fiat/bank integrations, extra bridges, DEX routing, bots, lending, unrelated chain expansion or major UI redesign are part of v1. See [`rules.md`](rules.md), [`AGENTS.md`](AGENTS.md) and [`STATUS.md`](STATUS.md).
