# Tacenda — Cross-chain payments with Stellar private settlement

> Spend supported USDC across chains. Choose public settlement or a Stellar-centered private route.

**Public Testnet hackathon application.** [Open the live application](https://tacenda-theta.vercel.app/). The [2–3 minute demo script](docs/SUBMISSION_DEMO.md), [transaction ledger](docs/SUBMISSION_TRANSACTION_LEDGER.md) and [screenshot manifest](docs/screenshots/README.md) identify the verified journeys and their evidence boundaries.

Tacenda is an everyday crypto payment application for consumers, freelancers, remote workers and independent businesses. It addresses two familiar problems:

1. **Fragmented money.** A customer may have 40 USDC on Base and 80 USDC on Arbitrum, but still need to manually bridge funds, calculate fees and manage balances before paying 100 USDC.
2. **Unnecessary financial exposure.** Stablecoin payments can expose wallet balances, payment history and unrelated activity to every counterparty. A directly funded burner wallet may create a new address, but its funding transaction can still publicly connect the original wallet to the payment.

These examples illustrate the problem; they are not claims of measured market demand.

### Current release checkpoint — 2026-12-31

The published evidence checkpoint is `f335f9d`, tagged
`checkpoint-post-cancellation-private-payment-accepted-2026-12-31`. The current
Pay correction release is `f3c5942` on `main` and presents execution-derived
`Operation x of y — label`
progress, keeps recovery metadata contextual to an unfinished/orphaned payment,
and requires an explicit Vault funding-source selection after unlock. Existing
reviewed plans retain their source snapshots and strict utilization caps. The
independent on-chain reconciliation of the successful `0.500000 USDC` journey
is documented in
[`docs/SUCCESSFUL_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md`](docs/SUCCESSFUL_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md).
The read-only reconciliation and correction verification are also documented in
[`docs/POST_CANCELLATION_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md`](docs/POST_CANCELLATION_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md)
and [`docs/PAY_WORKSPACE_CORRECTIONS_2026-12-31.md`](docs/PAY_WORKSPACE_CORRECTIONS_2026-12-31.md).
No new Testnet transaction was required for this release.

## The product

Tacenda presents three current customer actions:

- **Pay:** choose a public Standard payment or a Stellar-centered Private payment. Tacenda discovers supported balances from one connected EVM wallet, plans exact source fragments and displays fees, debits, destination and authorization stages.
- **Receive:** create a receiver-only private USDC request with a fresh independent Stellar receiving signer, share an unsigned public `/receive-checkout` link with a payer, verify the payer’s source burn and complete the delegated SPP deposit. The current evidence covers two independent deposit graphs; end-to-end checkout acceptance remains an open final gate. `/receive-test` remains a controlled evidence harness.
- **Vault:** inspect, withdraw and spend existing private holdings from browser-local SPP state. Withdrawals reuse the existing private-only settlement engine and do not require an external funding wallet. A separate Brave reconstruction verified the protected identity, `0.0097040 USDC` balance and `10` synchronized notes from the encrypted backup; the original Chrome profile remains preserved, with aggregate, expanded-note, preflight and withdrawal screenshots linked in the [screenshot manifest](docs/screenshots/README.md).

The supported Testnet configuration covers Ethereum Sepolia, Base Sepolia and Arbitrum Sepolia native USDC through Circle CCTP into Stellar Testnet. Live historical evidence covers Ethereum, Base and Arbitrum; Ethereum Sepolia has one live customer execution through the reconciled Fragmented Private #1 run, which is route coverage rather than a three-payment quota. A separate native Gas Station route is executable on Arbitrum Sepolia and BNB Chain Testnet; BNB stablecoin Pay/Receive is not enabled. The separate Standard route is intentionally public and does not use SPP or the Vault.

## Why Stellar?

Stellar is the indispensable settlement and private-state core of Tacenda’s distinctive Private route.

```mermaid
flowchart LR
  W[One connected wallet\nEthereum / Base / Arbitrum USDC] --> C[Circle CCTP\ntransport into Stellar]
  C --> S[Stellar Testnet\nSPP pool and private notes]
  S --> P[Fresh payout G\npublic withdrawal signer]
  P --> E[Stellar CCTP\nattestation and destination mint]
  E --> M[Requested merchant\nEthereum / Base / Arbitrum]
```

Tacenda uses the upstream [Stellar Private Payments](https://github.com/NethermindEth/stellar-private-payments) protocol and its deployed USDC pool `CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX`. SPP provides the private pool, encrypted note lifecycle, deposit and withdrawal operations, and the delegated receiving boundary. The primary note owner can remain different from the receiving signer or fresh payout signer.

Soroban executes the Stellar contract operations. Stellar Asset Contracts provide the USDC asset boundary, and client-generated proofs protect the separate confidential-token foundation. Tacenda also uses the pinned [OpenZeppelin Confidential Tokens foundation](docs/SUBMISSION_STELLAR_ATTRIBUTION.md), including browser proof generation, encrypted openings, event recovery and backing-asset checks. That foundation is a separately verified Testnet experiment; the historical SPP payment route must not be described as an OpenZeppelin Confidential Tokens transaction.

Circle CCTP is transport into and out of Stellar, not the privacy primitive. Public Stellar forwarding and configured destination `receiveMessage` calls can be fee-relayed. Customer-owned approvals, source burns, SPP proofs, withdrawals and payout authorization remain subject to the relevant wallet boundary.

**Stellar removal test:** the Standard CCTP route could still exist without Stellar, but removing Stellar removes the SPP private pool, private notes, delegated receiving, confidential settlement state and the observed separation between note ownership and the public payout signer. That would change Tacenda from a Stellar-centered private payment application into an ordinary public bridge/consolidation workflow.

Tacenda did not invent SPP, CCTP, Confidential Tokens, Soroban or their cryptography. Its original work is the payment orchestration, accounting, role separation, recovery and evidence layer around those upstream technologies. See the [Stellar attribution matrix](docs/SUBMISSION_STELLAR_ATTRIBUTION.md).

## Engineering innovation

The implementation contributes a practical payment workflow around the protocols:

- exact fragmented funding with smallest-fragment-first or configured funding priority;
- strict utilization ceilings and separately tested adaptive planning;
- integer-based six-decimal EVM and seven-decimal Stellar fee accounting;
- wallet, provider, account, chain, asset, balance, quote and amount binding at review and execution;
- just-in-time private funding for supported routes;
- independent receiving and fresh payout identities;
- persisted progress, recoverable stages and duplicate destination-mint prevention;
- immutable receipts that separate source debit, bridge fee, pool fee, private withdrawal and final recipient credit.

The first private architecture retained the funding identity in the withdrawal authorization. That exposed a direct public relationship even though a pool was involved. The corrected architecture separates the private note owner from a fresh withdrawal signer and payout identity. This removes that deterministic signer edge in the verified historical executions. It does not hide public amounts, timing, pool activity, destination records or historical wallet-graph correlation. It is not anonymity or guaranteed unlinkability.

## Verified results

The following Testnet records prove the listed executions. The new Fragmented Private #1 graph was completed in the local customer browser and independently reconciled on-chain; the public Vercel browser still cannot access that local wallet/Vault state. Full source/destination details, fees, contracts, commits and explorer links are in the [transaction ledger](docs/SUBMISSION_TRANSACTION_LEDGER.md).

| Journey | Result | Evidence status |
| --- | --- | --- |
| Private single-source payment | Arbitrum → Stellar SPP → Base; exact `0.130000 USDC` merchant credit | [Final mint](https://sepolia.basescan.org/tx/0x49f44a507d4195b0a1ea01f945b33adbeb5678a9d0dc9262fbc965da48a95370); one historical execution |
| Fragmented Private payment | One connected wallet, Base + Arbitrum → Stellar SPP → Base; exact `0.500000 USDC` credit | [Final mint](https://sepolia.basescan.org/tx/0x84a4c219236ea27f9ae83753f2d87f8ab4ed9373d03ed9d46b153e5a7b19ba25); recipient was reused, not fresh |
| Standard payment | Arbitrum CCTP consolidation + Base contribution → one exact public merchant transfer | [Merchant transfer](https://sepolia.basescan.org/tx/0x33669c70b60499c1666cb23fb0c6b5aaa54890bff9d26002723922b5b55b8a86); exact `1.000000 USDC` |
| Private-only spend | Existing browser-local SPP holdings → fresh payout G → Base; exact `0.490000 USDC` credit | [SPP withdrawal](https://stellar.expert/explorer/testnet/tx/3ab2c316b460dcce15cb326808677f8d8e61b4791b99f13abe338ad16e17d11f) → [Base mint](https://sepolia.basescan.org/tx/0xfaba5d75a3779472451c2b443be221cb90988151f366e6e62f54f92fc8ed27dd) |
| Corrected Fragmented Private #1 | Base + Ethereum Sepolia → Stellar SPP → Base; exact `1.200000 USDC` credit and exact reviewed source debits | [Reconciliation](docs/FRAGMENTED_PRIVATE_1_RECONCILIATION_2026-12-31.md); [Base mint](https://sepolia.basescan.org/tx/0x1d16ba7a3462b351dd42a7d2d948ba14b6bef9f2b0d02847def4511d67567a98); Ethereum coverage included |
| Independent receiving | Client A Base deposit and Client B Arbitrum deposit into separate receiving G identities | [Client A deposit](https://stellar.expert/explorer/testnet/tx/2b053993577f14e83437645c5daf016ebdb08e93a4dca5846359266dd7f893f7), [Client B deposit](https://stellar.expert/explorer/testnet/tx/b348656361008721c36b4a08edf36687913820d7216d6ce5468bfcf3274d7239) |
| Confidential Tokens foundation | Isolated Soroban confidential-token deposit, transfer, withdrawal, proof verification and backing conservation | [Foundation ledger and transactions](TESTING.md); separate from SPP route |

Important corrections remain part of the evidence. The historical `.500000` execution exceeded its exact Base five-percent ceiling by two raw units. Later integer-accounting tests do not rewrite that transaction. The historical final merchant was the same address used by the Standard payment. The Client A/B deposits and `.490000` private-only spend are successful separately, but exact receiving-note lineage into that spend is not proven.

The acceptance counters are capability-based: P1, P2, private-only and the new Fragmented Private #1 are four completed Pay Privately journeys; one qualifies for corrected fragmented-cap acceptance. Receive Privately has zero complete checkout-to-Vault journeys, two corrected fragmented runs remain, and Ethereum Sepolia live coverage is now verified by Fragmented Private #1. The full counters and remaining sequence are in the [capability matrix](docs/SUBMISSION_CAPABILITY_MATRIX.md) and [handoff](HANDOFF.md).

Gas Station evidence is separated by proof type. `c68dc09` is a complete Arbitrum customer refill followed by Standard payment, `0c156a6` is a complete BNB customer refill followed by a native transfer, and `d5129b5` is one limited USDC-funded refill followed by Standard payment. `3ccffed` and `375d799` are contract-level proofs, not customer workflows.

## Current evidence and setup

Start with the [submission evidence audit](docs/SUBMISSION_EVIDENCE_AUDIT.md), then use the [capability matrix](docs/SUBMISSION_CAPABILITY_MATRIX.md), [architecture and privacy boundary](docs/SUBMISSION_ARCHITECTURE.md), [demo script](docs/SUBMISSION_DEMO.md), [rubric scoring](docs/SUBMISSION_RUBRIC.md) and [gas audit](docs/SUBMISSION_GAS_AUDIT.md).

### Public inspection

Open [the deployed application](https://tacenda-theta.vercel.app/) or its controlled [receiving walkthrough](https://tacenda-theta.vercel.app/receive-test). This proves public availability and allows UI inspection. The Vercel origin cannot access the developer’s localhost OPFS, encrypted identities or private SPP balance.

### Fresh local evaluator

```bash
git clone https://github.com/dalamaa/Tacenda.git
cd Tacenda/frontend
cp .env.example .env.local
npm install
npm run dev
```

The app uses `http://localhost:3001`. A fresh evaluator can inspect the UI and run non-financial tests. A live Testnet payment requires the documented public configuration, Testnet USDC, native gas/reserves, a supported wallet and explicit authorization. Environment variable names are listed in [`frontend/.env.example`](frontend/.env.example); values and private keys must never be copied into the repository or recording.

The preserved developer Vault is not a public demo account. A new evaluator cannot access its private notes. Existing private identity recovery is a separate browser-origin operation and must preserve the original encrypted storage, OPFS and wallet state.

### Evidence-only verification

Inspect the linked explorers and Circle Iris records in the transaction ledger. Do not submit a new transaction merely to reproduce a screenshot or demo receipt. The Demo Simulator is isolated UX-only state and is not blockchain evidence.

## Limitations and future work

Current limitations:

- Testnet only; executable external routes are Ethereum Sepolia, Base Sepolia and Arbitrum Sepolia USDC. Ethereum Sepolia now has one live customer execution through the reconciled Fragmented Private #1 run; this is route coverage, not a three-payment Ethereum quota.
- The separate BNB native Gas Station route is executable and historically customer-verified; BNB stablecoin Pay/Receive remains unsupported.
- The SPP browser SDK and confidential-token SDK are experimental and require clean-console browser verification.
- The old invoice preview has been removed from the primary Receive surface; the new shareable request is unsigned and requires trusted-channel verification. `/receive-test` is a controlled Testnet harness and live customer receiving remains pending browser acceptance.
- Current Vercel browser, wallet-extension, OPFS and private Vault synchronization remain unverified.
- Browser-local encrypted identity recovery is verified in an isolated desktop Brave profile, but physical-device, mobile-browser and seed-phrase-only recovery remain untested; see the [mobile compatibility audit](docs/MOBILE_COMPATIBILITY_AUDIT_2026-12-31.md).
- The historical P2 strict allocation cap failed by two raw units; the new Fragmented Private #1 run matched both reviewed source debits exactly. Adaptive live execution was not used.
- Public wallet relationships, addresses, amounts, timing, CCTP records, pool activity and merchant history remain correlation risks.
- EVM gas awareness is implemented locally for the supported Ethereum Sepolia, Base Sepolia and Arbitrum Sepolia customer-paid approval, burn and Standard merchant-transfer legs, including Base L1 data fees and fail-closed planner integration. Portfolio discovery also reports classic Stellar XLM above the account reserve, but Soroban resource fees, USDC trustline/future-trustline requirements, SPP fees, generic sponsorship and browser payment verification remain partial or pending.
- Selective disclosure and genuine invoice support are not implemented current capabilities.

Future improvements are not submission claims: complete Stellar XLM/resource-fee awareness, Stellar-sponsored receiving identities and fee-bumped private settlement, additional Gas Station repeatability, additional networks/assets, portable encrypted recovery, verified selective disclosure and genuine invoice support.

The isolated LayerZero gas-station PoC now contains a state-aware read-only
preflight under [`poc/layerzero-gas-station`](poc/layerzero-gas-station). It
binds fresh quotes to the exact recipient/amount/route/simulation, accounts for
resource and inclusion fees, detects restoration/TTL signals, checks XLM above
reserve and fails closed when the current RPC does not expose enough TTL/rent
data. That document describes a separate historical `nativeDrop` experiment,
not the current accepted value-forwarding Gas Station route. Its custom Stellar
and Arbitrum OApps reached Testnet, but the Executor credited the native-drop
recipient twice, so that experimental path remains an exact-once blocker. See the
[deployment evidence](poc/layerzero-gas-station/evidence/custom-oapp-deployment-2026-12-29.md).

The official rubric categories are Working product, Innovation, Market fit and Code quality. This README links the evidence needed to evaluate each category; internal scoring remains in the supporting rubric document and is not presented as a product claim.

## Frozen checkpoint

- Published evidence checkpoint: `f335f9d`, tag `checkpoint-post-cancellation-private-payment-accepted-2026-12-31`; Pay correction release: `f3c5942`
- Correction verification: 162/162 regression tests, TypeScript, production build and diff check passed; no wallet signature or broadcast
- Branch: `checkpoint/bnb-customer-acceptance-2026-12-30`
- Public deployment: [Tacenda on Vercel](https://tacenda-theta.vercel.app/) and [`/receive-test`](https://tacenda-theta.vercel.app/receive-test) returned HTTP 200 and served the correction bundle markers in a read-only check.
- Network and budget: Stellar Testnet and approved EVM Testnets; $0 budget

The detailed engineering history remains in [`STATUS.md`](STATUS.md), [`HANDOFF.md`](HANDOFF.md), [`TESTING.md`](TESTING.md) and the linked submission evidence documents. The orphaned Payment #2 has a read-only no-funding reconciliation and is safe to cancel financially, but local retirement was not executed because its authoritative active record is missing; see [`docs/PAYMENT_2_READ_ONLY_RECONCILIATION_2026-12-31.md`](docs/PAYMENT_2_READ_ONLY_RECONCILIATION_2026-12-31.md). No mainnet activity, new contract, new dependency, new network or new financial transaction is part of this checkpoint.
