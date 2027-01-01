# Tacenda architecture and privacy boundary

Tacenda is a functional payment application, not a marketing-only demo. The primary interaction is the payment review and authorization boundary; protocol details are secondary and should be progressively disclosed to judges.

## Supported Private route

```mermaid
flowchart LR
  W[One connected EVM wallet\nBase Sepolia and/or Arbitrum Sepolia USDC]
  P[Raw-unit planner\nsmallest-first / cap / fee / review binding]
  B[Circle CCTP burn\nsource chain]
  M[Stellar CCTP mint + forward\nStellar Testnet domain 27]
  R[SPP receiving/funding account\noptional delegated receiving G]
  N[SPP private pool\nencrypted notes / pool fee]
  O[Primary note owner\nprivate holdings]
  Q[Fresh payout G\nprepared per payment]
  X[Stellar CCTP outbound burn]
  A[Circle attestation + destination mint]
  C[Merchant / recipient\nBase or Arbitrum address]

  W --> P --> B --> M --> R --> N --> O
  O --> Q --> X --> A --> C
```

The final destination mint is an external-chain public event. “Private” refers to the confidential settlement state and signer/ownership separation, not to total invisibility of the payment graph.

## Pay customer-state boundary

The reviewed execution plan is the source of customer progress. Each selected
source becomes one ordered operation, followed by private settlement or merchant
delivery as applicable. The Pay UI persists that order and exposes the current
operation plus internal authorization, submission, confirmation and
cross-chain-delivery stages. Recovery resumes the saved plan and does not invent
a new stage sequence.

Unlocking the private Vault is separate from authorizing it as a funding source:
fresh Pay drafts exclude the Vault until the customer selects it, while active
reviewed plans retain their exact source snapshot and utilization caps. Recovery
metadata is shown only for an unfinished or orphaned payment, not as a permanent
diagnostic panel in the normal workspace.

## Standard route

```mermaid
flowchart LR
  W[One connected EVM wallet\nsource balances]
  P[Fee-aware fragmented plan]
  B[Off-destination CCTP burn]
  M[Destination mint to connected wallet]
  T[One exact USDC transfer]
  C[Merchant]
  W --> P --> B --> M --> T --> C
```

Standard deliberately does not use SPP, the Vault or confidential notes. It is a public payment method and should be described separately in a submission.

## Gas Station — two customer assets, one Stellar-powered delivery path

The customer problem is ordinary: stablecoins can be spendable in principle but
the destination chain still requires native gas. Tacenda separates four things
that are easy to conflate: the asset the customer authorizes, the infrastructure
that funds and initiates delivery, the transport protocol and the native asset
received at the destination.

```mermaid
flowchart LR
  X[Customer authorizes XLM
  from Stellar wallet]
  U[Customer authorizes bounded USDC
  EIP-3009 charge]
  R[Relayer collects USDC]
  S[Stellar source / treasury
  funds LayerZero with XLM]
  L[LayerZero transport]
  V[Value-bearing receiver
  trusted peer + GUID consumption]
  N[Native gas delivered
  ETH or tBNB]
  P[Customer continues Pay
  or native transfer]

  X --> S
  U --> R --> S
  S --> L --> V --> N --> P
```

The direct-XLM path is customer-funded: the customer authorizes XLM from a
Stellar wallet. The USDC path is customer-funded only in the payment-asset
sense: the customer authorizes a bounded USDC charge, the relayer collects that
charge, and the Stellar treasury funds the LayerZero delivery using XLM. Thus
both paths are Stellar-funded cross-chain gas delivery, even though only one
asks the customer to authorize XLM. LayerZero is the transport; native ETH on
Arbitrum or native tBNB on BNB is the received asset.

The accepted receiver binds the destination recipient and amount, consumes the
GUID once and forwards the native value atomically. The USDC branch is a
limited Testnet service boundary: collection and delivery are separate,
custodial and non-atomic. The customer does not need to hold XLM or already
hold USDC on Stellar for the USDC branch. BNB native refill evidence does not
enable BNB USDC Pay/Receive.

Evidence: [`GAS_STATION_CUSTOMER_ACCEPTANCE.md`](GAS_STATION_CUSTOMER_ACCEPTANCE.md)
for the XLM-funded Arbitrum and BNB workflows, and
[`GASLESS_USDC_IMPLEMENTATION_2026-12-30.md`](GASLESS_USDC_IMPLEMENTATION_2026-12-30.md)
for the bounded USDC collection, Stellar treasury debit, LayerZero delivery
and subsequent Standard payment.

## Ordinary payment, direct burner and Tacenda Private payment

This comparison is a claim boundary. “Direct burner” describes the common privacy pattern and the historical failure mode that motivated the independent payout role; it is not presented as a separate Tacenda product capability.

```mermaid
flowchart LR
  subgraph O[Ordinary public payment]
    OW[Primary wallet] --> OT[Public transfer] --> OC[Merchant]
  end

  subgraph B[Directly funded burner]
    BW[Primary wallet] --> BB[Funded burner] --> BC[Merchant]
  end

  subgraph T[Tacenda Private payment]
    TW[Fragmented source wallet] --> TC[CCTP transport]
    TC --> TS[Stellar SPP private state]
    TS --> TP[Independent fresh payout G]
    TP --> TX[Stellar CCTP exit] --> TM[Merchant]
  end
```

| Pattern | Publicly visible | Privacy boundary | Tacenda status |
| --- | --- | --- | --- |
| Ordinary public payment | Funding wallet, amount, timing and merchant | None beyond the chain's normal account model | Verified Standard route |
| Directly funded burner | Funding-to-burner funding edge plus the exit | A fresh address alone does not remove the deterministic funding edge | Historical failure mode / comparison |
| Tacenda Private payment | Source burns, Stellar arrival/exit, payout G, destination amount and timing | SPP confidential state and separation of note owner from withdrawal signer | Five distinct completed historical Pay Privately journeys are verified; one corrected-cap execution is verified, while repeatability remains open |

The distinction matters: Tacenda's contribution is the payment orchestration and role separation around upstream protocols. It does not claim that a burner address, SPP or confidential tokens provide complete anonymity.

## Receive Privately route

```mermaid
flowchart LR
  E[External payer\nEthereum / Base / Arbitrum]
  C[CCTP burn + attestation]
  F[Stellar forwarder]
  G[Independent receiving G\npublic signer]
  D[Delegated SPP deposit]
  O[Primary note owner\nencrypted note recipient]
  E --> C --> F --> G --> D --> O
```

The receiving G is not the primary note owner. Client A and Client B prove this public deposit boundary on Testnet. They do not, by themselves, prove that the exact notes later funded the `.490000` withdrawal.

### Receive #1 accepted execution

The preserved Receive #1 request completed the full customer graph:

```mermaid
sequenceDiagram
  participant P as Base payer
  participant C as Circle CCTP
  participant G as Independent receiving G
  participant S as Stellar SPP pool
  participant V as Protected Vault note owner

  P->>C: Burn 0.050006 USDC
  C->>G: Mint/forward 0.050000 USDC
  G->>S: Public SPP input 0.050000 USDC
  S-->>V: Protected note amount 0.0499000 USDC
```

The source burn, Stellar mint/forward and shielding transaction are
`0x868751edaafc0340c5154f625a5446ad018f4aee6fb655a17a43c1ca6718412f`,
`2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117` and
`137ed2e6dc923a269b2b319a4dc29c7b46a3b5bececc91514c794d132b904a86`.
The shielding XDR records `ext_amount=0.0500000` and
`public_amount=0.0499000`; the difference is the deployed `0.0001000 USDC`
SPP pool fee. The receiving G's public USDC balance is zero after shielding,
and its account history contains one shielding transaction after the arrival.
The request and Activity record persist all three hashes as `complete`.

The manual acceptance opened the Vault first, then returned to Receive and
shielded the existing arrival. The direct Receive inline unlock still reports
a saved withdrawal-signer inconsistency in this browser state. That is a
documented UX/recovery boundary, not a reason to create a replacement signer,
weaken withdrawal authorization or rerun the payer leg.

## Spending existing private holdings

```mermaid
flowchart LR
  N[Existing private notes<br/>SPP Vault] --> U[Vault unlock and note sync]
  U --> W[Private withdrawal proof]
  W --> P[Fresh payout G<br/>withdrawal signer]
  P --> B[Stellar CCTP burn]
  B --> I[Circle attestation]
  I --> M[Destination-chain mint]
  M --> C[Requested recipient]
```

Private note contents and the encrypted local identity are not public. The withdrawal, payout G, Stellar burn, attestation, destination mint, amount and timing remain public. The `.490000` private-only execution proves this path from the preserved Vault snapshot; the available evidence does not prove that Client A/B's particular receiving notes were the exact notes spent.

## Role separation

| Role | Customer meaning | Publicly observable boundary |
| --- | --- | --- |
| Connected EVM wallet | Holds fragmented source USDC and authorizes source approvals/burns or Standard transfers | Wallet address, chain, balance changes, approvals, burns and timing |
| Primary note owner | Owns the private note state | SPP account/pool relationships and any public operations it signs remain observable |
| Receiving G | Receives a payer’s CCTP forward and signs delegated public deposit | G address and deposit operation are public |
| Fresh payout G | Signs private withdrawal/outbound CCTP for a payment | Payout G, burn, timing and destination remain public |
| Destination relayer | Pays native gas for open CCTP `receiveMessage` where configured | Relayer transaction sender is public; it does not hold customer principal |
| Merchant / recipient | Receives final public USDC credit | Address and amount are public; P2 reused the Standard merchant address |

## Privacy exposure classification

| Link | Exposure | Why |
| --- | --- | --- |
| Source wallet → source CCTP burn | Direct | EVM transaction sender and amount are public. |
| CCTP burn → Stellar arrival | Deterministic | Circle message domains, amount, timing and forwarder graph link the movement. |
| Receiving G → SPP deposit | Direct | Public Stellar account and pool call are observable. |
| Note owner → private note | Protocol-private state with public pool event envelope | Note contents/ownership are protected by the protocol state, but pool activity and timing are public. |
| Private withdrawal → payout G | Public transaction boundary | The payout signer and pool operation are public, even if the note opening is private. |
| Payout G → destination recipient | Deterministic/probabilistic correlation | CCTP message, amount and timing produce a public exit graph; fresh identity reduces one signer edge but does not erase the graph. |
| Historical wallet graph → fresh payout | Probabilistic | Reused funding, timing, operational fingerprints or later payout use can contaminate separation. |
| Invoice reuse | Potentially direct | Reusing an invoice/receiving address can create a deterministic customer graph; current invoice preview is unavailable and does not create evidence. |

## Recovery and authorization sequence

```mermaid
sequenceDiagram
  participant U as Customer
  participant A as Tacenda
  participant W as EVM/Stellar wallet
  participant C as CCTP/SPP
  participant R as Recovery record

  U->>A: Enter positive six-decimal amount and destination
  A->>A: Quote fees, allocate raw units, bind account/provider/chain
  A->>U: Show sources, gross debit, fees, expected confirmations
  U->>W: Authorize exact approval/burn/transfer
  W-->>A: Hash immediately; receipt observer tracks submitted/pending/reverted
  A->>R: Persist confirmed stage and immutable hash
  A->>C: Wait for attestation / sync / private stage
  C-->>A: Confirm mint, deposit, withdrawal or nonce state
  A->>R: Persist next checkpoint
  A-->>U: Exact receipt or recoverable stage-specific error
```

The current code protects against stale reviewed balances, provider/account/network changes and duplicate destination minting. It does not establish atomicity across multiple independent chains and Stellar operations.

## What disappears if Stellar is removed

- SPP private pool deposits, notes, delegated receiving signer and private withdrawal disappear.
- The fresh payout signer no longer provides the observed Stellar-side separation.
- Confidential token state and its Soroban proof/recovery foundation disappear.
- The approved Private route cannot be replaced by direct EVM settlement without changing the product’s privacy claim.
- Standard CCTP payments can still exist as a separate public route, but they are no longer Tacenda’s private settlement architecture.
- The approved Stellar-funded Gas Station path also disappears. LayerZero can exist independently, but the accepted source/treasury path that funds these customer gas deliveries with XLM is gone.
