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

## Exact capture procedure

1. Open the preserved `http://localhost:3001` origin. If it is not already running, start only the repository's single approved Next.js server; do not reset browser storage.
2. Confirm the origin, connected account and network before capture. Stop if the existing encrypted identity or OPFS record is missing.
3. Capture `01` and `02` without submitting a wallet transaction. Use the current draft only if its amount and destination are clearly labeled as a review state.
4. Capture `03` and `04` only from an existing state or receipt. Link the visible hash to the ledger; otherwise record “not captured.”
5. Open the receiving walkthrough and capture `05` with no recovery secrets visible.
6. Unlock the existing Vault only with the owner present and capture `06`. Do not record or store the passphrase.
7. Check 1440×900, 1280×800, 1024×768 and a natural-scroll mobile view. Check keyboard focus, action visibility, clipping, and the browser console. These checks remain pending until a real browser session is inspected.

## Redaction rules

Never include seed phrases, private keys, passphrases, encrypted identity blobs, OPFS contents, wallet-extension approval details, access tokens, environment variables or raw private-note openings. Public addresses, transaction hashes and explorer URLs may remain visible when they are already documented in the evidence ledger.

## Status at packaging

The recovered Vault, expanded-note, SDK-preflight, locked-state, post-reopen
and confirmed-withdrawal screenshots are **preserved browser evidence**. They
were captured from the recovered Brave origin without exposing credentials or
altering the original Chrome profile. The authorized withdrawal is independently
reconciled in the recovery evidence document.
