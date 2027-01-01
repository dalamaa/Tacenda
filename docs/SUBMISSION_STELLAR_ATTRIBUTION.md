# Stellar technology attribution and originality

Tacenda combines upstream protocols. The submission should credit those implementations accurately and describe Tacenda’s contribution as integration, workflow design, safety boundaries and product behavior. Tacenda did not invent SPP, Confidential Tokens, CCTP, Soroban, LayerZero or zero-knowledge proving.

The customer-facing rule is simple: explain the everyday problem first, then name the specific Stellar capability that solves it. Stellar is the private settlement and protected-state layer for Private Pay, Receive and Vault. For Gas Station, Stellar is the XLM-funded delivery infrastructure used by both customer payment choices. It is not the asset the customer necessarily pays with, and LayerZero is the transport—not the privacy primitive.

## What Tacenda brings to the Stellar ecosystem

> **Your money doesn't have to be on Stellar to benefit from Stellar.**

Tacenda extends Stellar's usefulness to people whose stablecoins are held on
other supported networks. The demonstrated contribution is not a claim that
every workflow is wallet-free or that Tacenda invented the upstream protocols;
it is a customer-facing bridge between external payment problems and Stellar
services.

### Demonstrated mechanisms

- Supported external USDC can enter Stellar private settlement through CCTP,
  so a customer can use a Private route without first moving all funds to
  Stellar.
- A request-bound Receive checkout lets a payer use a supported EVM wallet
  without receiving the recipient's primary wallet relationship. Receive #1
  now has complete preserved checkout-to-Vault evidence; the direct Receive
  inline unlock still has a separate signer-discovery UX inconsistency.
- The USDC-funded Gas Station branch accepts an explicitly authorized bounded
  USDC charge from a supported EVM wallet; the Stellar treasury funds the
  LayerZero delivery with XLM. The direct-XLM branch explicitly requires the
  customer to authorize XLM from a Stellar wallet.
- The customer-facing Testnet surfaces demonstrate Soroban/Stellar private
  state, SPP receiving and payout roles, and interoperability with CCTP and
  LayerZero. Standard public allocation remains a Tacenda/Circle capability,
  not a Stellar claim.

### Potential ecosystem impact, not measured

By solving practical payment and gas problems for people who are not yet
Stellar users, Tacenda could lower the barrier to trying Stellar-powered
services and become a potential future acquisition path for Stellar. The
repository contains no adoption, revenue, transaction-volume, liquidity-growth
or customer-acquisition statistics.

Stellar fee bumps, smart-account sponsorship and reserve mechanisms must not be
described as paying external-chain gas. Where implemented, they apply to
Stellar-side operations; the Gas Station's external native gas is funded by the
Stellar source/treasury with XLM and transported by LayerZero after explicit
customer authorization.

## Attribution matrix

| Technology | Upstream project / library | Tacenda integration | Original Tacenda contribution | Customer benefit | Source evidence | Live evidence | What breaks if Stellar is removed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Stellar Private Payments (SPP) | [NethermindEth/stellar-private-payments](https://github.com/NethermindEth/stellar-private-payments), package `stellar-private-payments@0.5.0`; public artifact notice in `frontend/public/spp-v5/circuits/NOTICE.txt` | Pinned SDK assets, deployment manifest, circuits/workers, pool configuration, browser lifecycle and adapter calls | Tacenda’s route orchestration, encrypted identity binding, SPP funding/payout account roles, delegated receiving signer, explicit sync/recovery boundaries, progress UI and Testnet evidence reconciliation | Private note deposits/withdrawals and a separation between note owner, receiving signer and payout signer | `frontend/src/lib/spp.ts`: `openSppRuntime`, `openSppReceivingRuntimeInternal`, `sppSync`, `sppDeposit`, `sppReceivingDeposit`, `sppWithdrawToPayout` | P1/P2 SPP deposits/withdrawals and Client A/B deposits; see [transaction ledger](SUBMISSION_TRANSACTION_LEDGER.md) | The private pool, notes, delegated deposit and tested private withdrawal path disappear. |
| Confidential Tokens / confidential-token SDK | [Pinned SDK repository](https://github.com/brozorec/stellar-confidential-token-sdk) at `aad17069714713bcb36fa376d0f2a87743e8e2a7`; foundation based on OpenZeppelin Confidential Tokens / Stellar contracts | Browser proving assets, account state recovery, confidential USDC configuration, encrypted openings, public/backing reads and wallet signing | Tacenda’s browser storage boundary, recovery guardrails, route integration, amount validation, local proof verification, UX and evidence labels | Confidential holdings and transfers can be represented as private token state rather than a plain public balance | `frontend/src/lib/confidentialWallet.ts`; `frontend/public/confidential-bb`; `frontend/package.json` pinned dependency; README Milestone 1 evidence | Isolated Testnet foundation flow is verified; full current receive-to-spend integration is not | The confidential token state/proof foundation and associated Soroban private balances are unavailable. SPP and Confidential Tokens must not be conflated. |
| OpenZeppelin confidential-token contracts and verifier/auditor foundation | [OpenZeppelin stellar-contracts](https://github.com/OpenZeppelin/stellar-contracts) at the documented v0.8.0 foundation commit in README | Tacenda uses deployed Testnet verifier/auditor/factory/token configuration and the pinned SDK interfaces | Tacenda’s Testnet deployment/configuration, compliance-policy choice (`None` with `sac_passthrough` preserved), read/recovery integration and evidence recording | A documented confidential-token settlement foundation with backing-asset conservation checks | `frontend/src/lib/confidentialWallet.ts`, configuration constants, README and `TESTING.md` foundation records | README/TESTING list the isolated deployment transactions and conservation checks | The deployed confidential-token foundation is no longer the settlement primitive. |
| Circle CCTP | [Circle CCTP documentation](https://developers.circle.com/cctp), Circle Iris attestation service | Ethereum Sepolia, Base Sepolia and Arbitrum Sepolia native USDC routes, Stellar domain 27, attestation polling, mint/burn ABI construction, destination relayer and nonce recovery | Tacenda’s cross-chain payment graph, exact fee gross-up, source allocation, hook data to receiving G, destination merchant logic, receipt verification and failure/recovery UX | Customers can use supported fragmented USDC across configured chains while retaining a single payment target | `frontend/src/lib/cctp.mjs`, `frontend/src/lib/cctp-runtime.ts`, relayer routes and `paymentReceiptAccounting.ts` | P1, historical P2, the separate post-cancellation payment, Standard, private-only, corrected Fragmented Private #1 and Client A/B CCTP records. Fragmented Private #1 is one reconciled live Ethereum Sepolia customer execution; current public-browser interaction remains unverified. | Cross-chain transport between the approved domains breaks; Stellar-specific private settlement also has no inbound/outbound bridge. |
| Stellar Soroban RPC / Horizon / Stellar addresses | [Stellar SDK](https://github.com/stellar/js-stellar-sdk), `@stellar/stellar-sdk@14.6.1` | G-address validation, contract IDs, Soroban invocation, Horizon asset reads, transaction/explorer links and Testnet signing | Tacenda’s address-type policy, fail-closed validation and customer workflow binding | Prevents malformed or synthetic Stellar values from reaching transaction construction | `frontend/src/lib/stellar.ts`, `payoutIdentity.ts`, `receivingRequest.ts`, `confidentialWallet.ts`, `spp.ts` | Historical Stellar transaction records and receipt explorer links | No Stellar identity, Soroban operation, SPP pool or confidential settlement can be constructed. |
| Stellar CCTP contracts / SAC | Circle’s Stellar CCTP deployment and Circle USDC SAC | Stellar TokenMessengerMinter, MessageTransmitter, forwarder, classic issuer and SAC constants | Tacenda’s exact domain/contract configuration, hook recipient mapping, payout authorization and destination settlement orchestration | Moves USDC into and out of Stellar with a standardized attested message path | `frontend/src/lib/cctp.mjs`, `cctp-runtime.ts`, contract table in README | All private route ledgers include inbound/outbound CCTP transactions and Iris links | Stellar cannot receive source funds or send private settlement to an external chain. |
| LayerZero Gas Station transport | [LayerZero V2 documentation](https://docs.layerzero.network/v2), deployed value-bearing receiver contracts | Stellar source quote/envelope, trusted peer, native-value receiver, recipient/amount binding, GUID consumption and destination reconciliation for Arbitrum Sepolia and BNB Testnet | Tacenda’s two customer funding branches, typed route registry, exact-once UX and evidence boundary. LayerZero is transport; Stellar remains the XLM-funded source infrastructure. | A customer with USDC but no destination gas can authorize supported USDC, or authorize XLM directly, and receive native ETH/tBNB needed to continue. The USDC path does not require the customer to hold XLM or USDC on Stellar. | `frontend/src/lib/gasStation.ts`, `gasStationRoutes.ts`, [`customer value map`](SUBMISSION_CUSTOMER_VALUE_STELLAR_MAP.md), [`Gas Station acceptance`](GAS_STATION_CUSTOMER_ACCEPTANCE.md) | XLM-funded Arbitrum and BNB customer workflows; bounded USDC-funded Arbitrum collection, Stellar source, exact delivery and subsequent Standard payment in [`GASLESS_USDC_IMPLEMENTATION_2026-12-30.md`](GASLESS_USDC_IMPLEMENTATION_2026-12-30.md) | Removing Stellar breaks the accepted Stellar-funded Gas Station source path, but does not make LayerZero itself a Stellar protocol. Unproven networks remain disabled. |
| Smart Account Kit / sponsored Soroban operations | `smart-account-kit@0.11.1` and its upstream bindings | Existing adapter builds/serializes supported authorization entries and optional server sponsorship | Tacenda’s narrow supported-operation allowlist, sponsor route, credential/recovery state handling and “do not call it a passkey” boundary | Can reduce customer signing/fee friction for supported Stellar operations when configured | `frontend/src/lib/smartAccountAdapter.ts`, `frontend/src/app/api/relayer/smart-account/route.ts`, `smart-account-regression` evidence | Read-only/simulation and targeted adapter evidence; not a blanket live passkey claim | Stellar smart-account and sponsor operations have no equivalent role in this product. |
| Browser cryptography and encrypted local identity storage | Web Crypto APIs, browser storage primitives; not Tacenda-invented cryptography | AES-GCM/PBKDF2 encrypted local records for confidential openings and managed G identities | Tacenda’s storage key layout, origin scoping, integrity/address checks, draft/recovery boundaries and explicit disaster-recovery disclosure | Secrets stay browser-local and are not embedded in the repository | `frontend/src/lib/confidentialWallet.ts` encryption/store functions; `payoutIdentity.ts` encrypted identity functions | Shape/source checks and historical browser-origin records; no cross-device recovery proof | There is no Stellar private-note identity to protect, and the current local record cannot represent the same state. |

## SPP versus Confidential Tokens

These are different technologies with different roles:

| Question | Stellar Private Payments | Confidential Tokens |
| --- | --- | --- |
| Primary role | Private pool, encrypted note lifecycle, deposit/withdrawal and delegated signer model | Confidential token account/commitment/proof state and confidential transfers/withdrawals |
| Tacenda evidence | P1/P2 SPP deposits and withdrawals; Client A/B receiving deposits; `.490000` private-only withdrawal | Isolated foundation flow, proof/recovery tests and confidential USDC configuration |
| Customer-facing value | Private settlement and receiving-note workflow | Private holdings and confidential token state |
| Replacement warning | Do not claim a Confidential Tokens transaction is an SPP transaction | Do not claim SPP alone is the OpenZeppelin Confidential Tokens implementation |

## Customer benefit attribution map

| Capability | Customer problem | Tacenda action | What Stellar makes possible | Customer gain | Verified evidence |
| --- | --- | --- | --- | --- | --- |
| Private Pay | Fragmented stablecoins and unnecessary public exposure | Allocate exact source fragments and choose Private settlement | SPP private notes, Stellar-side settlement and a fresh payout G | A narrower direct signer edge between primary holdings and merchant exit | [`SUBMISSION_JOURNEY_INDEX.md`](SUBMISSION_JOURNEY_INDEX.md) and the linked payment reconciliations |
| Private Receive | Receiving should not expose the primary wallet | Verify request-bound CCTP, route it through an independent receiving G and shield the verified arrival | SPP delegated deposit separates receiving signer from primary note owner and creates the protected note | A payer can use an external supported chain without receiving the primary wallet relationship; the recipient receives `0.0499000 USDC` of protected credit from a `0.0500000 USDC` arrival after the pool fee | Client A/B deposits and complete Receive #1 evidence in [`SUBMISSION_JOURNEY_INDEX.md`](SUBMISSION_JOURNEY_INDEX.md) and [`RECEIVE_1_ACCEPTANCE_2027-01-01.md`](RECEIVE_1_ACCEPTANCE_2027-01-01.md) |
| Private Vault | Protected balances need synchronization and recoverable spending | Encrypt local identity material, sync notes and withdraw through the payment lifecycle | Stellar/Soroban state, SPP notes and confidential-token foundation provide protected state | Protected balance inspection, spending, withdrawal and verified portable recovery milestone | [`SUBMISSION_CUSTOMER_VALUE_STELLAR_MAP.md`](SUBMISSION_CUSTOMER_VALUE_STELLAR_MAP.md) and the portable Vault report |
| Gas Station | Stablecoins are unusable when destination native gas is missing | Bind one refill, reconcile exact delivery and prevent duplicate GUID execution | Stellar funds the LayerZero source with XLM for both direct-XLM and bounded-USDC customer branches | Native ETH/tBNB arrives even when the customer paid with USDC and did not hold XLM | [`GAS_STATION_CUSTOMER_ACCEPTANCE.md`](GAS_STATION_CUSTOMER_ACCEPTANCE.md) and [`GASLESS_USDC_IMPLEMENTATION_2026-12-30.md`](GASLESS_USDC_IMPLEMENTATION_2026-12-30.md) |
| Standard fragmented payment | Funds are split and fee arithmetic is risky | Allocate raw units and execute public CCTP/transfer settlement | Stellar is intentionally not required | One exact public payment with an honest privacy boundary | Standard `1.000000 USDC` ledger evidence |

## Originality statement for judges

Tacenda’s original work is the customer-oriented composition of existing primitives into a constrained payment flow:

1. It treats fragmented source balances as a planning problem and performs exact integer fee/cap accounting.
2. It keeps Standard public settlement separate from Private Stellar settlement instead of implying that every bridge movement is private.
3. It binds the note owner, independent receiving signer and fresh payout signer as separate roles, with explicit recovery checkpoints.
4. It carries wallet/provider/account/chain/debit bindings through review and execution and fails closed on drift.
5. It exposes transaction progress, exact fees, partial-stage recovery and duplicate prevention as customer-facing behavior.
6. It reconciles public Testnet evidence and documents the privacy limits, including the P2 recipient reuse and unproven note lineage.

These are integration and product-safety contributions. They should not be described as invention of the upstream cryptographic protocol, SPP pool, CCTP, confidential-token circuits, smart-account primitives or Stellar platform.
