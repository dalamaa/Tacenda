# Private Payment Payout Identity Lifecycle Blocker

Date: 2026-12-31
Status: Corrected locally; the persisted Payment #2 binding was inspected read-only; no transaction or identity replacement was submitted.

> **Superseded by live reconciliation:** the historical active-payment record
> is not currently present in the dedicated browser origin. The source-chain
> and Stellar checks now find no Payment #2 funding or settlement, so the
> orphan is safe to cancel from a financial-submission perspective. The
> current app still correctly requires a supported local retirement operation;
> no cancellation or storage mutation has been performed. See
> [`docs/PAYMENT_2_READ_ONLY_RECONCILIATION_2026-12-31.md`](PAYMENT_2_READ_ONLY_RECONCILIATION_2026-12-31.md).

## Root cause

After the previous private payment completed, its fresh payout identity was correctly marked `completed` so it could not be reused for a later payment. The Vault unlock surfaces only accepted a prepared/active fresh identity or the legacy payout storage key. When the completed payment had no legacy payout key, Vault unlock incorrectly reported:

> No saved SPP payout identity is available; no replacement was created.

That error conflated two different cases. A new payment may reopen the existing note-owner Vault with the completed signer as a historical, read-only signer, then prepare a new fresh payout identity. An incomplete payment must continue to reopen only its exact persisted payout binding.

## Payment #2 classification

Payment #2 began as a genuinely new private payment and then became an incomplete active payment when the first live execution attempt stopped. A fresh payout identity had already been prepared and bound; the reported network-context failure occurred before any approval or burn, and the payment entered recovery with zero recorded transaction stages. It must therefore be resumed as the same incomplete payment, not treated as a completed previous payment and not replaced with another payout identity.

The completed prior payout identity remains allowed only to reopen the existing Vault runtime. It is marked `payoutIdentityIsFresh: false` and is not used by Payment #2 execution. Payment #2 continues using the exact active binding recorded with its payment.

## Affected browser-state inspection

The dedicated `Tacenda Acceptance Profile` storage for `http://localhost:3001/`
was inspected read-only after the failed browser attempt. The persisted records
show:

- Payment #2 is still present as the active payment, with a durable id derived
  from its `startedAt` value; the draft itself has no durable payment id.
- The in-app diagnostic now compares the draft's merchant, destination and
  amount fields with the active record and reports whether they match; it does
  not promote the draft to a payment identity.
- The active payment is the `0.500000 USDC` Arbitrum Sepolia payment with Base
  Sepolia and Arbitrum Sepolia sources, and its saved merchant is the fresh
  Payment #2 merchant.
- `completedReceipts` is empty, `pendingBurn` is empty, and no approval, burn,
  or wallet-authorization hash is persisted. This is a local lifecycle fact,
  not proof that no on-chain transaction exists.
- The active payout metadata is `active` and its public address ends in
  `…ZH4J`; its storage key and public address exactly match the active payment's
  `payoutIdentityStorageKey` and `payoutIdentityAddress`.
- The Activity source record is therefore visible and recoverable. The state is
  not a completed previous payment, an orphaned payout identity, or a safe new
  payment.

The observed error was caused by a lifecycle race/guard gap: the preparation
surface could be presented before React state had reconciled the durable active
payment, and the Prepare action did not independently re-read the durable
payment before calling fresh-identity creation. The active metadata status also
does not satisfy the standalone `prepared` setup check. That combination let a
valid active binding reach `loadOrCreateFreshPayoutIdentity`, which correctly
refused to create a replacement and emitted the generic error.

## Correction

- Existing prepared or active fresh bindings still take precedence and are unlocked by their exact storage key and address.
- An incomplete payment still passes its persisted `payoutIdentityStorageKey` and address through `allowCreate: false`; missing or mismatched records remain fail-closed and cannot be replaced.
- If no active/prepared binding exists but a completed fresh record is present, Vault unlock may use that completed signer for historical Vault access only.
- An explicitly cancelled pre-funding payment retires its encrypted fresh record without deleting it; a retired signer may reopen the existing Vault historically but cannot become the next payment signer.
- The new-payment preparation step still calls `loadOrCreateFreshPayoutIdentity`, persists a new encrypted local record, verifies the encrypted backup, and binds the new storage key before customer funding can start.
- Completion still calls `markFreshPayoutIdentityCompleted`, preventing reuse in the next payment.
- Startup, wallet reconnection and Vault unlock now reconcile the durable active
  payment before reopening a draft preparation modal.
- The Prepare action re-reads the active payment and payout metadata at the
  action boundary and refuses to create or replace an identity whenever an
  unfinished payment exists.
- Pay exposes a collapsed, metadata-only recovery diagnostic with the payment
  id, Activity visibility, payout status, binding result and recorded local
  transaction stage. It never decrypts identity records or private note data,
  and explicitly does not infer on-chain outcome.

No Vault identity, encrypted backup, payment draft, note record or receipt was cleared or rewritten.

## Verification

- `npm run test:spp-payout-lifecycle` — 3/3
- `npm run test:payment-persistence` — 4/4
- `npm run test:spp` — 7/7
- `npm run test:spp-recovery` — 4/4
- `npm run test:ui-workflow` — 11/11
- `npm run test:payment-ux` — 3/3
- `npm run test:transaction-feedback` — 4/4
- `npx tsc --noEmit --incremental false` — passed
- `git diff --check` — passed

The served localhost JavaScript was also checked read-only and contains the
recovery guard and metadata diagnostic. Direct interactive Brave verification
of the corrected flow remains pending because no browser automation or DevTools
session is available to this repository session; the new in-app diagnostic is
the supported safe capture path.

The correction is local only. No push, deployment or live payment authorization was performed.

## Next customer action

Reload the existing Tacenda origin if needed. Payment #2 should appear as the
existing recovery record, not as a new identity-preparation task. Open its safe
metadata diagnostic, unlock the existing Vault if requested, and use
`Recalculate and review` only if it is shown. Confirm that the same payment
remains visible and the original fresh payout binding is retained. Do not
prepare a replacement identity or authorize funding until the exact plan and
wallet stages are visible.
