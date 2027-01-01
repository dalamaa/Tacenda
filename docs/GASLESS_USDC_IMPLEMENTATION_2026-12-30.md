# Limited gasless USDC implementation — 2026-12-30

Status: **PASS — LIVE ACCEPTANCE COMPLETE**. The customer-facing refill and
the subsequent Standard USDC payment were independently reconciled on
Arbitrum Sepolia. The earlier expiry and invalid-signature incidents remain
documented below, including their fail-closed safeguards.

This is the approved reduced Testnet proof, not a production gasless treasury
service. It is limited to Arbitrum Sepolia, native Circle USDC, one fixed
`0.000005 ETH` refill, one request in flight and the existing Stellar Gas
Station. The service-controlled collection-wallet design is custodial and
non-atomic; no trustless, atomic or production-ready claim is made.

## What the customer is actually choosing

Have stablecoins but no native gas? Tacenda lets the customer authorize a
bounded USDC charge for the refill. The relayer collects that USDC, while the
Stellar treasury funds and initiates the cross-chain delivery with XLM through
LayerZero. The customer receives native ETH on Arbitrum, not XLM. This is the
USDC-funded branch of the same Stellar-powered delivery infrastructure used by
the direct customer-funded-XLM branch; Stellar is not being presented as an
alternative payment asset.

The customer does not need to hold XLM or already hold USDC on Stellar for this
branch. The treasury's XLM expenditure is real and separately reconciled below.
The customer benefit is obtaining the native gas needed to spend existing
USDC, with the custody, non-atomic collection/delivery boundary and Testnet
scope visible.

## Live acceptance — PASS — 2026-12-30

Request `gasless-myb0xcds-2c3f5e8dc63b` settled successfully after the corrected
EIP-3009 signing path was hard-refreshed and used through the customer-facing
interface.

| Evidence | Verified result |
| --- | --- |
| Customer | `0x728Ac67a12Ec81d931f1c0Cf1F04761A98aaC901` |
| Exact USDC collection | `0.001000 USDC`; collection tx [`0xa20c0761…abba43`](https://sepolia.arbiscan.io/tx/0xa20c0761cf5f7c5c02b1f3945d4ccedb5a5a844183b46a39e9bc70b9deabba43) |
| EIP-3009 nonce | `0x9d50cc19d9da9f7290bdeaed811235f9f389fcc505032e8bc1e2c0f6190ec8b2`; `authorizationState = true` |
| Stellar source | [`8e8764b9…a4e079`](https://stellar.expert/explorer/testnet/tx/8e8764b9461d7b5ed47ec4a355fda11288a47e3b88be396623726b04a8a4e079); successful; source `GAWZ…W77D5` |
| GUID / duplicate check | GUID `0x36f9d91aed299a54829b56c3c9eb275e60c34326bda2402dbf499960fbab2281`; `consumedGuid = true`; one matching receiver event |
| Exact delivery | [`0x99afae66…c1a328`](https://sepolia.arbiscan.io/tx/0x99afae6629306b0fe6d1ed0a5289818f68c116b452d165f1e4ca0fc5a5c1a328); customer balance delta exactly `5,000,000,000,000 wei` (`0.000005 ETH`) |
| USDC collection gas | `102,896 × 20,096,000 = 2,067,798,016,000 wei` (`0.000002067798016 ETH`); relayer ended at `0.000097932201984 ETH` |
| Stellar expenditure | Quote cap `4,652,217` stroops (`0.4652217 XLM`); actual treasury debit `4,645,475` stroops (`0.4645475 XLM`) |
| Stellar fee breakdown | LayerZero native fee `4,613,540`; actual Stellar fee `31,935` (`31,835` resource + `100` inclusion); unused cap `6,742` stroops (`0.0006742 XLM`) |
| Treasury balance | Quote snapshot `19,945.9613652 XLM`; current `19,945.4968177 XLM`; delta matches actual expenditure |

The subsequent Standard payment was also independently reconciled:

| Evidence | Verified result |
| --- | --- |
| Route | Customer `0x728Ac67a12Ec81d931f1c0Cf1F04761A98aaC901` → merchant `0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4`, Arbitrum Sepolia native USDC |
| Exact transfer | [`0xcbb63930…fd5f0d9`](https://sepolia.arbiscan.io/tx/0xcbb639302904186766e42310353b01694c35d7b12c8a0c537bafad4f4fd5f0d9); successful; exactly `100` raw units (`0.000100 USDC`) |
| Merchant balance | `250,000` → `250,100` raw USDC; exact `0.000100 USDC` increase |
| Customer gas | `40,237 × 27,552,250 = 1,108,619,883,250 wei` (`0.00000110861988325 ETH`) |
| Customer remaining | `0 USDC`; `3,891,380,116,750 wei` (`0.00000389138011675 ETH`) |

The gasless receipt is persisted by the durable request ledger and the
browser request key; Activity now retrieves that request and exposes the
settled receipt, hashes, GUID and technical details. Standard completion is
archived under `tacenda:cctp:completed-history:v1`, which Activity already
loads and de-duplicates by destination transaction hash. The customer-facing
confirmation was observed after the Standard transaction; the local Activity
linkage and status API were independently verified, while a separate browser
rendering session was not available to the agent.

No sustainable cost recovery, automated treasury replenishment, production
key separation, trustless settlement or production readiness is demonstrated.

## Deferred customer-facing polish

The live evidence is preserved before these non-essential presentation changes:

- Refresh USDC and native balances automatically after successful gasless funding.
- Render small nonzero stablecoin balances as their actual amount rather than `$0.00`.
- Show actual network fees in completed payment receipts when the chain receipt exposes them.
- Keep the agreed animated loading indicator, verified backend-driven progress steps,
  plain-language status messages, no fake percentages, human-readable XLM values,
  expandable technical details, custodial Testnet disclosure, shared confirmation
  and receipt experience, duplicate-submission guard and reduced-motion behavior.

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

## Live funding verification

The approved preparation transfers were independently reconciled on Arbitrum
Sepolia before live acceptance.

| Role | Address / amount | Current evidence |
| --- | --- | --- |
| Existing Testnet funding source | `0x532647B5E7a59F53f531e0e2ae793db96C2aff98` | Post-funding: `18.545966 USDC`, `0.009879203982587 ETH` |
| Proof Stellar treasury | `GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5` | `19,945.9613652 XLM`; no transfer was needed |
| Service relayer / collection wallet | `0xfEDAa7982C5F42095CD0599A6EB62df4349e0d91` | Exactly `0.000100 ETH` received |
| Customer fixture | `0x728Ac67A12Ec81d931f1c0Cf1F04761A98aaC901` | Exactly `0 ETH`, `0.001100 USDC` |

Funding evidence:

- ETH transfer: `0x52a4f609f8a09719a04c6d1e36b3c380213370f9f2c399c7fe508e75b3cbb037`; success; actual fee `0.000000425075872 ETH`.
- USDC transfer: `0xbd6196138514f9e216ecb485f768f700575bc16687b6b9a1b21f653753ee1f66`; success; actual fee `0.000001367498 ETH`.

The live quote's expected and maximum treasury expenditure were both
`4,652,217` stroops = `0.4652217 XLM`. Its quoted components were `4,613,540`
native-fee stroops, `38,577` resource-fee stroops and `100` inclusion-fee
stroops. The final receipt used the same cap; the actual resource fee was
`31,835` stroops, so the treasury debit was `4,645,475` stroops. The earlier
customer-facing raw-stroops formatting and the earlier factor-of-ten report
remain documented as UI/documentation cleanup items.

The pre-acceptance customer-facing gasless review printed the raw value as
`4652134 stroops XLM`. Final UI cleanup must show `0.4652134 XLM` in the
primary review and retain the exact `4,652,134` stroops value in expandable
technical details.

## Historical pre-acceptance incidents and corrections — superseded by Live acceptance above

The following incident records describe unsigned or failed requests before the
successful request in the Live acceptance section. They remain useful for the
engineering history and fail-closed behavior, but their pending status must not
be read as the status of the later accepted request.

### Expired authorization incident and timing correction

The first customer signature attempt used request
`gasless-myazcg7t-a2ec5576a24e9`. Its server-issued EIP-3009 window was
`validAfter = 1798686208` and `validBefore = 1798686838` (03:13:58 UTC). The
request was created at `1798686238746` milliseconds (03:03:58 UTC). Historical
Arbitrum Sepolia blocks show chain time near the quote creation, with block
`342680500` at 03:04:14 UTC, so no material server/chain clock skew caused the
window. The collection preflight happened after the chain passed
`validBefore`, and Circle correctly reverted with `FiatTokenV2:
authorization is expired`.

The browser signs the exact `validAfter`, `validBefore`, recipient, value and
nonce supplied by the quote. The signature itself was not persisted and no
collection transaction was mined, so there is no on-chain signature payload to
decode; the failed calldata construction and contract revert identify the
stale window. The previous implementation reused an active quoted request for
the same customer until its 30-minute ledger-age limit, and the server did not
check the EIP-3009 `validBefore` against chain time before `eth_call`. This was
stale quote reuse plus authorization delay, not a balance problem, nonce
collision or customer/browser clock input.

Independent post-failure checks found customer `0.001100 USDC` and exactly
`0 ETH`, relayer `0.000100 ETH` and `0 USDC`, relayer nonce `0`, and
`authorizationState(customer, nonce) = false`. The treasury had no new
transaction and remained at `19,945.9613652 XLM`; no collection, Stellar source
or destination delivery hash exists. The failed request was explicitly
reconciled to `expired`.

The correction does not extend authorization validity. New quotes take their
`validAfter`/`validBefore` from the latest Arbitrum block timestamp. The UI
checks the wallet provider's latest chain timestamp before opening the signing
prompt. The server repeats the check before collection and requires 30 seconds
of remaining headroom; a stale or near-expiry unsigned request is expired and
must be replaced by a fresh quote. Regression coverage now includes expired
quotes, stale quote parameter binding and server/browser clock differences.

The fresh post-reconciliation request is `gasless-myb03wqj-aee254c46f2a` with
`0.001000 USDC` charge, `0.000005 ETH` delivery and a current maximum of
`4,652,174` stroops (`0.4652174 XLM`). It has no signature, collection hash or
Stellar transaction yet.

### Invalid-signature incident and correction

The next authorization attempt for `gasless-myb03wqj-aee254c46f2a` reached the
server, but the read-only `receiveWithAuthorization` preflight returned
`FiatTokenV2: invalid signature`. No collection transaction was broadcast: the
relayer nonce remains `0`, `authorizationState(customer, nonce)` is `false`,
and the request has no collection, Stellar-source or destination hash. The
request was later marked `expired` by the normal application status
reconciliation after its unsigned validity window elapsed; no local receipt,
transaction hash or success state was manually edited.

Independent deployed-contract checks for the exact request found:

- USDC name `USD Coin`, version `2`, chain ID `421614`, and verifying contract
  `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d`.
- On-chain `DOMAIN_SEPARATOR()`
  `0x85944e1292d007732838d6eadfa67589b78ffcededbd4df60488d0af251308bb`, equal
  to the local EIP-712 calculation.
- Correct primary type `ReceiveWithAuthorization` with fields
  `from`, `to`, `value`, `validAfter`, `validBefore` and `nonce`. The expected
  type hash is
  `0xd099cc98ef71107a616c4f0f941f04c322d8e254fe26b3c6668db87aae413de8`.
  The alternate `TransferWithAuthorization` type hash is different and is not
  used by Tacenda.
- Exact expected digest for the stored quote:
  `0xc33aa60f2400d8f17c84af7d9c48a262db115b3d444e274bb7c14070264b1535`.

A read-only control signature produced with the same domain, primary type and
  fields recovered the expected signer and reached the contract's balance
  check (`ERC20: transfer amount exceeds balance`) rather than `invalid
  signature`. This verifies the deployed domain, field order, digest and
  contract calldata path. The server previously passed `Number(parsed.v)`;
  viem returns only `yParity` for `v=0/1`, so the corrected path normalizes
  both `0/1` and `27/28` to contract `v=27/28` and preserves 32-byte `r`/`s`.

The exact OKX signature bytes from the failed attempt were not persisted, so
the specific wallet-side mismatch cannot be distinguished retrospectively
between stale client data, provider transformation or a wrong account. It is
not evidence of a domain, chain, contract, nonce-consumption or balance
problem. The corrected implementation now uses one shared typed-data builder,
checks the post-switch wallet chain, recovers the signer in the browser and
again on the server before `eth_call`, verifies the durable expected digest,
and checks the deployed domain separator before creating or collecting a
quote. Invalid signatures now fail closed before blockchain execution with
the recovered address; no signature is retried automatically.

Balances after the incident remain customer `0 ETH` / `0.001100 USDC`,
relayer `0.000100 ETH` / `0 USDC`, and Stellar treasury `19,945.9613652 XLM`.
No additional funding was requested or used. Because the browser bundle and
signing path changed, a hard refresh of the existing localhost tab is required
before creating a fresh quote or opening the OKX signature prompt. Browser
storage, wallets and credentials must not be cleared.

## Verification performed

- `npm run test:gasless`: **4/4** (including domain, digest, signer recovery,
  v/r/s normalization and post-switch chain checks)
- Existing Gas Station integration: **12/12**
- Gas Station route matrix: **4/4**
- UI workflow regression: **8/8**
- `npx tsc --noEmit`: pass
- `npm run build`: pass; all five gasless API routes were included
- `git diff --check`: pass
- Local page: HTTP 200
- Negative quote check against the existing nonzero-ETH customer correctly
  failed closed before creating a request or transaction.

Rendered browser inspection and live EIP-3009 authorization were pending at
this pre-acceptance checkpoint. They were superseded for the bounded Testnet
journey by the Live acceptance record at the top of this document, which has
the collection, Stellar source and exact delivery hashes. A separate fresh
browser rendering replay is still not claimed.

## Historical pre-acceptance blockers and persistent limitations

The first two bullets below describe the pre-acceptance proof setup. The
remaining bullets are persistent boundaries of the accepted Testnet design.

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
