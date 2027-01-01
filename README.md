# Tacenda — Everyday Crypto Payments, Powered by Stellar

> **Your money doesn't have to be on Stellar to benefit from Stellar.**

> Spend supported USDC across chains. Choose public settlement or a Stellar-centered private route.

Tacenda is a **Testnet-first payment workspace** for everyday stablecoin payments.

You can have enough money to pay someone, but still be unable to pay because it is spread across different blockchain networks. You may want to pay a merchant without showing everything else in your wallet, or receive money from a client without sharing your financial history. You may also have USDC but lack the native token needed to cover a transaction fee.

Tacenda brings those frustrations into one reviewed payment workspace. Use supported USDC from multiple networks, choose how much to spend from each, pay and receive with greater privacy through Stellar, and use Stellar-powered gas delivery to unlock stablecoins you otherwise cannot spend.

The workflows below are demonstrated with real Testnet transactions. They do not claim anonymity or production readiness.

[Open the live application](https://tacenda-theta.vercel.app/) · [Browse the source](https://github.com/dalamaa/Tacenda) · [Read the license](LICENSE) · [Open the official hackathon page](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail)

![Tacenda Pay workspace](docs/screenshots/tacenda-pay-workspace-2027-01-01.png)

*The Pay workspace shows the task-first flow: settlement mode, destination, exact amount, supported funding sources, fee-aware estimate and review boundary. This is a genuine application capture, not a new wallet transaction.*

Tacenda is not a mainnet product and does not claim anonymity, production readiness or real-money adoption. The evidence below separates live Testnet journeys, component proofs, automated tests, controlled browser captures and unfinished work.

## How to Use Tacenda

Tacenda is a Testnet-only workspace. Keep using the same browser origin for a browser-local Private Vault; do not clear its storage during a live workflow.

1. **Connect an existing supported EVM wallet.** Click **Connect Wallet**, choose MetaMask or OKX, and select the account that holds supported USDC on Ethereum Sepolia, Base Sepolia or Arbitrum Sepolia. This is the external funding wallet: it authorizes EVM approvals, CCTP burns and any public merchant transfer. It does not unlock the Private Vault or authorize Stellar operations.

2. **First-time Private Vault users.** The supported private system is the **SPP Private Vault**, not the legacy OpenZeppelin **Confidential USDC Wallet**. The current app does not expose a fresh-browser SPP create/register form in the Vault tab; that tab only unlocks or reconstructs an existing SPP identity. Do not use **Legacy recovery details** / **Create & register** for SPP. After an SPP identity is available and unlocked, the Private Pay preparation dialog's **Prepare identities** action creates the independent fresh payout identity, prepares Testnet reserves/trustlines, registers SPP public keys when required, and verifies an encrypted SPP backup. A blank browser stops fail-closed rather than creating an unverified Vault.

3. **Returning users: unlock the Vault.** Open **Vault** and choose **Unlock SPP Vault**, or use the equivalent **Unlock and continue** prompt in Private Pay / **Unlock and sync Vault** in Receive. Enter the existing Vault recovery passphrase. This synchronizes the saved SPP note owner and withdrawal signer; it does not create a wallet, register a replacement identity or submit a transaction.

4. **Fragmented Private Pay.** In **Pay**, select **Private**, choose the supported USDC balances to use, enter the merchant's supported destination chain/address and the exact positive amount, then review. If prompted, unlock the Vault and complete **Prepare identities**. Review every source contribution, fee, destination, payout identity and authorization before selecting **Start payment**. The EVM wallet authorizes source funding; the SPP Private Vault authorizes the Stellar private-settlement and payout stages.

5. **Receive Privately.** Open **Receive**, enter the amount, supported sender network and optional reference, then unlock the Vault and select **Create payment request**. Share the generated receiving instructions/link with the payer. When the payer has paid, import the confirmed source burn hash and select **Verify received payment**. After the Stellar arrival is verified, select **Shield verified payment into Vault** and wait for the receipt. This is a manual, request-bound flow today; it is not a genuine muxed invoice flow.

6. **Gas Station.** Open **Gas Station** from the wallet assets panel or Pay. Choose **Fund with XLM** or the supported **Fund with USDC · no ETH** path, select an executable destination network and choose an emergency, small-reserve or custom native-gas amount. Get a fresh quote, review the expected and maximum charge, authorize it, and wait for the destination balance and delivery receipt to be verified. XLM funding uses a separate public Stellar/Freighter signer; USDC funding uses the external EVM wallet for the bounded USDC authorization while Tacenda's Stellar treasury funds delivery with XLM. The protected SPP Vault owner must not be used as the public Gas Station signer.

7. **Activity and evidence.** Open **Activity** to review completed receipts, unresolved recovery records and transaction evidence. Expand a receipt's technical details to inspect the source, Stellar and destination hashes and explorer links. Treat a payment as complete only after Tacenda verifies the destination amount and recipient; a local draft or simulated state is not blockchain evidence.

The wallet roles are intentionally separate: the external EVM wallet supplies and authorizes supported EVM-chain USDC, the SPP Private Vault holds browser-encrypted Stellar private-note state and authorizes private Stellar settlement, and direct-XLM Gas Station funding uses a separate public Stellar signer. The OpenZeppelin Confidential USDC Wallet is a legacy, separate route and is not the SPP Private Vault.

![Tacenda private payment preparation](docs/screenshots/tacenda-private-payment-preparation-2027-01-01.png)

*Private Pay preparation: an existing SPP Vault is ready before the independent payout identity and Testnet reserve checks are prepared.*

![Tacenda private payment review](docs/screenshots/tacenda-private-payment-review-2027-01-01.png)

*Private Pay review: the destination, exact source plan, fees and authorization state are visible before **Start payment**.*

![Tacenda Gas Station refill](docs/screenshots/tacenda-gas-station-refill-2027-01-01.png)

*Gas Station capture: the refill receipt shows the selected funding path, native-gas amount and delivery result. These images are UI evidence, not a request to repeat a Testnet transaction.*

## Judge quick start

**What it does:** Tacenda helps freelancers, remote workers and small merchants pay and receive supported USDC when funds are fragmented across networks, while keeping the Private route centered on Stellar. Stellar provides the confidential settlement state, receiving/payout separation and XLM-funded Gas Station delivery; it does not make every route anonymous or wallet-free.

### Five capabilities

1. **Reviewed fragmented Pay** — choose supported USDC sources, exact amounts and fees before authorization.
2. **Private Pay** — route selected value through Stellar Private Payments before merchant settlement.
3. **Request-bound Receive** — verify a payer's CCTP arrival and shield it into the protected Vault path. This is manual/request-bound today; it is not a genuine muxed invoice flow.
4. **Private Vault** — synchronize browser-local protected notes, withdraw through a separate payout identity and recover from an encrypted backup.
5. **Gas Station** — explicitly authorize XLM or bounded USDC, then use Stellar-funded delivery to provide destination gas.

### Verified evidence at a glance

| Journey | Evidence |
| --- | --- |
| Receive #1 — `0.050000 USDC` arrival / `0.0499000 USDC` protected credit | [Base burn](https://sepolia.basescan.org/tx/0x868751edaafc0340c5154f625a5446ad018f4aee6fb655a17a43c1ca6718412f) · [Stellar arrival](https://stellar.expert/explorer/testnet/tx/2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117) · [Vault shielding](https://stellar.expert/explorer/testnet/tx/137ed2e6dc923a269b2b319a4dc29c7b46a3b5bececc91514c794d132b904a86) |
| Gas Station — XLM-funded Arbitrum delivery | [Stellar source](https://stellar.expert/explorer/testnet/tx/b0c81188236624c1cc3ad965f1c1cf74afae6ccfbf1d32a9756ff713a7408cc2) · [delivery](https://sepolia.arbiscan.io/tx/0x19050b255dc7e2d769afc176c12a1649fc83a8b253d16cbfec695bee82996b96) · [acceptance](docs/GAS_STATION_CUSTOMER_ACCEPTANCE.md) |
| Gas Station — USDC-funded Arbitrum delivery | [USDC collection](https://sepolia.arbiscan.io/tx/0xa20c0761cf5f7c5c02b1f3945d4ccedb5a5a844183b46a39e9bc70b9deabba43) · [Stellar source](https://stellar.expert/explorer/testnet/tx/8e8764b9461d7b5ed47ec4a355fda11288a47e3b88be396623726b04a8a4e079) · [delivery](https://sepolia.arbiscan.io/tx/0x99afae6629306b0fe6d1ed0a5289818f68c116b452d165f1e4ca0fc5a5c1a328) · [acceptance](docs/GASLESS_USDC_IMPLEMENTATION_2026-12-30.md) |

These links are historical Testnet evidence, not a request to repeat a transaction. See the [verified journey index](docs/SUBMISSION_JOURNEY_INDEX.md) and [transaction ledger](docs/SUBMISSION_TRANSACTION_LEDGER.md) for the complete graph and limitations.

### Exact clone and walletless setup

```bash
git clone --branch main https://github.com/dalamaa/Tacenda.git
cd Tacenda/frontend
cp .env.example .env.local
npm install
npm run dev
```

Use Node 22.12+ and allow disk space for the committed proving/runtime assets. The repository does not require Git LFS or submodules; the public `/public/spp-v5` and `/public/confidential-bb` artifacts are ordinary Git files. The walletless UI and deterministic checks need no private environment values or existing browser/Vault state. Run the [local checks](#run-locally) before any optional Testnet wallet flow.

## Read this first

| 30-second overview | 5-minute tour | Detailed review |
| --- | --- | --- |
| [What it is](#30-second-overview) · [What Tacenda brings](#what-tacenda-brings-to-the-stellar-ecosystem) · [Try it](https://tacenda-theta.vercel.app/) · [Why Stellar](#why-stellar-is-essential) | [Pay](#pay) · [Receive](#receive) · [Private Vault](#private-vault) · [Gas Station](#gas-station) · [For the judges](#for-the-judges) | [Journey index](docs/SUBMISSION_JOURNEY_INDEX.md) · [Transaction ledger](docs/SUBMISSION_TRANSACTION_LEDGER.md) · [Independent findings response](docs/SUBMISSION_INDEPENDENT_FINDINGS_RESPONSE_2027-01-01.md) · [Architecture](docs/SUBMISSION_ARCHITECTURE.md) · [Engineering decisions](docs/SUBMISSION_ENGINEERING_DECISIONS.md) · [Run locally](#run-locally) |

## 30-second overview

Stablecoin users often have money spread across multiple networks and must manually bridge, estimate fees and expose a wallet history to a counterparty. A Lagos freelancer, for example, may have USDC on Base and Arbitrum and want to pay a remote collaborator without first consolidating every balance into one public wallet. Tacenda turns that into one reviewed payment flow.

## What Tacenda Brings to the Stellar Ecosystem

**Your money doesn't have to be on Stellar to benefit from Stellar.** Tacenda
brings Stellar-powered privacy and gas delivery to stablecoin users whose USDC
is held on supported external networks. It makes Stellar useful at the moment a
customer has a practical payment problem, without asking every customer to
migrate funds first.

Tacenda's wallet abstraction is intended to reduce onboarding friction and
make Stellar easier to adopt. Where a demonstrated route supports it, a
customer can experience Stellar's utility through an existing EVM wallet
before acquiring XLM or creating a Stellar wallet. Tacenda also aims to reduce
the need to maintain multiple native gas-token reserves in advance on
supported networks: a customer can explicitly authorize a supported refill
when gas is missing. Direct-XLM funding and other Stellar-native actions still
require a Stellar wallet.

### Customer benefits

- **Pay privately:** use a Stellar-centered Private route without making your
  primary wallet the merchant-facing payment signer.
- **Receive privately:** share a dedicated receiving identity instead of
  giving the payer your primary wallet relationship. The payer-side checkout
  uses a supported EVM wallet. Receive #1 completed the preserved
  checkout-to-Vault journey through a Vault-first unlock sequence; the direct
  Receive inline unlock still has a separate signer-discovery UX inconsistency.
- **Use fragmented USDC:** combine supported USDC across networks in one
  reviewed payment plan instead of manually consolidating every balance.
- **Choose the spend:** select which supported balances to use and how much to
  take from each before authorizing the payment.
- **Cover missing gas:** explicitly authorize supported USDC or XLM for a
  Gas Station refill, then receive native gas through Stellar-funded delivery.
  These are customer-authorized refills, not automatic gas top-ups.

### Demonstrated ecosystem contribution

- Supported external-chain USDC reaches Stellar private settlement through
  Circle CCTP for the Private route.
- The Gas Station creates a concrete economic role for Stellar even when the
  customer starts on another chain. Direct-XLM funding and bounded-USDC
  funding converge on the same XLM-funded Soroban `send_gas_drop` execution:
  the customer can supply their own XLM, or authorize USDC while Tacenda's
  treasury supplies XLM. The USDC-funded branch lets a customer authorize USDC
  from a supported EVM wallet without already holding XLM or USDC on Stellar;
  the customer receives native ETH on Arbitrum. The direct-XLM branch requires
  a Stellar wallet, and accepted evidence also covers native tBNB delivery on
  BNB Testnet.
- The three verified Gas Station demonstrations consumed **2.8549188 XLM** in
  total: `0.9942448 XLM` and `1.3961265 XLM` from customer-funded XLM routes,
  plus `0.4645475 XLM` from the treasury-funded USDC route. This is measured
  Testnet source expenditure across three receipts, not a revenue, adoption or
  liquidity claim. It shows how customers on other chains can generate real
  Soroban execution and XLM utility without removing Stellar from the
  underlying financial operation.
- Customer-facing Testnet flows demonstrate Stellar Private Payments,
  Soroban/confidential-token state, independent receiving and payout roles and
  interoperability with CCTP and LayerZero.

Together, these mechanisms combine two developments highlighted by Stellar's
2026 Mixtape: **“Stellar got connected”** and **“Privacy got real tools.”**
Tacenda brings external-chain assets into Stellar for protected settlement,
then extends XLM's utility outward through Gas Station delivery. Customers can
benefit from Stellar before moving all their assets there, while Stellar
remains part of the underlying financial operation.

### Potential ecosystem impact, not measured

This pattern could lower the barrier to trying Stellar-powered services for
people who already use stablecoins elsewhere. If this became a recurring
service, external-chain customer demand could create ongoing XLM working-
capital and treasury-replenishment demand, additional Soroban activity and a
potential acquisition path for future Stellar users. Those are future
possibilities, not measured results. The current implementation uses prefunded
XLM; it does not automate treasury replenishment, convert collected USDC to
XLM, prove sustainable pricing or profitability, record market purchases,
claim mainnet demand or show commercial adoption. Tacenda does not claim
fee-bump sponsorship for external-chain gas.

## Customer problem comparison

| Everyday customer problem | Why it is frustrating or risky | How Tacenda solves it | What Stellar makes possible, where applicable |
| --- | --- | --- | --- |
| You have enough money overall, but it is scattered across networks and cannot fund one payment. | Manually moving funds takes extra steps, fees and wallet approvals, and it is easy to spend the wrong amount. | Tacenda finds supported USDC fragments in one connected wallet, calculates the exact source amounts and lets you review the payment before authorizing it. | Stellar receives the selected Private route for confidential settlement. Standard allocation and public settlement remain Tacenda/Circle functionality, not a Stellar claim. |
| You want to spend only what is needed and leave money reserved for savings, trading or other expenses. | A broad transfer or stale quote can consume more of a balance than intended. | Tacenda shows the exact sources, fees and debit plan and keeps source limits in the reviewed execution boundary. | Stellar provides the private settlement state after the customer chooses Private; the source-allocation controls are Tacenda's implementation. |
| You do not want a merchant to see your wallet balances, other assets or previous transactions. | A direct public payment can expose the funding wallet and a wider history than the purchase requires. | Tacenda offers a Private route that separates the primary private-note owner from the merchant-facing payout identity. | Stellar Private Payments provides the confidential note and payout boundary. The public exit, amount, timing and remaining correlation risks are still visible. |
| You want to receive money from a client without sharing your primary wallet relationship or other financial activity. | Reusing a primary receiving address can connect the payer directly to protected holdings. | Tacenda creates a request-bound receiving identity, verifies the payer's supported payment and shields the arrival into the protected Vault. | Stellar enables the receiving-identity and delegated-deposit boundary. Client A/B deposits and the complete Receive #1 checkout-to-Vault graph are evidenced; the direct Receive inline unlock remains a documented UX inconsistency. |
| You have USDC in your wallet but cannot send it because you don't have enough money in the right token to cover the gas fee. | Buying or moving another token first adds friction and can delay an otherwise affordable payment. | Tacenda offers a bounded USDC-funded refill or direct XLM funding, then delivers the native gas needed to continue. | Stellar funds and initiates both accepted Gas Station delivery paths; LayerZero transports the refill and native ETH or tBNB arrives on the destination network. |

The customer chooses between:

- **Pay:** allocate supported USDC fragments from one connected EVM wallet. Standard stays public; Private settles through Stellar so the primary note owner does not have to be the merchant-facing payout signer.
- **Receive:** create a request-bound checkout link. Stellar receiving infrastructure lets a payer use a supported EVM wallet while a separate receiving identity handles the public deposit toward protected notes. Discovery is not automatic: the current workflow includes manual burn-hash import and verification.
- **Private Vault:** synchronize protected Stellar SPP notes, withdraw private holdings through a fresh payout identity and use an encrypted identity backup for recovery in another browser context.
- **Gas Station:** when a customer has stablecoins but no native gas, Tacenda uses Stellar-powered delivery to obtain the gas needed to spend them. The customer can authorize supported USDC or fund the refill directly with XLM.

Stellar is the privacy and settlement core of the Private route. Circle CCTP transports native USDC into and out of Stellar; SPP holds the confidential note state; a fresh payout G signs the public exit. The separate Standard route is intentionally public and does not use SPP or the Vault.

## Current proof at a glance

These are customer journeys, not counts of individual approvals, burns, mints or deposits. See the [verified journey index](docs/SUBMISSION_JOURNEY_INDEX.md) and [capability matrix](docs/SUBMISSION_CAPABILITY_MATRIX.md) for the evidence boundary.

| Capability | Current evidence | Status |
| --- | --- | --- |
| Pay Privately | Five distinct completed historical private settlements: `.130000`, historical P2 `.500000`, post-cancellation `.500000`, `.490000` private-only and corrected fragmented `1.200000 USDC`. | **Verified historically.** The post-cancellation `.500000` payment is distinct from historical P2; the corrected-cap run is verified, while repeatability is not established. |
| Standard Pay | One fragmented public payment delivered exactly `1.000000 USDC`. | **Verified historically.** No SPP or Vault is involved. |
| Receive Privately | Client A and B are complete deposit graphs. Receive #1 has a verified Base burn, Stellar arrival and SPP shielding transaction for a `0.0499000 USDC` protected credit. | **Verified for one preserved checkout-to-Vault journey.** Direct Receive inline unlock still has a signer-discovery UX inconsistency; no replacement signer was created. |
| Private Vault | Portable encrypted-backup reconstruction in a separate Brave context and a verified `0.0000010 USDC` withdrawal. | **Accepted Testnet milestone.** Seed-only recovery and universal browser compatibility are not claimed. |
| Gas Station | Customer-funded XLM and customer-funded USDC both converge on Stellar-funded LayerZero delivery: exact native ETH/tBNB reaches the destination, with one bounded USDC-funded Arbitrum refill followed by Standard Pay. | **Verified in bounded Testnet scope.** The USDC path is custodial and non-atomic; BNB stablecoin Pay/Receive remains unsupported. |

## Judge-verifiable contract identifiers

These are the public Testnet identifiers used by the demonstrated routes. The
full transaction-by-transaction configuration table is in the [transaction
ledger](docs/SUBMISSION_TRANSACTION_LEDGER.md).

| Component | Network | Identifier |
| --- | --- | --- |
| Stellar Gas Station source OApp | Stellar Testnet | `CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW` |
| Gas Station receiver | Arbitrum Sepolia | `0xac83db8225735b98fbaaefe8a4d69c66cab55bbe` |
| Gas Station receiver | BNB Chain Testnet | `0x370915a84465069bdC3F9E506dFE3BA95353f407` |
| Native USDC | Base Sepolia | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| Native USDC | Arbitrum Sepolia | `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d` |
| CCTP TokenMessenger | Base/Arbitrum/Ethereum Sepolia | `0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA` |
| Stellar USDC SAC | Stellar Testnet | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` |
| SPP USDC pool | Stellar Testnet | `CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX` |

## Five-minute product tour

### Pay

Pay accepts a destination chain/address and a positive six-decimal USDC amount. The review shows the exact source plan, gross debit, Circle fees, SPP fees where applicable, destination and authorization stages before customer funding begins. The planner uses raw integer units, smallest-first or configured priorities, strict utilization ceilings and fail-closed stale-plan checks.

The Private route uses Base Sepolia, Arbitrum Sepolia and Ethereum Sepolia native USDC through Circle CCTP into Stellar Testnet where the route is verified. The Standard route is a separate public CCTP/consolidation flow. BNB stablecoin Pay/Receive, Solana, Tron, generic USDT and mainnet are not supported.

### Receive

Receive creates an independent request-specific receiving identity and a shareable `/receive-checkout` link. The payer does not need the recipient's Vault credentials or Stellar wallet. The recipient imports the payer's confirmed source burn hash, verifies the authenticated Circle event and attestation against the request, then can shield the Stellar arrival into the protected note owner.

Receive #1 is now a complete preserved acceptance: the Base burn
[`0x868751…412f`](https://sepolia.basescan.org/tx/0x868751edaafc0340c5154f625a5446ad018f4aee6fb655a17a43c1ca6718412f),
Stellar arrival
[`2d9fb760…f117`](https://stellar.expert/explorer/testnet/tx/2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117) and
Vault shielding
[`137ed2e6…4a86`](https://stellar.expert/explorer/testnet/tx/137ed2e6dc923a269b2b319a4dc29c7b46a3b5bececc91514c794d132b904a86) are
verified. The public arrival was `0.0500000 USDC`; the SPP transaction encodes
`0.0499000 USDC` as the protected note amount after the `0.0001000 USDC` pool
fee. The successful manual sequence opened Vault first, then returned to
Receive and shielded the existing arrival. See the [Receive #1 acceptance
record](docs/RECEIVE_1_ACCEPTANCE_2027-01-01.md).

### Private Vault

The Vault uses browser-local encrypted identity material and the pinned SPP SDK to synchronize private notes. Recovery in a second browser context reconstructed `0.0097040 USDC` across ten notes after the documented withdrawal. The [portable recovery report](docs/PORTABLE_VAULT_RECOVERY_EVIDENCE_2026-12-31.md) and [screenshot manifest](docs/screenshots/README.md) show the evidence boundary. An ordinary MetaMask seed phrase alone does not recover this Vault.

### Gas Station

You have USDC in your wallet but cannot send it because you don't have enough money in the right token to cover the gas fee.

Tacenda uses Stellar to help you cover gas fees using the USDC you already have, without having to buy another token first.

The two funding choices are different customer payment assets, not different delivery infrastructures:

- **Customer-funded XLM:** the customer authorizes XLM from the Stellar wallet.
- **Customer-funded USDC:** the customer authorizes a bounded USDC charge; the relayer collects that charge and the Stellar treasury funds the delivery with XLM.

In both cases, Stellar funds and initiates the cross-chain gas delivery through **LayerZero**. LayerZero is the transport protocol; native ETH on Arbitrum or native tBNB on BNB is what the customer receives. The accepted receiver binds the recipient and amount, consumes the GUID once and reconciles the destination balance before returning to Pay. These are explicit customer-authorized refills, not automatic top-ups. Stellar fee bumps, smart-account sponsorship and reserve mechanisms apply only to Stellar-side operations where implemented; they do not pay the external EVM gas delivered by this route. The USDC route is explicitly custodial, non-atomic and Testnet-only; the BNB workflow is native gas evidence, not BNB USDC Pay/Receive evidence.

### Screenshots and demo evidence

The repository includes [responsive UI renders](docs/screenshots/README.md), Pay workspace/review captures and portable Vault captures. These demonstrate layout and controlled browser state; they do not prove physical mobile-wallet execution or a new live payment. No accessible demo video is linked because no verified recording is included in the repository.

## For the judges

The official event page describes four criteria. This table maps each one to a concrete claim, implementation and evidence without assigning an invented score.

| Criterion | What Tacenda demonstrates | Evidence | Material limitation |
| --- | --- | --- | --- |
| **Working product — 30%** | Customer-facing Pay, Receive, Vault and Gas Station surfaces; exact historical Testnet settlements; recoverable payment state; public transaction evidence. | [Journey index](docs/SUBMISSION_JOURNEY_INDEX.md), [transaction ledger](docs/SUBMISSION_TRANSACTION_LEDGER.md), [Receive #1 acceptance](docs/RECEIVE_1_ACCEPTANCE_2027-01-01.md), [Gas Station acceptance](docs/GAS_STATION_CUSTOMER_ACCEPTANCE.md), [portable Vault recovery](docs/PORTABLE_VAULT_RECOVERY_EVIDENCE_2026-12-31.md). | Current public deployment is HTTP-available, but a current public-deployment wallet run is not claimed. Receive #1 is one completed preserved local/Testnet acceptance; direct Receive inline unlock still has a signer-discovery UX inconsistency. |
| **Innovation — 25%** | Tacenda asks how Stellar can solve payment problems for people who are not Stellar users yet: external USDC reaches Stellar private settlement, receiving and payout identities are separated, protected Vault state is usable and both Gas Station funding branches converge on Stellar-funded delivery. Tacenda's original contribution is the customer workflow around upstream protocols: exact allocation, role separation, provider/amount binding, recovery, exact-once delivery and evidence safety. Verified Testnet routes show external-chain USDC entering Stellar Private settlement and explicit USDC/XLM authorization leading to Stellar-funded LayerZero gas delivery. Standard public allocation remains separate and is not attributed to Stellar. | [Customer value map](docs/SUBMISSION_CUSTOMER_VALUE_STELLAR_MAP.md), [Stellar attribution](docs/SUBMISSION_STELLAR_ATTRIBUTION.md), [architecture](docs/SUBMISSION_ARCHITECTURE.md). | SPP, CCTP, Confidential Tokens, Soroban and LayerZero remain upstream; potential future acquisition of Stellar users is not measured, and no new cryptographic primitive is claimed. |
| **Market fit — 25%** | Freelancers, remote workers, small merchants and stablecoin users can address five practical problems: pay without using the primary wallet as the merchant-facing signer, receive without sharing the primary wallet relationship, combine fragmented USDC, choose spend sources and cover missing gas. The product packages external-chain USDC and Stellar-powered privacy/delivery into one reviewed workspace. The demonstrated USDC-funded Gas Station and payer-side Receive actions lower the need to arrive with a Stellar wallet; the direct-XLM branch still requires one. Judges can inspect linked historical Testnet outcomes, including Private settlement and USDC-funded Arbitrum gas delivery without the customer holding XLM or USDC on Stellar. | [Product tour](#five-minute-product-tour), [ecosystem contribution](#what-tacenda-brings-to-the-stellar-ecosystem), [market-fit section](#market-fit-in-customer-terms), [journey index](docs/SUBMISSION_JOURNEY_INDEX.md). | No adoption, interview, revenue, market-size or acquisition result is claimed. Testnet, wallet prompts, manual Receive verification, route-specific wallet requirements and browser-local Vault recovery limit present readiness. |
| **Code quality — 20%** | Raw-unit accounting, provider/account/chain binding, exact fee reporting, replay and duplicate guards, durable recovery stages, encrypted local identities and typed route capabilities. | [Capability matrix](docs/SUBMISSION_CAPABILITY_MATRIX.md), [engineering decisions](docs/SUBMISSION_ENGINEERING_DECISIONS.md), [verification snapshot](docs/SUBMISSION_VERIFICATION_2027-01-01.md), [source tree](frontend/src/). | Current full-suite verification has two environment-bound failures; Stellar resource-fee and generic sponsorship coverage remain partial. |

## Why Stellar is essential

```mermaid
flowchart LR
  W[One connected EVM wallet] --> C[Circle CCTP]
  C --> S[Stellar Testnet]
  S --> P[SPP private notes]
  P --> Q[Fresh payout G]
  Q --> X[Stellar CCTP exit]
  X --> M[Merchant on supported EVM chain]
```

Stellar is not a logo placed beside an otherwise ordinary bridge. It solves specific customer problems:

- **Private Pay:** Stellar receives the supported USDC, holds the SPP private note state and performs the private withdrawal, so the primary note owner does not have to sign the merchant-facing exit. The customer gains a narrower direct funding-to-payout edge; the public graph and correlation limits remain.
- **Private Receive:** Stellar SPP makes the receiving G / primary note-owner split possible. A customer can share a receiving identity without sharing the primary wallet relationship, while the payer still uses a supported external EVM chain.
- **Private Vault:** Stellar Soroban state, SPP notes and the confidential-token foundation give the Vault protected balances, spending and withdrawal state to synchronize and recover. The encrypted browser backup is the recovery tool; it is not a seed-phrase claim.
- **Gas Station:** Stellar is the funding infrastructure for both customer choices. Direct XLM authorization and bounded USDC authorization converge on the same Stellar-funded LayerZero delivery path, even though the customer's payment asset differs.

Circle CCTP is the external transport for supported USDC; LayerZero is the Gas Station transport. Stellar supplies the private settlement state or the XLM-funded gas-delivery infrastructure. The separate Standard route is intentionally public and does not use SPP or the Vault.

Tacenda uses upstream [Stellar Private Payments](https://github.com/NethermindEth/stellar-private-payments), [OpenZeppelin Stellar Contracts](https://github.com/OpenZeppelin/stellar-contracts), the pinned [confidential-token SDK](https://github.com/brozorec/stellar-confidential-token-sdk), and Circle CCTP. The [attribution matrix](docs/SUBMISSION_STELLAR_ATTRIBUTION.md) distinguishes upstream protocol work from Tacenda's product/orchestration work.

**Stellar removal test:** Standard public CCTP Pay could still exist without Stellar. Tacenda would lose SPP private notes, private settlement, delegated receiving, the tested payout-signer separation, the confidential-token foundation and Stellar-funded Gas Station. Removing Stellar therefore removes the distinctive Private product rather than only one backend service.

## Customer problem → Stellar benefit

The full six-question map is in [`SUBMISSION_CUSTOMER_VALUE_STELLAR_MAP.md`](docs/SUBMISSION_CUSTOMER_VALUE_STELLAR_MAP.md). In short: Tacenda starts with an ordinary payment or gas problem, performs the customer-controlled action, uses Stellar where Stellar supplies the protected state or XLM-funded delivery infrastructure, and links the gain to reconciled Testnet evidence. Standard fragmented allocation remains a Tacenda/Circle capability and is not artificially attributed to Stellar.

## Innovation: extending Stellar to external stablecoin users

The key innovation question is not only “How can we improve payments for existing Stellar users?” It is “How can Stellar solve payment problems for people who aren't even Stellar users yet?” Tacenda's ecosystem contribution is making Stellar useful before a customer has moved their stablecoins onto Stellar. A customer can hold USDC on Base, Arbitrum or Ethereum Sepolia, choose a Private payment and reach Stellar confidential settlement through CCTP. A customer with USDC but no destination gas can explicitly authorize a bounded USDC charge while the Stellar treasury funds LayerZero delivery with XLM. The customer does not need to pre-position USDC on Stellar, and the demonstrated USDC-funded Gas Station path does not require the customer to hold XLM or use a Stellar wallet for that authorization. The direct-XLM branch does require a Stellar wallet because the customer authorizes XLM there.

Tacenda's original work is the application boundary around upstream primitives: exact allocation, provider/amount binding, role separation, recoverable lifecycle, exact-once delivery and evidence-first receipts. The [customer value map](docs/SUBMISSION_CUSTOMER_VALUE_STELLAR_MAP.md), [attribution matrix](docs/SUBMISSION_STELLAR_ATTRIBUTION.md) and [architecture](docs/SUBMISSION_ARCHITECTURE.md) show which benefit comes from Stellar and which does not.

## Market fit in customer terms

For a freelancer, remote worker or small merchant, the pain is practical: money is spread across networks, a recipient should not need a new Tacenda account, and a public wallet history can reveal more than the payment requires. Tacenda lets customers use supported external-chain USDC for Private settlement, receive through a request-bound identity and explicitly authorize the gas asset they choose. The demonstrated USDC-funded Gas Station branch does not require the customer to already hold XLM or USDC on Stellar, while direct-XLM funding requires a Stellar wallet. This is a route-specific reduction in the barrier to using Stellar-powered services, not a claim that every Tacenda workflow is wallet-free. The current product remains Testnet-only, request-bound/manual for Receive and browser-local for Vault recovery.

## Verified customer journeys

The [verified journey index](docs/SUBMISSION_JOURNEY_INDEX.md) organizes evidence by customer objective. The [transaction ledger](docs/SUBMISSION_TRANSACTION_LEDGER.md) contains the full stage-by-stage hashes, amounts, contracts, Circle messages and limitations.

| Objective | Representative proof |
| --- | --- |
| Private Pay, `.130000 USDC` | [Base destination mint](https://sepolia.basescan.org/tx/0x49f44a507d4195b0a1ea01f945b33adbeb5678a9d0dc9262fbc965da48a95370) |
| Historical P2 Private Pay, `.500000 USDC` | [Ledger reconciliation](docs/SUBMISSION_TRANSACTION_LEDGER.md#demo-2--p2-historical-fragmented-private-payment-050000-usdc) · [Base destination mint](https://sepolia.basescan.org/tx/0x84a4c219236ea27f9ae83753f2d87f8ab4ed9373d03ed9d46b153e5a7b19ba25) |
| Private-only Pay, `.490000 USDC` | [Base destination mint](https://sepolia.basescan.org/tx/0xfaba5d75a3779472451c2b443be221cb90988151f366e6e62f54f92fc8ed27dd) |
| Corrected fragmented Private Pay, `1.200000 USDC` | [Reconciliation](docs/FRAGMENTED_PRIVATE_1_RECONCILIATION_2026-12-31.md) · [Base destination mint](https://sepolia.basescan.org/tx/0x1d16ba7a3462b351dd42a7d2d948ba14b6bef9f2b0d02847def4511d67567a98) |
| Successful post-cancellation Private Pay, `.500000 USDC` | [Reconciliation](docs/SUCCESSFUL_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md) · [Arbitrum destination mint](https://sepolia.arbiscan.io/tx/0xddb8b9371d142de0d26166da38fcf8f02051ae8110bd5f479a478d5b4ee94e4b) |
| Public Standard Pay, `1.000000 USDC` | [Merchant transfer](https://sepolia.basescan.org/tx/0x33669c70b60499c1666cb23fb0c6b5aaa54890bff9d26002723922b5b55b8a86) |
| Receive #1 complete acceptance, `0.050000 USDC` arrival / `0.0499000 USDC` protected credit | [Base burn](https://sepolia.basescan.org/tx/0x868751edaafc0340c5154f625a5446ad018f4aee6fb655a17a43c1ca6718412f) · [Stellar arrival](https://stellar.expert/explorer/testnet/tx/2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117) · [Vault shielding](https://stellar.expert/explorer/testnet/tx/137ed2e6dc923a269b2b319a4dc29c7b46a3b5bececc91514c794d132b904a86) |
| Portable Vault recovery and withdrawal | [Withdrawal](https://stellar.expert/explorer/testnet/tx/5008e17edd22ef8bf37942888d889994a46398ccb78e54d3c1a93b41dac66efa) · [recovery report](docs/PORTABLE_VAULT_RECOVERY_EVIDENCE_2026-12-31.md) |
| XLM-funded Arbitrum Gas Station | [Stellar source](https://stellar.expert/explorer/testnet/tx/b0c81188236624c1cc3ad965f1c1cf74afae6ccfbf1d32a9756ff713a7408cc2) · [delivery](https://sepolia.arbiscan.io/tx/0x19050b255dc7e2d769afc176c12a1649fc83a8b253d16cbfec695bee82996b96) · [customer acceptance](docs/GAS_STATION_CUSTOMER_ACCEPTANCE.md) |
| USDC-funded Arbitrum Gas Station | [USDC collection](https://sepolia.arbiscan.io/tx/0xa20c0761cf5f7c5c02b1f3945d4ccedb5a5a844183b46a39e9bc70b9deabba43) · [Stellar source](https://stellar.expert/explorer/testnet/tx/8e8764b9461d7b5ed47ec4a355fda11288a47e3b88be396623726b04a8a4e079) · [delivery](https://sepolia.arbiscan.io/tx/0x99afae6629306b0fe6d1ed0a5289818f68c116b452d165f1e4ca0fc5a5c1a328) · [acceptance](docs/GASLESS_USDC_IMPLEMENTATION_2026-12-30.md) |

## Engineering decisions that matter

The [engineering decision brief](docs/SUBMISSION_ENGINEERING_DECISIONS.md) explains the problem, chosen boundary, verification and customer benefit for the strongest technical work:

- integer-unit fragmented funding and strict caps;
- private note-owner / receiving-signer / payout-signer separation;
- authenticated verification of wrapped MetaMask CCTP receipts;
- durable payment recovery and duplicate prevention;
- exact-once Gas Station delivery;
- bounded USDC-funded gas refill and its custodial boundary;
- explicit wallet-provider binding and final read-only simulation.

## Architecture and evidence map

- [Architecture and privacy boundary](docs/SUBMISSION_ARCHITECTURE.md) — Standard, Private, Receive, Vault, role separation and public-graph exposure.
- [Capability matrix](docs/SUBMISSION_CAPABILITY_MATRIX.md) — implementation status, customer behavior, Stellar dependency and evidence class.
- [Stellar attribution](docs/SUBMISSION_STELLAR_ATTRIBUTION.md) — upstream credit, Tacenda contribution and removal test.
- [Evidence audit](docs/SUBMISSION_EVIDENCE_AUDIT.md) — checkpoint, verdicts and current limitations.
- [Gas-awareness audit](docs/SUBMISSION_GAS_AUDIT.md) — EVM preflight and remaining Stellar fee boundaries.
- [Submission capture guidance](docs/SUBMISSION_DEMO.md) · [screenshot manifest](docs/screenshots/README.md).

## Run locally

The repository's supported local app is the Next.js frontend on `http://localhost:3001`. Run only one development server.

```bash
git clone https://github.com/dalamaa/Tacenda.git
cd Tacenda/frontend
cp .env.example .env.local
npm install
npm run dev
```

The environment file documents variable names and safe defaults. Never commit private keys, seeds, passphrases or real environment values. A fresh evaluator can inspect the UI and run non-financial tests without access to the preserved developer Vault. Live Testnet execution additionally requires a supported wallet, Testnet USDC, native gas/reserves and explicit authorization at every wallet prompt.

Useful checks:

```bash
cd frontend
node --test scripts/*.test.mjs
npm exec tsc -- --noEmit --incremental false --pretty false
npm run build
```

The [verification snapshot](docs/SUBMISSION_VERIFICATION_2027-01-01.md) records the latest command results and environment-bound failures. The public `/` path opens the actual Testnet-first workspace; simulated balances and transactions are not part of the submission flow or evidence.

## Privacy and limitations

Tacenda aims to reduce deterministic linkage between ordinary counterparties and a customer's primary holdings on the selected Private route. It does not eliminate public-chain correlation.

Public observers can still see source-wallet relationships, approvals, CCTP burns and mints, Stellar arrivals, pool operations, payout G addresses, amounts, timing and destination activity. A fresh address or source burner is not a privacy proof. SPP and Confidential Tokens are experimental/unaudited for production use in this project.

Material current limitations:

- Testnet only; no mainnet funds or real-money customer adoption.
- Complete Receive checkout-to-Vault journeys: one at this checkpoint. Receive #1 is verified through Base burn, Stellar arrival and SPP shielding; the accepted manual sequence unlocked Vault first. The direct Receive inline unlock inconsistency remains disclosed.
- Receive verification is manual and request-bound; automatic payment discovery and a genuine invoice/muxed-contract flow are not current capabilities.
- Historical P2 exceeded its Base strict cap by two raw units and reused the Standard merchant. The corrected `1.200000 USDC` fragmented run matched its reviewed source debits exactly, but repeatability is not established.
- Browser-local Vault recovery is accepted in a separate Brave context; seed-only recovery, physical mobile wallet execution and universal browser database compatibility are not claimed.
- Gas Station routes have explicit network boundaries. BNB stablecoin Pay/Receive is unsupported; the USDC-funded refill is limited, custodial and non-atomic; mainnet economics are unknown.
- Stellar Soroban resource-fee, future-trustline and generic SPP sponsorship coverage remains partial.
- Selective disclosure, global auditor guarantees, anonymity and universal unlinkability are not implemented claims.

## Submission requirements checklist

See the [requirements checklist](docs/SUBMISSION_REQUIREMENTS_CHECKLIST.md) for the official event requirements, evidence status and the remaining external submission actions. The current package includes the public repository, clear README, live Testnet application, contract identifiers, transaction hashes, run commands, architecture/evidence links and explicit unfinished/mock boundaries. No video is linked because no accessible verified recording is included.

## License and third-party notices

The root [MIT License](LICENSE) applies only to Tacenda-authored source code,
documentation, configuration and tests. It does not relicense or replace the
license for an upstream SDK, protocol implementation, circuit, generated file,
vendored file or other bundled artifact that carries its own notice.

The repository preserves the relevant notice boundaries in the files that ship
those materials:

- The SPP circuit bundles include `NOTICE.txt` files and source archives whose
  license texts identify the upstream Apache-2.0 material and the
  LGPL-3.0/GPL-3.0 circomlib obligations.
- The bundled confidential-computation workers retain their generated
  `*.LICENSE.txt` notices for MIT, BSD-3-Clause, Zlib and Apache-2.0 components.
- The Stellar SDK and OpenZeppelin Stellar Contracts remain upstream
  dependencies with their own license terms; their presence does not make
  those upstream works Tacenda-authored.

When redistributing the repository or an extracted bundle, retain the relevant
upstream copyright, attribution and license notices alongside the files they
cover. The [submission checklist](docs/SUBMISSION_REQUIREMENTS_CHECKLIST.md)
records the compatibility review and its remaining audit boundaries.

## Frozen documentation boundary

This README is documentation only. It does not include the unrelated dirty application/contract experiments in the worktree, does not reset browser state, does not change wallet configuration and does not initiate a transaction. Current release facts and historical evidence are linked to their source reports rather than inferred from this page.
