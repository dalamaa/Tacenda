# Submission demo script and capture requirements

This script uses existing evidence first. It must not create new financial transactions during packaging. If a live browser capture is attempted later, use Testnet only, preserve the existing `localhost:3001` origin and obtain explicit authorization for every wallet prompt.

## Concise 2–3 minute recording cut

Use these exact screens and timing. The explorer links are historical evidence; they are not a request to repeat the transactions.

| Time | Screen | Action and narration |
| --- | --- | --- |
| 0:00–0:25 | Pay workspace | Show Pay / Receive / Vault. Say the two customer problems: fragmented balances and unnecessary public financial exposure. Point out that Standard is public and Private settles through Stellar. |
| 0:25–0:55 | Pay review | Show the fragmented funding review with Base Sepolia and Arbitrum Sepolia source rows, exact gross debit, fees, destination and payout identity. Do not submit. State that the `.500000` execution is historical and the final recipient was reused. |
| 0:55–1:20 | Private progress / receipt evidence | Open the preserved receipt or evidence ledger and trace the SPP deposit, withdrawal, outbound burn, Circle attestation and Base mint. State that Pay Privately has three completed historical variant journeys, while corrected-cap and Receive repeatability remain open. |
| 1:20–1:45 | Receive walkthrough | Show Client A and Client B's independent receiving G records. State that this is a controlled Testnet harness, not a live invoice preview, and that exact note lineage to the later spend is unproven. |
| 1:45–2:10 | Vault | Show only the private balance/note-count state after unlocking the preserved origin. Then show the private-only `.490000` evidence path and fresh payout signer. Never show the passphrase, seed, ciphertext or raw note opening. |
| 2:10–2:40 | Gas Station | Say: “Have stablecoins but no native gas? Tacenda uses Stellar to help you obtain the gas needed to spend your money.” Show customer-authorized XLM and bounded USDC collected by a relayer while Stellar treasury XLM funds LayerZero. State that LayerZero transports the refill and native ETH/tBNB is received. Link the acceptance evidence; do not imply BNB USDC Pay/Receive. |
| 2:40–3:00 | Architecture / limitations | Show the role-separation diagram. Close with why Stellar matters: it supplies confidential settlement, delegated receiving, protected Vault state and both accepted Gas Station delivery paths; CCTP alone would leave a public bridge/payment path. State Testnet, experimental SDK, partial gas preflight and correlation limitations. |

If the preserved browser profile is unavailable, replace the screen capture with the repository diagrams and linked historical explorer records and say “historical evidence” on screen. Do not present a simulator balance or a source screenshot as a live transaction receipt.

## Recommended demo order

1. Product orientation: Pay / Receive / Vault and supported-route boundary.
2. Private demo 1: historical `.130000 USDC` single-source settlement.
3. Private demo 2: historical `.500000 USDC` fragmented settlement.
4. Standard demo: historical `.1.000000 USDC` public fragmented settlement.
5. Private-only demo: historical `.490000 USDC` from private holdings.
6. Receiving evidence: Client A and Client B as a separate controlled walkthrough.
7. Gas Station: show XLM and bounded-USDC funding as two inputs to the same Stellar-powered LayerZero delivery, then show the native asset received.
8. Privacy and limitations: show role separation, public exit graph, P2 recipient reuse and unproven note lineage.

## Screen 1 — Product orientation

Show the public application at [`https://tacenda-theta.vercel.app/`](https://tacenda-theta.vercel.app/).

Narration:

> Tacenda is an everyday crypto payment application for people with stablecoins spread across supported chains. It offers a public Standard route and a Stellar-centered Private route, plus a Gas Station for customers who have stablecoins but lack destination gas. The customer sees destination, source fragments, fees, authorizations, progress and receipt evidence. Receive and Vault are separate customer actions; the invoice preview is intentionally unavailable rather than simulated.

Capture:

- full app shell with Pay / Receive / Vault navigation;
- supported Testnet route labels and no unsupported-chain claim;
- unavailable invoice preview state, if shown;
- public alias and commit/deployment reference in the recording description.

## Screen 2 — Historical private single-source `.130000`

Use the linked evidence; do not submit another transaction merely to reproduce it.

Narration:

> The first complete private route starts from Arbitrum Sepolia, crosses Circle CCTP into Stellar, deposits into the upstream Stellar Private Payments pool, withdraws to a fresh payout identity and returns through Stellar CCTP to Base. The merchant received exactly `.130000 USDC`. This is one of three completed Pay Privately variants; the corrected fragmented-cap category remains separately open.

Show the chain in this order:

1. Arbitrum burn `0x891acb89…`.
2. Stellar mint/forward `6bad974c…`.
3. SPP deposit `d5d5cac1…`.
4. SPP withdrawal `b0984a74…`.
5. Outbound Stellar burn `04fea03c…`.
6. Base destination mint `0x49f44a50…` and exact merchant credit.

## Screen 3 — Historical fragmented private `.500000`

Narration:

> The fragmented route uses one connected EVM wallet with balances on Base Sepolia and Arbitrum Sepolia. It is not two customer wallets. The two source burns net `.439934` and `.060368` on Stellar; the private withdrawal and destination mint settle exactly `.500000 USDC`.

Show:

- Base source burn `0x92f3402f…`;
- Arbitrum source burn `0x7a28c8c7…`;
- the two Stellar forwards and SPP deposits;
- SPP withdrawal `b9be3240…`;
- fresh payout and outbound burn `6087d46e…`;
- final Base `receiveMessage` `0x84a4c219…`.

Say the correction explicitly:

> The receipt is valid, but the final Base transfer credited `0xcF2648…265B4`, the same merchant address used by the Standard payment. It was not a fresh recipient. The historical five-percent Base utilization was also a strict-cap fail by two raw units; later integer correction tests do not rewrite that transaction.

## Screen 4 — Historical Standard `.1.000000`

Narration:

> Standard is a separate public payment method. Arbitrum CCTP moved `.582011 USDC` net to Base, the reviewed Base contribution was `.417989`, and one exact merchant transfer delivered `.1.000000 USDC`. No SPP, Vault or private note was involved.

Show the Arbitrum burn `0x6139bc59…`, Base mint `0x856203a0…` and merchant transfer `0x33669c70…`.

## Screen 5 — Historical private-only `.490000`

Narration:

> This is private-only spending from the reported browser-local Vault snapshot. SPP withdrew `.4900000 USDC` to a fresh payout identity, the payout identity signed the Stellar CCTP burn, and the Base destination mint credited exactly `.490000 USDC`. The primary note owner was not the burn signer.

Show:

- SPP withdrawal `3ab2c316…`;
- allowance `a870558a…`;
- Stellar burn `55f9f1d3…`;
- Circle Iris attestation;
- Base mint `0xfaba5d75…`.

Say the limitation:

> The deposits and this private-only spend are separately verified. The available evidence does not prove that specific Client A/B notes funded this exact withdrawal; the reported `.4998040` balance is `.0000040` above the two-deposit expectation.

## Screen 6 — Receiving walkthrough, separate evidence

Use [`/receive-test`](https://tacenda-theta.vercel.app/receive-test) only as a controlled Testnet harness. Do not describe it as a general invoice product.

Show Client A and Client B records:

- Client A: Base burn `.200026`, Stellar forward `.200000`, receiving G `GCQTZT…`, deposit `2b053993…`.
- Client B: Arbitrum burn `.300039`, Stellar forward `.300000`, receiving G `GD2XLL…`, deposit `b3486563…`.

Narration:

> Each payer reaches an independent receiving G. The delegated SPP deposit binds the primary note owner while the receiving G signs the public deposit. Client B is Arbitrum Sepolia. These records prove two receiving deposits, not a complete note-lineage-to-spend journey.

## Screen 7 — Gas Station, two inputs and one Stellar-powered delivery

Show the Gas Station review or the repository architecture diagram. Do not
start a new refill for the recording.

Narration:

> Have stablecoins but no native gas? Tacenda uses Stellar to help obtain the gas needed to spend them. The customer can authorize XLM directly from a Stellar wallet, or authorize a bounded USDC charge that the relayer collects. In both cases the Stellar source or treasury funds the LayerZero message with XLM. LayerZero is the transport, and native ETH or tBNB is what reaches the destination. The accepted XLM-funded Arbitrum and BNB workflows and the limited USDC-funded Arbitrum workflow are linked in the evidence package.

Immediately state the boundary:

> The USDC branch is custodial, non-atomic and Testnet-only. BNB native refill evidence does not enable BNB USDC Pay or Receive. The customer does not need to hold XLM or USDC on Stellar for the USDC branch, but the service treasury does use XLM.

## Required screenshots

Capture the following from the actual browser session or mark the item “not captured”; do not substitute a build log for a rendered screenshot.

| Priority | Screenshot | Required content |
| --- | --- | --- |
| P0 | Public app orientation | Pay / Receive / Vault shell, supported Testnet markers, no console overlay. |
| P0 | Private payment review | Merchant, amount, source chains, gross debit, CCTP/SPP fees, payout identity, expected confirmations and privacy limits. |
| P0 | Standard review | Standard label, one exact merchant transfer, CCTP contribution and no private-route claim. |
| P0 | Receiving harness | Client A/B source wallet and chain labels, independent receiving identities, note-owner binding and stage status. Redact secrets. |
| P0 | Vault | Private balance/note count and freshness/status only; never show passphrase, ciphertext, secret, seed or raw note openings. |
| P1 | Progress state | Submitted/observed/attestation/deposit/withdrawal/settled or an honest recoverable failure state. |
| P1 | Explorer evidence | One screenshot per completed demo, with URL/hash visible and amount/recipient legible. |
| P1 | Responsive layout | 1440×900, 1280×800, 1024×768 and mobile natural-scroll views; check action visibility and no clipping. |
| P1 | Clean-console run | Browser console through unlock, Pay/Vault navigation, receiving view and refresh; explicitly identify unresolved SDK/provider errors. |

## Ready-to-paste submission descriptions

### Product

Tacenda is an everyday crypto payment application for consumers, freelancers, remote workers and independent businesses who use stablecoins across chains. It makes fragmented balances usable for one payment and routes the Private option through Stellar confidential settlement, while preserving a separate Standard public payment method. Receive and Vault extend the same model: Stellar receiving infrastructure can use an independent identity, and Stellar private holdings can be spent through a fresh payout identity. When stablecoins lack destination gas, Stellar also powers both the direct-XLM and bounded-USDC Gas Station delivery paths.

### Innovation

Tacenda extends Stellar's usefulness to customers whose stablecoins remain on other supported networks. Circle CCTP transports USDC into Stellar private settlement; SPP and confidential-token infrastructure provide protected state; and the Gas Station uses Stellar-funded XLM delivery through LayerZero whether the customer pays the refill with XLM or bounded USDC. Tacenda's original work is the payment workflow around those upstream primitives: exact fragment/fee accounting, provider and amount binding, independent receiving and payout roles, recoverable transaction stages, duplicate prevention and evidence that distinguishes private settlement from public Standard settlement. It does not claim to have invented SPP, Confidential Tokens, CCTP, Soroban or LayerZero.

### Market fit

People can hold enough money and still struggle to pay because value is split across chains or because the destination wallet lacks native gas. They can also expose unnecessary financial history when a payment is made on a public ledger. Tacenda targets ordinary crypto payment use—paying a merchant, receiving money, spending protected value or obtaining destination gas—without requiring the merchant to create a Tacenda account. Stellar is useful here even when the customer's USDC is external: CCTP reaches Stellar for Private settlement, and the USDC-funded Gas Station branch does not require the customer to hold XLM or USDC on Stellar. The current submission is Testnet-only; the USDC payment configuration covers Ethereum Sepolia, Base Sepolia and Arbitrum Sepolia, while the native Gas Station also has accepted Arbitrum and BNB Testnet routes.

### Technical honesty

The submission includes independently linked historical transactions and automated-test evidence, but does not claim universal anonymity, production readiness, complete unlinkability, seed-phrase-only recovery, three-run completion for corrected fragmented or Receive Privately, or a fully proven receiving-to-spend journey. Pay Privately has three completed historical variant journeys. The P2 recipient reuse, historical strict-cap fail, partial gas preflight, browser-local recovery and experimental SDK limitations are disclosed.

### One-sentence product description

Tacenda is an everyday crypto payment application that makes fragmented stablecoin balances easier to spend and receive more privately by routing its Private payment path through Stellar confidential settlement.

### Short product description

Tacenda helps consumers, freelancers, remote workers and independent businesses pay or receive stablecoins when their funds are spread across chains or when a public payment would expose unnecessary financial history. Pay offers a public Standard route or a Stellar-centered Private route; Receive and Vault support independent receiving identities and spending private holdings. The current submission is Testnet-only and supports Base Sepolia, Arbitrum Sepolia and Stellar Testnet.

### Full product description

Tacenda is an everyday crypto payment application, not merely a bridge, wallet or privacy pool. It addresses two customer frustrations: having enough money but struggling to spend it because balances are fragmented across blockchains, and exposing more financial information than necessary when paying or receiving on public ledgers. A connected wallet can discover supported Ethereum Sepolia, Base Sepolia and Arbitrum Sepolia USDC, allocate exact source fragments and choose a Standard public payment or a Private payment. The Private route uses Circle CCTP for transport, Stellar Private Payments and confidential state for settlement, and a fresh app-managed payout identity for the public exit. Receive and Vault cover independent receiving identities and spending existing private holdings. Tacenda reduces a direct funding-to-payout edge; it does not claim anonymity or universal unlinkability.

### Stellar technology usage

Tacenda uses Stellar Testnet as the central confidential settlement layer and as the funding infrastructure for accepted Gas Station delivery. Circle CCTP moves supported USDC into and out of Stellar; Stellar Private Payments supplies the upstream private pool, note deposit/withdrawal flow and delegated receiving boundary; OpenZeppelin Confidential Tokens supplies the separate confidential-token foundation, browser proving and event recovery; LayerZero transports native gas after the Stellar source/treasury funds the message with XLM. The customer may pay that refill with direct XLM or bounded USDC, but native ETH/tBNB is what arrives. Tacenda's original contribution is the application orchestration around these upstream systems: exact fragmented funding and fee accounting, provider and amount binding, independent receiving and payout roles, recoverable stages, duplicate prevention and evidence-first receipts. Tacenda does not claim to have invented CCTP, Stellar Private Payments, Confidential Tokens, Soroban or LayerZero.

### Working product evidence

The repository contains independently reconciled historical Testnet evidence for a `.130000` private payment, a `.500000` Base-plus-Arbitrum fragmented private payment, a `1.000000` Standard payment, a `.490000` private-only withdrawal, separate Client A/B receiving deposits and Gas Station customer workflows. The transaction ledger links source debits, Circle fees, Stellar operations, destination credits, contracts, hashes, explorers and implementation commits. Targeted route, accounting, smart-account and external-wallet tests pass at the documented checkpoint. Current browser screenshots, corrected-fragmented repeatability, complete Receive checkout repeatability and a complete receiving-to-spend lineage remain unverified.

### Code quality

Tacenda uses pinned upstream versions, integer raw-unit accounting, fail-closed route validation, wallet/provider/network binding, persisted stage recovery, duplicate destination-mint prevention, encrypted browser-local identities and focused regression tests. The source separates simulator state from live Testnet state and documents unsupported routes. Gas preflight is partial, upstream privacy SDKs are experimental and the staged contract experiment is excluded from the documentation-only submission commit.

### Current limitations

Tacenda is Testnet-only and the USDC payment configuration covers Ethereum Sepolia, Base Sepolia and Arbitrum Sepolia through Stellar Testnet. The invoice preview is unavailable, the receiving walkthrough is a controlled harness, the `.500000` historical recipient was reused from the Standard route, the historical strict five-percent cap failed by two raw units, BNB stablecoin Pay/Receive is unsupported, gas awareness is incomplete, and browser-local encrypted identity recovery is not cross-device recovery. Public addresses, amounts, timing, CCTP burn/mint and pool activity remain correlation risks. No complete anonymity, universal unlinkability, production readiness, seed-phrase-only recovery or three-run completion claim for the open categories is made.
