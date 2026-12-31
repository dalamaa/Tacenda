# Gasless USDC proof scope reduction — 2026-12-30

Investigation: final 15-minute read-only scope reduction. Testnet only, $0
budget, no implementation, wallet authorization, transaction or remote push.

## Decision

**CONDITIONAL GO for a limited Testnet proof; NO-GO for a production-ready
gasless treasury service.** The proof can fit approximately **4–6 focused
engineering hours** if it uses a service-controlled EVM collection wallet and
the already deployed Stellar Gas Station. A new escrow router is not strictly
necessary for this deliberately limited proof.

This is not trustless, not cross-chain atomic and not suitable as a production
architecture. The customer must explicitly be told that their authorized USDC
is held by Tacenda's service wallet until the refill is delivered and the
request is settled or refunded.

## Fixed proof boundary

- Arbitrum Sepolia only, native Circle USDC only.
- One fixed native refill: `0.000005 ETH`.
- One dedicated Stellar XLM treasury and one dedicated EVM relayer/collection
  wallet.
- One request in flight; no concurrent customer accounting.
- Existing deployed Stellar Gas Station contracts and Arbitrum receiver.
- Existing exact-once GUID, destination-event and balance reconciliation.
- No automated treasury replenishment, multi-network support or dashboard.
- No EIP-2612, CCTP, DEX/path payment, direct gasless merchant payment or new
  bridge work.

## Router versus service-controlled collection wallet

| Option | Proof result | Security/trust boundary | Scope |
|---|---|---|---|
| New escrow router | Stronger on-chain escrow and refund enforcement; can restrict release/refund roles | Requires a new contract, deployment, tests and review; still cannot make later Stellar delivery atomic | Not required for one request |
| Dedicated service wallet | Customer signs EIP-3009 to the wallet; relayer submits `receiveWithAuthorization`; wallet holds the exact USDC charge and can send a refund | **Custodial**: Tacenda can misdirect or fail to return USDC if the server/key is compromised or misbehaves; no trustless release | **Recommended proof path** |

The service-wallet path is safe enough for a bounded, disclosed Testnet proof
only if all of these remain mandatory:

1. The customer signs the exact EIP-3009 authorization; Tacenda never signs on
   the customer's behalf.
2. The payee is the dedicated service wallet, the amount is fixed and bounded,
   and the authorization has a short expiry and unique nonce.
3. A durable request record is written before submission and binds the request
   ID, customer, USDC contract, destination, fixed refill amount, charge,
   nonce, expiry, maximum XLM spend and current state.
4. Before retrying, the service reads the source receipt, USDC `Transfer`
   event and `authorizationState`/nonce state. An uncertain transaction is
   paused, never blindly resubmitted.
5. The service submits the existing Stellar Gas Station transaction only once,
   using the dedicated treasury signer and the reviewed maximum expenditure.
6. Settlement requires the existing Stellar source confirmation, GUID,
   destination receiver event, exact `0.000005 ETH` balance delta and consumed
   GUID. Duplicate delivery is rejected.
7. A failed or timed-out delivery has an explicit refund path: the service
   wallet sends the exact USDC charge back to the customer, and the refund
   receipt is independently reconciled. Refund uncertainty also pauses rather
   than retries blindly.

## Reusable components

**REAL AND VERIFIED — reusable directly or with a thin server boundary:**

- deployed Circle Arbitrum Sepolia USDC with EIP-3009 behavior and nonce
  consumption;
- existing EIP-3009/EIP-712 capability probes and viem relayer patterns;
- existing Stellar Gas Station OApp, route metadata, quote/preflight checks,
  `i128` fee encoding and fixed Arbitrum route;
- existing exact-once receiver event, consumed-GUID and native-balance
  reconciliation;
- existing server-side secret isolation pattern used by
  `cctp-destination/route.ts`;
- existing configured Stellar sponsor identity, which has enough XLM for a
  small Testnet refill.

**UNSUPPORTED — mandatory new proof boundary:**

- a server-only EIP-3009 collection endpoint for the fixed intent;
- durable one-request accounting, including idempotency and recovery states;
- server-side Stellar treasury submission using the reviewed Gas Station
  envelope;
- service-wallet USDC refund and receipt reconciliation;
- a narrow customer receipt that discloses custody and non-atomic recovery.

## Production features safely deferred

The following can be deferred for this proof, but must not be implied to exist:

- on-chain escrow/router and trustless release/refund;
- multiple requests, multiple customers, multi-network routing and CCTP;
- automated XLM replenishment, exchange-rate/pricing engine and treasury
  dashboard;
- KMS/HSM custody, key rotation, operator roles and production monitoring;
- automated long-running workers, public API, concurrent job scheduling and
  production-grade durable infrastructure;
- dynamic service fees, direct gasless merchant payment and production audit.

The proof cannot defer customer authorization, nonce/replay checks, fixed
expenditure limits, duplicate prevention, refund handling, receipt
reconciliation or uncertain-transaction recovery.

## Existing Testnet funds

These are current read-only observations; no transaction was submitted:

| Role | Current observation | Can it support the proof? |
|---|---|---|
| Stellar sponsor/treasury candidate | Configured sponsor identity: `19,945.9613652 XLM` | Yes for Testnet XLM expenditure, but it is the existing deployment/sponsor identity and must be explicitly isolated as a proof-only treasury |
| EVM funded source | `18.547066 USDC`, `0.009980996556459 ETH` | Yes; can fund a small customer USDC fixture and the relayer with Testnet assets, subject to later authorization |
| Configured EVM relayer | Key is configured; current Arbitrum balance `0 ETH` | Not ready; needs a small Testnet ETH transfer |
| Current customer candidate `0x41ff…0605` | `0 USDC`, `0.00000371917353 ETH` | Not a zero-ETH fixture; use a fresh customer address or explicitly clear this balance later |

The historical acceptance document recorded `0.250000 USDC` and zero ETH for
the customer at an earlier point. The current read-only chain state is newer
and supersedes that historical balance. Existing Testnet assets can establish
the required fixture without real-money expenditure, but the required funding
transfers and fresh customer address have not been performed or authorized in
this assessment.

## 4–6 hour feasibility

**Yes, conditionally, for the proof only:**

- 1–1.5 hours: fixed request/quote validation and EIP-3009 collection route;
- 1–1.5 hours: durable one-request state, idempotency, source receipt and
  refund reconciliation;
- 1–1.5 hours: server-side Stellar treasury submission and reuse of existing
  delivery reconciliation;
- 1–1.5 hours: focused failure tests, customer disclosure and evidence capture.

This estimate excludes waiting for the two Testnet funding transfers and the
customer's explicit wallet authorization. It is not an estimate for production
hardening.

## Reduced-proof security and trust limitations

- The service wallet is a custodian of the customer's USDC charge. A private
  key compromise can steal funds; an application failure can delay or prevent a
  refund.
- The EIP-3009 authorization proves customer consent for the bounded token
  transfer, but does not force Tacenda to perform the later Stellar delivery.
- The Stellar delivery and the EVM USDC collection are separate chains and
  cannot be rolled back atomically. The customer must trust the explicit
  refund policy and operator recovery for partial failures.
- A service-controlled wallet cannot enforce the refund path on-chain the way
  an escrow contract could. This is acceptable only for a small Testnet proof.
- The existing Stellar sponsor/deployment identity is not production key
  separation. It may serve as the proof treasury only with that limitation
  disclosed and with no deployment/admin operation during the proof.
- One request in flight reduces concurrency risk but does not establish
  multi-user reliability or repeatability. The result cannot be called a
  production service or a trustless gasless protocol.

## Smallest proof sequence after approval

1. Create or select a fresh customer-controlled Arbitrum EOA with zero ETH.
2. Transfer a small fixed USDC amount from the existing funded Testnet source
   to that EOA; keep the relayer-funding transfer separate and documented.
3. Fund the configured dedicated relayer with a small Testnet ETH reserve.
4. Quote the fixed `0.000005 ETH` refill and fixed USDC service charge.
5. Customer signs one EIP-3009 authorization to the service wallet.
6. Relayer collects once, then the Stellar treasury submits the existing
   Gas Station call once.
7. Reconcile exact delivery and either settle the custodial charge or refund
   it. Do not retry an uncertain source, refund or destination transaction.
8. Customer signs one ordinary follow-up USDC transaction using the delivered
   ETH. Record all hashes, balances, fees, authorization evidence and receipt
   states.

## Recommendation

Proceed only with the **reduced custodial Testnet proof** after explicit
implementation approval. Do not build an escrow router for this proof. Do not
describe the result as trustless, atomic or production-ready.

Because this reduced proof is conditionally feasible within 4–6 focused hours,
the NO-GO trigger for immediately switching to Portable Vault recovery was not
met. Portable Vault recovery remains deferred until this proof is either
approved and completed or explicitly abandoned.
