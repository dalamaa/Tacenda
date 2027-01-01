# Payment Recovery Release Blocker — 2026-12-31

> Superseded by [`PAYMENT_RECOVERY_PROFILE_AND_LAYOUT_AUDIT_2026-12-31.md`](PAYMENT_RECOVERY_PROFILE_AND_LAYOUT_AUDIT_2026-12-31.md), which records the exact browser contexts, deletion evidence, current fail-closed recovery behavior and desktop grid correction.

Status: **IMPLEMENTED BUT UNVERIFIED IN AN INTERACTIVE BROWSER**. No wallet
authorization, signature, broadcast, storage reset or identity replacement was
performed.

## Observed discrepancy

The known Payment #2 metadata (`1798760188181`) and payout marker
(`GBSDPU…ZH4J`) were found in the separate `Tacenda Acceptance Profile`
browser storage. The same markers were not found in the Brave browser profile
directories inspected read-only. This explains why an earlier report could
find a matching payment/binding while the current Brave UI showed only the
completed 1.20 USDC payment: the evidence came from different browser-local
origins. This is profile/origin divergence evidence, not proof of withdrawal
corruption, browser corruption or user deletion, and it does not prove why the
records disappeared from the current Brave profile.

The application cannot safely import a payment or encrypted identity from a
different origin automatically. Doing so would risk binding submitted funds to
the wrong browser state. Cross-origin migration remains intentionally outside
this fix. The later audit established that the dedicated context's LevelDB
history contained the active Payment #2 record and then a delete write from the
pre-`6bdd042` recalculation path; the missing current record remains unresolved.

## State ownership correction

`frontend/src/lib/paymentLifecycle.ts` is now the single read projection for:

- the active payment record;
- completed and cancelled payment history;
- fresh payout metadata and encrypted-record presence;
- exact payment/payout binding status;
- submitted-stage detection and cancellation eligibility.

Pay, Activity and the metadata-only persistence diagnostic consume this same
projection. No new browser storage key or parallel payment-state store was
introduced.

The projection classifies the origin as one of:

- matching unfinished payment and payout binding;
- active payment with a mismatched or missing payout binding;
- active payout metadata without a discoverable payment;
- invalid persisted payment state;
- no active recovery record.

## Customer recovery behavior

When an unfinished active payment is present, Pay and Activity expose the same
payment details and a `Continue payment` action. Activity also exposes
`Refresh payment status`; Pay restores the durable payment, payout identity,
funding selections and preferences before continuing to review or the saved
recovery stage.

When an active payout marker exists without a visible payment, Pay and Activity
show a reconciliation card instead of offering a replacement identity. It
states that the original payment is not visible on this origin and provides a
reconciliation action. It does not infer that no funds moved. Cancellation is
not offered until a supported source-chain and Stellar no-submission proof is
available.

The current UI does not expose cancellation because local absence of hashes is
not on-chain reconciliation. Submitted or partially submitted payments remain
recoverable and cannot be discarded. The lifecycle helper accepts cancellation
only with an explicit supported no-submission proof.

## Verification

Focused checks passed locally:

- payment persistence regression: 5/5;
- payment lifecycle regression: 5/5;
- SPP payout lifecycle regression: 3/3;
- UI workflow regression: 11/11;
- TypeScript `tsc --noEmit --incremental false`;
- `git diff --check`.

These checks cover shared state ownership, consecutive payout lifecycles,
interrupted-payment safeguards, Activity actions and zero-stage cancellation.
They do not prove the rendered browser journey.

Interactive browser acceptance remains outstanding because browser control was
not available in this session. The exact customer verification action is:

1. In the dedicated profile that originally created Payment #2, open
   `http://localhost:3001`, reload, and confirm Pay shows the recovery card.
2. Open Activity and confirm the same payment ID/details are visible.
3. Select `Continue payment`, return to Pay, and confirm the original Base +
   Arbitrum selections and 0.50 USDC draft remain unchanged.
4. Select `Refresh payment status`, then continue until the existing review or
   the correct saved recovery stage appears. Stop before any wallet signature.
5. If the current Brave profile still has no Payment #2 record, do not create a
   replacement identity; record that the state is absent from that origin and
   continue from the profile that contains the original durable record.

No claim is made that Payment #2 has been restored or that the live customer
journey has passed until those browser checks are observed.
