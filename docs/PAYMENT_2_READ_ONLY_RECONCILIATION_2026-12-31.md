# Payment #2 read-only reconciliation — 2026-12-31

Status: **NO CUSTOMER FUNDING FOUND; SAFE-TO-CANCEL CLASSIFICATION ESTABLISHED;
NO LOCAL CANCELLATION OR STORAGE MUTATION PERFORMED**.

This is the source-chain and Stellar reconciliation requested for the orphaned
Payment #2. All checks were read-only on Testnet. No wallet signature,
transaction submission, identity replacement, storage reset or payment
cancellation was performed.

## Identity being reconciled

- Local payment id: `1798760188181`
- Intended amount: `0.500000 USDC`
- Intended destination: Arbitrum Sepolia
- Intended merchant: `0xC50E5C1B7f5915F96852e50Eb6Ad52C8880A475A`
- Funding wallet: `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`
- Planned sources: Base Sepolia and Arbitrum Sepolia
- Planned allocation: Base `0.377235`, Arbitrum `0.123130`
- Payout G: `GBSDPUDYVIGW3SAYXLIDV6QUZBCG6RJJXNFA7WA7YMTY6XLXJH5IZH4J`

The payout G was created and prepared for Testnet use, but its setup activity
is not payment funding.

## Source-chain result

The funding wallet was checked on both approved source chains. There is no
post-Payment-#2 source-wallet transfer to the Circle TokenMessenger, no
approval matching the planned legs, and no `DepositForBurn` matching either
planned amount.

- Base Sepolia: current USDC balance `7.544715`; TokenMessenger allowance
  `0`; no matching post-P2 source burn. The later
  [`0xdcf42532…673fb`](https://sepolia.basescan.org/tx/0xdcf42532fff97fa860906122e2baa33420bad844552da9852ec8c0f511c673fb) burn is
  the separately reconciled corrected Fragmented Private #1 journey.
- Arbitrum Sepolia: current USDC balance `18.545966`; TokenMessenger allowance
  `0.617914`; no matching post-P2 source burn. The allowance is an existing,
  unrelated standing allowance: the read-only approval scan found no Payment
  #2 approval for `0.123130`.
- EVM latest and pending nonces are equal for the funding wallet on both
  chains (Base `11/11`, Arbitrum `13/13`), so there is no pending wallet
  transaction attributable to this payment.
- No Circle Iris message can be associated with Payment #2 because no source
  burn hash exists. The historical P2 burns
  [`0x92f340…d6b0a`](https://sepolia.basescan.org/tx/0x92f3402f0826d58358febead83f21d7601db317d84832bfd372a34f2facd6b0a)
  and [`0x7a28c8…d70e8`](https://sepolia.arbiscan.io/tx/0x7a28c8c7690aa64137f71174085775bb3d67a3c5c04407d548a8449b3a6d70e8)
  belong to an earlier completed P2 record with a different merchant and
  different local payment context; they are not evidence for this orphan.

The source-chain scan therefore classifies customer funding as **not
occurred**. There is no outstanding source authorization or submitted source
operation for this Payment #2.

## Stellar result

Horizon read-only inspection of payout G returned the following successful
setup transactions:

1. `9a1bb70243cf729a6552027586f822f1b858553201f9ee22484aff87584ac04a`
   created the payout account with `10,000` XLM.
2. `da68c2991314f18eb3f5fc7a8dbd628d37b7245edea87ae2e75beb0978859351`
   created the USDC trustline.

The payout account currently has classic USDC `0.0000000` and XLM
`9999.9999900`. Its effects contain only account creation, signer creation and
trustline creation. There is no USDC deposit, confidential deposit, SPP
withdrawal, outbound burn or merchant settlement.

The intended merchant address currently has Arbitrum Sepolia USDC balance
`0`. The funding G's recent Stellar activity is from the separately reconciled
Fragmented Private #1 correction and contains no Payment #2 deposit or
withdrawal.

## Decision and exact blocker

The external evidence is sufficient to classify this orphaned payment as
**safe to cancel from a financial-submission perspective**: no source funding,
authorization, CCTP burn, Circle message, Stellar USDC arrival or destination
settlement exists. The payout G setup is preserved evidence, not a payment
receipt.

The remaining blocker is local lifecycle support, not chain ambiguity. The
old active payment record was deleted while the encrypted payout metadata and
non-secret draft remained. The current app correctly fail-closes and shows
`active-payout-without-active-payment`; it does not offer cancellation because
the supported cancellation path requires an authoritative payment record.

Minimum necessary action: add or execute a narrow no-submission retirement
operation that records this reconciliation evidence, retires the encrypted
payout record without deleting it, and clears only the non-secret orphan draft
after that evidence is durable. Then verify a fresh payment can prepare and
review without replacing the preserved identity. No such mutation was made in
this reconciliation.

## Browser evidence

The real dedicated Tacenda browser profile rendered the expected fail-closed
Pay state: `Payment recovery required`, status
`active-payout-without-active-payment`, payout `GBSDPU…ZH4J`, Activity not
visible, and no Review action. It preserved the identity and draft and offered
only `Reconcile payment record` / `Open Activity`. This confirms the current
application did not silently authorize a replacement or reinterpret the orphan
as a completed payment.
