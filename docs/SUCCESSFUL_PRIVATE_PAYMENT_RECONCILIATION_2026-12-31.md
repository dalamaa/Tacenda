# Independent successful private payment reconciliation — 2026-12-31

Status: **REAL AND VERIFIED for the public Testnet settlement graph; Vault
note-level debit remains application-confirmed rather than publicly
observable.**

Independent audit observation time: `2027-01-01T03:59:14.344Z` UTC. The
latest Arbitrum balance/log observation used below was block `343027599` at
`2027-01-01T04:00:01Z` UTC. All investigation was read-only. No wallet
signature, approval, transfer, allowance revocation, storage reset, identity
replacement or deployment was performed.

## Executive summary

The successful customer record is Payment `1798772061625`, not historical
Payment #2 (`1798760188181`). The preserved `http://localhost:3001` Tacenda
origin contains the completed Activity record, its immutable source receipts,
the fresh payout identity and the `settled` progress state.

Independent Base Sepolia, Arbitrum Sepolia, Circle Iris and Stellar Horizon
reads establish this sequence:

`Base + Arbitrum USDC burns → Circle-attested Stellar arrivals → two public
SPP deposits → private SPP settlement/payout → fresh Stellar payout burn →
Arbitrum receiveMessage mint`.

The final Arbitrum USDC `Transfer` event independently credits the specified
merchant with exactly `0.500000 USDC`. The public source debits are exactly
`0.377235` Base and `0.122649` Arbitrum. The persisted customer plan records a
`0.000480 USDC` Private Vault contribution. That Vault amount is necessary and
accounting-consistent after public source fees and SPP fees, but the encrypted
note debit itself is not exposed by the public chain and cannot be independently
attributed to a specific note from these records.

## Payment identity

| Field | Verified value | Evidence class |
| --- | --- | --- |
| Payment ID | `1798772061625` | Persisted Activity record at `http://localhost:3001`; local `startedAt` converts to `2027-01-01T02:54:21.625Z` UTC. |
| Historical orphan excluded | `1798760188181`, payout ending `…ZH4J` | Separate cancelled-history record; not used for any hash below. |
| Merchant | `0xC50E5C1B7f5915F96852e50Eb6Ad52C8880A475A` | Persisted receipt and final Arbitrum mint event. |
| Destination | Arbitrum Sepolia | Persisted receipt, Circle outbound message and destination receipt. |
| Settlement mode | Private Pay through Stellar SPP | Persisted receipt and public SPP/CCTP graph. |
| Funding wallet | `0x532647B5E7a59F53f531e0e2ae793db96C2aff98` | Persisted source records and both EVM burn `from` fields. |
| SPP public funding identity / protected note owner | `GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX` | Persisted plan; both Stellar arrivals and deposits. |
| Fresh payout / withdrawal signing identity | `GAPNV5XLMV3U2BVV4PFMS6H2GOL23CC6RKY6ZDPHZAASEISEX37M553V` | Persisted payout metadata; SPP payout and outbound burn source. |
| Final application status | `settled`; local `completedAt` `2027-01-01T02:56:30.377Z` UTC | Persisted Activity record. Blockchain timestamps below are authoritative for settlement events. |

The preserved browser LevelDB at the correct origin contains
`tacenda:cctp:completed-history:v1` and the Payment `1798772061625` record,
including the `planSnapshot`, external source hashes, Stellar settlement hash,
destination hash, payout identity and `settled` progress. The inspection was
read-only; the preserved customer storage and identities were not changed.

## Chronological on-chain timeline

All EVM amounts use the native six-decimal USDC contracts. Stellar USDC uses
seven decimal places. Explorer links contain full transaction hashes.

| UTC event time | Event / network | Block or ledger | Transaction hash and evidence | Amount / status |
| --- | --- | ---: | --- | --- |
| 2027-01-01 02:53:48Z | Fresh payout account creation / Stellar Testnet | Ledger `6549673` | [`63b2d0efefc7f9dd38986020e3be88933c54c8cca33f122ea402be784ff84fe3`](https://stellar.expert/explorer/testnet/tx/63b2d0efefc7f9dd38986020e3be88933c54c8cca33f122ea402be784ff84fe3) | `GAPNV5…M553V` created with `10,000.0000000 XLM`; confirmed. |
| 2027-01-01 02:53:53Z | Payout USDC trustline / Stellar Testnet | Ledger `6549674` | [`7f7fb1aab2f434267849e2a5c92c595cc004cace8e788c0b71c96441dbff5e83`](https://stellar.expert/explorer/testnet/tx/7f7fb1aab2f434267849e2a5c92c595cc004cace8e788c0b71c96441dbff5e83) | USDC trustline established; confirmed. |
| 2027-01-01 02:54:42Z | Base USDC approval | Base block `79251069` | [`0x99b5c1e50c60e733a66ecbc18b7a7cd5d39c81cae8d35827ba1e773e4471877a`](https://sepolia.basescan.org/tx/0x99b5c1e50c60e733a66ecbc18b7a7cd5d39c81cae8d35827ba1e773e4471877a) | `377235` raw units (`0.377235 USDC`) approved to Circle TokenMessenger; confirmed. |
| 2027-01-01 02:54:50Z | Base CCTP source burn | Base block `79251110` | [`0xa2d9b1e0b0b55e394a54b3b5a252b710d8a8637035be8dbebc9642e6e0838b67`](https://sepolia.basescan.org/tx/0xa2d9b1e0b0b55e394a54b3b5a252b710d8a8637035be8dbebc9642e6e0838b67); [Circle Iris message](https://iris-api-sandbox.circle.com/v2/messages/6?transactionHash=0xa2d9b1e0b0b55e394a54b3b5a252b710d8a8637035be8dbebc9642e6e0838b67) | `0.377235 USDC` burned; Circle fee `0.000049 USDC`; Iris status `complete`; net Stellar amount `0.377186 USDC`. |
| 2027-01-01 02:55:03Z | Base CCTP arrival / Stellar Testnet | Ledger `6549688` | [`69075c8b426a7cb73bdc23f0d1d51fad1b2df9600bfdb3d22427e9ffd5fa3454`](https://stellar.expert/explorer/testnet/tx/69075c8b426a7cb73bdc23f0d1d51fad1b2df9600bfdb3d22427e9ffd5fa3454) | `0.3771860 USDC` minted/forwarded to `GBWR…XAFX`; Horizon confirmed. |
| 2027-01-01 02:55:13Z | Base SPP deposit / Stellar Testnet | Ledger `6549690` | [`e81119206917f5cb7898006442cd0db305b3d3ce0029a4338c48e25ae7d59f0c`](https://stellar.expert/explorer/testnet/tx/e81119206917f5cb7898006442cd0db305b3d3ce0029a4338c48e25ae7d59f0c) | Public transfer `0.3771860 USDC` from funding G to SPP pool; persisted SPP fee `0.0001000 USDC`; confirmed. |
| 2027-01-01 02:55:25Z | Arbitrum CCTP source burn | Arbitrum block `343012579` | [`0x944a2e9279ab7a87f35884065de436a94e1d8081cee346ace4c01c01d978b706`](https://sepolia.arbiscan.io/tx/0x944a2e9279ab7a87f35884065de436a94e1d8081cee346ace4c01c01d978b706); [Circle Iris message](https://iris-api-sandbox.circle.com/v2/messages/3?transactionHash=0x944a2e9279ab7a87f35884065de436a94e1d8081cee346ace4c01c01d978b706) | `0.122649 USDC` burned; Circle fee `0.000015 USDC`; Iris status `complete`; net Stellar amount `0.122634 USDC`. No new Arbitrum approval transaction occurred for this payment. |
| 2027-01-01 02:55:38Z | Arbitrum CCTP arrival / Stellar Testnet | Ledger `6549695` | [`c91385237fa293b7324824cff97a8b1871ced15aadfd28a899fc4fe940a46b0a`](https://stellar.expert/explorer/testnet/tx/c91385237fa293b7324824cff97a8b1871ced15aadfd28a899fc4fe940a46b0a) | `0.1226340 USDC` minted/forwarded to `GBWR…XAFX`; Horizon confirmed. |
| 2027-01-01 02:55:48Z | Arbitrum SPP deposit / Stellar Testnet | Ledger `6549697` | [`27f3e80ee1ed51ddabf9ec839bf653d1adcc07c27f2ea8a13584c369c8913ac9`](https://stellar.expert/explorer/testnet/tx/27f3e80ee1ed51ddabf9ec839bf653d1adcc07c27f2ea8a13584c369c8913ac9) | Public transfer `0.1226340 USDC` from funding G to SPP pool; persisted SPP fee `0.0001000 USDC`; confirmed. |
| 2027-01-01 02:55:58Z | SPP private settlement/proof invoke / Stellar Testnet | Ledger `6549699` | [`e0cc81ebf7b20dd8bb074705082ca1ec4acfcd3fbe21e674223e43751ed62080`](https://stellar.expert/explorer/testnet/tx/e0cc81ebf7b20dd8bb074705082ca1ec4acfcd3fbe21e674223e43751ed62080) | Application persisted this as the private settlement transaction. Horizon shows a successful contract invocation and no public USDC asset delta; encrypted note/proof details remain private. |
| 2027-01-01 02:56:08Z | SPP payout transfer / Stellar Testnet | Ledger `6549701` | [`a00ecb7171e8c899776bf97f6c1823727908db2c06b0bb21b8c84cf271ab972b`](https://stellar.expert/explorer/testnet/tx/a00ecb7171e8c899776bf97f6c1823727908db2c06b0bb21b8c84cf271ab972b) | SPP pool publicly transferred exactly `0.5000000 USDC` to fresh payout G; confirmed. Persisted withdrawal fee `0.0001000 USDC`. |
| 2027-01-01 02:56:13Z | Payout SAC authorization / Stellar Testnet | Ledger `6549702` | [`663189c21514e27cde9a2866d0aedb30cfbd0888351ac8bcb78e2106aae5c2a2`](https://stellar.expert/explorer/testnet/tx/663189c21514e27cde9a2866d0aedb30cfbd0888351ac8bcb78e2106aae5c2a2) | Successful confidential-USDC `approve` invoke from payout G; confirmed. |
| 2027-01-01 02:56:18Z | Stellar outbound CCTP burn | Ledger `6549703` | [`69c6256b0f7362b34b801c709a5e441168187ea56f470aafce90228fe7096d5c`](https://stellar.expert/explorer/testnet/tx/69c6256b0f7362b34b801c709a5e441168187ea56f470aafce90228fe7096d5c); [Circle Iris message](https://iris-api-sandbox.circle.com/v2/messages/27?transactionHash=69c6256b0f7362b34b801c709a5e441168187ea56f470aafce90228fe7096d5c) | Payout G transferred/burned `0.5000000 USDC`; Iris status `complete`, outbound Circle fee `0`; confirmed. |
| 2027-01-01 02:56:29Z | Arbitrum destination `receiveMessage` / merchant mint | Arbitrum block `343012826` | [`0xddb8b9371d142de0d26166da38fcf8f02051ae8110bd5f479a478d5b4ee94e4b`](https://sepolia.arbiscan.io/tx/0xddb8b9371d142de0d26166da38fcf8f02051ae8110bd5f479a478d5b4ee94e4b) | Circle relayer `0xfedaa7982c5f42095cd0599a6eb62df4349e0d91` submitted the receipt; USDC `Transfer` mint of exactly `500000` raw units (`0.500000 USDC`) to the merchant; confirmed. |

## Before-and-after balance reconciliation

Balances are not fabricated when the required historical state is unavailable.
The Base pre/post snapshots are direct block-tagged RPC reads. Arbitrum's
public RPC exposed the historical native balance and allowance but pruned the
historical USDC `balanceOf` state; the persisted Activity record supplies the
reviewed starting USDC value, while the ending value is a current read paired
with a no-post-burn USDC-transfer scan and unchanged source nonce.

| Wallet / role | Network and token | Immediately before | After final relevant event | Actual change | Evidence status |
| --- | --- | --- | --- | --- | --- |
| Funding wallet `0x5326…ff98` | Base Sepolia USDC `0x036CbD53842c5426634e7929541eC2318f3dCF7e` | `7.544715 USDC` at block `79251068`, `2027-01-01T02:54:42Z`; native `0.008995306382712954 ETH` | `7.167480 USDC` at block `79251110`, `2027-01-01T02:54:50Z`; native `0.008994262354307553 ETH` | USDC debit `0.377235`; native decrease `1,044,028,405,401 wei` | **REAL AND VERIFIED** by block-tagged RPC and receipt/event data. |
| Funding wallet `0x5326…ff98` | Arbitrum Sepolia USDC `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d` | Reviewed plan: `18.545966 USDC`; historical USDC balance call unavailable. Native `0.009879203982586999 ETH` at block `343012578`, `2027-01-01T02:55:25Z`; allowance `0.617914 USDC`. | `18.423317 USDC` at latest checked block `343027599`, `2027-01-01T04:00:01Z`; native `0.009876571900475000 ETH`; current allowance `0.495265 USDC`; source nonce advanced only through burn nonce `13` to next nonce `14`. | USDC debit `0.122649`; allowance decrease `0.122649`; native decrease `2,632,082,112,000 wei` | USDC starting point **APPLICATION-CONFIRMED, HISTORICAL RPC UNKNOWN**. Ending state and no post-burn transfer are independently checked. |
| Protected SPP/Vault owner `GBWR…XAFX` | Stellar Testnet USDC issuer `GBBD47IF…L5` and encrypted private notes | Public pre-arrival USDC balance and encrypted note balance unavailable from the public ledger. Persisted plan records eligible Vault balance `0.009603 USDC` and Vault contribution `0.000480 USDC`. | Public funding G USDC balance `0.0000000` at ledger `6549697` after the two deposits; private note balance is not public. | Public arrivals/deposits total `0.4998200 USDC`; persisted SPP deposit fees total `0.0002000`; Vault debit is not publicly attributable to a note. | Public transfers **REAL AND VERIFIED**; private balance/debit **APPLICATION-CONFIRMED / NOT PUBLICLY INDEPENDENTLY PROVABLE**. |
| Fresh payout G `GAPN…M553V` | Stellar Testnet USDC and XLM | Public USDC was `0` before the payout transfer: account history contains only creation, trustline and non-asset settlement invoke before `a00ec…`; account creation started at `10,000.0000000 XLM`. | `0.5000000 USDC` after ledger `6549701`, then `0.0000000 USDC` after outbound burn at ledger `6549703`; current XLM `9,997.9150711`. | USDC received `0.5000000`, then burned `0.5000000`; XLM balance change includes account setup and Stellar fees, not only the payment. | **REAL AND VERIFIED** from complete payout-account Horizon history and asset-balance changes. |
| Merchant `0xC50E…475A` | Arbitrum Sepolia USDC `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d` | Historical pre-mint USDC balance unavailable from the pruned archive call; native balance at block `343012825` was `0.000010000000000000 ETH`. | `0.500000 USDC` at mint block `343012826`, `2027-01-01T02:56:29Z`; mint transfer is from the zero address. Merchant did not submit the transaction. | USDC credit `0.500000`; merchant native gas paid `0` | **REAL AND VERIFIED** for the final credit; pre-mint USDC balance is **UNKNOWN**. |

The Base native delta includes the separately exposed Base L1 data fees. The
Base approval and burn receipts report execution fees of `343,709,400,000` and
`700,302,400,000 wei`, plus L1 fees of `5,429,176` and `11,176,225 wei`, for a
total Base native debit of `1,044,028,405,401 wei`. Arbitrum exposes the L2
execution components (`2,632,082,112,000 wei` for the source burn and
`3,595,565,520,000 wei` for the relayer mint) and `gasUsedForL1`, but does not
materialize a separate L1 data-fee amount in these receipts; the L1-inclusive
Arbitrum total is therefore **unavailable**, not estimated.

## Exact fee reconciliation

| Component | Exact amount | Evidence and treatment |
| --- | ---: | --- |
| Base gross source debit | `0.377235 USDC` | Base ERC-20 `Transfer` and CCTP burn receipt. |
| Arbitrum gross source debit | `0.122649 USDC` | Arbitrum ERC-20 `Transfer` and CCTP burn receipt. |
| Private Vault contribution | `0.000480 USDC` | Persisted reviewed plan and Activity receipt; note-level public proof unavailable. |
| Total source debit | **`0.500364 USDC`** | `0.377235 + 0.122649 + 0.000480`. |
| Circle Base inbound fee | `0.000049 USDC` | Circle Iris `feeExecuted=49` raw units. |
| Circle Arbitrum inbound fee | `0.000015 USDC` | Circle Iris `feeExecuted=15` raw units. |
| Circle inbound fees | **`0.000064 USDC`** | Deducted from the two gross source burns before Stellar arrival. |
| SPP Base deposit fee | `0.000100 USDC` | Persisted SPP fee accounting; public deposit transfer is `0.3771860`. |
| SPP Arbitrum deposit fee | `0.000100 USDC` | Persisted SPP fee accounting; public deposit transfer is `0.1226340`. |
| SPP withdrawal fee | `0.000100 USDC` | Persisted SPP withdrawal accounting; public payout transfer is `0.5000000`. |
| SPP fees | **`0.000300 USDC`** | Two deposit fees plus one withdrawal fee. |
| Outbound Circle fee | `0.000000 USDC` | Circle Iris outbound message reports `feeExecuted=0`. |
| Total protocol fees | **`0.000364 USDC`** | `0.000064 + 0.000300`. |
| Merchant credit | **`0.500000 USDC`** | Arbitrum mint event independently verified. |

The accounting is:

```text
Public source gross             0.499884 USDC
Private Vault contribution      0.000480 USDC
Total source debit              0.500364 USDC
- Circle inbound fees           0.000064 USDC
- SPP deposit fees              0.000200 USDC
- SPP withdrawal fee            0.000100 USDC
                                -----------
Merchant delivery               0.500000 USDC
```

The two public Stellar arrivals total `0.4998200 USDC`; after the two public
deposit transfers and their persisted fees, the external-source private-note
value is `0.4996200 USDC`. The persisted `0.0004800 USDC` Vault contribution
raises the private settlement input to `0.5001000 USDC`; the persisted
`0.0001000 USDC` withdrawal fee leaves exactly `0.5000000 USDC` for the
outbound burn. This proves accounting consistency, not the hidden note
lineage.

## 5% funding-policy verification

The policy was smallest-first, strict `5%`, adaptive increase off, and
Ethereum Sepolia excluded. The completed plan did include the Vault source;
the historical record does not prove that the customer explicitly selected it,
so this remains a customer-control defect preserved in the receipt rather than
rewritten.

| Source | Reviewed starting eligible balance | Actual gross debit | Utilization | 5% ceiling | Result |
| --- | ---: | ---: | ---: | ---: | --- |
| Base Sepolia | `7.544715 USDC` | `0.377235 USDC` | `4.999990059%` | `0.377235 USDC` floor cap | **PASS**; independently block-snapshotted. |
| Arbitrum Sepolia | `18.545966 USDC` | `0.122649 USDC` | `0.661324409%` | `0.927298 USDC` floor cap | **PASS by persisted plan**; historical USDC starting balance is not independently available from the public RPC. |
| Private Vault | `0.009603 USDC` eligible balance in plan | `0.000480 USDC` | `4.998437988%` | `0.000480 USDC` floor cap | **PASS by persisted plan; customer-control defect** because explicit Vault selection is not evidenced. |

Adaptive increase remained `false`. Ethereum Sepolia remained excluded by the
persisted `disabledSourceIdsSnapshot`. No historical value was rewritten after
the fact.

## Stellar contribution and privacy boundary

Stellar is the settlement and privacy core of this journey:

1. Circle CCTP delivered the Base and Arbitrum net amounts to the public
   funding identity `GBWR…XAFX`.
2. The public funding identity deposited both amounts into the SPP pool.
3. SPP executed the private settlement/proof path, then publicly transferred
   exactly `0.5000000 USDC` to the fresh payout identity `GAPN…M553V`.
4. The payout identity authorized and burned the exact amount through Stellar
   CCTP, which Circle attested and the Arbitrum relayer minted to the merchant.

Publicly visible information includes the source wallet, approval, gross source
amounts, Circle fees, source burn timestamps, CCTP messages, funding G, public
SPP deposit timestamps and amounts, payout G, payout burn, merchant address,
merchant amount and final mint timing. The SPP encrypted note contents,
commitments, internal note lineage and the exact Vault-note debit are not
publicly visible in the Horizon asset-balance changes.

This is confidential settlement-state and signer/ownership separation, not
anonymity or universal unlinkability. Amounts, timing, pool activity, payout
identity history, merchant history and the original wallet graph remain
correlation risks.

## README-ready evidence table

| Customer journey | Starting state | Funding sources | Total debit | Merchant credit | Protocol fees | Stellar settlement proof | Final status |
| --- | --- | --- | ---: | ---: | ---: | --- | --- |
| Payment `1798772061625`, Private Pay to Arbitrum Sepolia | Persisted plan at `http://localhost:3001`; Base `7.544715` independently snapshotted; Arbitrum `18.545966` and Vault `0.009603` persisted plan values | Base `0.377235` + Arbitrum `0.122649` + Vault `0.000480`; smallest-first, strict 5%, adaptive off, Ethereum excluded | `0.500364 USDC` | **`0.500000 USDC` independently minted to `0xC50E…475A`** | `0.000064` Circle + `0.000300` SPP = **`0.000364 USDC`** | Two CCTP arrivals, two SPP deposits, payout transfer [`a00ecb…`](https://stellar.expert/explorer/testnet/tx/a00ecb7171e8c899776bf97f6c1823727908db2c06b0bb21b8c84cf271ab972b), payout burn [`69c625…`](https://stellar.expert/explorer/testnet/tx/69c6256b0f7362b34b801c709a5e441168187ea56f470aafce90228fe7096d5c), Iris `complete` | **REAL AND VERIFIED on-chain**; Vault note debit is application-confirmed and accounting-consistent, not publicly note-attributed. |

## Evidence references

- [Base approval](https://sepolia.basescan.org/tx/0x99b5c1e50c60e733a66ecbc18b7a7cd5d39c81cae8d35827ba1e773e4471877a), [Base burn](https://sepolia.basescan.org/tx/0xa2d9b1e0b0b55e394a54b3b5a252b710d8a8637035be8dbebc9642e6e0838b67), [Base arrival](https://stellar.expert/explorer/testnet/tx/69075c8b426a7cb73bdc23f0d1d51fad1b2df9600bfdb3d22427e9ffd5fa3454), [Base SPP deposit](https://stellar.expert/explorer/testnet/tx/e81119206917f5cb7898006442cd0db305b3d3ce0029a4338c48e25ae7d59f0c)
- [Arbitrum burn](https://sepolia.arbiscan.io/tx/0x944a2e9279ab7a87f35884065de436a94e1d8081cee346ace4c01c01d978b706), [Arbitrum arrival](https://stellar.expert/explorer/testnet/tx/c91385237fa293b7324824cff97a8b1871ced15aadfd28a899fc4fe940a46b0a), [Arbitrum SPP deposit](https://stellar.expert/explorer/testnet/tx/27f3e80ee1ed51ddabf9ec839bf653d1adcc07c27f2ea8a13584c369c8913ac9)
- [SPP private settlement invoke](https://stellar.expert/explorer/testnet/tx/e0cc81ebf7b20dd8bb074705082ca1ec4acfcd3fbe21e674223e43751ed62080), [SPP payout transfer](https://stellar.expert/explorer/testnet/tx/a00ecb7171e8c899776bf97f6c1823727908db2c06b0bb21b8c84cf271ab972b), [payout authorization](https://stellar.expert/explorer/testnet/tx/663189c21514e27cde9a2866d0aedb30cfbd0888351ac8bcb78e2106aae5c2a2)
- [Stellar outbound burn](https://stellar.expert/explorer/testnet/tx/69c6256b0f7362b34b801c709a5e441168187ea56f470aafce90228fe7096d5c), [Arbitrum merchant mint](https://sepolia.arbiscan.io/tx/0xddb8b9371d142de0d26166da38fcf8f02051ae8110bd5f479a478d5b4ee94e4b)
- Existing application reconciliation: [`POST_CANCELLATION_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md`](POST_CANCELLATION_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md)

## Limitations

- The Arbitrum public RPC pruned the historical USDC `balanceOf` state at the
  pre- and post-burn blocks. The starting USDC value is therefore retained as
  an application-record fact, not upgraded to independent chain proof.
- The merchant's pre-mint USDC balance was not available from the pruned
  archive call. The exact post-mint credit is independently proven by the
  zero-address `Transfer` event and the block-tagged post-mint balance.
- SPP deposit and withdrawal USDC fees are represented in the persisted
  protocol accounting; they are not separate ordinary public USDC transfers in
  the Horizon asset-balance changes. The public gross transfers and final
  amount are independently visible.
- The public chain cannot prove the exact encrypted Vault note that supplied
  `0.000480 USDC`; the completed Activity record and exact accounting support
  it, but this report does not call it independently note-verified.
- Arbitrum receipts expose `gasUsedForL1` but not a separate L1 fee amount, so
  the L1-inclusive Arbitrum native-gas total is unavailable.
- No new screenshots were captured. The browser evidence used here is the
  preserved origin-scoped Activity/storage record; this report does not claim
  new rendered screenshot verification or current Vercel-origin wallet
  execution.
- This is one successful historical Testnet execution. It does not establish
  three-run repeatability, production readiness or anonymity.
