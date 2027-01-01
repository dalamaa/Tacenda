# Tacenda engineering decision brief

This is a judge-facing summary of the implementation decisions with the highest customer and safety impact. It is not a development diary; each entry points to source or reconciled evidence.

## Exact fragmented funding

**Problem.** A customer may hold usable USDC fragments on more than one supported chain, while fees and strict source ceilings make decimal display arithmetic unsafe.

**Decision.** Tacenda plans in raw integer units, applies fee-aware gross-up and floor caps, binds the reviewed provider/account/chain/balance/quote snapshot, and stops when the exact plan cannot be funded. Smallest-first and other configured priorities are explicit; adaptive increase is opt-in and default-off.

**Evidence.** `frontend/src/lib/dustSweep.ts`, `frontend/src/lib/cctp-runtime.ts`, the [corrected fragmented reconciliation](FRAGMENTED_PRIVATE_1_RECONCILIATION_2026-12-31.md), and the [capability matrix](SUBMISSION_CAPABILITY_MATRIX.md). The earlier P2 two-raw-unit cap failure remains visible and is not rewritten.

**Customer benefit.** One reviewed payment can use real balances from one connected wallet without silently spending above a source ceiling or substituting a local balance deduction for chain execution.

## Private settlement and role separation

**Problem.** A pool does not by itself remove a deterministic public relationship if the primary note owner also signs the withdrawal and outward settlement.

**Decision.** The SPP note owner, independent receiving G and fresh payout G are separate roles. The payout identity is prepared and encrypted for the payment, signs the withdrawal/outbound path and is not treated as the primary Vault owner.

**Evidence.** `frontend/src/lib/spp.ts`, `frontend/src/lib/payoutIdentity.ts`, [Stellar attribution](SUBMISSION_STELLAR_ATTRIBUTION.md), and the [successful private reconciliation](SUCCESSFUL_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md).

**Customer benefit.** The selected Private route uses Stellar settlement to reduce one deterministic signer edge between primary holdings and the merchant-facing exit. It does not hide amounts, timing, pool activity, addresses or the wider wallet graph. The customer value is the role boundary, not a claim that a fresh address alone creates anonymity.

## Authenticated wrapped CCTP verification

**Problem.** MetaMask-compatible delegated/wrapper transactions can place Circle TokenMessenger execution inside an outer transaction whose `to` address is different. Checking only the outer target rejected a legitimate Receive payment.

**Decision.** Direct EOA calls retain calldata and sender checks. Wrapper calls are accepted only when the configured TokenMessenger's authenticated `DepositForBurn` event matches the Iris message and request on token, payer, amount, destination domain, mint recipient, caller, fee, finality and hook. Replay, duplicate-credit and ambiguous-event guards remain active.

**Evidence.** `frontend/src/lib/cctp-runtime.ts`, `frontend/src/lib/cctp.mjs`, [current provider correction](METAMASK_PROVIDER_BINDING_CORRECTION_2027-01-01.md), and focused CCTP/Receive tests `34/34` at the 2027-01-01 checkpoint.

**Customer benefit.** A genuine request-bound payment is not rejected merely because the wallet used a wrapper, while an unrelated receipt cannot be accepted as a payment.

## Durable payment lifecycle and recovery

**Problem.** Cross-chain payments are not atomic. A refresh, failed wallet prompt or partial settlement must not create a duplicate payment, hide a funded operation or fabricate a hash.

**Decision.** Reviewed operation plans, source snapshots, hashes and recovery stages persist. Pay and Activity use one lifecycle projection; completed receipts use immutable executed snapshots; unresolved records stay visible; cancellation requires read-only no-submission reconciliation and explicit confirmation.

**Evidence.** `frontend/src/lib/paymentLifecycle.ts`, `frontend/src/lib/paymentGuards.mjs`, `frontend/src/lib/paymentReconciliation.ts`, [Pay workspace corrections](PAY_WORKSPACE_CORRECTIONS_2026-12-31.md), [Payment #2 reconciliation](PAYMENT_2_READ_ONLY_RECONCILIATION_2026-12-31.md), and lifecycle regression tests.

**Customer benefit.** A customer can distinguish no execution, partial execution and finalized settlement and can resume or reconcile the original operation rather than accidentally starting a replacement.

## Exact-once Gas Station delivery

**Problem.** A native gas refill is small but irreversible; a retry can double-credit a recipient. The earlier native-drop experiment demonstrated why an executor-level drop is not sufficient as the product boundary.

**Decision.** The accepted route uses a value-bearing receiver with a trusted Stellar peer, fixed recipient/amount binding, GUID consumption, atomic receiver execution and a read-only balance/event reconciliation. It has two customer funding branches that converge on the same Stellar-powered LayerZero delivery: direct customer-authorized XLM, or bounded USDC authorization collected by a relayer while the Stellar treasury funds the source with XLM. Unproven networks remain disabled in the typed route registry.

**Evidence.** `frontend/src/lib/gasStation.ts`, `frontend/src/lib/gasStationRoutes.ts`, [Gas Station customer acceptance](GAS_STATION_CUSTOMER_ACCEPTANCE.md), [route feasibility matrix](GAS_STATION_MULTI_NETWORK_FEASIBILITY.md), and the [architecture audit](SUBMISSION_ARCHITECTURE.md).

**Customer benefit.** A customer with stablecoins but no destination native gas can recover a real route to Pay without an automatic resend or a silent duplicate refill. The customer may pay with supported USDC or authorize XLM; LayerZero transports the refill and native ETH/tBNB is what arrives.

## Bounded USDC-funded gas refill

**Problem.** A customer may have USDC but lack native gas even for the refill request.

**Decision.** The limited Testnet route uses a bounded EIP-3009 authorization, relayer collection and Stellar treasury delivery. The customer's USDC is the payment asset; the Stellar treasury's XLM funds and initiates the LayerZero gas delivery. The collection and delivery are separate operations and are not advertised as atomic or trustless.

**Evidence.** [Gasless USDC implementation](GASLESS_USDC_IMPLEMENTATION_2026-12-30.md), [Gas Station acceptance](GAS_STATION_CUSTOMER_ACCEPTANCE.md), and the [gas audit](SUBMISSION_GAS_AUDIT.md).

**Customer benefit.** The customer can authorize a precisely bounded USDC refill charge without first holding destination native gas, XLM or USDC on Stellar, with the custody and non-atomic limitations visible. The gain is native ETH/tBNB at the destination, not a claim that the customer paid for gas in XLM.

## Customer benefit to Stellar boundary

The complete problem/action/gain/evidence map is in [`SUBMISSION_CUSTOMER_VALUE_STELLAR_MAP.md`](SUBMISSION_CUSTOMER_VALUE_STELLAR_MAP.md). The important boundary is that Stellar is essential to Private settlement, delegated receiving, protected Vault state and both accepted Gas Station delivery paths. It is not required for Standard fragmented allocation or public settlement; those remain Tacenda/Circle functionality.

## Wallet-provider binding and final simulation

**Problem.** Multiple injected providers may expose overlapping compatibility flags; silently falling through to another extension can authorize the wrong wallet or account.

**Decision.** Tacenda carries the explicit EIP-6963 discovery key through connection, review and execution, revalidates provider/account/network/balance context and runs the final read-only simulation before the Receive burn prompt. Provider/RPC errors are retained in sanitized form and failed authorization clears stale validation.

**Evidence.** `frontend/src/lib/evmWalletDiscovery.ts`, `frontend/src/lib/cctp-runtime.ts`, `frontend/src/components/ReceivingCheckout.tsx`, [MetaMask provider correction](METAMASK_PROVIDER_BINDING_CORRECTION_2027-01-01.md), and the current provider-focused regression coverage.

**Customer benefit.** An explicit wallet choice remains the wallet that signs, and a changed provider, account, network or quote stops before the irreversible step.
