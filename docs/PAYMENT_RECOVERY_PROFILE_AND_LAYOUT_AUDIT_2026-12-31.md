# Payment #2 profile, lifecycle and desktop layout audit — 2026-12-31

Status: **ROOT CAUSE IDENTIFIED; SAFE RECOVERY REMAINS BLOCKED BY MISSING
AUTHORITATIVE PAYMENT RECORD; DESKTOP GRID CORRECTION CUSTOMER-CONFIRMED**.

## Superseding read-only reconciliation

The previously outstanding source-chain/Stellar reconciliation is now
complete. No matching Base or Arbitrum approval/burn, pending funding-wallet
transaction, Circle message, Stellar USDC arrival, SPP withdrawal or merchant
settlement was found for Payment #2. The payout G has only account-creation and
USDC-trustline setup activity. The orphan is therefore safe to cancel from a
financial-submission perspective, but no cancellation was executed because the
authoritative active-payment record is missing. See
[`docs/PAYMENT_2_READ_ONLY_RECONCILIATION_2026-12-31.md`](PAYMENT_2_READ_ONLY_RECONCILIATION_2026-12-31.md)
for the exact evidence and minimum local action.

No browser storage, identity, Vault, wallet, transaction or encrypted backup
was changed. No transaction was signed or broadcast.

## Browser and origin inventory

The customer independently verified the dedicated acceptance context through
`brave://version`. It is:

`~/Library/Application Support/Tacenda Acceptance Profile/`

Its browser profile is `Default`, its display name is `Personal`, and its
Tacenda origin marker is `http://localhost:3001`. This is a standalone Brave
user-data directory, separate from the numbered profiles under:

`~/Library/Application Support/BraveSoftware/Brave-Browser/`

The running ordinary Brave installation uses the latter user-data directory.
Its `Local State` reports `Profile 1` as last used with display name `A001`.
`Profile 1` also has a `http://localhost:3001` Session Storage context and the
non-secret Pay draft marker, but its Local Storage scan does not contain the
Payment #2 active record or the `GBSDPU…ZH4J` payout metadata. Wrong-profile
use is ruled out. Do not reopen profile selection as an explanation for the
missing record. The two browser storage contexts remain distinct and cannot
share local payment state.

## Evidence and root cause

The dedicated acceptance LevelDB write history contains, in order:

1. Payment #2 `1798760188181` with the expected Arbitrum destination, 0.50 USDC
   draft, Base + Arbitrum sources and payout identity `GBSDPU…ZH4J`.
2. A failed, unfunded recalculation state whose local record has no completed
   receipts, pending burn or approval/burn hash. This local absence is not an
   on-chain conclusion.
3. A later delete write for `tacenda:cctp:active-payment:v1`, while the payout
   metadata remained active.

The exact application defect was in the pre-`6bdd042` recalculation path:
`handleRecalculatePayment` called `persistActivePayment(null)` and cleared the
React payment state. That left the draft and payout identity without the
authoritative active payment record. The current recalculation path preserves
the payment ID, payout binding and Activity visibility; it cannot restore a
record already deleted by the earlier build.

The previous diagnostics also treated an orphaned payout marker as an
`activityRecordVisible` result. That was a reporting error: an orphaned payout
is a recovery warning, not a discoverable payment row. The diagnostic now
reports Activity as not visible unless an unfinished payment record actually
exists.

## Recovery behavior

Pay and Activity continue to derive decisions from
`frontend/src/lib/paymentLifecycle.ts`. An active payment with an exact payout
binding can be continued with its saved identity, sources and preferences. An
active payout without an authoritative payment record now shows one
customer-facing reconciliation card on Pay and a matching warning in Activity.

The card provides `Reconcile payment record` and `Open Activity`. Reconciliation
rereads the shared lifecycle and reports the unresolved condition; it does not
invent a Payment #2 ID, reconstruct funding allocations from draft fields,
replace the payout identity or infer that funds did not move. Cancellation is
not offered: local absence of hashes is not source-chain and Stellar
reconciliation. The current state therefore remains safely blocked rather than
silently converted into a new payment.

## Desktop layout correction

The orphan recovery card and refresh control were direct children of the Pay
split grid. The full-width recovery card consumed a grid row and pushed
Connected Wallet Assets and Payment Estimate below the Pay column.

The recovery metadata and orphan card now sit above an inner
`lg:grid-cols-[3fr_2fr]` layout. Pay remains the left column and wallet assets
plus estimate remain the right column; the narrow-screen breakpoint still
stacks the columns. No CSS zoom, transform scaling, new feature or storage
architecture was added.

## Verification boundary

Passed locally:

- payment persistence regression: 5/5;
- payment lifecycle regression: 5/5;
- UI workflow regression: 11/11;
- SPP payout lifecycle regression: 3/3;
- TypeScript `tsc --noEmit --incremental false`;
- `git diff --check`;
- Impeccable layout detector: no findings.

The customer-provided browser screenshot confirms that the desktop two-column
layout is restored at the accepted context. The bounded capture command could
not launch Chrome/Chromium for an independent Codex capture. That screenshot
does not prove Activity discovery, Payment #2 continuation or any transaction;
the historical orphan remains unresolved.

## Next customer action

Do not reopen the profile investigation or start another patch cycle. Preserve
the draft, encrypted payout identity and evidence. Payment #2 requires a
read-only source-chain/Stellar reconciliation of `1798760188181` and
`GBSDPU…ZH4J`: locate any source approval/burn, Circle attestation, Stellar
arrival, SPP deposit/withdrawal and destination mint; restore the original
record if those durable facts support it; or offer cancellation only after
proving no submitted operation exists. Do not select `Prepare identities`,
create a replacement identity or authorize a transaction before that gate.
