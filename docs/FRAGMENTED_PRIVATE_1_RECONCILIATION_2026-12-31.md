# Fragmented Private #1 — Live reconciliation

Status: **LIVE TESTNET GRAPH RECONCILED; no additional transaction submitted during this audit**.

Customer-reported completion was independently checked against Base Sepolia,
Ethereum Sepolia, Circle Iris, Stellar Horizon and Soroban RPC. The current
browser walkthrough was not replayed or modified by this audit.

## Reviewed customer journey

- Merchant: `0xd14f8675bbd8bf28f1d160d50dff01aa160ee71b`
- Destination: Base Sepolia
- Merchant credit: `1.200000 USDC`
- Sources: Base Sepolia and Ethereum Sepolia
- Connected payer: `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`
- Reviewed gross source debit: `1.200431 USDC`
- Reviewed source allocation: Base `0.397090`, Ethereum `0.803341`
- Strict utilization: 5%; adaptive funding: off; Arbitrum and existing Vault holdings excluded

## Complete transaction graph

| Stage | Base Sepolia | Ethereum Sepolia | Result |
| --- | --- | --- | --- |
| Approval | [`0x294e601d…057706`](https://sepolia.basescan.org/tx/0x294e601db91863bd3d4faad0e716b2ee4c69f9295a2bcd4874d51eaefa057706), exact `397090` raw units | [`0xed7e0c09…1e5eb`](https://sepolia.etherscan.io/tx/0xed7e0c096788283033c943898908bb5b345f4e7abe1a68bc6bc00162d5d1e5eb), manually entered `1,300,000` raw units | Both successful |
| CCTP burn | [`0xdcf42532…673fb`](https://sepolia.basescan.org/tx/0xdcf42532fff97fa860906122e2baa33420bad844552da9852ec8c0f511c673fb), gross `0.397090`, Circle fee `0.000051` | [`0x3a46f2d4…39fd8`](https://sepolia.etherscan.io/tx/0x3a46f2d4a0e538cff2c9277fd07038290d51fddb4a53ca48266adbf148f39fd8), gross `0.803341`, Circle fee `0.000080` | Both successful; source debits match the reviewed plan exactly |
| Circle-attested Stellar arrival | [`6b3d7fee…120f4`](https://stellar.expert/explorer/testnet/tx/6b3d7feed4820e61209c31530fb707f604d61d49a9818a8ada8599a4718120f4), net `0.3970390` | [`74f8aa29…9c98`](https://stellar.expert/explorer/testnet/tx/74f8aa290c161d54538a657f17096de08558d793201583d23b457f431f439c98), net `0.8032610` | Both successful; exact funding identity `GBWR…PAFX` |
| SPP deposit | [`2f4ab538…a677`](https://stellar.expert/explorer/testnet/tx/2f4ab538f07bbc4d4543cc883ace0b0603b600dba5a5c9515713ffc6516ea677), public input `0.3970390` | [`c31336b1…866d`](https://stellar.expert/explorer/testnet/tx/c31336b1876fd8c86c524a6a9986b94f42743067b95e7a1d87bd755f14d2866d), public input `0.8032610` | Both Soroban transactions `SUCCESS`; each uses the deployed `0.0001000 USDC` pool fee |
| Private withdrawal and outbound CCTP burn | [`f519c973…a29ed`](https://stellar.expert/explorer/testnet/tx/f519c9736365a300aa1e1a9ec2e254a75cc1d700bb523832782bacb42faa29ed) | — | One successful `1.200000 USDC` SAC burn from payout signer `GDJG…5N6V`; Circle outbound fee `0` |
| Final merchant mint | [`0x1d16ba7a…67a98`](https://sepolia.basescan.org/tx/0x1d16ba7a3462b351dd42a7d2d948ba14b6bef9f2b0d02847def4511d67567a98) | — | One successful CCTP `receiveMessage`; merchant received exactly `1.200000 USDC` |

Circle Iris records: [Base inbound](https://iris-api-sandbox.circle.com/v2/messages/6?transactionHash=0xdcf42532fff97fa860906122e2baa33420bad844552da9852ec8c0f511c673fb), [Ethereum inbound](https://iris-api-sandbox.circle.com/v2/messages/0?transactionHash=0x3a46f2d4a0e538cff2c9277fd07038290d51fddb4a53ca48266adbf148f39fd8), and [Stellar outbound](https://iris-api-sandbox.circle.com/v2/messages/27?transactionHash=f519c9736365a300aa1e1a9ec2e254a75cc1d700bb523832782bacb42faa29ed). All three report `status=complete`.

## Amount and fee reconciliation

```text
Base gross debit                 0.3970900
Ethereum gross debit             0.8033410
Total gross source debit         1.2004310
- Circle inbound fees            0.0001310
= Stellar arrivals               1.2003000
- two SPP deposit fees           0.0002000
= private note value             1.2001000
- SPP withdrawal fee             0.0001000
- private outbound burn          1.2000000
= remaining private value        0.0000000
- outbound Circle fee            0.0000000
= merchant credit                1.2000000
```

The reviewed `0.000431 USDC` fee reserve is fully accounted for: `0.000131`
Circle inbound fees, `0.000200` for the two SPP deposits and `0.000100` for
the SPP withdrawal. The interface-reported `0.000231 USDC` protocol-fee line
omitted the two deposit fees; the apparent `0.000200` remainder was spent as
actual SPP pool fees, not left unused. Unused fee reserve after reconciliation:
`0.000000 USDC`.

The source debits are exact matches to the reviewed allocation, so both are
within the strict five-percent ceiling. The payer’s current balances are Base
`7.544715 USDC` and Ethereum `19.196659 USDC`, matching the reviewed balances
minus the two exact gross debits. No Private Vault balance was used as a source.

## Approval audit and residual allowance

The manual zero-display intervention affected **Ethereum Sepolia**. Its
approval calldata granted the Circle TokenMessenger `1.300000 USDC`, while the
reviewed Ethereum debit consumed `0.803341 USDC`. The current on-chain
allowance is exactly `0.496659 USDC`. Base’s bounded `0.397090 USDC` approval
was consumed completely; its current allowance is zero.

The Ethereum residual is an over-approval relative to the reviewed amount. No
revocation was submitted. A future `approve(TokenMessenger, 0)` transaction
must be separately reviewed and explicitly authorized by the customer.

## Native network fees

Customer-funded EVM fees were read from confirmed receipts:

- Base approval `343,709,400,000` wei and burn `564,760,000,000` wei;
  combined `0.0000009084694 ETH`.
- Ethereum approval `137,768,433,831` wei and burn `136,163,164,464` wei;
  combined `0.000000273931598295 ETH`.
- The Base destination relayer paid `1,030,306,547,445` wei for the final
  mint; this is relayer infrastructure gas, not customer USDC and not a
  customer wallet authorization.
- Stellar transaction fees were `59,263` and `59,289` stroops for the two
  inbound mints, `10,147,914` stroops for each SPP deposit and `14,235`
  stroops for the outbound burn. These native XLM fees are separate from the
  USDC protocol-fee accounting above.

## Duplicate and privacy checks

The bounded read-only scans found one matching Base burn, one matching
Ethereum burn, two matching SPP deposits, one `1.200000 USDC` outbound SAC
burn and one `1.200000 USDC` merchant mint for this run. No duplicate burn,
deposit, withdrawal or merchant credit was found in the reconciled graph.

The payout signer `GDJG…5N6V` is distinct from the funding identity `GBWR…PAFX`
and from the EVM payer and merchant. It is the app-managed payout boundary.
However, the same payout G appears in the earlier P2 ledger, so this evidence
does **not** prove that a newly generated payout identity was created uniquely
for this payment. The accurate claim is separate payout signing, not per-
payment freshness or unlinkability.

## Acceptance result

This journey qualifies as one corrected fragmented private payment and one
live Ethereum Sepolia coverage execution. It also counts as one Pay Privately
journey. It does not establish three-run completion for any category and does
not prove a universal privacy, mobile-wallet or production-readiness claim.
