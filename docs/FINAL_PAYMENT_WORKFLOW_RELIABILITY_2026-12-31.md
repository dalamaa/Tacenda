# Final Payment Workflow Reliability — 2026-12-31

Status: implementation correction verified locally; live browser acceptance remains pending. No wallet authorization, transaction signature or broadcast was performed for this correction.

> **Superseding reconciliation:** the later read-only source-chain and Stellar
> audit found no Payment #2 funding, authorization, CCTP burn, Circle message,
> Stellar USDC arrival or merchant settlement. The orphan is safe to cancel
> from a financial-submission perspective, but local cancellation was not
> executed because the authoritative active-payment record is missing. See
> [`docs/PAYMENT_2_READ_ONLY_RECONCILIATION_2026-12-31.md`](PAYMENT_2_READ_ONLY_RECONCILIATION_2026-12-31.md).

## Observed release blocker

Fragmented Private Payment #2 reached the live execution boundary with a fresh payout identity bound and zero recorded transaction stages. The first source leg stopped with:

> The EVM network changed after review; recalculate and explicitly review the payment again; no approval or burn was submitted.

The failure was reproducible from the execution code path, not from Vault lock state or an allowance failure.

## Root causes

1. A multi-network authorization review switches the injected wallet while reviewing each selected source. After review, the wallet is normally left on the last reviewed source chain. The first execution leg previously treated that expected chain difference as an unexpected network change and stopped before approval or burn.

2. Recalculation deleted the active payment record and cleared Activity visibility even when no funding stage had been submitted. The payout metadata remained active, so a later preparation attempt saw an identity bound to an existing payment while the payment itself was no longer discoverable.

3. Recalculation did not explicitly restore the active payment's selected source set. Once Vault readiness changed the available source list, the Vault could re-enter the allocator even though it was settlement infrastructure and had been excluded from the customer funding selection.

4. Private recovery/execution paths did not consistently pass the persisted EIP-6963 provider key into the execution helper. This weakened the intended same-provider binding during recovery and multi-source execution.

## Corrections

- Reviewed provider identity and account are still checked before any expected chain switch.
- If the bound provider is on another chain, Tacenda requests the reviewed route's chain, re-reads `eth_chainId`, and fails closed if the switch is rejected or the resulting chain is wrong.
- The same verified provider key is propagated through Standard, private funding, and private recovery execution paths.
- Recalculation preserves the active payment id, payout binding, merchant, amount, and Activity record. It clears only operation-scoped review state.
- The exact source ids from the immutable plan snapshot are restored during recalculation; all other discovered sources remain excluded.
- Read-only portfolio refresh completes before automatic re-review is requested.
- A genuinely incomplete payment may continue using its exact active payout binding. No replacement identity is created.
- An explicit cancellation is allowed only when the payment has no receipt, pending transaction, outbound hash, transaction hash or approval hash. The encrypted payout record is retained and marked retired so it cannot be reused.
- Completed and retired payout signers may reopen the existing Vault as historical signers, but only prepared/active signers are considered current fresh signers for Pay.

## Payment #2 state interpretation

Read-only inspection of the dedicated `Tacenda Acceptance Profile` at
`http://localhost:3001/` confirmed that Payment #2 is an incomplete,
pre-funding payment. Its active record has no approval, burn, receipt, pending
burn or outbound settlement hash; this local state is not proof that no
on-chain transaction exists. The active payout metadata is marked `active` and
its public address ends in `…ZH4J`; its exact storage key and public address
match the active payment record. Activity therefore still owns a recoverable
Payment #2 record. No identity was regenerated.

The browser-visible failure was the preparation decision boundary, not a
missing payout identity: the Prepare action could call fresh-identity creation
without independently re-reading the durable active payment. The corrected
flow restores the active payment before reopening a draft modal, rechecks the
binding at the Prepare action, and shows `Recovery required` instead of a
replacement-identity action for a mismatch or orphaned active binding.

The corrected flow must continue that record. It must not prepare a second payout identity, reset Vault storage, or reinterpret the payment as a completed previous payment.

## Local verification

Passed:

- `npx tsc --noEmit --incremental false`
- `npm run test:payment-lifecycle` — 4/4
- `npm run test:payment-persistence` — 4/4
- `npm run test:spp-payout-lifecycle` — 3/3
- `npm run test:ui-workflow` — 11/11
- `npm run test:payment-ux` — 3/3
- `npm run test:gas-preflight` — 10/10
- `npm run test:cctp` — 10/10
- `git diff --check`

These are source and regression checks. They do not prove that OKX Mobile/Desktop accepted the expected chain switch, that the live browser restored Payment #2, or that any transaction executed.

The localhost served JavaScript was checked read-only and contains the new
recovery guard and safe metadata diagnostic. Direct interactive Brave
verification remains pending because no browser automation or DevTools session
is available to this repository session.

## Next browser acceptance action

Reload `http://localhost:3001` in the dedicated Brave profile, open Pay, and
confirm that the existing Payment #2 recovery card and safe metadata diagnostic
are visible. Unlock the existing Vault if requested and use **Recalculate and
review** only if it is shown. Stop at the first wallet authorization screen and
report the refreshed source plan, network, exact approval amount and native
fee; do not click Approve or Burn until separately authorized.
