# Submission screenshot manifest

## Current inventory

The isolated Brave reconstruction screenshot is preserved and contains no
passphrase, seed, ciphertext or note contents:

| Filename | Screen | Evidence |
| --- | --- | --- |
| [`portable-vault-brave-recovered-2026-12-31.png`](portable-vault-brave-recovered-2026-12-31.png) | Recovered Vault | `0.0097040 USDC`, `10` synchronized notes, and redacted public identity suffixes visible in Brave at `localhost:3001` |
| [`portable-vault-brave-notes-2026-12-31.png`](portable-vault-brave-notes-2026-12-31.png) | Expanded note evidence | All 10 rendered note rows with amount, status, creation ledger and leaf; no passphrase, ciphertext or note contents |
| [`portable-vault-brave-preflight-2026-12-31.png`](portable-vault-brave-preflight-2026-12-31.png) | SDK withdrawal preflight | Runtime `checkTransact` pass, estimate, pool fee, note availability, max spend, change and remaining balance; exact XLM resource fee remains unavailable from the pinned SDK |
| [`portable-vault-brave-locked-2026-12-31.png`](portable-vault-brave-locked-2026-12-31.png) | Locked recovered Vault | Brave Lock completed; no passphrase or storage contents visible. Reopen/sync remains pending because the recovery passphrase is customer-controlled |
| [`portable-vault-brave-unlocked-reopened-2026-12-31.png`](portable-vault-brave-unlocked-reopened-2026-12-31.png) | Reopened recovered Vault | Customer-unlocked Brave Vault after the preserved Lock step; aggregate balance, note count, identities and preflight remain visible |
| [`portable-vault-brave-withdrawal-confirmed-2026-12-31.png`](portable-vault-brave-withdrawal-confirmed-2026-12-31.png) | Confirmed authorized withdrawal | Brave runtime after the authorized withdrawal; confirmed hash, `0.0096030 USDC` remaining, `11` notes, `2` spendable and `0` pending |

## README-ready product captures — 2027-01-01

These six files are genuine Tacenda application screenshots supplied for the
README. They show captured UI states and do not independently prove a new
wallet authorization, blockchain transaction or completed route. The separate
OKX wallet screenshot supplied with them is intentionally excluded because it
shows external wallet UI rather than Tacenda.

| Filename | Screen | Evidence boundary |
| --- | --- | --- |
| [`tacenda-pay-workspace-2027-01-01.png`](tacenda-pay-workspace-2027-01-01.png) | Pay workspace | Connected Wallet Assets, Private mode, supported source balances, destination and fee-aware payment estimate |
| [`tacenda-private-payment-preparation-2027-01-01.png`](tacenda-private-payment-preparation-2027-01-01.png) | Private Pay preparation | Existing SPP Vault readiness, payout-identity preparation, reserve/trustline checks and encrypted-backup verification |
| [`tacenda-private-payment-review-2027-01-01.png`](tacenda-private-payment-review-2027-01-01.png) | Private Pay review | Exact amount, source allocation, fee reserve, destination, network authorization and start boundary |
| [`tacenda-private-payment-progress-2027-01-01.png`](tacenda-private-payment-progress-2027-01-01.png) | Private Pay progress | Captured in-progress cross-chain confirmation state; not presented as a completed receipt |
| [`tacenda-payment-confirmed-2027-01-01.png`](tacenda-payment-confirmed-2027-01-01.png) | Payment receipt | Captured Tacenda confirmation receipt with amount, route and fee summary; verify hashes against the evidence ledger before treating it as proof |
| [`tacenda-gas-station-refill-2027-01-01.png`](tacenda-gas-station-refill-2027-01-01.png) | Gas Station receipt | Captured refill UI showing funding method, destination gas amount and delivery result; not a new transaction record |

The remaining submission screenshots are still pending and must be captured
only from preserved browser state.

The source-level UI has the relevant screens in `frontend/src/app/page.tsx`, `frontend/src/components/SpendPrivatelyTab.tsx`, `frontend/src/components/ReceivePrivatelyTab.tsx` and `frontend/src/components/SppVaultPanel.tsx`. A historical audit mentioned a 1440×900 browser observation, but that image is not a preserved submission artifact and must not be represented as an available screenshot.

## Safe capture plan

Capture into this directory only after opening the existing application origin and confirming that the browser profile, encrypted identities, local storage and OPFS are unchanged. Do not clear site data, create a replacement identity or submit a transaction for the purpose of taking a screenshot.

| Filename | Screen | Capture condition |
| --- | --- | --- |
| `01-pay-workspace.png` | Main Pay workspace | No wallet prompt; show Pay / Receive / Vault, supported Testnet route labels and the primary action. |
| `02-fragmented-review.png` | Fragmented funding review | Use an existing prepared draft or a non-submitting review state. Show source chains, exact amount, fees, allocation and destination. |
| `03-private-progress.png` | Private progress | Use an existing historical/recoverable state only. If no such state exists, mark this item unavailable rather than fabricating progress. |
| `04-completed-receipt.png` | Completed receipt | Show only an existing receipt whose hashes are linked in `SUBMISSION_TRANSACTION_LEDGER.md`; do not create a new receipt. |
| `05-receiving-identities.png` | Receive walkthrough | Show Client A/B controlled Testnet harness records, independent receiving G identities and note-owner wording; redact secrets. |
| `06-vault-private-spend.png` | Vault and private-only spending | Show balance/note count and the private-only route state without passphrases, seed material, ciphertext or raw openings. |

## Responsive audit captures — 2026-12-31

These captures are isolated headless-Chrome renders of the local app, not
physical-device screenshots and not wallet or transaction evidence. Only the
real application screens below are submission-facing; the historical simulator
render remains in the repository for rollback context and is intentionally not
listed as a submission capture. The full assessment is in
[`MOBILE_COMPATIBILITY_AUDIT_2026-12-31.md`](../MOBILE_COMPATIBILITY_AUDIT_2026-12-31.md).

| Filename | Screen | Evidence |
| --- | --- | --- |
| [`mobile-render-360-pay-2026-12-31.png`](mobile-render-360-pay-2026-12-31.png) | Pay at 360px | Responsive disconnected Pay workspace after the overflow fix |
| [`mobile-render-390-pay-2026-12-31.png`](mobile-render-390-pay-2026-12-31.png) | Pay at 390px | Responsive Pay workspace |
| [`mobile-render-430-pay-2026-12-31.png`](mobile-render-430-pay-2026-12-31.png) | Pay at 430px | Responsive Pay workspace |
| [`mobile-render-360-receive-2026-12-31.png`](mobile-render-360-receive-2026-12-31.png) | Receive at 360px | Request form, Vault gate and mobile navigation |
| [`mobile-render-360-vault-2026-12-31.png`](mobile-render-360-vault-2026-12-31.png) | Vault at 360px | Unlock and reconstruction controls |
| [`mobile-render-360-activity-2026-12-31.png`](mobile-render-360-activity-2026-12-31.png) | Activity at 360px | Empty activity state and refresh control |
| [`mobile-render-360-wallet-picker-2026-12-31.png`](mobile-render-360-wallet-picker-2026-12-31.png) | Wallet picker at 360px | Mobile wallet selection surface |

## Exact capture procedure

1. Open the preserved `http://localhost:3001` origin. If it is not already running, start only the repository's single approved Next.js server; do not reset browser storage.
2. Confirm the origin, connected account and network before capture. Stop if the existing encrypted identity or OPFS record is missing.
3. Capture `01` and `02` without submitting a wallet transaction. Use the current draft only if its amount and destination are clearly labeled as a review state.
4. Capture `03` and `04` only from an existing state or receipt. Link the visible hash to the ledger; otherwise record “not captured.”
5. Open the receiving walkthrough and capture `05` with no recovery secrets visible.
6. Unlock the existing Vault only with the owner present and capture `06`. Do not record or store the passphrase.
7. Check 1440×900, 1280×800, 1024×768 and a natural-scroll mobile view. The isolated responsive mobile render is recorded in [`MOBILE_COMPATIBILITY_AUDIT_2026-12-31.md`](../MOBILE_COMPATIBILITY_AUDIT_2026-12-31.md); preserved-profile desktop zoom, keyboard focus, browser-console and physical-device wallet checks remain separate manual gates.

## Redaction rules

Never include seed phrases, private keys, passphrases, encrypted identity blobs, OPFS contents, wallet-extension approval details, access tokens, environment variables or raw private-note openings. Public addresses, transaction hashes and explorer URLs may remain visible when they are already documented in the evidence ledger.

## Status at packaging

The recovered Vault, expanded-note, SDK-preflight, locked-state, post-reopen
and confirmed-withdrawal screenshots are **preserved browser evidence**. They
were captured from the recovered Brave origin without exposing credentials or
altering the original Chrome profile. The authorized withdrawal is independently
reconciled in the recovery evidence document.
