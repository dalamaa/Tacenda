# Tacenda submission language and claims audit

Audit date: 2026-12-31
Scope: final reviewer-facing and customer-facing materials at the current local
checkpoint. This audit changes wording and evidence placement only; it adds no
feature, route, wallet integration, storage architecture or transaction.

## Review standard

Each material claim was reviewed from two perspectives:

1. A nontechnical judge deciding whether Tacenda solves a recognizable payment
   problem and whether the product is understandable and credible.
2. A rubric evaluator checking working functionality, Stellar integration,
   originality, code quality and independently inspectable evidence.

The review covered `README.md`, the submission capability matrix, transaction
ledger, evidence audit, demo script, rubric, Stellar attribution, architecture,
gas audit, screenshot manifest, `STATUS.md`, `HANDOFF.md`, `TESTING.md`, the
application metadata and the primary Pay, Receive, Vault, Activity and Gas
Station surfaces. The disabled legacy invoice route was reviewed as an
unavailable surface, not as a current product capability.

## Material wording findings and resolutions

| ID | Location | Original wording | Interpretation risk | Revised wording | Supporting evidence | Status |
| --- | --- | --- | --- | --- | --- | --- |
| CLA-01 | `README.md` opening tagline | “Your money. Wherever it is. Your privacy. Whoever you pay.” | Can be extracted as a universal multi-chain and privacy guarantee. | “Spend supported USDC across chains. Choose public settlement or a Stellar-centered private route.” | [`README.md`](../README.md) verified-results table; [`SUBMISSION_TRANSACTION_LEDGER.md`](SUBMISSION_TRANSACTION_LEDGER.md) | RESOLVED |
| CLA-02 | `README.md` opening status | “Testnet-only hackathon prototype” plus a missing-screenshot apology. | “Prototype” and “not yet available” weaken verified work while the Testnet boundary is already stated elsewhere. | “Public Testnet hackathon application.” The opening now links the demo script, transaction ledger and screenshot manifest. | Public deployment link; historical Testnet ledger; responsive screenshot manifest | RESOLVED |
| CLA-03 | `README.md`, Receive feature description | Receive was described as a complete request, checkout and delegated deposit flow without placing the incomplete integrated acceptance beside it. | A reviewer could count two deposit graphs as complete independent checkout journeys. | The description states that two independent deposit graphs are evidenced and end-to-end checkout acceptance remains an open final gate. | [`SUBMISSION_TRANSACTION_LEDGER.md`](SUBMISSION_TRANSACTION_LEDGER.md), Client A/B sections; [`SUBMISSION_EVIDENCE_AUDIT.md`](SUBMISSION_EVIDENCE_AUDIT.md), customer acceptance gate | RESOLVED |
| CLA-04 | `README.md`, route scope | “The current executable external route set is Ethereum Sepolia, Base Sepolia and Arbitrum Sepolia...” while Ethereum had no live customer execution at the earlier audit checkpoint. | A reviewer could treat Ethereum as live-verified without a specific execution. | “The supported Testnet configuration covers...” followed by the current boundary: Fragmented Private #1 contains one reconciled live Ethereum Sepolia customer execution, while current public-browser interaction remains unverified. | [`FRAGMENTED_PRIVATE_1_RECONCILIATION_2026-12-31.md`](FRAGMENTED_PRIVATE_1_RECONCILIATION_2026-12-31.md); transaction ledger | RESOLVED / UPDATED |
| CLA-05 | `frontend/src/app/layout.tsx` metadata | “Receive privately via Muxed Invoices & Confidential Vaults. Spend privately via Passkey Ephemeral Burner Smart Accounts.” | Advertises unavailable invoice behavior and a passkey/burner architecture not established as the current primary flow. | “Pay, receive and spend supported Testnet USDC with a public Standard route or a Stellar-centered Private route.” | Active Pay/Receive/Vault surfaces; [`SUBMISSION_STELLAR_ATTRIBUTION.md`](SUBMISSION_STELLAR_ATTRIBUTION.md) | RESOLVED |
| CLA-06 | `frontend/src/components/VaultHeader.tsx` desktop subtitle | “Two-Way Personal Financial Privacy on Stellar” | “Privacy” can be read as an anonymity or unlinkability guarantee. | “Pay, receive and spend with Stellar private settlement.” | [`SUBMISSION_ARCHITECTURE.md`](SUBMISSION_ARCHITECTURE.md), privacy exposure table | RESOLVED |
| CLA-07 | `frontend/src/components/ConnectedWalletAssets.tsx` Gas Station card | “Stellar Testnet → Arbitrum Sepolia or BNB Chain Testnet” | A reviewer could mistake the BNB native-gas route for BNB USDC Pay/Receive support, or mistake contract proof for customer acceptance. | Customer card copy names the current Arbitrum customer path; the capability matrix and Gas Station checkpoint separately document the executable BNB native route, its `0c156a6` customer acceptance and the explicit BNB stablecoin limitation. | [`GAS_STATION_CUSTOMER_ACCEPTANCE.md`](GAS_STATION_CUSTOMER_ACCEPTANCE.md), [`SUBMISSION_CAPABILITY_MATRIX.md`](SUBMISSION_CAPABILITY_MATRIX.md), `frontend/src/lib/gasStationRoutes.ts` | RESOLVED |
| CLA-08 | `frontend/src/components/GaslessUsdcFlow.tsx` and `ActivityPanel.tsx` | “Gasless refill” / “Gasless funding” | Can be interpreted as a gasless payment or trustless gas abstraction rather than a custodial fixed USDC-funded native-gas refill. | “USDC-funded gas refill” and “USDC-funded gas-refill review/tracking.” | [`GASLESS_USDC_IMPLEMENTATION_2026-12-30.md`](GASLESS_USDC_IMPLEMENTATION_2026-12-30.md) exact collection, delivery and custody limits | RESOLVED |
| CLA-09 | Gasless proof documentation | The implementation uses “gasless” as the technical project name. | Technical readers may understand it, but customer copy should not imply that all payment gas is removed. | Technical documentation retains the historical “gasless USDC” name; customer-facing labels identify the exact USDC-funded refill and its custodial, non-atomic Testnet scope. | [`GASLESS_USDC_IMPLEMENTATION_2026-12-30.md`](GASLESS_USDC_IMPLEMENTATION_2026-12-30.md), limitations section | RESOLVED |
| CLA-10 | `docs/MOBILE_COMPATIBILITY_AUDIT_2026-12-31.md`, screenshot captions | Responsive captures could be mistaken for physical-device or mobile-wallet evidence. | A reviewer could score mobile wallet execution that was never tested. | Captions and audit explicitly say isolated rendered Chrome, not a physical phone; MetaMask Mobile, mobile storage and mobile Testnet execution are **NOT TESTED**. | [`MOBILE_COMPATIBILITY_AUDIT_2026-12-31.md`](MOBILE_COMPATIBILITY_AUDIT_2026-12-31.md), screenshot manifest | RESOLVED |
| CLA-11 | `README.md` verified results and transaction ledger | Historical results are linked beside the main claims, but the result rows could be read as current deployment acceptance. | Historical chain execution could be confused with current browser proof. | The README calls them historical Testnet records, and each ledger verdict separates live evidence from current-deployment interaction. | [`README.md`](../README.md), “Verified results”; [`SUBMISSION_TRANSACTION_LEDGER.md`](SUBMISSION_TRANSACTION_LEDGER.md) verdicts | RESOLVED / RETAINED |
| CLA-12 | Stellar attribution and architecture documents | Upstream SPP, CCTP, Confidential Tokens and Soroban are described alongside Tacenda’s integration. | A reviewer could attribute upstream protocol work to Tacenda. | Attribution explicitly names upstream ownership, Tacenda’s orchestration contribution, Stellar’s role and what disappears if Stellar is removed. | [`SUBMISSION_STELLAR_ATTRIBUTION.md`](SUBMISSION_STELLAR_ATTRIBUTION.md); [`SUBMISSION_ARCHITECTURE.md`](SUBMISSION_ARCHITECTURE.md) | RESOLVED / RETAINED |
| CLA-13 | Disabled `frontend/src/app/invoice/[id]/page.tsx` | Legacy text includes “Private Invoice”, “Muxed Vault” and an unreachable “Shielded on Stellar Testnet” result branch. | A direct visitor could mistake the disabled legacy route for a current invoice feature. | The page’s active controls remain disabled and its error state says invoices/relayers are unavailable; the route is not linked as a current capability. | Source-level review; [`README.md`](../README.md) explicitly says the old invoice preview is unavailable | OPEN — excluded from current submission claims; no feature work authorized |
| CLA-14 | BNB/Solana gas-station research documents in the dirty worktree | Some historical research files describe BNB deployment or acceptance. | A reviewer could either over-credit BNB as a stablecoin payment route or incorrectly discard the accepted BNB native Gas Station workflow because unrelated research files remain dirty. | Public materials distinguish the executable BNB native Gas Station route, the complete `0c156a6` customer workflow, the separate `375d799` contract proof and the unsupported BNB stablecoin Pay/Receive route. Unrelated dirty research files remain excluded from public route claims. | [`GAS_STATION_CUSTOMER_ACCEPTANCE.md`](GAS_STATION_CUSTOMER_ACCEPTANCE.md), [`SUBMISSION_CAPABILITY_MATRIX.md`](SUBMISSION_CAPABILITY_MATRIX.md), [`SUBMISSION_EVIDENCE_AUDIT.md`](SUBMISSION_EVIDENCE_AUDIT.md) | RESOLVED |

## Evidence placement audit

The primary README now puts the customer problem, product actions, Stellar’s
role, verified results and limitations in that order. The verified-results table
links directly to destination transactions, while the complete graphs and
reconciliations remain in the transaction ledger. The demo script names the
exact screens and hashes to show. The screenshot manifest links each capture
and states its evidence boundary. This keeps technical detail available without
interrupting every customer-facing feature description with unrelated caveats.

The following remain intentionally adjacent to the relevant claim:

- P2’s strict-cap failure and reused recipient are beside the fragmented result
  and in the ledger correction section.
- The Private route’s privacy boundary is beside the architecture claim, with
  public amounts, timing, pool activity and destination records named directly.
- Gasless custody, non-atomic settlement and the fixed Testnet scope are beside
  the gas-refill flow and in its technical record.
- Responsive layout evidence is linked beside the mobile audit, while physical
  mobile wallet and transaction execution remain clearly untested.

## Reviewer interpretation audit

### Nontechnical human judge

The strongest customer message is now direct: Tacenda helps a customer use
supported USDC spread across chains and offers a clear choice between public
settlement and a Stellar-centered private route. Receive and Vault are visible
as separate actions, and the README explains the concrete benefit before the
protocol details. The main remaining comprehension risk is that the public
deployment is inspectable but the strongest private Vault evidence belongs to
an isolated desktop browser profile; the README and mobile audit now state that
boundary without hiding the customer value.

### Rubric-based evaluator

The package supports independent inspection of eligibility, Stellar
integration, original orchestration, code quality and Testnet transaction
graphs. The evaluator should not award current-browser, mobile-wallet,
corrected-fragmented three-run, Receive three-run or complete
receiving-to-spend credit without the corresponding evidence. Ethereum Sepolia
has one reconciled live customer execution in Fragmented Private #1, while
current public-browser interaction remains unverified. Pay Privately has five
distinct completed historical journeys, while the historical P2 cap failure
remains excluded from corrected-fragmented acceptance. The legacy
invoice route, unsupported BNB stablecoin route and unlinked research materials
are outside those claims; the separately reconciled BNB native Gas Station
customer workflow is not.

## Publication gate

Before publication, keep the following distinctions visible:

- **Verified:** historical Testnet transaction graphs, isolated Brave Vault
  reconstruction/withdrawal, responsive rendered layouts and automated tests.
- **Implemented but live-unverified:** current public-browser payment execution
  and several browser integrations. Ethereum Sepolia has historical live
  customer evidence through Fragmented Private #1; a current public-browser
  replay is not claimed.
- **Controlled or simulated:** Demo Simulator state and any UX-only sample
  balances/receipts.
- **Unsupported or deferred:** legacy invoice preview, universal anonymity,
  Mainnet, seed-only recovery, physical mobile recovery, Solana, BNB stablecoin
  Pay/Receive, Tron, generic USDT customer routes and production gasless
  service claims. BNB native Gas Station is separately evidenced and scoped.

No new functionality was introduced by this audit. The remaining live
acceptance sequence is recorded in the current handoff and must be authorized
before any wallet prompt or Testnet transaction.
