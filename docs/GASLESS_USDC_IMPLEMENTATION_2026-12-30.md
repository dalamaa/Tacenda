# Limited gasless USDC implementation — 2026-12-30

Status: **IMPLEMENTED LOCALLY; LIVE ACCEPTANCE PENDING FUNDING AND CUSTOMER
AUTHORIZATION**

This is the approved reduced Testnet proof, not a production gasless treasury
service. It is limited to Arbitrum Sepolia, native Circle USDC, one fixed
`0.000005 ETH` refill, one request in flight and the existing Stellar Gas
Station. The service-controlled collection-wallet design is custodial and
non-atomic; no trustless, atomic or production-ready claim is made.

## Implemented boundary

- Customer signs a bounded EIP-3009 `ReceiveWithAuthorization` authorization.
- The authorization has an exact payee, exact `0.001000 USDC` charge, unique
  nonce and ten-minute expiry. No ERC-20 approval or unlimited allowance is
  requested.
- The server relayer submits the authorization once and reconciles the exact
  `Transfer` event, nonce consumption and service-wallet balance delta.
- The server writes a durable one-request ledger before collection and records
  `quoted`, `collection-submitted`, `collection-unknown`, `collected`,
  `stellar-submitted`, `delivery-pending`, `settled`, `delivery-failed`,
  `refund-submitted`, `refund-unknown` and `refunded` states.
- The existing Stellar Gas Station quote/envelope is reused. The treasury
  submission is server-only and signs the reviewed Soroban envelope once.
- Existing `inspectGasStationDelivery` reconciliation verifies the Stellar
  source result, `gs_sent` GUID, Arbitrum receiver event, exact recipient,
  exact native balance delta and consumed GUID.
- Failed/discrepant delivery exposes an explicit exact-USDC refund path. An
  uncertain collection, Stellar submission or refund is paused and is never
  blindly retried.
- The customer UI is a separate `Fund with USDC · no ETH` branch inside the
  existing Gas Station panel. It displays amount, destination, expected and
  maximum charge, authorization, status, receipt links and custody limits.

## Server-only boundaries

The browser receives no treasury or relayer secret. The API routes are:

- `/api/gasless/quote`
- `/api/gasless/collect`
- `/api/gasless/advance`
- `/api/gasless/status`
- `/api/gasless/refund`

The durable proof ledger is `frontend/.tacenda-gasless-state/requests.json`
and is ignored by Git. It contains request evidence, not private keys. Optional
`GASLESS_STELLAR_TREASURY_SECRET`, `GASLESS_EVM_RELAYER_PRIVATE_KEY` and
`GASLESS_ARBITRUM_SEPOLIA_RPC_URL` overrides are documented in
`frontend/.env.example`. Until proof-specific overrides are configured, local
Testnet fallback uses the existing `STELLAR_SPONSOR_SECRET` and
`CCTP_DESTINATION_RELAYER_PRIVATE_KEY`; that is service-controlled proof
custody, but it is **not production key separation**.

## Current read-only funding plan

No transaction has been submitted by this implementation.

| Role | Address / amount | Current evidence |
| --- | --- | --- |
| Existing Testnet funding source | `0x532647B5E7a59F53f531e0e2ae793db96C2aff98` | `18.547066 USDC`, `0.009980996556459 ETH` |
| Proof Stellar treasury candidate | `GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5` | `19,945.9613652 XLM`; no transfer is needed before the first proof |
| Service relayer / collection wallet | `0xfEDAa7982C5F42095CD0599A6EB62df4349e0d91` | `0 ETH`, `0 USDC`; needs Testnet ETH headroom |
| Fresh customer fixture | **Not selected** | Must be a new customer-controlled Arbitrum Sepolia address with exactly `0 ETH` |

At the current Arbitrum gas price of `20,162,000 wei` (`0.020162 gwei`):

1. Fund the relayer with exactly `0.0001 ETH` from the existing funding source.
   A plain native transfer is estimated at `21,000` gas / `0.000000423402
   ETH`. The observed two-leg ERC-20 proxy budget (collection plus possible
   refund, with 25% headroom) is `0.00000317430528 ETH`; the proposed `0.0001
   ETH` allocation leaves practical Testnet headroom without exhausting the
   source.
2. Transfer exactly `0.001000 USDC` (`1,000` raw units) from the existing
   funding source to the fresh customer address. The current read-only ERC-20
   estimate is `62,976` gas / `0.000001269722112 ETH`, paid by the existing
   source wallet. The customer receives no ETH in this preparation step.
3. Do not transfer additional XLM to the proof treasury. The latest recorded
   read-only Arbitrum Gas Station quote for `0.000005 ETH` was expected/max
   `0.4643426 XLM`; the candidate treasury already has more than sufficient
   balance. The exact quote will be regenerated for the fresh customer before
   authorization.

The two EVM funding transactions remain customer-controlled wallet actions.
The exact customer address must be selected first, and the final gas price and
fresh Gas Station quote must be rechecked immediately before authorization.

## Verification performed

- `npm run test:gasless`: **2/2**
- Existing Gas Station integration: **12/12**
- Gas Station route matrix: **4/4**
- UI workflow regression: **8/8**
- `npx tsc --noEmit`: pass
- `npm run build`: pass; all five gasless API routes were included
- `git diff --check`: pass
- Local page: HTTP 200
- Negative quote check against the existing nonzero-ETH customer correctly
  failed closed before creating a request or transaction.

Rendered browser inspection and live EIP-3009 authorization remain pending.

## Acceptance blockers and limitations

- No fresh zero-ETH customer address has been selected or funded.
- Relayer funding and customer USDC funding require the customer’s explicit
  OKX authorization; the service will not sign those transactions on the
  customer’s behalf.
- Current proof fallback identities are existing service-controlled Testnet
  keys, not isolated production treasury/relayer credentials.
- A service wallet can misdirect or fail to refund USDC if the server or key is
  compromised. EIP-3009 consent does not force later Stellar delivery.
- Stellar delivery and USDC collection are separate chains and cannot roll
  back atomically. The refund path is an operator-controlled recovery action.
- No automated treasury replenishment, concurrency, multi-network routing,
  dashboard, dynamic fee engine or production key management is implemented.
