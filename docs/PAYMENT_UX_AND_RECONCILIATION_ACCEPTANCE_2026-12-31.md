# Payment reconciliation and UX acceptance checkpoint

Date: 2026-12-31
Scope: post-payment reconciliation and focused Pay workflow correction
Financial state: no transaction, signature or approval was submitted during this checkpoint

## Reconciled live payment

The completed `1.200000 USDC` Base Sepolia + Ethereum Sepolia fragmented private
payment is preserved as historical evidence and independently reconciled in
[`FRAGMENTED_PRIVATE_1_RECONCILIATION_2026-12-31.md`](FRAGMENTED_PRIVATE_1_RECONCILIATION_2026-12-31.md).
The complete graph contains one approval and burn per source, two Circle
attested Stellar arrivals, two SPP deposits, one private outbound burn and one
Base Sepolia merchant mint. The merchant credit is exactly `1.200000 USDC`.

The reviewed source debit and actual debit both equal `1.200431 USDC`:

```text
Base gross debit             0.397090
Ethereum gross debit         0.803341
Total source debit           1.200431
```

The reviewed strict five-percent source ceilings were respected, Arbitrum and
the existing Private Vault holdings were not used, and the funding and payout
identities remain separate. The payout signer is reused from an earlier P2
record; this evidence does not claim a newly generated identity unique to this
payment.

The complete `0.000431 USDC` protocol reserve is now accounted for as Circle
inbound fees `0.000131`, two SPP deposit fees `0.000200`, and the SPP
withdrawal fee `0.000100`. The prior `0.000231` receipt line omitted the two
deposit fees. Unused reserve: `0.000000 USDC`.

Ethereum Sepolia was the network affected by the manual zero-display approval
entry. Its calldata granted `1.300000 USDC`; the burn consumed `0.803341 USDC`
and the residual allowance is `0.496659 USDC`. Base granted and consumed the
exact `0.397090 USDC`. No revocation was submitted.

Customer-funded EVM gas was `0.0000009084694 ETH` on Base (approval plus burn)
and `0.000000273931598295 ETH` on Ethereum. The Base destination relayer's gas
is recorded separately as infrastructure cost.

## Focused implementation correction

The changed files are limited to the existing payment lifecycle and its shared
confirmation surface:

- `frontend/src/lib/cctp-runtime.ts` now carries a structured wallet
  authorization context before approval, CCTP burn and Standard transfer
  requests. It includes the account, network, step count, purpose, exact
  amount, USDC contract, verified spender/destination and raw native-fee quote.
- Standard and Private EVM paths now require the confirmed allowance to equal
  the reviewed bounded amount after a new approval. An excessive allowance
  fails closed before burn authorization with a recovery instruction.
- Dependent burn gas remains deferred until allowance confirmation, then is
  re-estimated from the updated chain state immediately before the burn.
- `SpendPrivatelyTab.tsx` shows the contextual instruction only while an actual
  wallet authorization is pending, replaces raw protocol stage names with
  customer-facing progress labels, and provides `Recalculate and review` when
  a network/account change stopped an unfunded payment. The draft and funding
  preferences are preserved; no recovery record is created for an unfunded
  draft.
- Review cards no longer show `Existing allowance`, zero confirmations or a
  transfer estimate before the relevant read-only review succeeds. Gas values
  are displayed to 18 decimal places and raw wei remains in technical details.
- Completed receipts now display Circle fees, SPP pool fees, native wallet gas
  separately and the actual unused USDC reserve disposition.
- Existing bounded modal behavior is retained: compact spacing, scrollable
  body, persistent footer, collapsed technical details and a dark thin
  scrollbar. No financial safeguard was removed.

## Verification

Focused checks passed locally:

- `npx tsc --noEmit`
- `npm run test:payment-ux` — 3/3
- `npm run test:pay` — 6/6
- `npm run test:ui-workflow` — 11/11
- `npm run test:cctp` — 10/10
- `npm run test:gas-preflight` — 10/10
- `npm run test:receipt` — 2/2
- `git diff --check`

The existing 100% rendered evidence remains linked from
[`UI_DIMENSIONS_AND_RETRY_ACCEPTANCE_2026-12-31.md`](UI_DIMENSIONS_AND_RETRY_ACCEPTANCE_2026-12-31.md)
for `1280×800`, `1440×900`, `1536×864`, `360×800` and `390×844`. A fresh
isolated Brave screenshot was attempted after this correction, but this Mac's
headless compositor emitted `CVDisplayLinkCreateWithCGDisplay` errors and did
not produce an image. The fresh local HTTP page check succeeded. Therefore this
checkpoint does not claim a new rendered screenshot for the authorization
context; the source-level regression and prior rendered layout evidence are
reported separately.

No browser profile, Vault storage, encrypted backup, wallet account or live
payment record was cleared or rewritten. No remote push, deployment or build
was performed.

## Remaining acceptance boundary

The live payment remains historical evidence. The residual Ethereum allowance
requires a separately authorized revocation if the customer wants it removed.
The mobile milestone remains closed within its documented scope; physical
mobile wallet signing, mobile transaction execution and physical-device Vault
recovery remain unverified.
