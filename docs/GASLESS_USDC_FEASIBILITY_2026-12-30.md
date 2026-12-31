# Gasless USDC funding feasibility — 2026-12-30

Investigation window: time-boxed read-only review, Testnet only, $0 budget.

Decision: **CONDITIONAL GO for a prefunded Stellar-treasury cross-chain proof;
NO-GO for implementation or live execution until the revised architecture is
approved.** No implementation, deployment, wallet authorization or transaction
broadcast was performed.

## Executive result

Circle USDC on the three configured EVM Testnets exposes the primitives needed
for a relayer-submitted, zero-native-gas customer authorization. Direct
EIP-3009 transfer is the best first boundary because the customer signs an
off-chain authorization and the relayer submits the transaction. EIP-2612 is
also present, but it only creates an allowance; a second `transferFrom` call or
a router is still required.

The smallest useful proof under the revised model is a prefunded Stellar
treasury refill on Arbitrum Sepolia:

1. The customer holds Testnet USDC and zero ETH on Arbitrum Sepolia.
2. The customer signs an EIP-712 `receiveWithAuthorization` for a bounded USDC
   service charge, with a source-chain escrow/router as payee and a random
   nonce/deadline.
3. A funded relayer submits the authorization and the router escrows the USDC.
4. Tacenda's dedicated Stellar treasury signs the existing XLM-funded Gas
   Station call and LayerZero delivers the exact native ETH amount.
5. A durable service reconciles the authorization, Stellar source, GUID,
   destination event, exact native balance delta and consumed GUID before it
   settles the escrow or issues a defined refund.

This proof does not require CCTP, a customer approval transaction, customer ETH
or a connected Stellar wallet. It does require a new escrow router, a funded
EVM relayer, a dedicated XLM treasury and non-atomic cross-chain recovery. The
implementation is not authorized yet.

## Actual deployed Testnet capability checks

Tacenda’s configured native Circle USDC addresses were queried directly with
read-only `eth_call` and `eth_getCode` on 2026-12-30:

| Chain | USDC | Code size | Name/version | EIP-3009 | EIP-2612 |
|---|---|---:|---|---|---|
| Ethereum Sepolia | `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` | 1,798 bytes | `USDC` / `2` | Present; invalid dummy signature reverted | Present; invalid dummy signature reverted |
| Base Sepolia | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` | 1,798 bytes | `USDC` / `2` | Present; invalid dummy signature reverted | Present; invalid dummy signature reverted |
| Arbitrum Sepolia | `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d` | 1,798 bytes | `USD Coin` / `2` | Present; invalid dummy signature reverted | Present; invalid dummy signature reverted |

The deployed calls also returned a domain separator and `nonces(address)` for
the reviewed customer address. `receiveWithAuthorization` reached the deployed
payee check (`caller must be the payee`) with a dummy call, which is the desired
front-running protection for a router redemption. These are actual deployed
contract observations, not merely generic standard claims.

The configured Circle CCTP `TokenMessenger` and `MessageTransmitter` addresses
also have deployed code on all three Testnets (2,175 bytes at each queried
address). Tacenda’s current source code uses ordinary `approve` followed by
`depositForBurn`/`depositForBurnWithHook`, and the current browser boundary
requires `eth_sendTransaction` from an injected wallet. There is no existing
EIP-3009 relayer or gasless CCTP router in the repository.

The deployed Stellar OApp used by Gas Station exposes `quote_gas_drop` and
`send_gas_drop`. `send_gas_drop` requires caller authorization and charges its
`MessagingFee` in XLM through the verified caller. It has no USDC pull,
EIP-3009 authorization, EVM relayer, or atomic USDC repayment capability.

## Protocol alternatives

### Stellar fee bumps

A Stellar fee-bump transaction lets a sponsor pay the inclusion fee for an
already signed inner transaction. The customer still signs the inner
transaction; Soroban resource fees and resource limits remain part of that
inner transaction and are not converted into USDC. It can remove an XLM
inclusion-fee burden for a Stellar action, but it does not make an EVM USDC
holder’s EVM transaction gasless and does not recover the fee from USDC.

### Sponsored reserves

Sponsored reserves can cover a new account’s base reserve and trustline
reserve. They do not pay transaction fees, Soroban storage/resource fees or SPP
pool fees. They are useful for onboarding a Stellar account, not a complete
USDC-to-EVM-gas mechanism.

### Stellar DEX and path payments

Stellar Testnet currently returned non-empty XLM/USDC order-book sides in a
read-only probe (20 bids and 20 asks in each direction at the requested limit).
Path payments can therefore be an optional XLM/USDC conversion rail when a
valid path and destination trustline exist. They still require a signed Stellar
transaction and an inclusion fee, introduce price/slippage/liquidity risk, and
do not pay EVM gas in USDC. They are not a substitute for EIP-3009 on the EVM
source chain.

### EIP-3009

EIP-3009 is the preferred authorization for the first proof. The customer signs
the exact token, router payee, amount, validity window and random nonce. The
router redeems `receiveWithAuthorization`; the deployed USDC behavior requires
the caller to be the payee, preventing a mempool observer from redeeming the
authorization through another caller. The authorization is single-use and
must be bound to the intended chain, token, router, customer, fee, native
refill amount, merchant and expiry in the application intent.

### EIP-2612

The deployed USDC also supports `permit`. A relayer can submit a permit and
then call `transferFrom`, but the permit alone does not move the funds. This
adds an allowance lifecycle, a sequential nonce, an approval race surface and
usually an additional contract call. A router can make it one relayer
transaction, but EIP-3009 is the smaller direct-authorization boundary.

### Stellar as a central gas treasury

Stellar can remain Tacenda’s accounting/privacy treasury and directly fund the
existing Gas Station OApp from a prefunded XLM reserve. This avoids converting
each customer’s USDC before delivery, but it cannot make the EVM USDC
authorization atomic with the later Stellar and destination-chain actions. The
proof therefore needs escrow, a durable saga and an explicit refund policy.
Periodic treasury replenishment is separate from the customer refill and is
not part of this proof.

## Recommended architecture after approval

Implement one minimal source-chain `GaslessUsdcRouter` per supported EVM
Testnet, or one audited deterministic deployment where the chain/domain binding
is explicit. For the revised refill path, the router should:

- accept only `receiveWithAuthorization` for the configured native Circle USDC;
- require the router to be the authorization payee and validate a signed
  application intent containing chain, token, customer, destination, refill
  amount, USDC charge, deadline and intent nonce;
- consume a separate application intent ID exactly once and escrow the exact
  USDC charge;
- expose only idempotent `settle` and `refund` paths, with release/refund
  restricted to the server-side recovery authority and no arbitrary token
  withdrawal;
- emit evidence events containing intent ID, customer, charge, native amount,
  destination and authorization nonce; and
- fail closed on token mismatch, chain mismatch, expired authorization,
  replayed nonce, blacklisted/paused token state, fee overage or exposure-limit
  failure. The Stellar treasury, not this router, sends the native refill.

The relayer key must be server-side, separately scoped and funded only with a
small native reserve. The customer must never send a private key or authorize
an unbounded allowance. The browser should display the exact USDC debit, native
credit, treasury fee, chain, router and expiry before the EIP-712 signature.

## Cost and sustainability envelope

Circle’s current Testnet CCTP fee endpoint returned these read-only minimums:

| Route | Fast minimum | Standard minimum |
|---|---:|---:|
| Arbitrum Sepolia → Stellar | 1.3 bps | 0 bps |
| Base Sepolia → Stellar | 1.3 bps | 0 bps |
| Ethereum Sepolia → Stellar | 1 bps | 0 bps |
| Stellar → each configured EVM destination | 0 bps | 0 bps |

These are CCTP fees, not EVM gas. The observed current Testnet gas prices were
approximately `0.001359463` gwei on Ethereum Sepolia, `0.006` gwei on Base
Sepolia and `0.020338` gwei on Arbitrum Sepolia. A 21,000-gas native transfer
would therefore be only a lower-bound native cost of roughly `0.0000000285`,
`0.000000126` and `0.0000004271` native units respectively. A router call is
more expensive; its exact gas must be estimated from the deployed router and a
valid authorization before a customer amount is quoted.

The relayer needs native working capital for the collection and refund/settle
transactions, while the Stellar treasury needs XLM working capital for each
Gas Station delivery and recovery reserve. The customer’s USDC is escrowed
before delivery, so Tacenda does not need to advance USDC principal, but it
does advance XLM and must be able to refund an unresolved intent. A service
charge must cover the bounded XLM expenditure, EVM relayer gas, recovery
reserve and any disclosed service fee. Testnet prices are not a production
sustainability model.

## Failure, replay and abuse controls

- EIP-712 domain must bind chain ID and verifying token/router address.
- Use random authorization nonces plus a separate application intent nonce;
  persist both before and after submission and reject either on reuse.
- Use short `validBefore` windows, exact recipient/amount/fee fields and a
  server-side idempotency key.
- Never auto-resubmit an authorization without checking its on-chain consumed
  state and transaction history.
- Cap the native refill, customer debit, treasury fee and relayer exposure per
  intent. Keep the relayer key out of the browser.
- Reconcile exact USDC `Transfer` events, authorization consumption, native
  balance delta and router evidence before showing completion.
- Treat Circle pause/blacklist, relayer failure, RPC disagreement, CCTP
  attestation timeout and destination delivery failure as recoverable states,
  not success.
- For cross-chain flows, use an explicit saga/escrow/refund path. Do not claim
  atomic repayment across a source-chain USDC authorization and a later CCTP
  destination receipt.

## Revised prefunded Stellar treasury reassessment — 2026-12-30

The revised request changes the conclusion for the **architecture**, not the
implementation authorization. Tacenda can keep a prefunded XLM reserve and use
the existing Stellar `send_gas_drop` route after collecting a bounded USDC
charge. That removes the requirement to convert every customer payment into
XLM before delivery. It does not make the workflow cross-chain atomic.

### Proposed architecture

1. Quote a route-specific native refill, the maximum XLM expenditure, a fixed
   Testnet USDC service charge, the destination address, an expiry and a unique
   application intent ID. The USDC charge must be an explicit operator-set
   amount; no XLM/USDC exchange rate or profitability assumption is invented.
2. The Arbitrum Sepolia customer signs an EIP-3009
   `receiveWithAuthorization` off-chain for the exact USDC charge. The
   authorization is payable only to a Tacenda source-chain escrow/router and
   includes the exact customer, token, amount, nonce and deadline. The customer
   owns USDC but has zero ETH and does not connect a Stellar wallet.
3. A server-side EVM relayer submits the authorization and the router escrows
   the USDC. The router emits the intent ID and authorization nonce. It must
   not release funds until the delivery receipt is independently verified.
4. A separate server-side Stellar treasury signer quotes, validates and submits
   the existing `send_gas_drop` call. The current OApp already requires caller
   authorization and charges the verified caller in XLM, so the treasury is the
   caller and fee payer. The treasury key never reaches the browser.
5. A durable orchestrator reconciles the Stellar source transaction, `gs_sent`
   GUID, destination receiver event, exact native balance delta and consumed
   GUID. Only then does it release the escrowed USDC to the treasury. On a
   delivery failure or defined timeout, it refunds the customer through the
   router; an uncertain chain outcome remains paused for reconciliation and is
   never blindly retried.
6. The customer then signs the intended ordinary EVM transaction with the
   delivered native gas. That payment is a separate customer authorization and
   receipt, not proof that the cross-chain refill was atomic.

The first proof should use Arbitrum Sepolia and the existing verified
`0.000005 ETH` Emergency refill preset, subject to a fresh quote. The same
architecture can later target BNB only after a separate approval; it is not a
new BNB implementation in this investigation.

### Components

Reusable now:

- deployed Circle USDC contracts with the observed EIP-3009 domain and
  authorization behavior;
- the existing Stellar Gas Station OApp, route registry, quote/preflight
  checks, `i128` fee encoding, and exact delivery/GUID reconciliation logic;
- the existing Testnet Arbitrum route and LayerZero destination receiver;
- server-side relayer patterns already used by the CCTP destination route, with
  their key-isolation boundary.

Required and not present:

- a narrowly scoped source-chain escrow/router for EIP-3009 collection,
  release and customer refund;
- a server-side Stellar treasury adapter that signs only reviewed Gas Station
  envelopes from a dedicated treasury account;
- a durable intent/nonce/state store shared by the EVM collector and Stellar
  delivery worker; browser `localStorage` is not sufficient;
- a recovery worker or operator path for `collected`, `stellar-submitted`,
  `delivery-pending`, `delivered`, `settled` and `refund-pending` states;
- an explicit Testnet USDC pricing policy and treasury reserve policy.

### Protocol alternatives under this model

- Stellar fee-bumps are not required for the first proof: the customer signs
  no Stellar transaction, and the treasury signs the Gas Station call. A fee
  bump could sponsor a future customer-signed Stellar operation but would not
  make the EVM USDC authorization atomic.
- Sponsored reserves do not fund EVM gas or the LayerZero message and are not
  needed for a dedicated treasury account.
- Stellar DEX/path payments may be a separate treasury-replenishment rail, but
  they introduce liquidity, slippage and signed-Stellar-transaction concerns.
  They are not part of the smallest proof and do not justify an exchange-rate
  assumption.
- EIP-2612 remains a fallback authorization primitive, but it creates an
  allowance and still needs `transferFrom`; EIP-3009 is smaller and better
  bounded for this workflow.
- Direct gasless USDC payment on Arbitrum is technically a separate EIP-3009
  router use case. It is not the first proof because it bypasses the existing
  Stellar Gas Station and does not demonstrate Stellar-powered gas funding.
- CCTP is unnecessary in the first proof. The customer’s USDC can remain on
  Arbitrum while the prefunded Stellar treasury pays XLM. CCTP can be evaluated
  later for periodic treasury movement, with a separate conversion policy.

### Blockers and security conditions

- The current repository has no EIP-3009 escrow/router, no gasless relayer and
  no durable cross-component intent store.
- The existing Gas Station browser adapter assumes a customer-controlled
  Freighter source account and persists receipts locally; it cannot be reused
  as the treasury executor without a server-side signing boundary.
- The current read-only probe found `0 USDC` at the reviewed Arbitrum customer
  address. A genuine customer USDC balance and a zero-ETH wallet are required
  for live acceptance; no funding was requested or performed here.
- A dedicated Stellar treasury balance and signer were not verified as
  available for this workflow. The observed deployment account balance is
  explicitly excluded as a product treasury, and the ordinary customer XLM
  account is not a treasury.
- The router must bind chain ID, USDC address, router address, customer,
  destination, refill amount, USDC charge, merchant/intent context, deadline
  and both the EIP-3009 nonce and application intent ID. It must reject replay,
  pause/blacklist state, mismatched token, expired quotes and over-limit
  exposure.
- Collection, Stellar submission and destination delivery must be separate
  durable states. A confirmed USDC collection followed by an uncertain Stellar
  or LayerZero result cannot be refunded or retried until both chains are read
  independently. Duplicate USDC charges and duplicate GUID delivery must be
  rejected before any retry.
- Treasury and relayer keys must remain server-side, with small per-chain
  reserves, rate limits, maximum outstanding escrow and operator-visible
  recovery. No browser-provided key can authorize treasury expenditure.

### Working capital and cost envelope

Verified working capital available for the proposed treasury proof is currently
**not established**:

| Item | Read-only finding | Decision impact |
|---|---|---|
| Dedicated Stellar XLM treasury | No dedicated product treasury balance/signer was verified | Cannot authorize delivery yet |
| Existing Stellar deployment account | About `19,945.9613652 XLM` in prior evidence, but explicitly a deployment account | Excluded from new product spending |
| Reviewed Arbitrum customer USDC | `0 USDC` at the last probe | No live customer proof yet |
| Reviewed Arbitrum customer ETH | `0 ETH` at the last probe | Meets gasless premise, but no USDC means no proof |
| EVM relayer native balance | No dedicated gasless relayer balance was verified | Must be funded with a small Testnet reserve before execution |

The existing Arbitrum `0.000005 ETH` route has prior read-only source-side
quotes around `0.4643 XLM`, but the route must be freshly simulated because
LayerZero and Soroban resource fees vary. The total customer charge must cover
the actual bounded XLM expenditure, EVM relayer gas, router/recovery reserve
and any disclosed service charge. A final USDC amount cannot be calculated
without an approved pricing policy and a verified treasury/relayer balance.

### Estimated implementation time

The smallest secure local Testnet proof is approximately **22–36 focused
engineering hours**, excluding wallet funding and cross-chain waiting time:

- 6–10 hours for the escrow/router contract, tests and deployment boundary;
- 8–12 hours for the server relayer, durable state machine and reconciliation;
- 4–6 hours for the server-side Stellar treasury adapter and fail-closed
  recovery;
- 4–8 hours for the bounded UI, customer receipt and live evidence.

This is an estimate, not an implementation claim. Production hardening would
require audit, key management and durable infrastructure beyond the Testnet
proof.

### Smallest secure live proof after approval

Use one fresh Arbitrum Sepolia customer wallet with genuine native USDC, zero
ETH and no connected Stellar wallet; use a fresh destination address owned by
that customer. The proof is one exact `0.000005 ETH` refill, one EIP-3009
authorization, one relayer collection, one Stellar treasury Gas Station
transaction, one LayerZero destination delivery, one exact native balance
reconciliation, one customer-authorized follow-up USDC transaction, and one
final escrow settlement/refund decision. Record the source-chain hash, USDC
`Transfer` events, EIP-3009 authorization nonce/state, Stellar hash and GUID,
destination hash/event, balances, fees and receipt IDs. No simulation may be
presented as live evidence.

### Revised recommendation

**CONDITIONAL GO for implementation review:** the prefunded Stellar treasury
model is feasible and directly preserves Stellar as the gas-funding core while
reusing the verified Gas Station route.

**NO-GO for implementation or live execution now:** explicit approval is still
required, and the router, server relayer, durable recovery state, dedicated
treasury balance and genuine customer USDC fixture do not exist as verified
components. No code, deployment, wallet authorization or transaction was
started by this reassessment.

## Sources and local evidence

- [Circle CCTP technical guide](https://developers.circle.com/cctp/references/technical-guide)
- [Circle CCTP on Stellar](https://developers.circle.com/cctp/references/stellar)
- [Circle stablecoin EVM implementation](https://github.com/circlefin/stablecoin-evm/blob/master/contracts/v2/FiatTokenV2_2.sol)
- [Circle stablecoin token design: ERC-2612 and ERC-3009](https://github.com/circlefin/stablecoin-evm/blob/master/doc/tokendesign.md)
- [EIP-3009: Transfer With Authorization](https://eips.ethereum.org/EIPS/eip-3009)
- [EIP-2612: Permit Extension for ERC-20](https://eips.ethereum.org/EIPS/eip-2612)
- [Stellar fee-bump transactions](https://developers.stellar.org/docs/build/guides/transactions/fee-bump-transactions)
- [Stellar sponsored reserves](https://developers.stellar.org/docs/build/guides/transactions/sponsored-reserves)
- [Stellar path payments](https://developers.stellar.org/docs/build/guides/transactions/path-payments)
- [Stellar fees, resource limits and metering](https://developers.stellar.org/docs/learn/fundamentals/fees-resource-limits-metering)

Local implementation boundaries reviewed: `frontend/src/lib/cctp.mjs`,
`frontend/src/lib/cctp-runtime.ts`,
`frontend/src/app/api/relayer/cctp-destination/route.ts`,
`frontend/src/lib/sorobanServer.ts`, and
`poc/layerzero-gas-station/contracts/stellar/gas-station-oapp/src/lib.rs`.
