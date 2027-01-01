# Tacenda project status

## Connected Wallet Assets USDT visibility correction — 2027-01-01

Status: **LOCALLY VERIFIED; NO FINANCIAL TRANSACTION PERFORMED**.

The portfolio API already returned the Ethereum Sepolia USDT balance, but the
collapsed network summary displayed only the USDC subtotal. The summary now
includes non-USDC discovered token balances, so the 100 USDT appears under
Ethereum Sepolia in All discovered as `not Private Pay eligible`. The existing
supported-USDC filter and Private Pay source selection are unchanged.

Focused UI and Pay regressions pass **11/11** and **6/6**; TypeScript and the
production build pass. No wallet, browser storage, balance or transaction state
was accessed or changed.

## Public submission entry-point correction — 2027-01-01

Status: **LOCALLY VERIFIED; NO FINANCIAL TRANSACTION PERFORMED**.

The public submission experience no longer exposes the Demo Simulator toggle,
the sample fragmented wallet, or the Guided Demo header link. Next.js redirects
`/guided-demo` to `/` while retaining `frontend/src/app/guided-demo/` unchanged
as rollback material. Real wallet connection, Pay, Receive, Vault, Activity and
Gas Station code paths remain in the live application; no transaction logic was
changed and no browser or wallet state was modified.

README navigation now presents the actual `/` workspace as the starting point.
The simulator screenshot is omitted from the submission screenshot manifest but
the file remains preserved for historical rollback context.

Focused UI/Gas Station regressions pass **32/32**; TypeScript and production
build pass. A separate temporary Chrome profile rendered the real application at
1440px, 390px and 360px with no horizontal overflow. Pay, Receive, Vault,
Activity and Pay return navigation were clicked without wallet prompts. The
built app returned HTTP 200 for `/` and HTTP 307 from `/guided-demo` to `/`.
Existing browser profiles, wallet sessions, Vault data and Testnet state were
not accessed or changed.

## Final sponsor security and submission accuracy review — 2027-01-01

Status: **LOCALLY VERIFIED; NO FINANCIAL TRANSACTION PERFORMED**.

The smart-account relayer now requires host-function-bound address
authorization for smart-account execution and deployment. Unauthenticated
direct token/SAC operations are rejected; the only intentionally permissionless
operation is the shaped CCTP `mint_and_forward` path. Server-side sponsor
controls add request-size, duplicate-request, per-client/global rate,
concurrency and prepared-fee limits. Stellar Testnet simulation remains the
boundary that verifies the submitted authorization signature, nonce and
expiration; the route does not independently verify WebAuthn cryptography.

Focused relayer tests pass 3/3. The deterministic CI-equivalent frontend suite
passes 176/176; TypeScript, diff checks and production build pass. No wallet,
Vault, browser state or Testnet transaction was accessed or changed.

`rules.md` now labels Receive as manual/request-bound rather than a genuine
muxed-invoice capability and labels auditor/selective disclosure as incomplete.
README navigation now leads with five capabilities, verified Receive #1 and Gas
Station evidence, and exact clone/setup steps. The production-only package-lock
audit reports 28 advisories; no indiscriminate
dependency upgrade was applied. A minimal GitHub Actions workflow runs the
locked deterministic checks, TypeScript and production build while excluding
the live-RPC and local-Chromium tests.

Remaining blockers: the deployed Next.js/dependency tree still has advisories
requiring a separately reviewed upgrade, and the relayer's in-memory abuse
controls are per process rather than a distributed quota. Permissionless CCTP
forwarding remains intentionally callable, bounded by contract validation and
the sponsor controls above.

## Guided Demo implementation — 2027-01-01

Status: **IMPLEMENTED BUT UNVERIFIED FOR RENDERED BROWSER ACCEPTANCE**.

Added an isolated `/guided-demo` route for the final submission walkthrough.
It has no imports from Tacenda's wallet, Vault, Activity, payment or financial
API code and uses only fixed constants plus in-memory React state. It provides
three restartable missions: fragmented Spend, Receive and protect, and
cross-chain Gas Station delivery. Simulated actions are labelled as sample or
simulated; historical evidence links point to the genuine Receive #1, Private
Pay and Gas Station Testnet records.

The live app has one passive `Explore Guided Demo` header link. Focused
`node --test scripts/guided-demo-regression.test.mjs` passed **5/5**;
TypeScript, `git diff --check`, production build and read-only HTTP checks for
`/guided-demo` and `/` passed. The build required clearing only generated
`frontend/.next` after an `ENOSPC` artifact write failure. No wallet provider,
financial API, browser storage, Vault identity, payment record, or Testnet
transaction was accessed or changed.

Rendered desktop/mobile inspection and interaction acceptance remain pending
because no browser inspection session was available. Unrelated dirty contract,
rules, research and proof-of-concept files remain untouched and outside the
Guided Demo change set.

## MetaMask Account 2 Receive #1 provider-binding correction — 2027-01-01

Status: **LOCALLY VERIFIED THROUGH THE FIRST METAMASK APPROVAL PROMPT; NO
TRANSACTION SUBMITTED; PUBLISHED TO `dalamaa/Tacenda` `main`**.

The independent Receive #1 checkout now uses explicit EIP-6963 MetaMask
identity when available and carries the selected discovery key through review,
validation and burn. Rabby-compatible providers exposing `isMetaMask` cannot be
selected as MetaMask when EIP-6963 is present, and the existing provider-change
identity/brand safety check remains active. Focused wallet/receive/request
regressions passed 29/29 and TypeScript passed.

The preserved checkout was browser-validated with MetaMask Account 2
`0xbAf228755E5D97112F6EfBf79E03d179eE534fdA` on Base Sepolia. Read-only RPC
evidence at `2027-01-01T05:34:02.656Z` reported `0.059974 USDC`, `0.000500 ETH`,
zero allowance to the Circle TokenMessenger and pending nonce `0x1`. The exact
`0.050006 USDC` approval prompt is open and waiting for the customer; it has
not been confirmed. The deterministic burn plan is documented, including the
request-bound Stellar destination and CCTP domains. See
[`docs/METAMASK_PROVIDER_BINDING_CORRECTION_2027-01-01.md`](docs/METAMASK_PROVIDER_BINDING_CORRECTION_2027-01-01.md).

The recipient Vault, Receive #1 request and identities remain preserved. No
full regression suite was rerun. Existing unrelated dirty files remain
excluded from the publication set. The GitHub push published source and
documentation to `main`; deployment behavior remains subject to the repository
hosting configuration and was not claimed from this local browser check.

## Post-cancellation private payment evidence checkpoint — published 2026-12-31

Status: **LIVE TESTNET PAYMENT RECONCILED; EVIDENCE AND PAY CORRECTION
RELEASES PUBLISHED; CUSTOMER WALLET/Vault ACCEPTANCE REMAINS OPEN**.

The preserved Brave profile contains the cancelled Payment #2 Activity record
(`1798760188181`) and a subsequent completed payment (`1798772061625`) to the
Arbitrum Sepolia merchant `0xC50E5C1B7f5915F96852e50Eb6Ad52C8880A475A`.
Read-only Base, Arbitrum, Circle Iris, Stellar Horizon and SPP checks confirm
the exact `0.500000 USDC` merchant mint and the full transaction graph. The
reconciled payment used the Private Vault (`0.000480`), Base (`0.377235`) and
Arbitrum (`0.122649`) sources, for a total reviewed debit of `0.500364 USDC`.
It must be described as a mixed Vault/Base/Arbitrum payment, not Base/Arbitrum
only. Full hashes, balances, fees and the selection defect are in
[`docs/POST_CANCELLATION_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md`](docs/POST_CANCELLATION_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md).

Application rollback reference before the follow-up UX corrections:
`e1a957e`. The evidence commit `f335f9d` and annotated tag
`checkpoint-post-cancellation-private-payment-accepted-2026-12-31` are
published to `dalamaa/Tacenda` `main`. The correction evidence is in
[`docs/PAY_WORKSPACE_CORRECTIONS_2026-12-31.md`](docs/PAY_WORKSPACE_CORRECTIONS_2026-12-31.md).
The follow-up Pay correction release is also published at `f3c5942` on
`main`. The public alias `https://tacenda-theta.vercel.app/` and
`/receive-test` returned HTTP 200 and served a page bundle containing the
correction markers; this was a read-only HTTP/bundle check, not wallet or
transaction execution.
The independent reconciliation report for successful payment
`1798772061625` is now in
[`docs/SUCCESSFUL_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md`](docs/SUCCESSFUL_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md).
No new transaction or wallet authorization was performed during reconciliation
or correction verification.

## Customer payment lifecycle and Pay workspace correction — 2026-12-31

Status: **PUBLISHED; FOCUSED 31/31 AND FULL 162/162 REGRESSIONS PASSED;
PRODUCTION BUILD PASSED; CUSTOMER WALLET/Vault ACCEPTANCE REMAINS OPEN**.

The Pay/Activity recovery path now performs an actual read-only reconciliation
before cancellation. Payment #2 is bound to its immutable public identity and
the new /api/payments/reconcile verifier revalidated current Base Sepolia and
Arbitrum Sepolia nonces, USDC balances/allowances, the recorded no-matching
approval/burn scan, Stellar payout USDC balance and intended merchant balance.
It returned no-submission-confirmed at current Testnet time. The existing
Arbitrum standing allowance is surfaced as current allowance evidence but is
not classified as a Payment #2 authorization because the recorded leg-specific
approval scan found no match.

The customer-facing recovery action now has loading, success and actionable
failure states. Cancel opens an explicit confirmation, reruns the verifier,
archives an accurate no-transaction cancellation record in Activity, retires
the payout metadata while preserving the encrypted identity record, clears the
temporary payment draft and releases the active lock. Funding, authorization,
pending-nonce or verifier failures leave the payment and identity unresolved.
No customer cancellation was executed in this pass.

Active payments now snapshot destination, recipient, amount, selected sources,
funding preferences, excluded source IDs and an execution-derived operation
plan. The Pay workspace renders monotonic `Operation x of y — label` progress
with internal authorization/submission/confirmation/delivery stages. Permanent
safe-metadata diagnostics were removed from normal Pay; orphan recovery remains
contextual. Fresh drafts exclude the Vault until the customer selects it, while
active reviewed snapshots remain unchanged. Focused Pay/lifecycle/persistence/UI
checks pass 31/31, the full frontend bundle passes 162/162, TypeScript passes,
and the production build passes. The preserved browser tab loaded the corrected
local Pay response without storage, identity, wallet or transaction mutation;
rendered 100%/75% screenshot inspection remains pending.

## Payment #2 read-only reconciliation — 2026-12-31

Status: **NO CUSTOMER FUNDING FOUND; SAFE-TO-CANCEL CLASSIFICATION ESTABLISHED;
LOCAL CANCELLATION NOT EXECUTED**. The requested source-chain and Stellar
reconciliation is complete. For local Payment #2 `1798760188181`, there is no
matching Base or Arbitrum approval or CCTP burn, no pending funding-wallet
nonce, no Circle message, no Stellar USDC arrival or SPP withdrawal, and no
USDC at the intended Arbitrum merchant. The payout G only has successful
account-creation and USDC-trustline setup transactions. The full evidence is in
[`docs/PAYMENT_2_READ_ONLY_RECONCILIATION_2026-12-31.md`](docs/PAYMENT_2_READ_ONLY_RECONCILIATION_2026-12-31.md).

The external evidence makes the orphan safe to cancel from a
financial-submission perspective. The remaining blocker is local: the old
authoritative active-payment record was deleted while encrypted payout
metadata remained, and the current app intentionally refuses to invent a
record or offer cancellation without a supported retirement operation. No
storage, identity or payment mutation was performed. The real browser rendered
the expected fail-closed recovery card, and no wallet authorization was
reached.

## Fresh customer-browser boundary — 2026-12-31

An isolated temporary Brave profile independently loaded the current local
application without inheriting Payment #2 storage. Pay accepted a positive
`0.500000` draft and exact recipient, showed a live Circle quote, and stopped
at review with `Connect the existing wallet before reviewing a payment`; no
orphan recovery card appeared. Receive accepted a positive `0.500000` draft
and showed a `0.500065` payer debit / `0.4999000` expected Vault credit quote;
request creation remained disabled because the fresh profile's Vault was
locked. No identity, request, wallet authorization or transaction was created.

This independently verifies the current app does not reproduce the orphan
defect for a fresh browser, but it does not complete the customer acceptance
milestone: the wallet/Vault authorization boundary still requires the user's
existing wallet and Vault intervention. The accepted customer profile and all
identities remain untouched.

## Final reliability verification — 2026-12-31

Status: **AUTOMATED AND DISPOSABLE-BROWSER VERIFICATION GREEN; CUSTOMER WALLET ACCEPTANCE REMAINS OPEN**.

The final local verification pass preserved the existing browser state, payment
records, identities and worktree changes. `node --test scripts/*.test.mjs`
passed **158/158** with one local Next.js server, including the live read-only
Gas Station pre-signing envelope check and the disposable SPP worker/storage
browser check. `npx tsc --noEmit --incremental false`, the production build and
`git diff --check` also passed. The build emitted only the existing
`@stellar/freighter-api` deprecation warning.

The only source changes in this pass were regression-harness boundary updates
for the current lifecycle and wallet-discovery interfaces; no product financial
path, contract, deployment or browser state was changed. The Gas Station check
reached the signing boundary with `broadcast:false`; no wallet signature or
transaction broadcast occurred. The SPP browser check used an isolated
disposable profile and temporary OPFS state.

This pass did not repair or reconstruct historical Payment #2, authorize a
current customer Pay or Receive journey, or perform rendered 100%/75% viewport
inspection of the customer Pay/Receive surfaces. Payment #2 remains locally
blocked pending a supported no-submission retirement operation. Existing dirty and
experimental worktree changes remain preserved and are not implicitly treated
as publication-ready.

# Payment #2 profile and desktop recovery audit — 2026-12-31

Status: **ROOT CAUSE IDENTIFIED; SAFE RECOVERY REMAINS BLOCKED BY MISSING
AUTHORITATIVE PAYMENT RECORD; DESKTOP GRID CORRECTION CUSTOMER-CONFIRMED**. The
customer independently verified the dedicated Tacenda profile through
`brave://version`: `/Users/michaeltemmy/Library/Application Support/Tacenda Acceptance Profile/Default`.
Its display name is `Personal` and its origin is `http://localhost:3001`.
Wrong-profile use is ruled out and this investigation is closed. Its LevelDB
history contains Payment #2 `1798760188181`, followed by a delete of the active
payment key while `GBSDPU…ZH4J` payout metadata remained active. The
pre-`6bdd042` recalculation path performed that delete. The current code
preserves active payments during recalculation, but cannot safely restore a
record already removed from the browser's authoritative store.

Pay and Activity now report orphaned payout metadata as a missing Activity
record, show one reconciliation surface, and refuse replacement identities or
local cancellation without source-chain/Stellar reconciliation. The recovery
surface is outside the Pay split grid, restoring the desktop Pay / wallet-assets
and estimate columns. Details are in
[`docs/PAYMENT_RECOVERY_PROFILE_AND_LAYOUT_AUDIT_2026-12-31.md`](docs/PAYMENT_RECOVERY_PROFILE_AND_LAYOUT_AUDIT_2026-12-31.md).

Focused payment persistence, lifecycle, SPP payout lifecycle and UI checks,
TypeScript and diff checks pass. The screenshot runner was unavailable to Codex,
so the screenshot is customer-provided evidence of layout only; it is not proof
that Payment #2 can continue or that a transaction was submitted.

## Fresh-session submission handoff

- Preserve the orphaned payout identity, non-secret draft and all evidence. Do
  not reconstruct, replace, cancel, reset storage or authorize a transaction.
- Reconcile Payment #2 only from source-chain and Stellar evidence: locate any
  approval, CCTP burn, attestation, Stellar arrival, SPP deposit/withdrawal and
  destination mint; then restore the original payment record or establish safe
  cancellation eligibility. Missing local hashes are not proof of no funding.
- Treat `29ea76f` as the safest application checkpoint. Its recalculation path
  preserves active records for fresh payments and focused regressions cover the
  lifecycle; that does not repair the historical orphan.
- The completed evidence inventory is authoritative in
  [`docs/SUBMISSION_TRANSACTION_LEDGER.md`](docs/SUBMISSION_TRANSACTION_LEDGER.md),
  [`docs/SUBMISSION_CAPABILITY_MATRIX.md`](docs/SUBMISSION_CAPABILITY_MATRIX.md)
  and [`docs/SUBMISSION_EVIDENCE_AUDIT.md`](docs/SUBMISSION_EVIDENCE_AUDIT.md).
  Their final counters are now synchronized: four private journeys, one
  corrected-cap fragmented journey and one live Ethereum Sepolia route.
- Next priority order: resolve genuine blockers; publish only reviewed code and
  documentation; complete feasible Receive/Gas Station evidence with explicit
  authorization; finish README/submission/rubric/screenshot work; verify the
  deployment; submit. Do not spend the remaining time on speculative Payment #2
  patches.

## Payment reconciliation and contextual authorization UX — 2026-12-31

Status: **RECONCILED HISTORICAL PAYMENT PRESERVED; FOCUSED UX CORRECTION VERIFIED; NO NEW TRANSACTION SUBMITTED**. The completed 1.200000 USDC Base + Ethereum Sepolia fragmented private payment is fully reconciled, including the previously omitted two SPP deposit fees and the 0.496659 USDC Ethereum residual allowance. The exact evidence is in [`docs/PAYMENT_UX_AND_RECONCILIATION_ACCEPTANCE_2026-12-31.md`](docs/PAYMENT_UX_AND_RECONCILIATION_ACCEPTANCE_2026-12-31.md).

The existing payment lifecycle now shows structured wallet authorization context before an actual approval, burn or Standard transfer request; validates that a newly confirmed approval exactly equals the reviewed amount; defers dependent burn gas until allowance confirmation; displays precise native fees; and provides `Recalculate and review` for an unfunded network/account-change failure. Receipt accounting now exposes Circle fees, SPP pool fees, native wallet gas and unused reserve separately. Focused checks pass: payment UX 3/3, Pay 6/6, UI workflow 11/11, CCTP 10/10, gas preflight 10/10, receipt 2/2, TypeScript and diff checks. The prior 100% rendered screenshots remain the layout evidence; a fresh headless Brave screenshot was not produced because the local compositor failed with `CVDisplayLinkCreateWithCGDisplay`.

No browser state, Vault, identity backup, wallet account or live payment record was changed. No transaction was signed or broadcast. No remote push or deployment.

## Fragmented Private #1 live reconciliation — 2026-12-31

Status: **LIVE TESTNET GRAPH RECONCILED; UX correction work follows; no new
transaction submitted during reconciliation**. The customer-reported Base +
Ethereum Sepolia private payment to
`0xd14f8675bbd8bf28f1d160d50dff01aa160ee71b` completed with exact
`1.200000 USDC` merchant credit. Read-only Base, Ethereum, Circle Iris,
Horizon and Soroban checks found one approval and burn per source, two exact
Stellar arrivals, two successful SPP deposits, one `1.200000` outbound private
burn and one Base destination mint. Source debits matched the reviewed
`0.397090` + `0.803341` allocation exactly and both stayed inside the strict
5% ceilings.

The complete evidence and links are in
[`docs/FRAGMENTED_PRIVATE_1_RECONCILIATION_2026-12-31.md`](docs/FRAGMENTED_PRIVATE_1_RECONCILIATION_2026-12-31.md)
and [`docs/SUBMISSION_TRANSACTION_LEDGER.md`](docs/SUBMISSION_TRANSACTION_LEDGER.md).
The review fee reserve `0.000431 USDC` reconciles to `0.000131` Circle inbound
fees, `0.000200` two SPP deposit fees and `0.000100` SPP withdrawal fee; the
previous `0.000231` receipt line omitted the deposit fees. No reserve remains
unused. Ethereum approval was manually entered as `1.300000 USDC`; `0.803341`
was consumed and `0.496659 USDC` remains authorized. No revocation was sent.

The payout signer is distinct from the funding identity, but it matches the
earlier P2 payout G, so the evidence proves separate payout signing rather
than a newly generated per-payment identity. The capability matrix now counts
four Pay Privately journeys, one corrected fragmented-cap journey and one live
Ethereum coverage execution.

Checkpoint date: 2026-12-31
Branch: `checkpoint/bnb-customer-acceptance-2026-12-30`
Base HEAD: current local Git checkpoint
Hackathon deadline: January 1, 2027, 11:00 AM UTC-6
Network/budget: Testnet only / $0

## Urgent Private Vault reopening incident — 2026-12-31

Status: **ORIGINAL STORAGE INCIDENT UNRESOLVED; DEDICATED PROFILE RECOVERED;
PAYMENT AUTHORIZATION PENDING**. Brave Profile 1 and the `http_localhost_3001` origin
identifier match the accepted isolated recovery, but the accepted Brave SPP
container `File System/005` is no longer present. The current profile instead
shows a newer `.opfs-sahpool-encrypted` container with only small opaque files,
and its Local Storage lacks the saved SPP funding-identity marker. Chrome Default
still contains that marker and the preserved legacy pool. No storage, OPFS
payload, identity backup or transaction was changed.

The pinned SDK's real browser lifecycle passes `create → close → open`; it
rejects `createNew: true` against an existing database with the exact reported
purpose-mismatch error. The application now classifies that mismatch and fails
closed without replacement or reconstruction. This is a storage-state/mode
boundary, not evidence that the accepted post-withdrawal database was proven
corrupt. The accepted withdrawal record remains valid, but post-withdrawal
lock/reopen was never independently verified. An isolated second browser
process reopened the same disposable database after a local development-server
restart with purpose `open`. Full incident evidence is in
[`docs/PRIVATE_VAULT_REOPENING_INCIDENT_2026-12-31.md`](docs/PRIVATE_VAULT_REOPENING_INCIDENT_2026-12-31.md).

The approved clean-profile reconstruction has now been completed in the
dedicated Brave profile and Vault lock/unlock succeeded. The original Brave
storage disappearance remains unresolved; reconstruction success is not being
presented as a resolution of that incident. Do not reconstruct again or modify
browser storage without fresh approval. Fragmented Private #1 remains
authorization-gated and no new transaction has been submitted.

## Allowance-aware payment review — 2026-12-31

Status: **READ-ONLY REVIEW VERIFIED; PAYMENT AUTHORIZATION PENDING**. The
initial review deadlock was caused by estimating each CCTP burn while its exact
USDC TokenMessenger allowance was zero. The shared preflight now estimates the
exact bounded approval, explicitly defers the dependent burn estimate, and
refreshes allowance, source balance, Circle quote/finality and burn gas after
approval confirmation before presenting the burn authorization. Sufficient
allowances continue to skip approval and estimate the burn directly. Standard
and Private CCTP paths share this behavior; no approval or burn was submitted.

The raw read-only approval checks for the current Base + Ethereum plan are:

- Base Sepolia: `56,240` gas at `6,000,000` wei; approval cost
  `337,440,000,000` wei; 20% reserve `404,928,000,000` wei
  (`0.000000404928 ETH`).
- Ethereum Sepolia: `140,018` gas at `1,633` wei; approval cost
  `228,649,394` wei; 20% reserve `274,379,273` wei
  (`0.000000000274379273 ETH`).

The previous `0 ETH` display was precision truncation, not an estimation or
aggregation failure. The UI now shows sub-micro-ETH values and expandable raw
wei values. Focused gas-preflight tests pass **10/10**, TypeScript and diff
checks pass. The live review must still be refreshed and presented for explicit
customer authorization; no transaction signature or broadcast is authorized.

### UI polish requirements applied in focused correction

The payment-review and private-payment-preparation modals now use a wider
desktop modal, side-by-side information where appropriate, viewport-bounded
height, a scrollable content region, persistent action footer, compact spacing,
expandable technical details, responsive mobile layout and an accessible
primary action at 100% and 75% zoom. Financial validation remains the
authorization boundary.

## Immediate Pay usability correction — 2026-12-31

The focused Pay usability correction is implemented and rendered in an isolated
temporary Brave profile. Preparation, readiness, review, retry and start-payment
actions now use operation-level duplicate guards and visible state-driven
feedback. The workspace is centered at a 1120px desktop boundary. The
preparation/review modal is viewport-bounded with a fixed footer, scrollable
content, compact summary, aligned funding rows and side-by-side EVM
authorization sections. The review allocation and financial safeguards were not
changed.

UI workflow 9/9, gas preflight 10/10, payment regression 6/6, TypeScript and
diff checks pass. Rendered screenshots and the evidence boundary are in
[`docs/UI_POLISH_ACCEPTANCE_2026-12-31.md`](docs/UI_POLISH_ACCEPTANCE_2026-12-31.md).
The screenshots verify layout using an isolated non-transactional session draft;
they do not claim live wallet execution. No transaction was signed or broadcast.
The production build remains pending because the existing user development
server occupies port 3001; it was not stopped.

## Final acceptance responsive/mobile audit — 2026-12-31

Status: **RESPONSIVE LAYOUT VERIFIED; PHYSICAL MOBILE WALLET AND MOBILE
TRANSACTION EXECUTION NOT TESTED**. An isolated temporary Chrome profile rendered
the local app at 360px, 390px and 430px widths. Pay, Receive, Private Vault and
Activity stayed within the viewport after the targeted polish fixes. The
wallet picker was rendered at 360px and is contained/scrollable. A connected
Demo Simulator state exposed a 20px overflow in the signer summary rows; those
rows were corrected with `min-w-0`, and the isolated 360px Gas Station render
then measured no horizontal overflow.

The limited source changes are in `VaultHeader.tsx`, `SpendPrivatelyTab.tsx`
and `ConnectedWalletAssets.tsx`: the header wraps controls on small screens,
Pay's grid/form items can shrink, connected signer rows truncate safely, and
the wallet picker scrolls inside the viewport. No wallet, storage, identity,
receipt or financial state was changed. No transaction was submitted.

Evidence and screenshots are in
[`docs/MOBILE_COMPATIBILITY_AUDIT_2026-12-31.md`](docs/MOBILE_COMPATIBILITY_AUDIT_2026-12-31.md)
and [`docs/screenshots/README.md`](docs/screenshots/README.md). The pinned SPP
WebAssembly/worker/encrypted-OPFS path and the existing EIP-6963/EIP-1193,
`eth_sendTransaction` and `eth_signTypedData_v4` boundaries are implemented but
unverified on MetaMask Mobile or a physical device. The accepted isolated
Brave recovery proves compatible desktop-browser recovery, not mobile,
universal cross-device or Mainnet readiness. Financial portability is recorded
as a customer/ecosystem benefit without making those claims.

The final Gas Station regression check was also resolved: the failing assertion
expected the older `new Address(sourceAccount)` source spelling, while the
current SDK 14 path explicitly builds a validated account `ScAddress` from the
reviewed G-address bytes. The test now protects that semantic boundary and
`npm run test:gas-station` passes **12/12**; no execution path was weakened.

Final deterministic verification is green across **158/158 tests** in the
current frontend regression bundle, including Pay, Receive, wallet connection,
SPP storage/recovery, confidential flow, CCTP, Gas Station, receipt and UI
feedback checks. The live Gas Station envelope test was rerun with Stellar
Testnet network access and reached the signing boundary with `broadcast:false`;
the browser-storage test was rerun with local-bind permission. Neither test
submitted a transaction or changed wallet/storage state. `npm run build`,
TypeScript checking and `git diff --check` also pass; the build retains only
the existing Freighter deprecation warning.

The mobile milestone is closed. The acceptance matrix is now capability-based:
P1 single-source, P2 fragmented and the `.490000` private-only settlement are
three completed Pay Privately journeys; P2 is excluded only from the corrected
fragmented-spending-cap category because Base exceeded its reviewed five-percent
ceiling by two raw units. Receive Privately has zero complete checkout-to-Vault
executions; Client A/B are deposit graphs only. Ethereum Sepolia has zero live
customer executions and requires one live route-coverage journey, not three
Ethereum payments. Portable Vault recovery and recovered spending remain
accepted and have no three-run quota.

Gas Station evidence is reconciled separately: `c68dc09` is a complete
Arbitrum XLM-refill plus Standard-payment workflow, `0c156a6` is a complete BNB
XLM-refill plus native-transfer workflow, and `d5129b5` is one limited USDC-
funded refill plus Standard-payment workflow. `3ccffed` and `375d799` are
contract-level proofs, not customer workflows. The intended release keeps the
BNB native Gas Station route executable while BNB stablecoin Pay/Receive remains
unsupported; unrelated dirty research artifacts do not invalidate the accepted
BNB customer result.

Read-only preflight found the candidate EVM wallet funded on Ethereum Sepolia,
Base Sepolia and Arbitrum Sepolia, Circle contracts present on all three, zero
Ethereum/Base TokenMessenger allowance and a small existing Arbitrum allowance,
live Circle Fast quotes of 1 bps / 1.3 bps / 1.3 bps respectively, and a
healthy Soroban Testnet. The customer Stellar funding account exists with
`9,997.6096287 XLM`; private SPP note availability and identity unlock remain
browser-local and must be checked in the existing profile before Vault-dependent
authorization. The no-broadcast Gas Station envelope reached the signing
boundary at `4,655,039` stroops with `broadcast:false`.

The smallest practical core sequence is three corrected fragmented payments,
with the first using Ethereum + Base to establish live Ethereum coverage, and
three independent Receive checkouts using fresh Base, Arbitrum and Ethereum
requests. Exact amounts, recipient addresses, source caps and fees must be
recomputed immediately before each prompt. No new transaction has been started;
each step remains gated by explicit authorization and immediate reconciliation.

## Portable Vault withdrawal acceptance verified — 2026-12-31

Status: **LIVE TESTNET WITHDRAWAL VERIFIED IN ISOLATED BRAVE VAULT — ORIGINAL
CHROME PRESERVED**. The exact encrypted backup at
`~/Downloads/tacenda-spp-identities.encrypted (1).json` was imported in Brave
on `http://localhost:3001` with the existing recovery passphrase. The isolated
Vault displayed `0.0097040 USDC`, `10` synchronized notes, protected owner
`GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX`, and withdrawal
signer `GDJG6RFOYMTV7FNVSS4P66WLUFS4HPDNO67WDAQ4DT5AJKSV7E525N6V`. The backup,
Brave metadata and displayed signer agree; the roles remain distinct.

Brave Profile 1's SPP container `File System/005/t/00` and opaque payloads
were created at `07:26:55 -0600` on the recovery date, with the largest
462,848-byte payload modified at `07:27:03`. No older Profile 1 SPP container
was found. This is strong physical evidence of fresh SPP storage before
reconstruction, but no before-run filesystem snapshot exists, so it is not
reported as a mathematically independent before-state proof. The pinned SDK's
logical database filename remains `spp.encrypted.db`; no original Chrome file
was read or copied.

The recovery synchronized successfully using the configured public Stellar
Testnet RPC, without an application-configured bootnode or the original Chrome
database. Public RPC evidence returned pool events beginning at ledger
`6,492,267`, including the documented Client A/B ledgers `6,492,267` and
`6,493,810`. The exact balance reconciliation is
`0.4998040 - 0.4900000 - 0.0001000 = 0.0097040 USDC`, matching the previously
verified private-only settlement. Historical transaction references are
preserved in [`docs/PORTABLE_VAULT_RECOVERY_EVIDENCE_2026-12-31.md`](docs/PORTABLE_VAULT_RECOVERY_EVIDENCE_2026-12-31.md).

The browser screenshots verify the aggregate and row-level evidence:
[`portable-vault-brave-recovered-2026-12-31.png`](docs/screenshots/portable-vault-brave-recovered-2026-12-31.png),
[`portable-vault-brave-notes-2026-12-31.png`](docs/screenshots/portable-vault-brave-notes-2026-12-31.png),
and the no-submit preflight at
[`portable-vault-brave-preflight-2026-12-31.png`](docs/screenshots/portable-vault-brave-preflight-2026-12-31.png).
After the documented Lock step, the same Brave Vault was unlocked again with
the existing recovery passphrase; the UI again showed the same balance, note
count, identity suffixes and preflight result. The post-reopen capture is
[`portable-vault-brave-unlocked-reopened-2026-12-31.png`](docs/screenshots/portable-vault-brave-unlocked-reopened-2026-12-31.png).

### Spending-authority SDK preflight — 2026-12-31

The recovered Brave runtime ran the pinned SDK's actual `withdrawalPool.checkTransact`
and `estimate` for `0.0000010 USDC` (`10` seven-decimal units) to the existing
controlled payout signer
`GDJG6RFOYMTV7FNVSS4P66WLUFS4HPDNO67WDAQ4DT5AJKSV7E525N6V`. Read-only Horizon
confirmed that account has the official USDC trustline for issuer
`GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` and a current
USDC balance of `0.0000000`.

The SDK preflight passed with one pool transaction and one pool fee of `1,000`
units (`0.0001000 USDC`). It saw `0.0097040 USDC` available, 3 spendable
notes, 0 pending notes, and SDK `maxSpend()` of `0.0096020 USDC`. The selected
input was the `0.0097000 USDC` note at ledger `6,499,985`, leaf `18`; expected
change was `0.0095990 USDC`, leaving `0.0096030 USDC` across the inventory.
The pool's protocol deposit minimum is `0.0100000 USDC`, deposits are open, and
that minimum does not constrain this withdrawal.

Before authorization, no proof, signature, transaction envelope or network
submission was created. The no-submit estimate did not expose an exact XLM
amount, but the pinned
SDK's supported `withdraw` path internally simulates the prepared Soroban
transaction, applies the resource fee, verifies authorization, then signs,
submits and confirms. The saved withdrawal signer is the source and pays that
Testnet XLM fee. This is not a USDC-balance or recipient-trustline failure.

The recovered Brave Vault was safely locked through the visible Lock control;
the lock-state screenshot is preserved at
[`portable-vault-brave-locked-2026-12-31.png`](docs/screenshots/portable-vault-brave-locked-2026-12-31.png).
The customer-controlled unlock after Lock verified persistence on the same
isolated Brave origin; no original Chrome data was touched.

### Authorized withdrawal result — 2026-12-31

The customer authorized one `0.0000010 USDC` withdrawal to the saved payout
signer `GDJG6RFOYMTV7FNVSS4P66WLUFS4HPDNO67WDAQ4DT5AJKSV7E525N6V`. The standard
pinned SDK execution path completed successfully without the original external
funding wallet and without custom transaction construction:

- Transaction: [`5008e17edd22ef8bf37942888d889994a46398ccb78e54d3c1a93b41dac66efa`](https://stellar.expert/explorer/testnet/tx/5008e17edd22ef8bf37942888d889994a46398ccb78e54d3c1a93b41dac66efa)
- Ledger: `6,541,060`; Horizon status: `successful`; Soroban status: `SUCCESS`.
- Recipient public USDC credit: `0.0000010 USDC`; the official USDC trustline was present.
- Actual charged network fee: `9,813,235` stroops = `0.9813235 XLM`.
- Withdrawal signer XLM: `9,999.5771998` before → `9,998.5958763` after; the exact delta is `0.9813235 XLM`.
- Private balance: `0.0097040 USDC` before → `0.0096030 USDC` after.
- Notes: `10` before → `11` after; `3` spendable / `0` pending before → `2` spendable / `0` pending after.

The submitted input was the preflight-selected `0.0097000 USDC` note. The
`0.0000010 USDC` withdrawal and `0.0001000 USDC` pool fee produced a new
`0.0095990 USDC` change note, while the two existing `0.0000020 USDC` dust
notes remained spendable. The post-submission UI preview (`0.0096010` selected
input and `0.0095020` expected remaining) was a new no-submit candidate, not
the submitted transaction. The confirmed withdrawal screenshot is
[`portable-vault-brave-withdrawal-confirmed-2026-12-31.png`](docs/screenshots/portable-vault-brave-withdrawal-confirmed-2026-12-31.png).

The original Chrome database and browser storage were not modified. No
additional funding or transaction was used. Post-withdrawal lock/reopen was
not repeated; the pre-transaction persistence acceptance remains documented
above.

The deployed pool fee is `1,000` base units (`0.0001000 USDC`) and its deposit
minimum is `100,000` base units (`0.0100000 USDC`); the recovered balance is
below the deposit minimum, so no deposit is proposed. Both recovered accounts
already have ample Testnet XLM (`9,997.7455151` and `9,999.5771998` read-only),
so no extra native funding is indicated. The smallest customer-input proof
candidate, `0.000001 USDC`, passed the non-broadcast SDK `checkTransact`/
`estimate` preflight for the controlled recipient. At that preauthorization
stage, the exact XLM amount was not exposed by the no-submit estimate. The
customer then authorized the supported SDK execution; its actual charged fee
and successful transaction are recorded above.

Focused checks after the recovery milestone: `npm run test:spp-recovery`
**4/4**, `npm run test:spp-storage` **6/6**, `npm run test:spp` **7/7**, and
TypeScript compilation pass. The preauthorization checks themselves did not
submit a transaction; the separately authorized withdrawal is independently
reconciled above.

The final pre-authorization Horizon snapshot was owner `9,997.7455151 XLM`,
withdrawal signer `9,999.5771998 XLM`, and `0.0000000` public USDC on both
accounts; both official USDC trustlines were present. No external funding
wallet is required for the direct SPP withdrawal candidate.

## Earlier isolated Path A probe — superseded 2026-12-31

The earlier disposable Chrome probe was blocked before reconstruction because
the passphrase was not entered. That result is historical and is superseded by
the successful isolated Brave reconstruction above. The original Chrome
profile was not modified in either run.

## Live runtime and OPFS location follow-up — 2026-12-31 (historical pre-recovery evidence)

Status: **core regression confirmed; safe local guard implemented; original
Vault remains unavailable**. The running single Next server on `localhost:3001`
serves the corrected bundle with the read-only location probe and credential
redaction.
The application still has one `SdkStorage.open` and one `SdkClient.new` call;
the latter receives the already-open storage.

Read-only inspection of the original Google Chrome `Default` profile mapped
`http_localhost_3001` to Chrome File System container `705`. Container `705`
has a non-empty OPFS pool under `.opfs-sahpool` (one 2,658,304-byte payload and
five 4,096-byte sidecar payloads, with the main payload modified on 2026-12-30
23:59:01 CST). The pinned encrypted SDK resolves `spp.encrypted.db` under
`.opfs-sahpool-encrypted`; that directory is absent in the original origin.
The on-disk Chromium payload names are opaque, so no encrypted file contents
were opened. The preserved `/private/tmp` recovery snapshots contain no Chrome
`File System` tree and cannot supply a second database location.

The actual worker lifecycle was reproduced in a disposable Chrome profile:
SDK-default `create` → `close` → `open` succeeds; an empty arbitrary directory
override cannot create or open a usable database. An override to an already
valid SDK database reopens successfully. The old compatibility worker identifies
`.opfs-sahpool` as plaintext `spp.db`, while the pinned encrypted worker uses
`.opfs-sahpool-encrypted/spp.encrypted.db`. Directory selection is not a format
migration.

The app no longer passes an arbitrary legacy directory to the worker. Normal
opens and clean Path A opens use the SDK default; a legacy-only profile fails
closed with an explicit incompatibility message and never migrates or creates
a replacement database. The original profile's LevelDB contains the encrypted
identity marker. The recommended encrypted identity backup is now confirmed at
the exact Downloads path above; Path A still requires its existing passphrase.
No private key or passphrase was read or emitted.

Verified: `npm run test:spp-storage` **6/6**, `npm run test:spp` **6/6**,
`npm run test:spp-recovery` **4/4**, `npm run test:spp-storage-browser`
**1/1**, TypeScript, production build, and served-bundle checks pass. No
original storage was renamed, copied, deleted, migrated or overwritten; no
transaction was submitted.

## Existing Vault unlock blocker — 2026-12-31

`b36ae6a` fixed purpose selection. `071c0c9` introduced an unverified
legacy-directory override; actual worker testing disproved it as a valid
creation path, and the override was removed. The original Vault needs a
verified compatible database or an upstream-supported migration/restore
boundary; neither is being invented or performed here.

## Latest feasibility — Portable Vault recovery — 2026-12-30

Status: **PATH A IMPLEMENTED LOCALLY; clean-profile funded-note acceptance
BLOCKED on the recovery passphrase**. The pinned SDK supports an empty
encrypted store, privacy-key derivation, explicit historical synchronization,
and note/balance reads with `spent`/`pending` state. The current public RPC
returned the documented historical pool range during the read-only recovery
attempt. A bootnode remains a conditional requirement if the SDK reports a
gap during reconstruction, but no compatible bootnode URL is configured here.
Origin-scoped OPFS is not itself an encryption-boundary blocker because
Tacenda's current database key is derived from the Vault passphrase and fixed
context, not the origin. Tacenda still has no archive/export/import feature,
and the actual funded identity has not yet been reconstructed in a clean
profile. The local implementation refuses populated SPP storage, performs no
registration, and exposes recovered notes only after explicit synchronization.
No transaction or browser-storage mutation was performed. See
[`docs/PORTABLE_VAULT_RECOVERY_FEASIBILITY_2026-12-30.md`](docs/PORTABLE_VAULT_RECOVERY_FEASIBILITY_2026-12-30.md).

The implementation checks pass: `npm run test:spp-recovery` **2/2**, TypeScript
and production build pass. The smallest safe next proof is a read-only Path A
reconstruction using a disposable clean profile, the existing encrypted SPP
funding identity, a fresh empty store, explicit sync, and exact note/balance
comparison. Path B remains
a technically plausible fallback requiring a quiescent whole-directory
encrypted archive and staged integrity-checked restore. Path C is unsupported
without an official SDK note-state export/import API. Focused checks passed:
confidential recovery **10/10** and SPP separation/recovery **6/6**.

## Latest milestone — limited gasless USDC implementation — 2026-12-30

Status: **PASS — LIVE ACCEPTANCE COMPLETE**. The approved reduced custodial
proof completed on Arbitrum Sepolia: native USDC, fixed `0.000005 ETH` refill,
one request in flight, bounded EIP-3009 collection, durable server accounting,
existing Stellar Gas Station submission/reconciliation, explicit exact-USDC
refund, and a subsequent Standard USDC payment. The service-wallet path is
custodial and non-atomic, not trustless or production-ready. Details and
reconciliation math are in
[`docs/GASLESS_USDC_IMPLEMENTATION_2026-12-30.md`](docs/GASLESS_USDC_IMPLEMENTATION_2026-12-30.md).

The current proof uses the existing service-controlled sponsor/relayer through
fallback environment variables; proof-specific overrides exist but are not
configured, so production key separation is not claimed. Customer
`0x728Ac67a12ec81d931f1c0cf1f04761a98aac901` was collected for exactly
`0.001000 USDC`, received exactly `0.000005 ETH`, and then paid exactly
`0.000100 USDC` to merchant
`0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4` on Arbitrum Sepolia. Final
customer balances are `0 USDC` and `0.00000389138011675 ETH`.

Settled evidence: collection
`0xa20c0761cf5f7c5c02b1f3945d4ccedb5a5a844183b46a39e9bc70b9deabba43`, Stellar
source `8e8764b9461d7b5ed47ec4a355fda11288a47e3b88be396623726b04a8a4e079`,
delivery `0x99afae6629306b0fe6d1ed0a5289818f68c116b452d165f1e4ca0fc5a5c1a328`,
and Standard payment
`0xcbb639302904186766e42310353b01694c35d7b12c8a0c537bafad4f4fd5f0d9`.
The actual collection gas was `0.000002067798016 ETH`; the actual subsequent
payment gas was `0.00000110861988325 ETH`. The actual Stellar treasury debit
was `0.4645475 XLM` against a `0.4652217 XLM` cap.

The expired authorization incident was reconciled without collection or
delivery. The old request used `validBefore = 1798686838` (03:13:58 UTC), while
Arbitrum Sepolia had advanced beyond that time before collection preflight. The
customer signature was not retried, the nonce remains unconsumed and the
request is explicitly `expired`. The server previously reused an active
quoted request and checked only its 30-minute ledger age; it now uses chain
time, rejects quotes with less than 30 seconds of headroom and expires stale
unsigned requests before signing or collection.

A subsequent authorization attempt was rejected in read-only preflight with
`FiatTokenV2: invalid signature`. Independent checks confirmed the deployed
native USDC domain (`USD Coin`, version `2`, chain `421614`) and its
`DOMAIN_SEPARATOR()` match the local calculation; the expected
`ReceiveWithAuthorization` digest was
`0xc33aa60f2400d8f17c84af7d9c48a262db115b3d444e274bb7c14070264b1535`.
No exact OKX signature bytes were persisted, so the specific wallet-side
mismatch cannot be attributed retrospectively to stale data versus provider
transformation. The server and browser now share one typed-data builder,
recover the signer before collection, normalize `v` to `27/28`, verify the
post-switch chain and durable digest, and fail closed before `eth_call`.
The stale unsigned request was later expired by normal status reconciliation;
no collection, Stellar delivery, local receipt edit or additional funding
occurred. A hard refresh is required before a future fresh quote/signature.

The implementation checks pass: gasless `4/4`, including domain/digest/signer
recovery and v/r/s normalization. Activity now retrieves the settled gasless
request from its browser key and the server ledger; Standard completed history
continues to persist under its existing browser history key. Final UI cleanup
remains limited to automatic balance refresh after gasless funding, accurate
small stablecoin display, actual network fees in receipts, verified loading
states and customer-friendly status wording with technical details retained.

The implementation checks pass: gasless `4/4`, Gas Station `12/12`, route
matrix `4/4`, UI workflow `8/8`, TypeScript, production build and diff check.
The earlier expired-authorization and invalid-signature failures remain
documented below with their timing, signer-recovery and fail-closed safeguards.

## Authoritative current milestone — BNB customer acceptance — 2026-12-30

Status: **PASS**. The ordinary customer-funded BNB refill and the subsequent
customer-authorized native BNB transfer are independently reconciled. See
[`docs/GAS_STATION_CUSTOMER_ACCEPTANCE.md`](docs/GAS_STATION_CUSTOMER_ACCEPTANCE.md)
for the source transaction, GUID, destination receipt, exact balances, fee
breakdown, rate-limit recovery limitation, Activity PASS and preserved
screenshots.

The refill delivered exactly `0.00001 tBNB` once to
`0x41ffcd1ec27bb20cdac68e0973720c8cb23d0605`; actual XLM expenditure was
`1.3961265 XLM` against a maximum of `1.3966862 XLM`. The later native transfer
of `0.000001 BNB` to the existing merchant address succeeded with an actual
fee of `0.00000252 BNB`; the customer retained `0.00000648 BNB`.

The initial BNB RPC limit failure required a targeted endpoint/lookback code
fix plus manual refresh and reopening of the persisted receipt. It was not
automatic recovery, no local receipt/status was manually edited, and no
automatic resend was demonstrated. The later gasless implementation milestone
supersedes the earlier feasibility-only note below.

## Gasless USDC funding feasibility — revised prefunded Stellar treasury — 2026-12-30

The final scope reduction is in
[`docs/GASLESS_USDC_SCOPE_REDUCTION_2026-12-30.md`](docs/GASLESS_USDC_SCOPE_REDUCTION_2026-12-30.md).
The reduced proof is **CONDITIONAL GO within 4–6 focused engineering hours**
using a dedicated service-controlled EVM collection wallet; a new escrow
router is not strictly necessary for one fixed Arbitrum Sepolia request. This
is custodial, non-atomic and Testnet-only, not production-ready.

Current read-only balances show the configured Stellar sponsor candidate has
`19,945.9613652 XLM`, an existing funded source has `18.547066 USDC` and
`0.009980996556459 ETH`, and the configured EVM relayer has `0 ETH`. The current
customer candidate has `0 USDC` and `0.00000371917353 ETH`, so a fresh zero-ETH
customer fixture and small Testnet funding transfers remain necessary. That
feasibility note is superseded by the approved local implementation milestone
above; live authorization and transactions still have not started.

## Current milestone — Final Gas Station customer acceptance — 2026-12-30

Status: **PARTIAL — contract proofs, local customer workflow and build checks
pass; ordinary-customer Freighter/browser acceptance remains outstanding**.

The 2026-12-30 final desktop dashboard density correction is implemented
locally. The header is now a 56px utility rail with a compact Testnet status,
aligned Stellar/OKX rows and Add wallet beside the stack. Pay uses reduced
page gutters, typography, field heights, settlement selections, funding rows
and primary-action height; shared Pay, Receive, Vault, Activity, Gas Station
and Connected Wallet Assets surfaces retain the compact dashboard rhythm.
Wallet behavior, payment logic, browser storage and Vault identities were not
changed. Rendered checks at 1280×800 and 1440×900 remain manual browser work.

The durable acceptance record is
[`docs/GAS_STATION_CUSTOMER_ACCEPTANCE.md`](docs/GAS_STATION_CUSTOMER_ACCEPTANCE.md).
Arbitrum and BNB remain the only executable native Gas Station routes. Their
existing exact native-value proofs, GUID consumption and zero receiver
retention remain intact; the Arbitrum contextual Pay path is distinct from the
standalone BNB refuel path. BNB stablecoin Pay/Receive remains unsupported.

The acceptance-focused local checks pass: Gas Station `11/11`, route matrix
`4/4`, gas preflight `7/7`, UI workflow `8/8`, external wallet `4/4`, Pay
`6/6` and receipt accounting `2/2`. TypeScript, the guarded production build
and `git diff --check` pass. The established Next.js server is restored at
`http://localhost:3001` and responds with HTTP 200.

The review-time OKX provider blocker shown during manual acceptance is fixed
locally. After refresh, a stale EIP-6963 key can now be repaired only when a
current provider is explicitly the persisted OKX brand and reports the already
bound customer account through `eth_accounts`; MetaMask, wrong-account and
arbitrary injected-provider fallback remain rejected. The preserved Pay draft
was not cleared and no wallet authorization or transaction was submitted.

The MetaMask Stellar Snap compatibility audit is preserved in
[`docs/METAMASK_STELLAR_SNAP_COMPATIBILITY.md`](docs/METAMASK_STELLAR_SNAP_COMPATIBILITY.md).
Both reviewed candidates are **BLOCKED**: the Cosmos Pay package and the
separate `npm:stellar-snap@1.0.9` package have npm-valid tarballs but manifest
`source.shasum` values that do not match their raw bundles. No browser profile,
Snap, dependency or native MetaMask integration was changed. Existing
Varial/Freighter and OKX customer acceptance remains the active workflow.

No browser session with the ordinary Freighter-controlled customer account was
available to inspect rendered behavior, produce a wallet prompt, execute a
customer-authorized refill or verify the contextual Arbitrum Pay continuation.
Therefore neither route is classified as fully customer-verified. No browser
storage was cleared or changed by the agent. The second-pass Solana findings
remain preserved and deferred; no Solana toolchain, program, NEAR integration
or mainnet transaction was started. Portable encrypted Vault recovery has not
started and remains gated on completing this browser acceptance milestone.

The 2026-12-30 Arbitrum customer quote blocker was diagnosed and fixed locally.
The read-only `quote_gas_drop` simulation succeeded for the ordinary customer,
recipient `0x41ffcd1ec27bb20cdac68e0973720c8cb23d0605`, `0.000005 ETH`, and the
value-bearing options. The following `send_gas_drop` simulation failed inside
the existing Stellar OApp `CBX6...EP4CYW` with diagnostic events
`send_gas_drop` → `UnreachableCodeReached`; it did not reach LayerZero or the
receiver. The frontend encoded the deployed `MessagingFee` fields as Soroban
`u128`, while the deployed contract type is `i128`. A CLI-built envelope with
the same caller, payload, options and quote encoded `i128` and simulated
successfully. The browser adapter now uses `i128` and surfaces decoded
Soroban diagnostics on simulation failures. No transaction was signed or
broadcast; the next action is to request a fresh quote in the existing modal.

The next quote attempt exposed a separate reserve-metadata mismatch, now fixed
locally. The configured Horizon account endpoint remains valid, but the live
Horizon 30 root response omits `base_reserve_in_stroops`. The current latest
closed-ledger response (`/ledgers?order=desc&limit=1`) reports the authoritative
`5,000,000` stroop base reserve. The adapter now reads that ledger metadata,
keeps the account balance/subentry calculation in stroops, and remains
fail-closed when the ledger record or reserve field is missing or malformed.
Live validation returned ledger `6527814`, `100,000,000,000` stroop balance,
`10,000,000` stroop required reserve and `99,990,000,000` stroop spendable
XLM. Gas Station regression, TypeScript and diff checks pass; no transaction
was signed or broadcast.

The subsequent authorization blocker was caused by the submit path re-running
the quote and requiring the full fingerprint to match. That fingerprint
included the advancing latest ledger, a new 180-second Soroban time bound and
the prepared envelope hash. Two live read-only preparations of the same
source, recipient and `0.000005 ETH` request kept the source sequence,
destination EID, contract/function, recipient/amount payload, options,
LayerZero native fee, fee-map arguments and footprint unchanged. Soroban
resource fee moved from `65,720` to `65,724` stroops, changing the total fee
and envelope hash by four stroops. The resource fee remains a security-bound
part of the reviewed maximum; it is not ignored or silently increased.

The adapter now validates and signs the reviewed prepared XDR directly while
its 60-second quote is valid. Before Freighter signing it rechecks the exact
source, unchanged account sequence, time bound, OApp/function/arguments,
LayerZero fee map, Soroban resource fee, inclusion fee and maximum authorized
XLM; it also verifies Freighter returned the same unsigned transaction before
submission. No wallet signature or broadcast occurred. The next action is a
fresh quote followed by one customer-authorized retry.

The manual Pay acceptance then exposed a separate Arbitrum gas-read failure.
The configured `https://sepolia-rollup.arbitrum.io/rpc` endpoint returned the
ordinary customer's zero native ETH balance after 6.683 seconds, just inside
the adapter's seven-second local timeout; gas price and the exact `0.250000`
USDC merchant-transfer estimate also succeeded in the read-only probe. The
browser's raw `signal is aborted without reason` therefore came from Tacenda's
timeout controller, not from a wallet rejection or confirmed gas insufficiency.
The adapter now uses a 12-second bounded read, translates timeouts into a
recoverable customer message, cancels superseded/component-unmounted checks,
and ignores stale results. Unknown gas remains fail-closed: the source is not
authorized, the draft is preserved, the estimate is shown as unavailable
instead of `$0.000000`, technical details are collapsed, and `Retry gas check`
re-runs the original plan. Insufficient gas still excludes the source and
opens the contextual Gas Station flow. Gas preflight `7/7`, Dust-Sweep `9/9`,
UI workflow `8/8`, TypeScript and diff checks pass; no wallet prompt or
transaction broadcast occurred.

## Current milestone — Solana native Gas Station feasibility — 2026-12-30

Status: **PASS for nativeDrop primitive / BLOCKED for Tacenda exact-once
Solana delivery**.

The second-pass audit confirmed the official LayerZero metadata and Solana
Devnet RPC for EID `40168`, Endpoint
`76y77prsiCMvXMjuoZ5VRrhG5qYBrUMYTE5WgHqgjEn6`, Executor
`6doghB248px58JSSwG4qejQ46kFMW4AMj7vzJnWZHNZn`, ULN
`7a4WjyR8VZ7yZz5XJAKm39BUGn5iT9CKcv2pmG9tdXVH` and LayerZero Labs DVN
`4VDjp6XQaxoZf5RGwiPU9NR1EXSZn2TP4ATMmiSzLfhb`. The Solana Executor’s
`native_drop` instruction directly invokes a System Program transfer to a
supplied writable recipient, including an unfunded System wallet.

That primitive is not safe for Tacenda exact-once delivery: the instruction has
no Endpoint `clear`, GUID consumption or nonce replay guard. The prior Arbitrum
duplicate nativeDrop evidence therefore applies as a structural risk, although
no Solana duplicate transaction was submitted. The official generic
`oapp-solana` template can be adapted for the safe route: Endpoint `clear`
first, trusted Stellar peer validation, dynamic recipient account discovery and
an exact System transfer from the Executor/payer. It does not require OFT, SPL,
ATA or prefunded Tacenda liquidity.

The local Solana CLI, `cargo-build-sbf`, Anchor and pnpm remain absent. No
Solana implementation, faucet request, deployment or broadcast was started.
The revised safe estimate is 8–16 focused hours, not a 2-hour nativeDrop
shortcut and not a 20-hour OFT build. NEAR Intents returned a read-only mainnet
XLM→SOL dry quote but its official FAQ states there is no testnet deployment.

The read-only BNB follow-up refreshed all three existing presets: Emergency
`0.000005 BNB` quoted `1.3666074 XLM`, Small `0.00001 BNB` quoted `1.3936976
XLM`, and Larger `0.00002 BNB` quoted `1.4478780 XLM`; each had `0.0029786 XLM`
simulated resource and `0.0000100 XLM` inclusion, with no restoration required.
The full evidence and proposed Solana architecture are in
[`docs/GAS_STATION_SOLANA_FEASIBILITY.md`](docs/GAS_STATION_SOLANA_FEASIBILITY.md).

Arbitrum and BNB remain preserved and enabled exactly as verified. BNB stablecoin
Pay/Receive remains unsupported. No browser storage, Receive, Vault recovery or
payment architecture was changed.

## Current milestone — BNB Gas Station deployment and exact-once proof — 2026-12-30

Status: **PASS at contract level — frontend route integrated; ordinary customer
Freighter acceptance remains outstanding**.

BNB Testnet chain ID `97` / LayerZero EID `40102` was revalidated against the
Stellar EID `40600` pathway, including Endpoint, default libraries, required DVN,
Executor and the `0.01 BNB` native cap. The existing payable
`GasStationReceiver` was reused unchanged at
`0x370915a84465069bdC3F9E506dFE3BA95353f407`.

Deployment cost `0.0001271334 tBNB`; BNB peer/options cost
`0.0000100502 tBNB`; the deployer ended at `0.0008628164 tBNB`. Stellar source
peer/options charged `0.0222544 XLM`. The fresh live quote paid a LayerZero
messaging fee of `1.3666074 XLM`; the single source send charged `0.1310378 XLM`.
Total actual XLM spend was `1.5198996 XLM`, below the 50-XLM cap.

Fresh recipient `0xF2dfdF1EaFa5926860a42B0C16C79341D9c73194` moved from zero to
exactly `0.000005 BNB`. Source transaction
`8de9896d053809a48a3c8ca818f0160eb5738961fc3102ef9bf65eb77f5e41e0`, GUID
`0x32a34d55f35fd0c683dd95a18bbfd90344e9882ed0ade7a82b72861017c835a2`, and
destination transaction
`0xaffdb920131ae311df351a82f7881a7235906ac0a66f3fed81173c51ce9ed1fd` are
recorded. Exactly one receiver event exists, `consumedGuid` is true and the
receiver balance is zero. Arbitrum peer/options remain unchanged.

The shared Gas Station now enables Arbitrum and BNB native routes with
route-specific assets, presets, fresh quotes, RPC reconciliation and persistent
receipts. BNB stablecoin Pay/Receive support remains untouched and unsupported.
Contract-level verification is complete; ordinary Freighter authorization and
rendered browser acceptance remain outstanding.

## Historical BNB route preparation checkpoint — 2026-12-30

Status: **PARTIAL — BNB protocol feasibility and local deployment preparation
verified; deployment was blocked before broadcast by the permitted funding
path**.

The BNB-specific proof is in
[`docs/GAS_STATION_BNB_ROUTE_PROOF.md`](docs/GAS_STATION_BNB_ROUTE_PROOF.md).
BNB Smart Chain Testnet is chain ID `97`, LayerZero EID `40102`, and reports
Stellar Testnet EID `40600` as supported on Endpoint V2
`0x6edce65403992e310a62460808c4b910d972f10f`. Its default send/receive
libraries, one-required-DVN configuration, Executor and `0.01 BNB` native cap
were read through the public Testnet RPC. This establishes protocol feasibility,
not a Tacenda route receipt.

The existing payable `GasStationReceiver` is reusable without Solidity logic
changes. It preserves trusted-peer validation, exact `msg.value` binding,
GUID replay protection, atomic forwarding and no prefunded liquidity. The new
read-only [`bnb-route-readiness.mjs`](poc/layerzero-gas-station/scripts/bnb-route-readiness.mjs)
probe estimated receiver deployment at `1,282,361` gas and `0.0001282361`
tBNB at the observed `0.1 gwei`; it also measured native transfer `21,225`
gas, representative WBNB transfer `34,565` gas and approval `46,145` gas.
The proposed Testnet-only BNB presets are `0.000005`, `0.00001` and
`0.00002` BNB. These are not mainnet economics. No Arbitrum peer or receiver
was changed; read-only source verification returned the existing Arbitrum peer
and enforced option and no BNB peer.

The official BNB online faucet requires `0.002 BNB` on BSC Mainnet before
issuing tBNB; the official Discord/Telegram alternatives require external
social authentication. Neither path was attempted. The BNB deployer and
fresh recipient both had `0 wei`, so no faucet claim, deployment, peer write,
wallet authorization or live refill was broadcast. The BNB route therefore
remains disabled and customer-acceptance status is **NOT VERIFIED**.

Focused verification: EVM compile pass, receiver Forge suite **7/7**, and
state-aware preflight suite **21/21**. The BNB readiness probe is
`PROTOCOL_READY_ONLY`; receiver deployment, Stellar/BNB peers, fresh quote,
exact-value receipt and duplicate-delivery proof remain outstanding. BNB
Testnet faucet availability is documented as free but rate-limited; no faucet
claim or wallet authorization was made.

Base is now **BLOCKED** precisely: Base Endpoint V2 (`eid() = 40245`) returned
`isSupportedEid(40600) = false`, both Stellar defaults were zero, Base’s own
registered libraries support `40245` but not `40600`, and BNB libraries are not
registered on that endpoint. Solana native SOL is **PARTIAL for transport but
blocked for a Tacenda refill route** because no direct native recipient
program/account/replay path was proven; no Solana subsystem was added.

## Multi-Network Gas Station feasibility — 2026-12-29

Status: **PARTIAL — read-only investigation complete; local route registry and
fail-closed selector implemented; no new route is executable**.

The latest HEAD is `fe45086` (`feat: checkpoint Ethereum and Receive
workflows`), with the existing dirty worktree preserved. Arbitrum Sepolia
remains the only configured/experimentally verified Gas Station route. BNB
Chain Testnet is the first promising candidate; Solana is a separate promising
program/account investigation; Base is currently blocked because the read-only
LayerZero endpoint check returned `isSupportedEid(40600) = false`. Ethereum is
unproven, while Tron and Polygon Amoy are deferred.

`frontend/src/lib/gasStationRoutes.ts` records route-specific EIDs, address
kinds, native assets, evidence labels and blockers. `GasStationPanel` exposes
the routes as a compact selector, disables every unverified route, clears stale
quotes on selection changes and keeps active receipts locked to their route.
The existing Arbitrum adapter still asserts its configured capability and was
not generalized across EVM, Solana or TVM.

The read-only source-peer map contains only Arbitrum EID `40231`. BNB reports
LayerZero support for the Stellar EID but has no Tacenda peer or receiver;
Base reports no support; Solana programs exist but no Tacenda Solana adapter or
recipient-account proof exists. A current read-only Arbitrum quote attempt
failed with Soroban error `#1114`; the historical exact-once Arbitrum evidence
is retained and no fresh quote or economics claim is made. Full matrix and
sources: [`docs/GAS_STATION_MULTI_NETWORK_FEASIBILITY.md`](docs/GAS_STATION_MULTI_NETWORK_FEASIBILITY.md).

No deployment, peer update, wallet authorization, broadcast or financial
transaction occurred. The focused route matrix is **4/4**, existing Gas Station
regression **6/6**, gas preflight **6/6**, TypeScript, production build and
`git diff --check` pass. Browser rendering remains pending.

## Final Receive state isolation and refresh corrections — 2026-12-29

Status: **IMPLEMENTED LOCALLY — targeted regression tests, TypeScript and
production build pass; browser acceptance remains manual**.

The stale-accounting root cause was shared state: Receive restored a persisted
request into `currentRequest` on mount, while the draft composer and its quote
preview derived accounting from that selected request. A new `0.300000` draft
could therefore display the prior `0.250000` request's expected Vault credit.

Receive now opens with a clean draft and no selected request. Draft amount,
network, reference, quote and exact integer accounting are independent from
selected-request details and reconciliation. Existing requests are selected
explicitly, with `New request` / `Back to new request` actions; editing the
composer never mutates a persisted request. Draft quote responses carry an
amount/network key and generation guard, stale quotes are invalidated on input
changes, and request links are encoded from the newly created request only.
The reference `0.300000` case computes `0.300039` expected payer debit,
`0.000039` CCTP fee and `0.2999000` expected Vault credit using integer units.

Receive, payer checkout, Activity and Vault have no continuous Receive-request
polling loop. Receive has event-driven storage refresh plus an explicit manual
Refresh action and timestamp; quote refresh is explicit or input-driven, with
obsolete asynchronous responses ignored. No refresh submits, shields, retries
or authorizes a transaction. Timers introduced for copied-link feedback are
cancelled on unmount.

Verified after the correction: Receive-focused regression set **62/62**,
TypeScript, production build and `git diff --check`. The existing broader
passing suites remain preserved. No browser storage, encrypted identity,
wallet credential, authorization or blockchain transaction was changed. The
current server is restored at `http://localhost:3001`; 100%/75% rendered
inspection, console inspection and live customer acceptance remain pending.

## Separate receiver, payer checkout and Vault withdrawal — 2026-12-29

Status: **PARTIAL — boundary correction implemented locally, automated tests and
production build pass; browser rendering and separate-profile acceptance remain
pending**.

The main Receive surface is now receiver-only: it creates a request-bound
independent Stellar receiving address, shows the request status, copies a
public link and imports a payer burn for read-only verification before the
existing SPP shielding step. It no longer connects a payer wallet or starts a
payer transaction. `/receive-checkout` is a minimal payer surface that accepts
only a versioned unsigned public payload and stops after the confirmed public
Stellar mint; the receiver’s Vault credentials and protected identity never
enter the payer flow. Because the payload is unsigned and there is no paid
backend, the checkout explicitly requires trusted-channel request verification.

The Vault now exposes **Withdraw private funds**, which opens the existing Pay
private-only engine with external balances excluded. No new settlement contract,
network, identity or protocol path was added. CCTP fee presentation now converts
1.3 basis points to `0.013%` while retaining integer fee calculations.

The user-reported Base request for `0.250000 USDC` / `Video Editing` was not
replaced or deleted. Its exact `preparing-receiver` completion state could not
be read from the preserved browser profile because browser automation is not
available in this session; the application still loads and preserves the
existing record and receiving credential on that origin.

Separate-device reconciliation uses a manually imported source burn hash as the
safe fallback. `recoverCctpInboundBurn` verifies source network, native USDC,
CCTP destination, exact amount, request-bound receiving address, attestation,
message nonce and consumption state before shielding. Passive cross-device
notification and authenticated request signing remain unimplemented.

## Production-style private receiving integration — 2026-12-29

Status: **IMPLEMENTED LOCALLY, READ-ONLY CHECKS AND TYPECHECK PASS — LIVE
BROWSER ACCEPTANCE PENDING**.

The receiver side accepts an amount, optional reference and sender network from
the shared registry (Base, Arbitrum or Ethereum Sepolia), requires the existing
Private Vault to be unlocked, creates a fresh request-bound Stellar receiving
G-account, and uses the existing CCTP → Stellar forwarder → delegated SPP
runtime after verified payer evidence is imported. The protected primary note
owner remains separate from the receiving signer.

Request status, public addresses and transaction hashes persist under
`tacenda:receiving:requests:v1`; no passphrase, private key or provider object
is persisted. Activity reads the same records as the authoritative receiving
history. A recorded source burn can be resumed after refresh through the
existing recovery runtime; no reburn or duplicate request is created.

Ethereum Sepolia is **implemented but not live-verified** for receiving. Its
read-only Circle compatibility checks passed; Base and Arbitrum retain the
verified historical receiving evidence. No wallet prompt, broadcast, contract
deployment or browser storage clear occurred in this milestone.

## Network and asset architecture audit — 2026-12-29

Status: **PARTIAL — Ethereum Sepolia is implemented locally and passes bounded
read-only compatibility checks; live execution and browser acceptance remain
pending.**

The shared typed registry is `frontend/src/lib/networkRegistry.ts`. It keeps
portfolio discovery separate from exact native Circle USDC funding eligibility
and post-discovery gas/provider/allowance readiness. Ethereum Sepolia uses
Circle domain `0`, native USDC
`0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`, and the configured Circle
TokenMessenger/MessageTransmitter pair. Read-only RPC checks confirmed chain
ID `11155111`, USDC decimals `6`, deployed contracts, transmitter wiring and
the Stellar domain-27 remote messenger. No wallet prompt, signature or
broadcast occurred.

Pay/CCTP runtime, gas preflight, wallet switching, recovery, receipt
accounting and the destination relayer now accept Ethereum Sepolia. Gas
Station remains Arbitrum-only, Receive remains unchanged, and BNB/Solana/
Tron/Polygon remain unsupported. See
[`docs/ETHEREUM_SEPOLIA_ARCHITECTURE_AUDIT.md`](docs/ETHEREUM_SEPOLIA_ARCHITECTURE_AUDIT.md)
for the exact route and acceptance preparation.

## Customer workflow and UI architecture correction — 2026-12-29

Status: **IMPLEMENTED LOCALLY, AUTOMATED-TEST AND BUILD VERIFIED — BROWSER
ACCEPTANCE PENDING**.

Pay is now the default composer with compact Pay, Receive, Vault and Activity
navigation. Connected Wallet Assets and native-gas readiness live beside Pay
and do not require Vault unlock. Vault no longer exposes a public portfolio
assets surface. Activity owns persisted recovery and completed receipts. One
shared Gas Station panel remains reachable from Pay and the Arbitrum gas row;
closing or returning preserves the Pay draft without automatic authorization.

The UI workflow regression passes **6/6**. Gas Station `6/6`, gas preflight
`6/6`, Pay `6/6`, wallet connection `4/4`, Receive `4/4`, SPP `6/6`, receipt
`2/2`, TypeScript, whitespace checks and the guarded production build pass.
No transaction, wallet prompt, deployment or browser-storage mutation occurred.
Rendered inspection at 100%/75% zoom remains pending because no browser session
is attached; use only `http://localhost:3001` with the existing profile.

The pre-restructuring Gas Station checkpoint is local commit `9acfee2`, tagged
`gas-station-integration-implemented-2026-12-29`, created with a temporary Git
index so unrelated staged/unstaged work was not included. It was not pushed.
The UI-correction work remains uncommitted pending manual review; proposed
follow-up tag: `gas-station-ui-acceptance-ready-2026-12-29`.

Read-only acceptance preparation then refreshed the reference state without
signing or broadcasting. The separate public Stellar reference account
`GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5` held
`19,947.4812648 XLM`, with zero subentries and `19,946.4812648 XLM` above the
calculated `1.0000000 XLM` classic reserve. It is separate from the protected
SPP note owner, but is also the existing deployer identity and therefore is
only a funding-feasibility reference, not proof of ordinary-customer use. The
previous disposable Arbitrum recipient `0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50`
now has `0.00040895 ETH` and `0 USDC`, so it is disqualified and will not be
drained. A fresh ordinary customer wallet and fresh merchant address remain
manual prerequisites.

The revised value-path read-only quote for `0.000005 ETH` to that reference
recipient returned expected and maximum expenditure of `0.4643426 XLM` at
Soroban ledger `6513818`; the preflight reported `GO-READONLY-PREFLIGHT`, with
signing and broadcast both false. A separate read-only Arbitrum ERC-20
transfer estimate was `62,985` gas at `20,948,000` wei, or
`0.00000131940978 ETH` before the app's 20% reserve (`0.000001583291736 ETH`);
the candidate wallet currently has no USDC, so its direct transfer simulation
correctly cannot run until manual funding. These are preparation references,
not authorization values for a live transaction.

## Gas Station application integration — 2026-12-29

Status: **IMPLEMENTED LOCALLY, AUTOMATED-TEST AND BUILD VERIFIED — NO
FINANCIAL TRANSACTION**.

The Gas Station is now integrated into the existing portfolio and Pay review
surface for the approved **Stellar Testnet → Arbitrum Sepolia** route. It uses
the already deployed revised native-value OApp/receiver pair and does not
redeploy contracts or use `nativeDrop`. The route constants are pinned to
Stellar OApp `CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW`,
Arbitrum receiver `0xac83db8225735b98fbaaefe8a4d69c66cab55bbe`, source EID
`40600` and destination EID `40231`.

The portfolio exposes an Arbitrum **Refuel** action, and Pay opens the same
panel when its exact Arbitrum gas preflight is insufficient. The panel requires
a customer-controlled public Stellar G-account through Freighter, keeps the
protected SPP note-owner identity out of the funding path, presents Emergency,
Small reserve and Custom ETH amounts, and performs a fresh quote plus Soroban
simulation before review. The quote checks XLM above the classic reserve,
Soroban state/TTL and exact resource/inclusion/LayerZero fees, displays both
expected and maximum XLM expenditure, and binds the Freighter authorization to
the quote fingerprint.

Delivery tracking is fail-closed: it reads the Stellar source transaction and
`gs_sent` GUID, finds the Arbitrum `GasStationReceived` event, checks the
reviewed recipient and amount, reads `consumedGuid`, and verifies the exact
native balance delta. It never automatically resends. Active and completed
receipts persist locally with exact-once history handling, and the panel can
return to Pay after verification.

Evidence for this local milestone: Gas Station integration regression `6/6`,
frontend gas preflight `6/6`, Pay regression `6/6`, `npx tsc --noEmit`,
`git diff --check`, guarded `npm run build`, existing LayerZero preflight
`21/21`, and existing revised receiver tests `7/7`. No wallet prompt, Testnet
submission, deployment, or browser storage change was performed. Rendered
browser interaction at 100%/75% zoom remains pending because no browser session
was available in this work session.

Acceptance-prep follow-up: a source-level stale-quote boundary was corrected in
`GasStationPanel.tsx`; closing the panel or changing its source, destination or
required refill now clears the old quote while preserving any active recovery
receipt and Pay draft. The focused suites and guarded production build were
rerun after that fix and remain passing. The local server is healthy on the
established `http://localhost:3001` origin. Public Arbitrum read-only checks
show the documented payer at `0.0099832161357715 ETH` and `18.797066 USDC`, so
it is not an acceptable zero-ETH acceptance customer. No customer-controlled
Stellar funding account or fresh merchant was selected, and no browser session
was available for rendering inspection. The pre-restructuring isolated
checkpoint is `9acfee2`/`gas-station-integration-implemented-2026-12-29`; the
UI-correction work remains outside that checkpoint pending browser review.

## LayerZero custom OApp deployment and native-drop execution — 2026-12-29

Status: **DEPLOYED AND DELIVERED — EXACT-AMOUNT ACCEPTANCE BLOCKED BY A
DUPLICATE NATIVE DROP**.

The explicitly authorized incremental deployment completed on Stellar Testnet
and Arbitrum Sepolia. The Stellar WASM was installed and the custom Stellar
OApp was deployed as
`CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW`; the EVM receiver
was deployed as `0x370915a84465069bdC3F9E506dFE3BA95353f407`. Both peers and
the enforced Type-3 `lzReceive` option (`500000` gas, zero native value) were
configured and read back successfully. Current LayerZero metadata confirmed
the existing Endpoint, Executor/DVN infrastructure; no new DVN or Executor
was deployed.

The full transaction ledger is in
[`custom-oapp-deployment-2026-12-29.md`](poc/layerzero-gas-station/evidence/custom-oapp-deployment-2026-12-29.md).
The main hashes are:

- Stellar install `b63d9476467607b05fdc9949a5691c6301b0fb7eef8907a64e6508c2e8e32d94`;
  constructor `c18fd966cceb5ae10198526433b49dd6f979732ea257725599bd93a54c1f70fd`;
  peer `535adde4427ea88e66c80d41d1069e4d6f1e3ba2686043f5c7f8f1883f4f37de`;
  enforced options `443bc09c950e320122b3e6a403f2e6e2105c678fe27ff815199dbcd3fba44ed2`.
- EVM funding `0x3b3192592841637794c21f6cc51dddffdad2a961834e92521731d17f8715dbe1`;
  deployment `0xf9bb42d5c63e50929b81b86c28de1e1c0610d982fbd038e54ae32b62fb55231c`;
  peer `0x42c220bce0c2cec3f2bb881b5b454fda3cff62e37b6eb0133cf5e965431e53e0`;
  enforced options `0x2afe5533704ecf0f2482fe055cd0378ccc9622d68867220e323d41f54da6a37a`.
- Custom send `8d2e934f5e743219737fde7d1e57918751c59c3498caf038bfc01d398cb05a14`;
  LayerZero GUID `0x5736c4c3b1978a243a9b16435c26aa18bc9cee6c89cd510494f91c34fd14c737`;
  Executor delivery `0xc1f7e8ddb5d661d06f74484a13263393b45b31a10ee8f45bca99042cb03b93bf`;
  primary native drop `0x7477f3764c2ed9315c6e3d413acc18e835c8fd5d814e6dfae9d8cf1e946de564`.

The custom route preflight passed with a fresh quote of `0.4611941 XLM` and
maximum send total `0.4815503 XLM`; `npm run test:preflight` passes **21/21**.
Actual cumulative XLM expenditure, including the quote and all deployment,
configuration and send fees, was `15.2303701 XLM`, leaving `34.7696299 XLM` of
the authorized `50 XLM` ceiling. Owner-funded EVM movement, including the
`0.00005 ETH` deployer transfer, was `0.00008820701 ETH`; the duplicate credit
means total observed ETH movement was `0.00009820701 ETH`, leaving
`0.00010179299 ETH` of the authorized `0.0002 ETH` ceiling.

The recipient was zero before delivery, received the requested `0.000005 ETH`
in the primary drop, then received an additional `0.000005 ETH` from a second
successful Executor call (`0xa742737912c41a4ebe79010374fcf94c537617a60e1ab3680d9300beecf7af47`).
Its final balance is `0.000010 ETH`; the custom receiver's `received` counter
is `1`. Tacenda did not resend and did not submit a return transaction. This
duplicate native-drop behavior is the remaining genuine integration blocker;
Test B remains separate and was not attempted.

## Duplicate native-drop diagnosis and integration decision — 2026-12-29

Status: **ROOT CAUSE LOCATED UPSTREAM — EXACT NATIVE-DROP INTEGRATION NO-GO**.

The recorded custom message was independently decoded from the Soroban source
transaction and Arbitrum receipts. It contained one native-drop instruction;
the enforced option contained only the 500,000-gas `lzReceive` option; and the
combined packet contained one native-drop entry for exactly `0.000005 ETH`.
The custom receiver's execution counter is `1`.

The extra credit came from a second successful `Executor.nativeDrop` call,
`0xa742737912c41a4ebe79010374fcf94c537617a60e1ab3680d9300beecf7af47`, from a
different Executor admin caller. It used the same origin, sender, nonce,
OApp, recipient and amount as the primary drop
`0x7477f3764c2ed9315c6e3d413acc18e835c8fd5d814e6dfae9d8cf1e946de564`.
Therefore the duplicate originated in upstream Executor job/retry behavior,
not Tacenda option construction or receiver execution. The exact off-chain
scheduler cause is not visible in public chain data. The second Executor
caller funded the additional `0.000005 ETH`; the Stellar sender incurred no
second charge. Full evidence is in
[`duplicate-native-drop-diagnosis-2026-12-29.md`](poc/layerzero-gas-station/evidence/duplicate-native-drop-diagnosis-2026-12-29.md).

The smallest correction is delivery accounting only. The preflight now
distinguishes message pending, native credit pending, exact credit, excess
credit, insufficient credit and failed delivery, while keeping automatic
resend disabled. Regression remains **21/21**. No retest was broadcast because
no upstream duplicate-suppression correction is available; the proposed fresh
recipient retest is on hold pending explicit approval and a justified
safeguard. Deployment/message/native delivery remain PASS evidence; exact
amount and exactly-once delivery remain FAIL.

## Final native-value exactly-once investigation — 2026-12-29

Status: **DECISION B — VALUE PATH SUPPORTED READ-ONLY; LIVE ACCEPTANCE
PENDING; NO BROADCAST**.

The active Arbitrum Executor is one shared contract, but both observed
native-drop callers hold `ADMIN_ROLE`. Its `nativeDrop` implementation has no
GUID, nonce, packet-hash or recipient/amount consumption check. Restricting
workers or replacing that Executor would be an upstream operator change, not a
Tacenda OApp configuration safeguard. The native-drop path therefore remains
NO-GO for exact-amount integration.

The alternative is supported: Stellar's Executor fee parser accepts a
32-byte `lzReceive(gas,value)` option; the live deployed custom OApp quoted the
exact recipient/amount message at `4,613,540` stroops; and the active EVM fee
library accepted the combined option under its `12,220,000,000,000,000 wei`
native cap. The isolated EVM receiver now validates trusted source, GUID,
recipient and exact `msg.value`, then forwards the value atomically from
payable `lzReceive`. Failed forwarding reverts the state change and leaves a
retryable message; a successful GUID cannot pay twice.

Local verification: `forge test --use solc --offline -vv` passes **7/7** and
`npm run compile:evm` passes. No deployed contract or prior evidence was
modified. Full evidence and the upstream issue report are in
[`native-value-exact-once-investigation-2026-12-29.md`](poc/layerzero-gas-station/evidence/native-value-exact-once-investigation-2026-12-29.md).
The controlled fresh-recipient retest is not approved or broadcast.

## LayerZero custom OApp expenditure-boundary/readiness checkpoint — 2026-12-29

Status: **PREFLIGHT BOUNDARY GO-READONLY; CUSTOM DEPLOYMENT NO-GO — NO
TRANSACTION**.

The isolated state-aware preflight now queries Soroban `getLedgerEntries` for
the simulated footprint, observes TTL for all applicable contract-data entries,
binds the LayerZero quote to the signed Soroban resource/inclusion fees, and
requires a separately signed/authorized restoration boundary when one is
needed. Regression coverage is **21/21**. A fresh upstream reference run for
`0xC50E5C1B7f5915F96852e50Eb6Ad52C8880A475A` and `0.000005 ETH` returned
`0.4611731 XLM` LayerZero fee and `0.4642832 XLM` maximum total; it was
read-only and is not a custom-OApp quote.

Custom readiness is **NO-GO**. Stellar install simulation returned a minimum
resource fee of `4.0283888 XLM`; constructor simulation is blocked until that
WASM install exists on-chain. The predicted custom Stellar contract is
`CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW`. Arbitrum
deployment estimation is `0.000023280166668 ETH`, but the dedicated EVM
deployer `0x2d9a5e22BEE64e74881da7772282Da569639eF72` has exactly zero Testnet
ETH. Peer values and EVM configuration calldata are prepared; configuration
estimates and the custom LayerZero quote remain unavailable until both
contracts exist. The previously discussed 50-XLM ceiling is not authorized or
yet proven realistic for the complete sequence. See
[`custom-oapp-readiness-2026-12-29.md`](poc/layerzero-gas-station/evidence/custom-oapp-readiness-2026-12-29.md).

## Gas-aware portfolio and payment preflight — 2026-12-29

Status: **IMPLEMENTED LOCALLY, AUTOMATED-TEST AND BUILD VERIFIED — NO FINANCIAL TRANSACTION**.

The authorized milestone is complete locally. The current frozen baseline is `c4d82fc4c5816bd8af3960f89763baf2f08004b4` (`submission-baseline-2026-12-29`). Local implementation changes are not committed or deployed. The last recorded public Vercel deployment remains the previous documentation/application checkpoint; it does not contain or verify this gas work.

Implemented boundaries:

- `frontend/src/app/api/portfolio/route.ts` discovers native ETH balances on Base Sepolia and Arbitrum Sepolia with explicit available/unknown statuses alongside supported token balances. ETH remains excluded from USDC funding pockets.
- `frontend/src/lib/gasPreflight.ts` performs read-only `eth_getBalance`, `eth_gasPrice`, per-leg `eth_estimateGas`, Base L1 fee and fail-closed unknown checks, aggregates approval/burn/merchant-transfer legs by chain and applies a 20% reserve buffer. Arbitrum's estimate is not double-counted with a second L1 fee.
- `frontend/src/components/SpendPrivatelyTab.tsx` binds the route-wide gas result to the reviewed exact plan, excludes non-ready sources before allocation, displays reasons/reserves, blocks non-ready review and rechecks immediately before authorization.
- `frontend/src/lib/cctp-runtime.ts` repeats the final check inside Standard transfer/CCTP and private inbound CCTP execution paths, including recovery, before any EVM transaction submission.

Evidence: gas preflight `6/6`, Dust-Sweep `9/9`, Pay `6/6`, confidential `10/10`, CCTP `10/10`, receipt `2/2`, SPP `6/6`, receive `4/4`, receive-request `1/1`, wallet-connection `4/4`, smart-account `3/3`, `npx tsc --noEmit`, `git diff --check`, and the guarded `npm run build` pass. The preserved staged external-wallet test still contains its older UI-string assertion and was not changed. A bounded read-only Testnet probe also passed: Base block `78198113` / `0.008996214852114739 ETH` / `7.941805 USDC` / `0` allowance / `56,240` approval gas / `1,713,580` wei Base L1 fee; Arbitrum block `342218528` / `0.0099832161357715 ETH` / `18.797066 USDC` / `0.617914 USDC` allowance / `119,144` burn gas; Stellar ledger `6507567` / `9,997.7455151 XLM` / `1.5000000 XLM` classic reserve / `9,996.2455151 XLM` above reserve. The Base burn-only estimate correctly reverted against the current zero allowance; no burn quote was invented. No wallet prompt, browser storage/OPFS access, identity change, contract deployment or transaction occurred. Browser visual verification remains pending. The ten pre-existing staged experimental paths remain staged; no commit or push was made.

Stale-test investigation: the preserved baseline source already contained `Invoice preview unavailable` and `Prepare private payment identities`, while the baseline confidential/external assertions still expected `Unavailable in Milestone 1B` and `Set up private payments`. The two failures therefore reproduce as stale source assertions at the preserved baseline; the implementation does not depend on a newly introduced UI string change.

## Final settlement verification and UX checkpoint — 2026-12-29

Status: **REAL AND VERIFIED ON TESTNET — RECEIPT CORRECTED — NO NEW FINANCIAL TRANSACTION**.

The customer-authorized private-only withdrawal to `0x9AF1473a4364E4BcA96bF8E4cAA7a1506100dB3f` on Base Sepolia delivered exactly `0.490000 USDC` at `2026-12-29T05:53:32Z` (`11:53:32 PM` America/Chicago on Dec 28). Read-only evidence is:

| Stage | Evidence | Result |
| --- | --- | --- |
| SPP withdrawal | [Stellar transaction](https://stellar.expert/explorer/testnet/tx/3ab2c316b460dcce15cb326808677f8d8e61b4791b99f13abe338ad16e17d11f) | SPP pool `CC6ULC…` transferred `0.4900000 USDC` to fresh payout identity `GBX7A57…NL6U`; source account was the fresh payout identity, not the primary note owner. |
| Payout authorization | [Stellar allowance transaction](https://stellar.expert/explorer/testnet/tx/a870558a4df7f95558a38f4cd031560a88469cb12cdb81c93b06f11e1c589bfd) | Successful exact SAC allowance boundary before the outbound burn. |
| Outbound Stellar burn | [Stellar CCTP burn](https://stellar.expert/explorer/testnet/tx/55f9f1d39ac8b21a6ade2a1cba3f85f4e7af8aba5ed133905acf98fe701eba31) | Successful `deposit_for_burn`; payout identity `GBX7A57…NL6U` was the transaction source. |
| Circle attestation | [Iris message](https://iris-api-sandbox.circle.com/v2/messages/27?transactionHash=55f9f1d39ac8b21a6ade2a1cba3f85f4e7af8aba5ed133905acf98fe701eba31) | Complete, Standard finality `2000`; message amount `490000` raw units and `feeExecuted: 0`. |
| Base destination mint | [Base transaction](https://sepolia.basescan.org/tx/0xfaba5d75a3779472451c2b443be221cb90988151f366e6e62f54f92fc8ed27dd) | Successful CCTP mint credited the reviewed recipient directly with exactly `0.490000 USDC`; no separate merchant transfer was needed. |
| Duplicate protection | [Base nonce read](https://sepolia.basescan.org/tx/0xfaba5d75a3779472451c2b443be221cb90988151f366e6e62f54f92fc8ed27dd) | CCTP nonce `0xd8d630…20f79` is consumed (`usedNonces = true`); one Stellar burn and one destination mint were observed. |

Accounting is `0.4901000 USDC` reviewed source debit = `0.4900000 USDC` SPP withdrawal/merchant credit + `0.0001000 USDC` SPP pool withdrawal fee. Outbound CCTP `feeExecuted` was zero. From the reported starting private balance `0.4998040 USDC`, the expected remaining private balance is `0.0097040 USDC`; the local encrypted Vault balance itself remains browser-origin state and was not read or altered by this repository session. The fresh payout identity requirement was satisfied. The public graph has a deterministic payout-identity → Stellar burn → Base recipient path; it does not expose the original note owner as the Stellar burn signer, but amount, timing, pool activity and public transaction records remain correlation risks. No anonymity or unlinkability claim is made.

The customer-facing correction preserves the existing active-payment/history lifecycle, makes Vault “Start a payment” clear completed receipts before opening the editable form, disables funding-order selection for one selected source, corrects private-only fee reserve accounting to `0.000100`, and adds an actual-checkpoint progress indicator with route-aware labels. No SPP cryptography, identity storage, note data or financial logic was reset.

The essential customer-facing cleanup is complete: the main app navigation is now **Pay / Receive / Vault**; the Receive screen links to the existing verified `/receive-test` walkthrough and labels the unavailable invoice preview; the Vault exposes a direct **Start a payment** handoff; and the private-only route no longer has an unnecessary external-wallet dependency. The rendered dev page was inspected at `1440x900` with the normal dark theme and compact application layout. No redesign or SPP cryptographic/lifecycle change was made.

Targeted evidence for this sprint: TypeScript compilation; Pay, Dust-Sweep, receipt, receiving and SPP regression tests (`25/25` combined); one dev server on `127.0.0.1:3001`; main page `200 text/html`; and an actual rendered localhost screenshot showing Pay/Receive/Vault and the receiving status. A production build was not run while the development server was active. The current authoritative repository checkpoint is `2a7727bc46e60218a0812f6f73bc924e9c41406f`; GitHub reports a successful Vercel deployment for that commit at [`EphNz6H1uh17Cy5up1anSwBj4QJJ`](https://vercel.com/lammics-9899/tacenda/EphNz6H1uh17Cy5up1anSwBj4QJJ). The public alias [`https://tacenda-theta.vercel.app/`](https://tacenda-theta.vercel.app/) is HTTP reachable. This deployment does not prove the localhost SPP AbortError is fixed or that a real wallet/browser flow was exercised on the current public origin.

## Milestone 7B.1 — final Standard payment verification — 2026-12-28

Status: **REAL AND VERIFIED — RECEIPT CORRECTED — NO NEW FINANCIAL TRANSACTION**.

The completed Standard payment for merchant `0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4` on Base Sepolia delivered exactly `1.000000 USDC` in one merchant transfer. Read-only evidence is bound to funding wallet `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`:

| Stage | Evidence | Result |
| --- | --- | --- |
| Existing approval | [Arbitrum approval](https://sepolia.arbiscan.io/tx/0xfcf40e74501f69a5642e38ff12600f849dab2db57833e864cfda25d1661fa2e3) | Successful `1.200000 USDC` approval; no new approval; remaining allowance `0.617914 USDC`. |
| Arbitrum source burn | [CCTP burn](https://sepolia.arbiscan.io/tx/0x6139bc597234c91c94125203f2cbd654e25e239808f7607b28c56894f7b02d1a) | Successful `0.582086 USDC` gross burn. |
| Circle attestation | [Iris message](https://iris-api-sandbox.circle.com/v2/messages/3?transactionHash=0x6139bc597234c91c94125203f2cbd654e25e239808f7607b28c56894f7b02d1a) | Complete; Fast finality; `0.000075 USDC` fee; `0.582011 USDC` net. |
| Base CCTP mint | [Base mint](https://sepolia.basescan.org/tx/0x856203a097909f55e623f25ed150607dbda32f1c6fe187dcd082c72350340e35) | Successful; `0.582011 USDC` arrived in the funding wallet. |
| Merchant settlement | [Base merchant transfer](https://sepolia.basescan.org/tx/0x33669c70b60499c1666cb23fb0c6b5aaa54890bff9d26002723922b5b55b8a86) | Successful one-time transfer of exactly `1.000000 USDC` to the reviewed recipient. |

The corrected receipt reports the complete funding breakdown: Base same-network contribution `0.417989 USDC` and Arbitrum gross contribution `0.582086 USDC`, for `1.000075 USDC` gross source debit, `0.000075 USDC` CCTP fee and `1.000000 USDC` net merchant funding. The Base contribution is reconciled from the immutable reviewed plan and verified wallet balance equation (`8.359794` before mint, `7.941805` after settlement), not a fabricated second transaction. Base equals its exact five-percent floor cap (`0.417989`); Arbitrum is below its cap (`0.968957`). Recent payer-bound Arbitrum burn and merchant-transfer scans each found exactly one matching event.

This was Standard execution only: the verified graph contains the Arbitrum CCTP burn, Circle attestation, Base mint and Base ERC-20 merchant transfer. No SPP, Vault, private note or confidential settlement operation was involved. The completed payment record and history entry were preserved; only receipt presentation was corrected.

Deferred Milestone 7E UX defects: false OKX-unavailable message before successful continuation, incorrect elapsed timer after recovery, obsolete bridge waiting estimate after attestation, developer-facing receipt terminology and the `Pay Privately` navigation label in Standard mode. Receipt `1/1`, Pay `6/6`, wallet `4/4`, TypeScript and `git diff --check` pass. This checkpoint is ready for Milestone 7C — Vault; Milestone 7C has not begun.

## Milestone 7B.1 Vercel deployment verification — 2026-12-28

Status: **DEPLOYMENT COMPLETE AND PUBLIC ALIAS UPDATED — BROWSER RUNTIME LIMITATION REMAINS EXPLICIT**.

Vercel reported commit `e60e8bca4d90762df82cfeaab8bc0669acb4d3d1` as `success` with “Deployment has completed.” The deployment record is [`BATJMEzc8QtFCyr7qwPJkXv9dAUH`](https://vercel.com/lammics-9899/tacenda/BATJMEzc8QtFCyr7qwPJkXv9dAUH), and the public production alias is [`https://tacenda-theta.vercel.app/`](https://tacenda-theta.vercel.app/).

Read-only production verification after the rollout found `/` `200 text/html`, all 17 referenced Next CSS/JavaScript assets `200` with CSS/JavaScript content types, and the committed SPP manifest, core WASM and worker JavaScript/WASM assets `200` with JSON/JavaScript/WASM types. The served page bundle contains the new Standard payment markers (`same-network`, `Standard payment`, `Continue payment`, `Payment settled`, `OKX Wallet`); no webpack HMR, React Refresh, Next development-overlay, original-stack-frame or Next error markers were found. COOP/COEP headers remain present.

This deployment audit does not claim that the SPP `AbortError` is fixed. Vercel is a separate browser origin and cannot see the preserved localhost encrypted identities, OPFS records or `0.4998040 USDC` private balance. No production wallet authorization or financial transaction was initiated, and rendered Vault unlock/synchronization/idle console behavior still requires the customer's actual browser.

## Urgent wallet connection regression correction — 2026-12-28

Status: **TARGETED LIFECYCLE CORRECTION IMPLEMENTED AND LOCALLY VERIFIED — REAL OKX/METAMASK/PHANTOM BROWSER RUN REMAINS MANUAL — NO FINANCIAL TRANSACTION**.

The exact connection failure was in `connectWalletWithPersistence()`: explicit OKX and MetaMask discovery/connection errors were caught and converted into `DISCONNECTED_SESSION`. `HomePage` therefore received a successful promise containing `connected: false`, never set a visible connection error, and the header remained on `Connect Wallet`. The latest strict EIP-6963 selection also made a late or missing announcement indistinguishable from a rejected request. The recovery action can additionally remain disabled while its read-only source-chain gate is checking; it now has a bounded RPC timeout and reports the reason instead of waiting indefinitely.

The connector now refreshes EIP-6963 announcements for each explicit attempt, waits for delayed announcements, selects only the requested OKX/MetaMask provider, preserves rejected/unavailable-provider errors, and never silently falls through to another installed extension. Header-level busy/error feedback is visible on every route. Disconnect clears only the wallet session/demo deductions; the active payment checkpoint remains in its separate storage record. Recovery refreshes the selected binding, verifies the reconnected account against the persisted payer, updates a stale provider key only after that explicit same-wallet/account check, and rejects a different selected wallet rather than opening the old extension silently. Sanitized, in-memory diagnostics are available at `window.__tacendaWalletDiagnosticsV1`; provider identity keys may be shown for stale-binding diagnosis, but no account, transaction or secret values are recorded.

Evidence: mocked wallet lifecycle regression `3/3` (delayed multi-provider discovery, explicit OKX reconnect, stale-key rejection and source assertions), Pay regression `6/6`, TypeScript, `git diff --check`, one `dev-single.sh` listener on `127.0.0.1:3001` (PID `84879`), main page `200 text/html`, all six referenced static assets `200` with CSS/JavaScript content types, and the served `app/page.js` contains the diagnostics and provider-failure corrections. No production build was run while the dev server was active. The actual Chrome session with the user's installed extensions is not attached, so clean-reload extension behavior and console separation remain unverified.

## OKX provider identity mismatch correction — 2026-12-28

Status: **TARGETED MATCHING CORRECTION IMPLEMENTED AND LOCALLY VERIFIED — REAL EXTENSION RETRY REMAINS MANUAL — NO FINANCIAL TRANSACTION**.

The reported five-entry discovery list was not proof that the requested `okx` brand matched. Explicit selection uses the strict predicate `item.brand === requestedProvider`. Classification previously tested `provider.isMetaMask` before OKX identity. OKX EIP-1193 wrappers can expose that flag for MetaMask compatibility, so an EIP-6963 `OKX Wallet` record and the `window.okxwallet` record could both be branded `metamask`; the error then printed their human names and obscured the rejected brand. The EIP-6963 key (`eip6963:<uuid>`), legacy key (`window.okxwallet`), name, rdns and UUID were not themselves the selection predicate. Explicit OKX connection does not pass a persisted key; stale-key strictness remains limited to recovery.

The classifier now gives explicit OKX identity (`window.okxwallet`, `OKX`/`OKEX` name or rdns) precedence over `isMetaMask`, while MetaMask remains strict for genuine MetaMask identity. Distinct EIP-6963 and legacy wrapper objects remain separately inspectable; selection may use either OKX record and can never choose Phantom or MetaMask. Explicit connect now matches and reports one immutable discovery snapshot, and sanitized diagnostics include brand, key, rdns, UUID and `isMetaMask` so a browser retry exposes the actual identity comparison without recording accounts or secrets.

The regression reproduces the exact visible order: Phantom EIP-6963, OKX EIP-6963, MetaMask EIP-6963, OKX `window.okxwallet`, MetaMask `window.ethereum`. It verifies both OKX records classify as `okx`, the selected provider is not Phantom/MetaMask, and an obsolete persisted key is not used for explicit reconnection. Evidence: wallet-connection regression `4/4`, Pay regression `6/6`, TypeScript and `git diff --check` pass. No build, wallet prompt, storage reset, SPP/Vault operation or transaction occurred. The user should hard-reload the existing localhost tab, select OKX explicitly with the other extensions enabled, and inspect `window.__tacendaWalletDiagnosticsV1`; actual extension-provider selection and clean-console behavior remain pending because that Chrome session is not attached here.

## Milestone 7B.1 — recovery provider selection and stalled execution — 2026-12-28

Status: **TARGETED CORRECTION IMPLEMENTED AND LOCALLY VERIFIED — NO NEW FINANCIAL TRANSACTION — REAL MULTI-EXTENSION BROWSER RUN REMAINS MANUAL**.

Read-only Arbitrum Sepolia evidence after the reported Continue attempt is unchanged: sender `0x532647B5E7a59F53f531e0e2ae793db96C2aff98` has `19.379152` USDC, `1.200000` USDC allowance, latest/pending nonce `9`, and approval `0xfcf40e74501f69a5642e38ff12600f849dab2db57833e864cfda25d1661fa2e3` is successful at nonce `8`. The recent 100,000-block payer-bound `DepositForBurn` query returned zero logs. No new burn was submitted; the only confirmed transaction remains the approval.

Root causes were recovery-only: source review after reload omitted the persisted `evmProviderKey`, and `selectDiscoveredEvmProvider()` could fall through from a missing key to another installed provider. Recovery also persisted transient `resuming` before the connection promise had completed, so a stalled `eth_requestAccounts`/chain-switch left no actionable state. The correction re-requests EIP-6963 announcements, treats a persisted key as an exact binding, persists the selected provider binding with new payment checkpoints, requires explicit reconnect when the original binding is unavailable, bounds connection/network requests, and migrates stale Standard `resuming` checkpoints to paused read-only recovery. It reuses existing allowance and never resubmits a submitted burn. Customer-facing stages now distinguish `Connecting to OKX`, `Checking existing payment`, wallet confirmation, cross-chain processing and final Base confirmation.

Evidence: Pay regression `6/6`, CCTP regression `10/10`, TypeScript and diff check pass. The existing `dev-single.sh` server is the sole listener on `127.0.0.1:3001` (PID `84879`); the main page returns `200 text/html`, every referenced CSS/JavaScript asset returns `200` with the expected content type, and the served page bundle contains the strict-provider, stale-recovery and timeout corrections plus the normal dark theme marker. A real Chrome/OKX/MetaMask/Phantom session is not attached here, so the final multi-extension interaction and clean-console verification remain outstanding. No wallet request, storage reset, identity/Vault/SPP operation or financial transaction was performed.

## Milestone 7B.1 — payment recovery deadlock correction — 2026-12-28

Status: **IMPLEMENTED AND RENDER-VERIFIED IN AN ISOLATED BROWSER — NO NEW FINANCIAL TRANSACTION**.

Root cause: the restored payment action used `disabled={paying || !privateVaultReady}` in both recovery render paths. That incorrectly required the private Vault for Standard payments, so the existing Standard approval-confirmed/no-burn payment stayed behind a disabled recovery button. The Standard path now uses a read-only recovery gate instead: it checks the persisted payer, exact gross debit, current USDC allowance and balance, a recent payer-bound `DepositForBurn` event, and any persisted burn receipt before enabling `Continue payment`. The supplied Arbitrum state passed this gate: approval receipt successful, allowance `1.200000`, balance `19.379152`, and zero recent payer-bound CCTP burn events.

Recovery is now stage-aware. A no-burn or reverted burn can request a fresh corrected no-hook `depositForBurn` signature while reusing the sufficient allowance; a submitted or confirmed burn is persisted at submission time and resumed by hash without another burn; a wallet code `4001` rejection before any funding receipt pauses the payment with Continue/Cancel actions; cancellation archives the full payment checkpoint before returning to a new form; completed receipts remain in history. Paused/failed timers stop and resume using accumulated active time.

Evidence: `npm run build`, `node --test scripts/pay-regression.test.mjs` (`6/6`), TypeScript, `git diff --check`, one `dev-single.sh` listener on `127.0.0.1:3001` (PID `84879`), page/CSS/JavaScript HTTP checks `200` with expected content types, and isolated headless Chrome rendering. With a disposable synthetic copy of the reported failed Standard state, the actual Pay screen rendered `Payment paused`, `Continue payment` enabled, `Cancel payment`, the dark background `rgb(9, 10, 13)`, and no runtime exceptions or Next overlay. The disposable browser profile was closed; the user's browser storage, OPFS, identities, notes, recovery records and private holdings were not accessed or changed. No wallet prompt or financial transaction was submitted.

## Milestone 7B.1 — live Standard execution and wallet correction — 2026-12-28

Status: **TARGETED CORRECTION IMPLEMENTED AND LOCALLY VERIFIED — NO NEW FINANCIAL TRANSACTION — LIVE WALLET RESUME REMAINS MANUAL**.

Read-only Arbitrum Sepolia evidence for the reported sender `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`: USDC balance `19.379152` (`19379152` raw units), native ETH `0.0099861160120123`, TokenMessenger allowance `1.200000` (`1200000` raw units), and latest/pending nonce `9`. The confirmed approval is `0xfcf40e74501f69a5642e38ff12600f849dab2db57833e864cfda25d1661fa2e3`, nonce `8`, successful, with calldata `approve(0x8FE6…42DAA, 1200000)`. No recent `DepositForBurn` event from this sender exists; no burn was submitted. The `1.2 USDC` approval is therefore confirmed chain state, but it was not treated as Tacenda’s intended `582086`-unit approval.

The exact reviewed Standard burn was simulated read-only with the actual sender, source USDC, allowance-covered amount `582086`, Base destination domain `6`, mint recipient equal to the connected wallet, zero destination caller, maximum fee `75`, and Fast finality `1000`. The old `depositForBurnWithHook` calldata reverted on Arbitrum with `Hook data is empty`; the corrected no-hook `depositForBurn` calldata (`0x8e0250ee`) returned successfully and estimated `119150` gas. Standard now uses that no-hook ABI, while the hook-bearing method remains unchanged for the Stellar forwarder route. The runtime simulates the exact burn with `eth_call` and `eth_estimateGas` before requesting wallet authorization.

Wallet selection now requests EIP-6963 announcements, identifies MetaMask/OKX by provider metadata, records the selected provider key in the session and carries it through review, approval, burn, CCTP consolidation and final transfer. Standard review displays the recipient address, verified Circle TokenMessenger spender, exact approval amount with copy control, allowance reuse, native-ETH gas wording and the final merchant-transfer confirmation. OKX RPC/network prompts remain wallet-controlled responses to a chain-switch request; Tacenda does not add or override wallet RPC configuration.

Evidence: CCTP `10/10`, Pay `6/6`, Dust-Sweep `8/8`, TypeScript, `git diff --check`, production build and isolated Chrome render pass. The final `scripts/dev-single.sh` server has exactly one listener on `127.0.0.1:3001` (PID `71502`); `/` returned `200 text/html`, referenced CSS returned `200 text/css`, and referenced JavaScript returned `200 application/javascript`. Chrome rendered the normal dark shell, Pay navigation opened without exceptions or Next overlay markers. No wallet was connected, no approval/burn/bridge/merchant transaction was submitted, and no browser storage, OPFS, identity, note or recovery checkpoint was touched. A real OKX wallet must still manually review the corrected exact amount before any explicitly authorized testnet transaction.

## Milestone 7B.1 — fragmented funding decoupled from privacy — 2026-12-28

Status: **IMPLEMENTED AND LOCALLY VERIFIED — NO PAYMENT AUTHORIZED — LIVE STANDARD FRAGMENTED SETTLEMENT REMAINS MANUAL**.

The earlier Standard same-network-only limitation is superseded for this milestone. The shared fee-aware Dust-Sweep planner now excludes the Stellar Vault source in Standard mode, quotes each selected EVM source against the requested EVM destination, preserves integer gross/net/fee accounting and utilization caps, and sends the same reviewed source snapshot into separate Standard and Private settlement strategies. Private still uses the existing EVM → Stellar → SPP route without cryptographic or note-selection changes.

Standard fragmented settlement uses the existing Circle CCTP EVM routes for every off-destination source: the burn mints to the connected wallet on the requested destination chain, the existing permissionless destination relayer consumes the attested message, and one final exact USDC transfer pays the merchant. A same-network source is already present in that destination wallet and is included in the same final transfer. This produces one merchant transfer, but it is not atomic: each source burn/attestation/mint is a separate recoverable leg. The app persists a confirmed Standard CCTP burn before attestation and records funding receipts separately from the final merchant-settlement receipt; it does not mark the payment complete until the exact final merchant transfer is verified.

The destination relayer now accepts only the existing Stellar or enabled Base/Arbitrum CCTP source domains, rejects same-domain cross-network requests, and continues to validate the configured destination, TokenMessenger recipient and exact mint recipient. No contract, bridge, chain, authorization architecture, cryptography, wallet storage or financial workflow outside this boundary was added.

Illustrative plan, using a 1.3 bps Arbitrum → Base quote, the existing smallest-source priority and exact source caps: Arbitrum debits its full `5.000000` USDC balance, pays `0.000650` USDC CCTP fee and mints `4.999350`; Base contributes `5.000650` USDC already on the destination network; the final Base transfer sends exactly `10.000000` USDC to the merchant. Total source debit is `10.000650` USDC. The exact live fee is re-quoted at review and the plan fails closed if it changes. Direct multi-leg merchant settlement was not selected because it would create multiple merchant transfers; routing through Stellar without SPP would add unnecessary hops and violate the Standard no-Vault boundary.

Evidence: CCTP `9/9`, Pay `6/6`, Dust-Sweep `7/7`, TypeScript compilation, `git diff --check`, production build, one dev listener, HTTP asset checks and isolated headless Chrome navigation all pass. Chrome saw the normal dark shell, Pay Privately’s Private/Standard selector, no runtime exceptions and no Next overlay markers. The only browser network 404 was the pre-existing `/favicon.ico`; all referenced CSS/JavaScript assets were 200 with expected content types. No browser storage, OPFS, encrypted identity, note, recovery record or transaction was changed.

## Milestone 7B — customer-facing Pay workflow — 2026-12-28

Status: **IMPLEMENTED AND LOCALLY VERIFIED — NO PAYMENT AUTHORIZED — BROWSER CUSTOMER-PAY RUN REMAINS MANUAL**.

The Pay surface now distinguishes Private and Standard methods. Private preserves the existing fragmented Base/Arbitrum → CCTP → Stellar SPP route, while Standard is deliberately limited to one connected-wallet USDC source on the selected same-network destination; fragmented or cross-network Standard plans fail closed with a clear reason. Pay review captures the selected EVM provider, account, network, live raw balance and current allowance sequentially before authorization, carries that in-memory binding into execution, and displays the actual expected wallet-confirmation count. `eth_accounts` is read before any permission request. No provider object or wallet secret is persisted.

Standard uses the existing EIP-1193/CCTP runtime boundary with an exact ERC-20 `transfer` call and read-only receipt/log reconciliation. It has one resumable transfer checkpoint so a confirmed Standard transaction is verified and recorded rather than submitted again after a reload. Private execution still uses the prepared SPP identities and fresh payout binding; no SPP SDK, WASM, circuit, proof, note ownership or financial semantics were changed.

Targeted evidence: CCTP regression `9/9`, Pay regression `6/6`, Dust-Sweep regression `7/7`, TypeScript compilation, `git diff --check` and the production build passed. The final `dev-single.sh` server is the only listener on `127.0.0.1:3001`; `/` returned `200 text/html`, all referenced CSS/JavaScript assets returned `200` with their expected content types, and headless Chrome rendered the normal dark Tacenda layout. No Next.js error overlay markers or unhandled-error page markers appeared in the clean main-page response. The required manual browser test must still exercise the genuine fragmented Private payment through review and wallet confirmations without submitting it until explicitly authorized.

The user’s pre-existing staged Milestone 7A changes were preserved and not staged, committed or pushed by this work. No browser storage, OPFS, identities, notes, recovery records or transactions were cleared or changed.

## Production deployment checkpoint — 2026-12-28

Status: **VERCEL PRODUCTION ALIAS SERVING THE CURRENT CHECKPOINT — ASSET AUDIT PASSED — SPP BROWSER RUNTIME STILL REQUIRES ACTUAL CUSTOMER-BROWSER VERIFICATION**.

GitHub commit `328e084` (`Fallback to verified Testnet SPP pool configuration`) is the current fast-forward head of both `milestone-receive-privately` and `main`. The existing production alias is [`https://tacenda-theta.vercel.app/`](https://tacenda-theta.vercel.app/). The new `/receive-test` route is live at [`https://tacenda-theta.vercel.app/receive-test`](https://tacenda-theta.vercel.app/receive-test), and the production bundles contain the SPP Vault, controlled-inline lifecycle, diagnostics and verified Testnet pool markers unique to this checkpoint.

Read-only production audit passed: `/` and `/receive-test` returned `200 text/html`; all 17 referenced Next CSS/JavaScript assets returned `200` with CSS/JavaScript content types; the 12 committed SPP-v5 manifest, worker JavaScript and WASM assets returned `200` with JSON/JavaScript/WASM content types; and `Cross-Origin-Opener-Policy: same-origin` plus `Cross-Origin-Embedder-Policy: require-corp` were present. No `webpack-hmr`, React Refresh, Next development-overlay or original-stack-frame markers were found in the production HTML/bundles.

The first production probe showed that Vercel did not inline `NEXT_PUBLIC_SPP_USDC_POOL_CONTRACT_ID`; the public adapter now preserves the environment override but defaults to the already verified Testnet pool in `frontend/public/spp-v5/deployments.json`, so Vault and Pay do not become unavailable solely because public env injection is absent. The source-required environment names remain `NEXT_PUBLIC_SPP_BOOTNODE_URL`, `NEXT_PUBLIC_CCTP_DESTINATION_RELAYER_URL`, `NEXT_PUBLIC_SMART_ACCOUNT_RELAYER_URL`, `CCTP_DESTINATION_RELAYER_PRIVATE_KEY`, `CCTP_BASE_SEPOLIA_RPC_URL`, `CCTP_ARBITRUM_SEPOLIA_RPC_URL` and `STELLAR_SPONSOR_SECRET`; their values were not exposed or independently read from Vercel. GitHub reports the Vercel Preview Comments check successful; unauthenticated Vercel deployment metadata is unavailable.

This production result does not prove the SPP `AbortError` is fixed. No local encrypted identity, OPFS state or `0.4998040 USDC` balance exists on the Vercel origin, and no attached Chrome/MetaMask session performed Vault unlock, note synchronization, idle navigation or console capture there. No transaction was initiated.

## Final SPP Vault runtime correction — 2026-12-28

Status: **NARROW RUNTIME CORRECTION IMPLEMENTED AND LOCALLY VERIFIED — ACTUAL CHROME CLEAN-RELOAD VERIFICATION REQUIRED — NO NEW FINANCIAL TRANSACTION**.

The installed dependency remains exactly `stellar-private-payments@0.5.0`; no SDK bundle, WASM circuit, proof, note ownership or financial semantics were changed. The generated `AbortController.abort()` binding at `dist/stellar_private_payments_web.js:4947` is expected `reqwest`/WASM fetch cleanup. The upstream defect relevant to this panel is that inline `ensure_synced` starts a new catch-up for each caller without in-flight coalescing. The main Vault sequence was therefore: `account.isRegistered()` sync during open, then `pool.balance()` sync and `pool.notes()` sync during the read, with a separate explicit `client.sync()` previously added on top.

The adapter now applies a narrow async boundary correction: one shared post-open SPP-client operation queue serializes pool reads, financial operations and disclosure; concurrent explicit `sppSync()` calls coalesce to the same in-flight promise; runtime stop waits for queued operations before freeing account/pool WASM handles; and `UserNoteSummary` handles are copied to plain snapshots and freed in `finally`. The Vault still performs genuine live `pool.balance()` and `pool.notes()` reads, and financial inbound/outbound boundaries retain explicit `sppSync()`. There is no `backgroundSync()` call, global AbortError suppression, `preventDefault()`, fabricated balance or hidden overlay.

The Vault panel now uses one serialized live snapshot, prevents duplicate unlock/refresh clicks, reports note status (`unspent`, `pending`, `spent`, `zero-value`) and preserves advanced note evidence in a collapsed section. The SDK has no source-transaction or change-note field, so the panel labels only independently corroborated ledger matches. Client A’s SPP deposit is `2b053993577f14e83437645c5daf016ebdb08e93a4dca5846359266dd7f893f7` at ledger `6492267` with two commitment events; Client B’s deposit is `b348656361008721c36b4a08edf36687913820d7216d6ce5468bfcf3274d7239` at ledger `6493810` with two commitment events. The user-reported `0.4998040 USDC` / nine-note display therefore has four ledger-correlated new notes (two per client); the remaining `0.0000040 USDC` over the expected `0.4998000` is not attributed without the live note snapshots and cannot be silently called change or dust.

The read-only Vault may display a preserved historical payout signer when no current prepared/active fresh record is available, but Pay Privately requires `freshPayoutIdentityBinding()` with status `prepared`, restores that exact encrypted storage key/address, marks it active before funding, and never selects the historical signer for a new payment. The preparation dialog now shows the synchronized unspent-note candidates while stating that exact SDK withdrawal inputs are selected only at authorization; no withdrawal or merchant payment was submitted.

Local evidence: `npm run test:spp` `6/6`, TypeScript compilation, `git diff --check`, and `npm run build` pass. The actual Chrome profile, clean reload, newly generated error count, idle stability, Vault↔Pay navigation and storage preservation remain unverified in this session because no browser-profile/CDP connector is attached. Do not clear storage or submit the merchant payment. Required next evidence is a clean reload of the existing `http://localhost:3001` tab, Vault unlock, note snapshot, idle wait, navigation to Pay and back, and confirmation that no new unhandled errors appear after the reload (historical preserved console entries must be separated from new entries).

## Receive Privately Review → Validate SPP isolation correction — 2026-12-28

Status: **TARGETED CORRECTION IMPLEMENTED, SERVED DEV BUNDLE VERIFIED, ACTUAL CHROME REPRODUCTION STILL REQUIRED — NO FINANCIAL TRANSACTION SUBMITTED**.

The actual receiving harness path was opening `openSppReceivingRuntime()` during read-only `Validate`. That opened the WASM `Client`, encrypted OPFS storage worker, owner account, receiving account and pool handles; the harness then raised an internal read-only sentinel immediately after EVM balance validation and freed those route handles. This was unnecessary for payer validation and left SDK-owned initialization/RPC/storage continuations on the SPP side of a path that was supposed to be EVM-only. The generated SDK abort binding remains `AbortController.abort()` at installed `stellar-private-payments@0.5.0` lines `4946-4948`; the user-reported `4947` stack therefore matches the installed generated binding, while earlier `5008`/`4947` variants are line-offset revisions of the same generated file.

The targeted correction adds `validateReviewedEvmSource()`, which performs only the existing strict read-only checks: the reviewed MetaMask provider identity, payer account, chain, USDC contract, current CCTP fee quote, exact gross debit, utilization ceiling and live raw balance. It asserts the bound EVM context again before returning. `Review → Validate` now calls this function directly and does not open SPP, call `client.sync()`, read private balances/notes or touch OPFS. `Run Client A/B` retains `openSppReceivingRuntime()`, explicit `sppSync()` before the actual deposit, and the existing delegated note-owner/receiving-signer checks.

Bundle evidence: the single listener on `127.0.0.1:3001` is Node PID `86606`; `/receive-test` returns HTTP `200`; the served receive-test chunk SHA-256 is `36cf0476c03f7c60b99bd5b09e349168329d57ee756c8cf96999a6fe633e5434`, identical to `.next/static/chunks/app/receive-test/page.js`; and the served/build/installed SPP WASM SHA-256 is `6a6adbc034ceef1c997997519fca3b2127790923e59241f8c44a76dc1766b6f1`. Source inspection finds no Tacenda call to `client.backgroundSync()` or `stopBackgroundSync()`; the only `Storage.open`/`SdkClient.new` calls are in the shared SPP session opener used by financial/runtime paths. `npm ls` reports one installed `stellar-private-payments@0.5.0` instance.

Targeted evidence: `receive-balance-regression.test.mjs` `15/15`, including the harness-to-runtime Review → Validate path with `260000` reviewed/live units and `200026` planned units, zero submitted transactions, and rejection of changed balances/provider/account paths; TypeScript compilation passed; `git diff --check` passed. The actual Chrome/MetaMask/OPFS session is not attached to this environment, so this correction is **IMPLEMENTED BUT UNVERIFIED** until the user repeats the exact browser Review → Validate sequence. Existing identities, OPFS, notes, recovery records, Client A/B deposits and Pay Privately were not touched.

## Runtime stabilization — 2026-12-28

Status: **DIAGNOSTIC INITIALIZATION CORRECTED AND DEV BUNDLE VERIFIED — ACTUAL BROWSER VERIFICATION REQUIRED — NO FINANCIAL TRANSACTION SUBMITTED**.

The first browser capture returned `undefined` for both diagnostic globals because the initial instrumentation only published them after `openSppSession()` and only created the SDK-log global after an abort. The module now initializes both globals at client-module load, before any SPP operation: `__tacendaSppDiagnosticsV1.status` starts as `inactive` and reports listener/telemetry/session state; `__tacendaSppSdkLogsV1.status` starts as `not-captured` with `logs: null`. Session startup transitions the diagnostic status through `initializing` to `active`, or `failed` if startup rejects. No keys, passphrases or note data are included.

Read-only bundle verification confirms the running server on `http://127.0.0.1:3001` serves the new global names and pre-session markers in both `/receive-test` and the normal `/` page bundles. TypeScript compilation and `git diff --check` pass. The existing browser tab still needs a hard reload before it can execute this updated module.

The installed `stellar-private-payments@0.5.0` SDK confirms that `backgroundSync()` starts the indexer and `stopBackgroundSync()` only requests cancellation; it has no awaitable shutdown. Tacenda already preserves one page/HMR-long-lived Client and encrypted OPFS Storage, so route teardown no longer disposes the client or closes OPFS while synchronization may still be active. The new bounded diagnostics retain session ID, active SPP operation, RPC, worker URL, abort details and a non-sensitive SDK telemetry snapshot at `window.__tacendaSppDiagnosticsV1` and `window.__tacendaSppSdkLogsV1`; abort handlers remain non-suppressing and do not prevent the Next.js overlay.

The actual Chrome profile was not attached to this session and no Chrome DevTools endpoint was available. Therefore the reported recurring `AbortError` was not reproduced in the user's existing MetaMask/OPFS profile, and the exact owning async operation remains unconfirmed. Static inspection found no copy of the quoted “Select 'Disconnect wallet'…” text in the application, installed dependencies or readable extension assets. The app did contain an unnecessary separate EVM permission request during normal wallet connect; it now reads `eth_accounts` first and requests access only when no account is already exposed. Explicit initial connection and required chain-switch prompts remain intact. The popup's final owner still requires capture from the actual browser tab.

Targeted evidence: TypeScript compilation passed; SPP separation `5/5`; receiving-boundary/request checks `5/5`; production build passed; `git diff --check` passed. The broader external-wallet regression has one unrelated pre-existing copy assertion expecting old `SpendPrivatelyTab` text and was not changed. The dev server is restored on port `3001`. No browser storage, OPFS, identities, notes, recovery records or transaction state were cleared or changed.

Required browser evidence before this milestone can be closed: in the existing Chrome tab at `http://localhost:3001`, enable DevTools Preserve log, hard-reload without clearing site data, and run `({ diagnostics: window.__tacendaSppDiagnosticsV1, sdkLogs: window.__tacendaSppSdkLogsV1 })`. Before any SPP action, status should be `inactive` / `not-captured`; after Vault/SPP startup it should become `active` with `listenerInstalled` and `sdkTelemetryConfigured` true. Reproduce Vault unlock/sync, Vault↔receiving navigation, account/network changes and repeated route open/close, then copy the combined diagnostics. Inspect the popup while it is visible and record whether it is page DOM, an iframe, MetaMask/OKX extension UI or an extension console error. Do not authorize approval, burn, deposit or merchant payment.

## SPP WASM abort root cause and controlled synchronization correction — 2026-12-28

Status: **ROOT CAUSE CONFIRMED FROM INSTALLED SDK AND UPSTREAM SOURCE; CORRECTION IMPLEMENTED; ACTUAL CHROME VERIFICATION REQUIRED**.

The installed package is `stellar-private-payments@0.5.0`, matching upstream tag `sdk-v0.5.0` at commit `95f1e4590b3ef0bec5d836d2f51d2b47b42e290e`. The user's browser stack line numbers are the same generated `stellar_private_payments_web.js` file as the installed package with a constant bundle offset: `__wbg_abort_76dea11221098ae5` calls `AbortController.abort()`; the `__wasm_bindgen_func_elem_11947` callback propagates the rejected WASM/JavaScript future.

Upstream `Client.backgroundSync()` stores a stop flag and uses `wasm_bindgen_futures::spawn_local` for an independent `BackgroundSync::run()` task. The promise returned by `backgroundSync()` resolves after that task is spawned, so Tacenda's foreground operation tracker is empty while the loop continues. The upstream browser RPC client races each request against a 30-second `TimeoutFuture`; the WASM `reqwest` adapter owns an `AbortGuard` whose `Drop` calls `AbortController.abort()`. This explains the no-reason abort binding and the absence of a foreground operation. The repeated unhandled rejection is therefore an upstream WASM fetch-cancellation/error-surfacing defect exposed by Tacenda opting into the continuous loop, not a Pay Privately cryptographic or financial-semantics failure. Storage worker communication and OPFS remain intact; no key, note or proof data was reset.

The upstream SDK officially supports controlled synchronization: the client starts in inline mode, `client.sync()` performs explicit catch-up, and pool `balance()`/`notes()` call the SDK's inline `ensure_synced` path. Tacenda now does not start `backgroundSync()`. It keeps the single long-lived Client and encrypted OPFS Storage, uses inline pool reads, and retains explicit `sppSync()` before inbound deposits and outbound withdrawals. No synchronization, note discovery, balance validation, recovery or spending semantics were disabled, and no arbitrary delay or global AbortError suppression was added.

Targeted evidence: `npm run test:spp` `5/5`; TypeScript compilation; `git diff --check`; production build; and the restarted dev bundle contains `controlled-inline` and `client:controlled-sync` with no `client.backgroundSync()` call. The actual Chrome/MetaMask/OPFS profile is not attached to this session, so post-correction idle stability and existing-note display remain browser verification items. No financial transaction was initiated.

## Receive Privately Client B replacement approval reconciliation — 2026-12-28

Status: **REPLACEMENT APPROVAL, BURN, STELLAR FORWARD AND SPP DEPOSIT CONFIRMED — MERCHANT PAYMENT NOT STARTED**.

Read-only checks against both configured Arbitrum Sepolia RPCs found no transaction or receipt for the obsolete MetaMask hash `0x752f93eecae3095cd616bbfb8d59f0dbd65e482ffd0cd9b777b1e203b671af74`. The Speed up replacement `0xd250bc1f98dd0b89d93e5b72cb7bb38fbdb470364364ae9d540c0f14f092dc42` is canonical and successful: payer `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`, Arbitrum Sepolia `421614`, USDC `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d`, TokenMessenger spender `0x8FE6B999DC680CcFDD5Bf7EB0974218be2542DAA`, nonce `6`, block `341952751`, and Approval amount `300039` raw units. Latest and pending payer nonce are both `7`; current allowance is exactly `300039` raw units. A post-approval TokenMessenger `DepositForBurn` log scan returned no Client B burn.

Read-only verification now confirms the downstream leg. Circle Iris reports the same burn complete with net `300000` six-decimal units after the executed `39`-unit fee and destination mint transaction `d41f566885616efb107747ded43d04e300e47fc2133c58a264b98e2f2e445b99`. Soroban status is `SUCCESS` at ledger `6493807`; its decoded events include `mint_and_forward` of `3000000` seven-decimal SAC units to R2 `GD2XLL2YIEJSX4A3VHA7W7YRIYWENIK7FNISQK7DX4U3E6CVE2KU74EB`.

The existing SPP deposit transaction `b348656361008721c36b4a08edf36687913820d7216d6ce5468bfcf3274d7239` is `SUCCESS` at ledger `6493810`. Its decoded events show a `3000000`-unit SAC transfer from R2 into pool `CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX`, two `new_nullifier_event` records and two `new_commitment_event` records. The pool SAC balance is `5007040` units. The earlier “R2 has no USDC” result was a Horizon classic-asset query and did not inspect the Soroban SAC used by this route. No duplicate forwarding or deposit was submitted by this investigation.

The shared EVM observer now captures sender, contract, calldata, pending nonce and a public-RPC block anchor before submission. If the original hash is absent—or remains visible as an obsolete pending transaction—it can adopt only a public transaction with the same sender, destination, nonce and calldata, then continue receipt tracking under the replacement hash. It never resubmits or calls an obsolete hash indefinitely. The exact replacement regression is covered by the receiving harness test.

The harness now carries the confirmed Client B burn as a resume-only checkpoint. It reads `eth_accounts` before requesting wallet access, so a resume does not reopen a wallet prompt, and it does not submit another approval or burn for this hash. Settlement recovery persists the confirmed source/mint/deposit relationship and refuses a mismatched duplicate checkpoint.

Targeted verification passed: receiving regression `14/14` (including public-RPC-pending replacement recovery), SPP separation `5/5`, CCTP regression `8/8`, receiving boundary `4/4`, receive-request `1/1`, TypeScript compilation, `git diff --check`, and the production build. The single development server was restored on port 3001. The actual browser's SPP abort entries were not independently reproduced here because no MetaMask/OPFS browser session is attached; the non-suppressing lifecycle diagnostics remain in place for the next existing-browser run.

Safe next action: do not rerun Client B. Reload the existing `/receive-test` only to verify the two existing private notes through the browser's primary note-owner session. The merchant payment remains a separate, not-yet-authorized action.

## Receive Privately reliability corrections — 2026-12-28

Status: **TARGETED CORRECTIONS IMPLEMENTED AND LOCALLY VERIFIED — NO CLIENT B TRANSACTION SUBMITTED**.

The shared EVM submission path now preserves the reviewed MetaMask provider and exact payer/chain/balance/debit guards, emits the transaction hash immediately, observes receipts through the configured chain RPC, and falls back to the bound provider only when the public RPC cannot locate the hash. Approval and burn progress/failures distinguish submitted, observed, pending, confirmed, reverted and unobserved states; an unobserved hash is never reported as definitively pending and no automatic resubmission exists.

The SPP adapter now serializes regular and receiving openers through one coordinator and reuses one long-lived SDK `Client` plus one OPFS-backed `Storage` session. Runtime stop frees only route-owned account/pool handles; it no longer requests non-awaitable background-sync cancellation followed by immediate client disposal and OPFS close. EVM payer/network changes therefore do not restart Stellar synchronization, and the existing primary note-owner and independent receiving signer boundaries remain unchanged.

Targeted checks passed: receive regression `13/13`, SPP separation `5/5`, CCTP regression `8/8`, TypeScript compilation and `git diff --check`. A read-only headless Chrome smoke loaded `/receive-test` and rendered the expected harness, but it used an isolated profile without MetaMask or the existing OPFS state; the real browser lifecycle/provider validation remains a manual step. No new approval, burn, identity, note, OPFS, recovery or Pay Privately state was changed by these corrections.

Safe next action: in the existing browser, reload `/receive-test`, prepare the existing R1/R2 identities if not already shown, select wallet 1 (`0x532647…ff98`) on Arbitrum Sepolia, run review and read-only validation, confirm the diagnostic, then click Run Client B once. Authorize only the exact USDC approval if the live allowance is still below `300039`; wait for the harness to show the approval hash as observed/confirmed before any burn prompt. Stop and report the hash if it is unobserved, pending, reverted or otherwise fails.

## Receive Privately Client B approval recovery and SPP abort investigation — 2026-12-28

Status: **APPROVAL HASH NOT CANONICAL — NO BURN — SPP LIFECYCLE RACE IDENTIFIED, BROWSER REPRODUCTION PENDING**.

Read-only checks against the configured Arbitrum Sepolia RPC and Arbitrum Sepolia PublicNode for approval hash `0x48a06756a66f69ed994f33e9544048d01e34630ee1a857ed80429f96b6abe394` both returned no transaction and no receipt. Both endpoints reported payer `0x532647B5E7a59F53f531e0e2ae793db96C2aff98` latest/pending nonce `6`; USDC balance was `19679191` units, TokenMessenger allowance was `69625` units, and ETH balance was `9990988249184850` wei. No new Approval or CCTP burn state exists. The hash is therefore not mined, not currently visible in either RPC mempool, and the approval cannot be resumed from chain state. The source burn was never submitted.

The current receipt waiter uses only the bound injected provider, polls `eth_getTransactionReceipt` every two seconds for 180 seconds, and treats repeated `null` responses as timeout. The current source and compiled bundle retain the hash in the timeout error; the user-reported message without a hash came from the pre-retention browser bundle. No additional approval or burn was initiated during this investigation.

SPP source tracing found a lifecycle race, not an EVM dependency: each receiving validation creates a fresh SDK `Client`, starts `backgroundSync`, and `disposeSppClient` immediately requests `stopBackgroundSync`, frees the client and closes OPFS. The upstream SDK documents stop as a request for the background loop to exit after its current round and exposes no awaitable stop; its browser wrapper spawns the loop independently. Repeated validation, route/session changes or overlapping opens can therefore cancel an in-flight RPC/storage fetch through the generated `AbortController` glue while the client/storage handles are being torn down. The receiving opener is not serialized against the regular SPP opener. This explains the recurring abort stack and is independent of the EVM approval waiter. A browser console/telemetry capture is still required to attribute each of the 41 entries to a specific session; no global suppression or storage reset was applied.

Targeted local checks remain green: `npm run test:spp` `4/4`, receive-balance regression `10/10`, `npm run test:cctp` `8/8`, and TypeScript compilation. Client A, R1/R2, the primary SPP identity, notes, OPFS, encrypted keys, recovery records and prior checkpoints remain untouched. Safe next action: re-run Client B read-only validation, then authorize one new approval only if the allowance is still below `300039`; do not submit a burn until that approval is read back as confirmed.

## Receive Privately Client B authorization failure and error retention — 2026-12-28

Status: **NO NEW ARBITRUM APPROVAL OR BURN — TARGETED REPORTING FIX IMPLEMENTED AND LOCALLY VERIFIED**.

Client A's completion is preserved as user-reported: Base burn `0xbdf133c75c5fa2caf25e2ae445b65a336e5c28d08942d91ef6740c270493d602`; Stellar receipt `61a04f0b56a338eecf10ceacadfcef2f675d576f0fc8e50326f21b21e4466f8a`. Client B used wallet `0x532647B5E7a59F53f531e0e2ae793db96C2aff98` on Arbitrum Sepolia (`421614`) with reviewed/live `19679191` units and exact planned debit `300039` units.

Read-only Arbitrum RPC state for the correct native USDC `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d` and CCTP TokenMessenger `0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA` is:

- ETH: `9990988249184850` wei (`0.00999098824918485` ETH); USDC: `19679191` units (`19.679191` USDC).
- TokenMessenger allowance: `69625` units (`0.069625` USDC), below `300039`.
- Latest and pending wallet nonce are both `6`. The latest confirmed payer transaction is nonce `5`, the successful historical burn `0x7a28c8c7690aa64137f71174085775bb3d67a3c5c04407d548a8449b3a6d70e8` for `60375` units. A filtered post-block scan found no later wallet-owner Approval event and no later wallet-owner CCTP burn.
- Read-only approval simulation estimates `38704` gas. At the sampled gas price `20056000` wei, that is `776247424000` wei (`0.000000776247424` ETH), far below the available gas balance.

Therefore Client B's new approval was not successful, reverted, or pending: no new approval transaction was broadcast and there is no new approval hash or receipt to resume. No Client B burn was submitted. The original harness displayed only `arbitrum receiving leg failed` because its catch block retained messages only for `instanceof Error`; a plain EIP-1193 provider/RPC error object was discarded. The historical error code/message cannot be recovered from chain state after that run; the chain evidence identifies the failure boundary as pre-broadcast approval submission, not receipt polling, post-approval validation or burn execution.

Targeted correction: inbound EVM submission now preserves provider name/message/code/data, labels the failure as approval submission, receipt polling or post-approval validation, emits the approval or burn hash immediately after `eth_sendTransaction` returns, and the receive harness retains/displays that structured failure and progress snapshot. Existing payer/provider/network/balance/debit checks and allowance-before-burn behavior are unchanged; no retry or transaction is automatic.

Targeted verification passed: receive-balance regression `10/10`, `npm run test:cctp` `8/8`, TypeScript compilation and `git diff --check`. No Client A path, Pay Privately state, R1/R2, Vault, OPFS, encrypted identities or recovery records were changed. The safe next action is to repeat Client B read-only validation, then run Client B once; if MetaMask rejects or RPC fails, the harness will now show the exact stage, provider error and hash (if one was returned). If an approval is mined before retry, the runtime re-reads and reuses the allowance instead of repeating it.

## Receive Privately payer-binding correction — 2026-12-28

Status: **IMPLEMENTED AND LOCALLY VERIFIED — browser read-only revalidation pending; no approval or burn submitted**.

The confirmed failure was an EVM identity-binding defect: Client A was reviewed against wallet 2 (`0xbAf228755E5D97112F6EfBf79E03d179eE534fdA`) at `260000` raw units, but unbound execution resolved wallet 1 (`0x532647B5E7a59F53f531e0e2ae793db96C2aff98`) and read `8359794` units. The receiving harness now retains the exact provider object, selected payer, chain, USDC contract, reviewed balance and gross debit, and passes that binding through `executeEvmToSppReceiving` and `executeEvmToConfidentialVault`.

Bound execution rejects a selected-account mismatch, injected-provider replacement, network change or reviewed-balance/debit mismatch before allowance or transaction work. Balance, allowance, approval and burn use the same bound provider and payer. The Stellar SPP note owner remains separate and unchanged.

Targeted verification passed: the actual receiving runtime regression suite is `7/7` (including the exact two-wallet substitution), existing receiving/SPP boundary checks are `4/4`, request checks are `1/1`, `npm run test:cctp` is `8/8`, TypeScript compilation passes and `git diff --check` passes. The active `localhost:3001` dev server hot-reloaded the harness successfully. The next required evidence is the browser read-only Client A validation showing wallet 2, `260000` reviewed/live units, `200026` planned debit and chain `84532`; do not click the financial run until that evidence is confirmed.

## Receive Privately provider-binding correction — 2026-12-28

Status: **IMPLEMENTED AND LOCALLY VERIFIED — browser read-only revalidation pending; no approval or burn submitted**.

The new browser error was a false provider-reference rejection. Review selected MetaMask from `window.ethereum.providers`; execution rediscovered MetaMask and compared the two wrapper objects with `!==`. With MetaMask and OKX both installed, equivalent MetaMask wrappers can have different object references even when they represent the same provider slot. The runtime now records reviewed/runtime provider identities, discovery path, slot, object ID and stable key. It rejects changed provider brand/slot, but permits an equivalent wrapper (`referenceEqual: false`, `stableIdentityEqual: true`) while using the original reviewed provider object for every EVM request.

The harness now selects MetaMask once through the shared provider selector, stores its identity with the payer/chain/balance/debit review and forwards that binding through validation and execution. The page displays the exact provider comparison before any balance/authorization result. Regression coverage includes equivalent-wrapper acceptance, provider-slot replacement rejection and network/account/balance drift rejection.

## Receive Privately independent receiving checkpoint — 2026-12-28

Status: **SOURCE INTEGRATION PASS / LIVE TEST BLOCKED — second independent payer unavailable**.

The independent receiving architecture is supported by the installed `stellar-private-payments@0.5.0` SDK and the existing deployed SPP USDC pool. The new receiving session binds `userAddress` to the existing registered primary note owner and `signerAddress` to a fresh, genuine Stellar `G...` receiving identity. The receiving signer is not asked to derive or register privacy keys. CCTP forwards to the receiving G, then the delegated SPP deposit writes the private note for the primary owner. The application-layer request object carries the validated receiving G and never constructs an `M...` or `W...` value.

Implemented source boundary on this branch:

- `frontend/src/lib/payoutIdentity.ts` adds request-bound receiving identities, encrypted local persistence, and encrypted primary+receiving recovery backups.
- `frontend/src/lib/receivingRequest.ts` creates a non-financial request object from a validated G address.
- `frontend/src/lib/spp.ts` adds `openSppReceivingRuntime`, which uses the existing primary keys and a delegated receiving signer, plus full-arrival deposit and explicit-key transfer wrappers.
- `frontend/src/lib/cctp-runtime.ts` adds `executeEvmToSppReceiving`, forwarding CCTP to the fresh G and passing the full seven-decimal arrival to SPP.

Targeted non-financial verification passed: `npm run test:receive` `4/4`, `npm run test:receive-request` `1/1`, `npm run test:spp` `4/4`, `npm run test:cctp` `8/8`, TypeScript compilation and `git diff --check`.

Read-only Testnet preflight found one known payer only: `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`. Current balances are Base `8.359794 USDC` plus `0.008996494222369313 ETH`, and Arbitrum `19.679191 USDC` plus `0.00999098824918485 ETH`. Circle currently quotes Fast inbound at `1.3` bps for both routes. The exact minimum source funding for the requested test is Base `0.200026 USDC` plus Base gas for Client A and Arbitrum `0.300039 USDC` plus Arbitrum gas for Client B; these must be two distinct payer identities. No second payer was found or reused, and no Phase 4 transaction was submitted.

Fee semantics are verified and correct: the SPP SDK amount is the desired private-note amount, while the deployed pool adds its `1000` seven-decimal-unit fee to public `ext_amount`. Historical envelopes show `ext_amount` exactly equals each CCTP arrival and the private `public_amount` is one fee lower. The receiving executor mirrors the existing path by subtracting exactly one pool fee before `pool.deposit`; there is no confirmed double-fee defect and the Pay path was not changed.

The live receiving test, primary-note ownership, public-graph inspection and SPP-to-SPP amount-confidentiality test remain **NOT VERIFIED**. Do not treat the source pass as live evidence.

## Durable working private-payment checkpoint — 2026-12-27

Status: **ONE GENUINE PAYMENT VERIFIED; CHECKPOINT READY; NO NEW TRANSACTION INITIATED BY THIS CHECKPOINT**.

The Arbitrum Sepolia → Stellar SPP → Base Sepolia route completed once for the exact merchant amount of `0.130000 USDC`. The fresh payout identity, rather than the funding identity, sourced and authorized the SPP withdrawal and outbound Stellar CCTP burn. The public graph therefore meets the tested primary-wallet identity criterion, while amount, timing and the small-pool anonymity set remain correlation risks.

Preserved payment evidence:

- Inbound Arbitrum burn: `0x891acb89a8de77e16fe59f7188dbf832f54da445b8d72e91fe3240044a42bb23`
- Inbound Stellar mint/forward: `6bad974cf5024e4e383e48cb46ccaf5063fd788a25e03c179b1a8a4ec468ce9d`
- SPP deposit: `d5d5cac19a114381acb09201ed033b732e7bbe81e59dbc915fd5901289f4d9f8`
- SPP withdrawal: `b0984a74be0d9cbb3851e91b2368368e7051a35c7ed89a63490f54ffdf9508a4`
- Outbound Stellar burn: `04fea03cd3bb0ca31e46c9a23119416030af6b6ac78220b0b0c53dc7a495adfc`
- Final Base settlement: `0x49f44a507d4195b0a1ea01f945b33adbeb5678a9d0dc9262fbc965da48a95370`

The final Base receipt transferred exactly `130000` USDC base units to the configured merchant, and the CCTP destination nonce was consumed. This is **REAL AND VERIFIED** evidence for one execution, not proof of repeatability or an error-free checkout. The first privacy attempt remains preserved as a failed signer-separation test; it must not be described as private.

Focused checkpoint checks passed: SPP separation `4/4`, CCTP `8/8`, payment guards `5/5`, confidential recovery `10/10`, external-wallet `4/4`, smart-account `3/3`, TypeScript compilation, `git diff --check`, and Soroban contract tests `7/7`. No customer transaction, deployment, push or merge was initiated by the checkpoint work.

The complete handoff is in [`HANDOFF.md`](HANDOFF.md). The historical `0.130000 USDC` route remains preserved below; the final fragmented payment is recorded in the checkpoint that follows.

## Final fragmented payment checkpoint — 2026-12-27

Status: **REAL AND VERIFIED — one genuine two-source payment; no new transaction initiated by this checkpoint**.

The approved smallest-first Base Sepolia + Arbitrum Sepolia payment completed for Base recipient `0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4` from the connected EVM funding wallet `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`. Read-only receipt inspection later confirmed that this recipient was the existing Standard merchant, not a fresh address. The actual on-chain source debits and Circle fees were:

| Source | Gross burn | Circle fee executed | Net Stellar arrival | Source transaction |
| --- | ---: | ---: | ---: | --- |
| Base Sepolia | `0.439991 USDC` | `0.000057 USDC` | `0.439934 USDC` | [`0x92f340…d6b0a`](https://sepolia.basescan.org/tx/0x92f3402f0826d58358febead83f21d7601db317d84832bfd372a34f2facd6b0a) |
| Arbitrum Sepolia | `0.060375 USDC` | `0.000007 USDC` | `0.060368 USDC` | [`0x7a28c8…d70e8`](https://sepolia.arbiscan.io/tx/0x7a28c8c7690aa64137f71174085775bb3d67a3c5c04407d548a8449b3a6d70e8) |
| **Total** | **`0.500366 USDC`** | **`0.000064 USDC`** | **`0.500302 USDC`** | — |

The Base inbound forward was [`4a2f44…d417`](https://stellar.expert/explorer/testnet/tx/4a2f44ae79afb3803345f773a92206c93b3fde9c4c276defa56417854babd417); Arbitrum inbound forward was [`3064bc…c48b`](https://stellar.expert/explorer/testnet/tx/3064bc017fcad4ae81f9881110aa2d174c6a195fc32f67ac090826ddaa3ec48b). SPP deposit transactions were [`ccb3d0…18fc`](https://stellar.expert/explorer/testnet/tx/ccb3d0623ae7964eb9e266bff809b05fd62357209aaa5c003fbc0256c44818fc) and [`fb0048…25e1`](https://stellar.expert/explorer/testnet/tx/fb004811d2ab503c8f439daa1b554fa4964de52205fa62d5fe51f7aac28425e1); each used the deployed `0.000100 USDC` pool fee. The SPP withdrawal was [`b9be32…c380`](https://stellar.expert/explorer/testnet/tx/b9be324054e11da8beddb90e99b4fd5056dbc089dda0daa21a086c570bd2c380), withdrawing exactly `0.5000000 USDC` to the fresh payout identity `GDJG6RFOYMTV7FNVSS4P66WLUFS4HPDNO67WDAQ4DT5AJKSV7E525N6V` and leaving private dust in the pool.

The payout allowance was [`c59019…419c`](https://stellar.expert/explorer/testnet/tx/c59019f52e71254537475755841134c8052c68278ae162416d32c74c63a4419c); the outbound Stellar CCTP burn was [`6087d4…9f15`](https://stellar.expert/explorer/testnet/tx/6087d46ea8fd00ab2e921227df43c77b5d3f0f9c16924eda4385c99c51945f15). Circle Iris reports the outbound message complete with `sourceDomain=27`, `destinationDomain=6`, `amount=500000`, `feeExecuted=0`, and destination mint [`0x84a4c2…ba25`](https://sepolia.basescan.org/tx/0x84a4c219236ea27f9ae83753f2d87f8ab4ed9373d03ed9d46b153e5a7b19ba25). The Base receipt succeeded and transferred exactly `0.500000 USDC` to `0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4`, the same merchant used by the Standard payment; it was not a fresh recipient.

This proves one genuine fragmented execution and the narrow signer-separation property. It does not establish three-run repeatability, an anonymity guarantee or error-free checkout. No Arbitrum destination relayer funding was required or performed.

Strict-utilization verdict for this historical execution: **FAIL**. The live Base balance was `8.799785 USDC`, so the exact five-percent ceiling was `439989` base units (`0.439989 USDC`), but the browser-reviewed debit was `439990` and the confirmed burn was `439991`. Settlement and signer separation remain verified, but this payment is not evidence of strict-cap compliance. The correction below is fail-closed for future payments and does not rewrite the historical receipt.

## Fragmented funding Phase A feasibility — 2026-12-27

Status: **GO FOR PREPARATION; NO-GO FOR LIVE FUNDING UNTIL BROWSER GATES AND EXPLICIT APPROVAL — no transaction was initiated by this phase**.

The existing allocator and sequential payment runner can already execute two genuine source contributions through the approved path. A refreshed read-only RPC and Circle Iris query at `2026-12-27 14:13 CST` used the connected funding wallet `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`:

| Source | Current USDC | Current native gas | TokenMessenger allowance | Read-only head |
| --- | ---: | ---: | ---: | --- |
| Base Sepolia | `8.799785` | `0.008997538234 ETH` | `0` | `0x49d11f1` |
| Arbitrum Sepolia | `19.739566` | `0.009993585005 ETH` | `0.130000` | `0x145cf261` |

Circle currently quotes Fast inbound at `1.3` bps for both Base/Arbitrum → Stellar and Standard outbound at `0` bps for Stellar → Base/Arbitrum. The configured destination relayer is funded on Base with `0.000998042605 ETH` and has zero Arbitrum ETH, so the proposed destination is Base Sepolia. Its preserved Base settlement receipt used `0x25bc0` gas units. No Arbitrum destination relayer funding is needed or authorized for this Base test.

Proposed smallest practical two-source scenario:

- destination: Base Sepolia;
- merchant: a fresh, unused Base Sepolia EVM address, not the completed `0.13 USDC` merchant and not the funding wallet;
- merchant amount: `0.500000 USDC`;
- funding priority: smallest balances first;
- Dust-Sweep ceiling: `5%` per source;
- adaptive increase: off.

The browser Dust-Sweep selector now exposes the `5%` setting. The strict-allocation correction below preserves this route and adds exact raw-unit enforcement at the planning and CCTP execution boundaries.

At the observed balances and quotes, the exact planned accounting is:

| Source | Gross source debit | Planned Fast fee ceiling | Stellar arrival | SPP private note after deposit fee |
| --- | ---: | ---: | ---: | ---: |
| Base Sepolia | `0.439989 USDC` | `0.000057 USDC` | `0.439932 USDC` | `0.439832 USDC` |
| Arbitrum Sepolia | `0.060375 USDC` | `0.000007 USDC` | `0.060368 USDC` | `0.060268 USDC` |
| **Total** | **`0.500364 USDC`** | **`0.000064 USDC`** | **`0.500300 USDC`** | **`0.500100 USDC`** |

The private note reserves one `0.000100 USDC` SPP withdrawal fee after the two `0.000100 USDC` deposit fees. The fresh payout identity withdraws `0.500000 USDC`, burns it through Stellar CCTP, and the Base relayer mints exactly `0.500000 USDC` to the merchant if the confirmed receipts match the plan. The outbound Base quote is zero. The source fee values are conservative quote ceilings; actual Circle `feeExecuted` values must be recorded from each attestation.

The code-level preflight is sufficient to support this sequence: the current Base allowance requires an exact approval of `0.439989 USDC`; the current Arbitrum allowance of `0.130000 USDC` already covers the planned `0.060375 USDC`, so no Arbitrum approval is expected unless the allowance changes before execution. The runner re-reads each allowance, receipt-waits any required approval, and refuses a burn if allowance remains short. It serializes the sources, persists every confirmed burn/mint/deposit, skips completed source IDs on resume, synchronizes SPP before withdrawal, and keeps the funding identity as note owner while the fresh payout identity signs withdrawal and outbound CCTP.

Both source debits are non-zero and within their 5% available-balance ceilings: the Base cap is `0.439989 USDC` and the Arbitrum cap is `0.986978 USDC`. Both gross debits exceed the six-decimal source minimum, both post-fee SPP deposits exceed the `0.0001000 USDC` pool-fee minimum, and the combined private note covers the exact settlement plus the `0.000100 USDC` withdrawal fee. No Arbitrum destination relayer funding is needed for this Base destination test.

Remaining Phase A gates before any funding authorization: the active browser must create or reopen a new fresh payout candidate (the completed prior payout identity must not be reused), verify the encrypted funding+payout backup and exact address binding, verify SPP runtime/privacy-key readiness, and provide the fresh merchant address. No approval, burn, mint, SPP operation, destination relay or identity setup was submitted by this read-only phase.

## Pay Privately UX correction — 2026-12-27

Status: **IMPLEMENTED; NO FINANCIAL TRANSACTION INITIATED**.

The Pay Privately surface now keeps payment creation compact and task-first: destination is a single-select control; recipient address and amount, selectable live sources, balances and planned contributions remain visible; Dust-Sweep settings are in collapsible funding preferences; and recipient amount, total debit and fee reserve are shown together. `Review payment` is the primary action.

Review opens a compact preparation dialog only when the existing Vault, SPP identities or local encrypted-record integrity check are not ready. It reuses the existing Vault, identity, backup and restore paths; programmatic integrity/address verification gates readiness, while encrypted backup export/restore remains available as an optional disaster-recovery safeguard. Preparation explicitly does not submit customer USDC. A separate review dialog displays the exact plan and expected allowance/burn authorization sequence before the existing funding authorization boundary.

Only an unresolved active payment can occupy the progress panel. Transaction hashes are collapsed under `Transaction details`; completed payments are archived in compact `Payment history`, retain their hashes and explorer links, and show a receipt with `New payment`. Unresolved payments remain recoverable and are never silently discarded. The SPP mechanism, signer separation, identity persistence, backup format and recovery logic were preserved; only the strict source-allocation and CCTP plan-binding boundary was corrected.

Targeted evidence: static UI assertions passed; `npm run test:pay` passed `5/5`; `npm run test:spp` passed `4/4`; `npm exec tsc -- --noEmit --incremental false --pretty false` passed; `npm run build` passed with only the existing `@stellar/freighter-api` deprecation warning; `git diff --check` passed; and the restarted `localhost:3001` served six CSS/JavaScript assets with HTTP `200` and correct content types. Rendered browser inspection at 100%/75% zoom remains outstanding because no browser inspection session was available. No new transaction was initiated by this checkpoint.

## Strict allocation correction — 2026-12-27

Status: **IMPLEMENTED; NO LIVE TRANSACTION INITIATED**.

Root cause: the live portfolio scanner rounded ERC-20 balances to four decimals before the allocator saw them, and the CCTP runner received a reviewed net target rather than the reviewed gross debit. For the historical Base balance, `8.799785` became `8.7998`, producing a cap one unit too high; fee gross-up then allowed the submitted debit to differ from the reviewed debit.

The scanner now carries raw token units. The allocator and fee gross-up use integer base units, floor the per-source cap, redistribute only the exact remainder when another eligible source can cover it, and fail closed when it cannot. The review snapshot now binds gross debit, net contribution, cap, raw balance and fee quote. Before a new EVM burn, the runner rechecks the live balance, quote, cap, exact approved gross amount and resulting net; a change requires a revised review. Adaptive increase remains disabled unless explicitly selected.

For the preserved read-only balances and quotes, the corrected plan remains Base `0.439989 USDC` gross / `0.000057` fee / `0.439932` net and Arbitrum `0.060375 USDC` gross / `0.000007` fee / `0.060368` net. The resulting `0.500300 USDC` arrival covers two `0.000100 USDC` SPP deposit fees, the exact `0.500000 USDC` destination settlement and the `0.000100 USDC` withdrawal fee. Targeted allocation/CCTP checks pass: `npm run test:dust` `7/7`, `npm run test:cctp` `8/8`, and TypeScript compilation passes. The historical payment remains a strict-cap FAIL; the corrected implementation is the current PASS.

## Development asset recovery — 2026-12-27

Status: **READY FOR BROWSER INSPECTION — localhost:3001 preserved; no application data changed**.

The unstyled page was caused by running `next build` while the existing `next dev` process was active. The shared `frontend/.next` directory contained a mixed production/development asset layout: the dev manifest requested generic CSS and page chunk paths that returned HTTP `500` HTML error documents instead of `text/css` or JavaScript. This was a generated-artifact collision, not a Pay Privately source error.

The listener was gracefully stopped, only `frontend/.next` was removed, and `npm run dev` was restarted from `frontend/` through `scripts/dev-single.sh` on the unchanged `127.0.0.1:3001` origin. Browser storage, cookies, OPFS, encrypted identities, payment records and wallet credentials were not touched. The regenerated development tree contains the expected generic `static/css/app/layout.css` and `static/chunks/app/page.js` paths.

Read-only asset verification passed after the initial compile: the root returned HTTP `200`; all six referenced CSS/JavaScript assets returned HTTP `200` with correct content types; the served page chunk contains `Review payment`, `Prepare private payment`, `Funding preferences`, `Payment history` and `Authorize customer funding`; and the dev log reports `GET / 200`. No financial transaction was initiated.

## Fresh Arbitrum authorization failure — 2026-12-27

Status: **EXISTING BURN CONFIRMED — preserve and resume; no new transaction submitted by this investigation**.

Read-only Arbitrum Sepolia evidence for funding wallet `0x532647B5E7a59F53f531e0e2ae793db96C2aff98` and native USDC `0x75faf114eafb1bdbe2f0316df893fd58ce46aa4d`:

- Approval tx `0xadda9248249729ef92b4700735287ea11daa4f2bef4e448aa5375e81c17b20b6` succeeded first, approving CCTP TokenMessenger `0x8fe6b999dc680ccfdd5bf7eb0974218be2542daa` for `150000` units (`0.150000` USDC).
- CCTP `depositForBurnWithHook` tx `0x891acb89a8de77e16fe59f7188dbf832f54da445b8d72e91fe3240044a42bb23` succeeded next. It burned `130217` units (`0.130217` USDC), with Circle `feeExecuted=16` units (`0.000016` USDC), yielding `130201` units (`0.130201` USDC) to Stellar domain 27. Circle attestation is complete, Fast finality was executed, and nonce `0x988779abaf0600bb7dee0c8e7b951e4fad58a222224ba118bb6104dbb26b7300` is recorded by Circle.
- Approval tx `0x4d8adf313398c14cb4c71d202918bda9417fe243e124d347931428ac61b3c9e4` succeeded afterward and set the same allowance to only `130000` units (`0.130000` USDC). No later burn exists in the wallet’s confirmed nonce sequence; the current wallet nonce is `5`.
- Current read-only allowance for the correct spender is therefore `130000`, below the already-used burn amount `130217`. Current USDC balance reads `19739566` units (`19.739566` USDC); this is informational only.

Root cause: a repeated/concurrent execution authorized a second, lower approval after the successful burn. A subsequent burn simulation would correctly fail with `transfer amount exceeds allowance`; the original burn must not be repeated. The inbound arrival reconciles as `0.130201` USDC on Stellar, less the `0.0001000` SPP deposit fee, leaving the expected `0.1301010` private-note amount.

Targeted correction: the EVM inbound path now reads the live allowance against the configured TokenMessenger, sends only the exact required approval when insufficient, waits for its receipt, re-reads allowance and refuses to submit the burn if it is still short. The payment runner also has an in-memory execution lock so duplicate clicks/runs cannot request overlapping approvals or burns. Existing source hashes and payment records are not rewritten; resuming a persisted source hash bypasses the authorization path.

Targeted verification: Arbitrum RPC receipts/logs, current allowance/balance, Circle Iris, `git diff --check`, `npx tsc --noEmit`, `node --test scripts/cctp-regression.test.mjs` (8/8), and `node --test scripts/external-wallet-regression.test.mjs` (4/4) passed. No customer transaction was submitted by this checkpoint.

## Completed 0.13 payment reconciliation — 2026-12-27

Status: **IMPLEMENTED BUT UNVERIFIED IN THE ACTIVE BROWSER — no transaction was submitted**.

The supplied Base Sepolia destination transaction was verified read-only: successful receipt, exact `0.130000` USDC Transfer to the original merchant, Circle `feeExecuted=0`, and consumed CCTP `usedNonces` state. The matching persisted SPP payment tuple now has a one-time read-only reconciliation path that records the verified destination receipt, marks the payment completed, stops its elapsed timer, preserves its stored history in a separate completed-payment archive, removes the Resume block and enables the SPP setup/backup controls. Setup is checked before executable payment-plan validation, so it can run without customer funding. TypeScript compilation and served-bundle checks pass; active-browser reconciliation and backup interaction remain to be manually observed.

## Single Tacenda development listener — 2026-12-27

Status: **READY FOR SETUP-ONLY BROWSER VALIDATION — no payment was initiated**.

The two previously conflicting Tacenda Next.js process trees were gracefully stopped. `frontend/scripts/dev-single.sh` now refuses to start when any TCP listener already occupies port 3001 and starts Next.js on IPv4 loopback only. Exactly one server is running at `http://localhost:3001` (PID 98131; `127.0.0.1:3001`). The corrected SPP bundle, Testnet USDC pool configuration, deployment manifest, circuits and worker resources return successfully. Active-browser SDK initialization and AbortError status remain runtime checks, not established by HTTP probes.

## SPP signer-separation correction — 2026-12-27

Status: **IMPLEMENTED BUT UNVERIFIED — no new customer funding or payment transaction was initiated**.

The SPP browser adapter now binds the existing funding identity as `userAddress` and owner-authorized signer for privacy-key derivation, registration and inbound pool deposits. A fresh encrypted payout identity is bound as `signerAddress` on a second account object with the same funding `userAddress`; its pool instance signs and sources withdrawals, and the same payout identity receives the withdrawal and signs the outbound Stellar CCTP allowance/burn. The previously exposed payout identity remains available only for legacy payment recovery and is not selected for new payments.

Fresh payout records use a separate encrypted storage locator, are bound to the pending payment by address and storage key, and are marked completed rather than overwritten after settlement. The Pay UI now provides an opaque passphrase-encrypted SPP identity backup download and restore path; verification checks that both derived public addresses match before setup can proceed. The funding identity, notes and SPP storage are preserved.

Destination settlement now checks the selected EVM MessageTransmitter `usedNonces(bytes32)` state before calling the relayer. An already-consumed nonce is treated as an idempotent settled result, and the server relayer performs the same check before simulation/submission. This preserves the completed 0.13 USDC evidence and prevents indefinite retries of its already-consumed destination mint.

Targeted checks: `npm run test:spp` 4/4, `npm run test:cctp` 8/8, `npx tsc --noEmit` and `git diff --check` pass. A live browser setup, backup download/restore, SPP transaction construction through the installed web facade, and fresh end-to-end payment remain unverified; no transaction was submitted by this implementation pass.

## Controlled 0.13 USDC SPP pre-funding gate

Status: **BLOCKED BEFORE CUSTOMER FUNDING — no customer transaction was started**.

The pinned application server is configured for `http://localhost:3001`. A previous raw `strings` scan was not authoritative for Chromium LevelDB because SSTable prefix compression split some key material. A targeted LevelDB table decode of the active Chrome Default profile now finds both encrypted identity records under the `localhost:3001` origin, plus the SPP setup marker; identity reload, privacy-key derivation, live-runtime access and encrypted backup restoration remain unverified. Existing payment markers were not cleared or changed.

The configured SPP pool matches the Testnet USDC SAC deployment. Current Circle quotes are Arbitrum Sepolia → Stellar Fast `1.3` bps and Stellar → Base Sepolia Standard `0` bps. The Base destination relayer address has `0.001` Testnet ETH and passes the relayer’s explicit current-gas check. This is not a route-wide customer native-gas preflight: source approval/burn and Standard merchant-transfer sufficiency are still disclosed as partial in `docs/SUBMISSION_GAS_AUDIT.md`. The SPP planner now reserves the withdrawal fee from private notes in addition to the deposit fee charged on top, and the full-source plan preserves the exact CCTP gross-up target; `npm run test:cctp` passes (8/8).

## Working tree

The working tree contains the Milestone 1B frontend integration, the cross-chain route foundation, its browser proving assets, the deployed upstream SPP Testnet artifacts, `TESTING.md`, and these status updates. Existing changes in `AGENTS.md` and `rules.md`, plus the pre-existing deletion of `frontend/README.md`, are preserved. The SPP contracts were deployed once with the authorized Testnet deployer; the browser evidence below is independently checked with read-only Testnet queries.

## Current authorized task

The user authorized an implementation-first completion pass aligned with the three pillars and hackathon rubric. Tacenda must deliver the shortest genuine Pay Privately workflow using the existing one-wallet balance discovery, Dust-Sweep planner, CCTP, SPP and existing Stellar infrastructure. Do not add a custom payment-intent controller, persistent application spending policy or unrelated wallet infrastructure. Base Sepolia and Arbitrum Sepolia remain the executable Testnet routes; unsupported chains stay unsupported until their exact protocol path is verified. Deployment and financial transactions still require explicit approval.

## Product-first Pay checkpoint

Status: **IMPLEMENTED BUT UNVERIFIED — SPP is deployed on Testnet; internal identity setup and customer funding remain pending**.

The controller investigation is superseded by the user's product-first direction. The legacy route remains available: one connected EVM wallet funds Base/Arbitrum sources, CCTP delivers to the connected Stellar confidential account, the official token performs deposit/merge and withdrawal, and Stellar CCTP delivers native USDC to the specified merchant address. No merchant-owned Stellar identity is required. New SPP payments use the app-managed payout identity path when `NEXT_PUBLIC_SPP_USDC_POOL_CONTRACT_ID` is configured; it remains Testnet-unverified and stops before CCTP if setup is incomplete.

Circle's publicly callable Stellar `mint_and_forward` step now uses the existing fee-only Soroban relayer with no customer authorization entry. Confidential proof operations and the Stellar outbound burn remain wallet-authorized where the underlying protocol requires them. Open destination `receiveMessage` calls now use a separate narrow EVM gas relayer that validates the attested message and merchant recipient, simulates the call, checks native gas, and submits only the configured MessageTransmitter call. This is source-verified and TypeScript-verified; one live integrated payment remains pending explicit transaction authorization and manual reconciliation.

New Base/Arbitrum inbound burns now prefer Circle Fast Transfer (`finalityThreshold = 1000`) when the live Iris fee response contains a valid Fast quote; Standard (`2000`) is selected when Fast is unavailable. Stellar-to-EVM remains Standard. The selected inbound rail and quote are shown beside each source in Pay Privately, and the attestation validator accepts only the selected Fast/Standard thresholds. No customer USDC approval or burn was initiated in this checkpoint.

The current read-only Circle Testnet quote returned Fast inbound pricing of `1.3` bps for both Base Sepolia → Stellar and Arbitrum Sepolia → Stellar, and Standard outbound pricing of `0` bps for Stellar → either destination. The CCTP helper and Dust-Sweep allocator now preserve decimal bps with exact integer arithmetic, so the eligible Fast quote is no longer rejected as non-integer. `npm run test:cctp` (8/8) and the production build pass after this correction.

## Permissionless Confidential USDC correction

Status: **REAL AND VERIFIED ON STELLAR TESTNET — IMPLEMENTED IN FRONTEND**.

The deployed Confidential USDC token's active compliance configuration was read as `policy = CAYQKHJ2PP37Z6ADSD27I7O2Q2GACC2SCU6BPVFHVF76VIJTZLPCDACS` and `sac_passthrough = true`. The existing local `admin` identity was verified as the sole `config_manager`, and the supported `set_compliance_config` rotation was simulated, then submitted with `policy: null` while preserving `sac_passthrough: true`.

Confirmed Testnet transaction: `502308237385e8a7f8ff8d7ca43b85d974a3d2510a548f9c7b24dfa05d2e1589`, ledger `6459059`, status `SUCCESS`. A subsequent read returned `{"policy":null,"sac_passthrough":true}`. This changed configuration only; no balances, confidential identities, proofs or deployed contracts were replaced.

The mandatory frontend allowlist/admission path is removed. `prepareConfidentialRuntime` no longer calls or reads the retired allowlist, recipient transfers require registration but not allowlist admission, and the server-side confidential-admission endpoint plus administrator-secret example are disabled. Passkey/WebAuthn authorization, fee-only relaying, registration proofs and existing Freighter flows remain required and unchanged.

## Automatic funding and payout identities

Status: **IMPLEMENTED BUT UNVERIFIED — encrypted app-managed signers are wired; no identity setup transaction has run**.

`frontend/src/lib/payoutIdentity.ts` provides one generic implementation for independent browser-managed Stellar G identities: the SPP funding identity plus versioned fresh payout identities. Each secret is persisted only through the existing AES-GCM/PBKDF2 encrypted Vault storage, recovered by the existing Vault passphrase, validated as a Stellar G address, and never sent to the server. The funding signer handles owner-only SPP setup and inbound deposits; the fresh payout signer handles SPP withdrawals, SAC allowance and outbound CCTP calls.

`SpendPrivatelyTab` creates/reuses the funding identity and creates/reuses only the current fresh payout candidate for a new payment, asserts they differ, uses Friendbot only for Testnet XLM reserve funding, creates each USDC trustline with its own signer, registers the funding identity with SPP, and stores a pool/address setup marker before permitting customer funding. It does not transfer XLM or USDC between the two identities, so setup itself creates no direct funding link between them. This is an operational separation, not an unlinkability guarantee.

The browser setup has not yet run because the required Vault recovery passphrase and local encrypted storage are available only in the user’s browser session; no passphrase was requested or exposed through the agent. Consequently, there are currently no identity funding, trustline or SPP registration transaction hashes to report. The next safe action is to unlock the existing Vault in the UI and click the SPP Pay action once; that first click performs setup only and explicitly stops before customer USDC funding.

## SPP Testnet deployment and minimal integration

Status: **DEPLOYED AND VERIFIED ON STELLAR TESTNET — browser identity setup remains pending**.

The upstream `stellar-private-payments` deployment tooling was used with the existing Circle USDC SAC and committed Testnet circuits/verifiers. Configuration: `classic:USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5:CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`, policy `none`, ASP level `10`, pool level `20`, KDF domain `Tacenda-SPP-USDC-v1`, fee `1000` base units (`0.0001 USDC`), minimum deposit `100000` (`0.01 USDC`) and maximum deposit `1000000000` (`100 USDC`). The manifest is served at `frontend/public/spp-v5/deployments.json`; the application is configured with pool `CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX`.

All six contract creations were successful, read-only verified through Horizon, and sourced by deployer `GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5`:

- ASP membership `CBEQYQFSZVPEWZV6HJCH4YOVHQM66GCVQJR3KCQVMVWK5CDRG5OEJUB7` — tx `c37681056ae56e375f4d98deb34fcd22b9076a71f8e0bc77d5dd669b60db4ca8`, ledger `6463143`.
- ASP non-membership `CBUUUHY5FTN2TQ2ZXYLU63BL3NOZDPSWYFD53GWRTLYVSDWTCJNV47VC` — tx `7ab978ce1a708d470d965546a15552313f5949ec9bd37864a8b6b34892402634`, ledger `6463145`.
- No-policy verifier `CCYB5ZFMVRA26QS2SFSCDJETHIPXTO4A5B5ROOZX3SETURANVXKJXZVK` — tx `2dd92bb368a1a0b618f7db416b2113a33911d8704bd1c55a2752c1acc5199d2a`, ledger `6463147`.
- Registry verifier `CBG72AHXWQ6JHO6SCECHMWRMCQG64RMYRSHFVFYWO2DJ7JB3HQWTDFPX` — tx `5e828190d4a95586cbb755f9c7c6a5c97561821f011ca39625ad4af137a63eb0`, ledger `6463149`.
- Public-key registry `CCYHARC5LHTXLYC543ZWE5JTE6YGKCCTS7RALWZJADAUV4FSEVIQJE2Y` — tx `a44c04fbf81aded427bde5eb7b2b03686de910f59006d04eb387ef255e2f46ba`, ledger `6463151`.
- USDC SPP pool `CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX` — tx `2db43c88fc3ff8720c6b3940cf5283aba074d069a6ad316eb92c295e17919735`, ledger `6463153`.

The upstream post-deployment verifier passed admin, registry, verifier, token, tree-level and policy checks. It reported only expected Testnet warnings: Circle’s issuer is revocable and the deployment admin is single-key/unattested. `frontend/src/lib/spp.ts` now consumes the official `stellar-private-payments@0.5.0` browser facade with custom deployment configuration, encrypted storage, upstream workers/circuits, `Client.account`, public-key registration, pool deposit/private transfer/withdrawal and explicit selective-disclosure context. The Pay planner accounts for the immutable `1000`-unit SPP fee on every deposit and withdrawal, passes the net arrival minus the deposit fee as the SDK deposit amount, and the runtime verifies the deployed pool reports that fee before settlement. `npm run test:cctp` (8/8), `npm run build` and `npx tsc --noEmit --incremental false` pass.

No SPP registration, identity funding, trustline, customer CCTP burn, private deposit or withdrawal has been submitted by this checkpoint. The existing incomplete `0.10 USDC` payment and all legacy recovery state remain untouched.

### SPP browser privacy-key/lifecycle correction — 2026-12-27

Status: **TARGETED CORRECTION IMPLEMENTED — isolated browser acceptance passed; Tacenda live-wallet acceptance remains pending**.

The previous lifecycle-only diagnosis was disproved by the user's live retry. The installed `stellar-private-payments@0.5.0` README and generated API require `Client.account(...)` to be followed explicitly by `Account.derivePrivacyKeys()`; account binding does not derive or restore note/encryption keys. Tacenda was opening the funding account and proceeding to `account.pool()`/`account.isRegistered()` without that call, which directly explains `no privacy keys found in local storage for <funding G-address>; derive privacy keys first`. The requesting account is the app-managed SPP funding identity passed as `userAddress`, not the Vault account and not the payout identity.

The observed abort stack is therefore not treated as the primary root. When setup fails during account initialization, the existing failure cleanup stops the SDK background indexer and closes its worker-backed OPFS storage; that is the code path capable of producing cancellation aborts. The source inspection does not justify suppressing those errors or claiming the abort is independently fixed without browser evidence.

The corrected adapter now follows the upstream sequence: open the encrypted SDK OPFS database once, construct `Client`, await `backgroundSync()`, bind the funding G-address, call and verify `derivePrivacyKeys()`/`privacyKeys()`, bind the independent payout G-address, call and verify the same idempotent pair, then open the funding pool and inspect registration/pool state. The payout account is now initialized locally but is not registered or used as the pool owner. Tacenda's encrypted app identity records remain separate from the SDK's encrypted OPFS database; neither is cleared or replaced. Page-scoped client reuse remains in place, and concurrent opens are now serialized by the full funding/payout/pool identity key so an account switch cannot reuse the wrong session, but lifecycle management is not presented as the primary root cause.

Targeted evidence: the official README/API sequence and local integration source were compared; both identity addresses are explicit in non-secret console diagnostics; `npx tsc --noEmit --pretty false` passes. No customer funding transaction, SPP deposit, withdrawal or new setup transaction was submitted by this correction. A real browser session with the user's existing encrypted identities has not been available to this agent, so the mandatory repeated-preparation/page-reload acceptance remains unverified and the fix is not claimed as live-verified.

### Isolated SPP browser investigation — 2026-12-27

Status: **UPSTREAM SDK PATH VERIFIED; Tacenda cleanup correction implemented**.

A disposable headless Chrome profile and temporary same-origin harness used the installed `stellar-private-payments@0.5.0`, the configured USDC pool `CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX`, fresh encrypted OPFS storage and two deterministic disposable G-addresses. The harness completed `Storage.open`, `Client.new`, `backgroundSync`, funding and payout `Client.account` binding, `derivePrivacyKeys` plus `privacyKeys` verification for both identities, pool binding, pool-info/registration reads, repeated preparation, and a same-profile reload with `createNew: false`. No customer funding, registration, deposit, withdrawal or other financial transaction occurred.

The SDK did not reproduce an unhandled `AbortError` during initialization or preparation, with either default threaded-prover selection or the serial worker. AbortController calls observed in the browser were normal internal RPC cancellation cleanup and did not reject the flow. The only isolated error appeared after the harness deliberately called `stopBackgroundSync`, disposed the client and closed OPFS: the SDK logged `background sync failed, retrying: storage is not initialized` before reporting `background sync stopped`. This identifies teardown/indexer shutdown as the cancellation boundary, not privacy-key derivation, worker loading, pool configuration, account switching or OPFS restoration.

The SDK types explicitly require account handles to be freed when finished. Tacenda's cleanup previously disposed the client/storage without freeing the pool and two account handles and closed OPFS before client disposal. `frontend/src/lib/spp.ts` now frees pool/account handles, disposes the client, then closes storage, while the successful setup path continues to keep the one-per-page client session alive. Targeted TypeScript compilation passed. The user's existing browser session still requires one manual live retry to verify that this cleanup correction removes the reported runtime overlay; this checkpoint does not claim that live-wallet acceptance.

### SPP inbound mint/deposit recovery — 2026-12-27

Status: **EXISTING PAYMENT PRESERVED — READ-ONLY CHAIN VERIFICATION COMPLETE; RECOVERY FIX IMPLEMENTED**.

The confirmed Base Sepolia burn `0xd99713fde846d2533bcaa8d1bddf62eac4f0bf912d76e387a8397522ce4840b1` succeeded through Circle's Fast inbound route. Circle reports `complete`, source domain `6`, destination domain `27`, executed finality `1000`, gross amount `100215` USDC base units and executed fee `13` units. The net amount is therefore `100202` six-decimal units (`0.100202 USDC`), or `1002020` seven-decimal Stellar units.

The public Stellar mint-and-forward completed successfully in Soroban transaction `bae9e0cd042f9820db85e4ef0c47942f6dbb56ccd709a3ded50b96eb770a103b`, ledger `6465237`, to the app-managed funding identity `GAR3PSPWVIKSRI4WYKOU6EC2EPDZTJVJTC6QQTDG7IBJLX4Q56ZKYA5R`. Horizon reports that account holds exactly `0.1002020` USDC from the configured issuer. No SPP deposit transaction was found after the mint, so the funds remain in that public funding identity; no additional debit or duplicate mint was submitted by this investigation.

The failed deposit was a stale-state race, not an insufficient on-chain balance. The relayer returned before the Stellar mint was confirmed, and the application entered SPP preflight while the SDK indexer was still at ledger `6464849`, 388 ledgers behind the successful mint. The SDK's `INSUFFICIENT_BALANCE` fields define `needed` as the deposit send including the pool fee and `available` as the paying account balance. For this payment, the intended deposit note amount is `1002020 - 1000 = 1001020` seven-decimal units; the pool fee is `1000`, so the total required debit is exactly `1002020`, matching the on-chain balance.

The application also double-counted the SPP fee in new external funding plans. The planner now treats the pool fee as the existing `fixedFeesByChain` adjustment only; it is no longer added to `requiredConfidentialUnits` a second time. This does not reprice or alter the existing payment.

Recovery now waits for the public Stellar mint to reach Soroban `SUCCESS`, calls the official SPP `client.sync()` immediately before deposit, and persists the confirmed Stellar mint hash before entering deposit. Resume passes that hash and skips `mint_and_forward`, so the existing funds can be deposited without repeating the burn or mint. If an older local state has already lost the mint hash, the resume path first checks the CCTP nonce and performs a read-only Horizon credit lookup; a consumed nonce with no matching confirmed credit fails closed and never submits a duplicate mint. The current balance is sufficient to preserve the requested `0.100000 USDC` merchant amount: after a `1000`-unit deposit fee, the planned private note is `1001020` units and the subsequent `1000000`-unit withdrawal leaves `20` units. This is a feasibility calculation; no deposit, withdrawal or merchant settlement has been submitted.

The repeated WASM `AbortError` is not suppressed. The installed SDK's official lifecycle is `Client.new` → `backgroundSync` → `account` → privacy-key derivation → pool operations, and it exposes `sync()` for catching storage up to the chain tip. The isolated disposable browser harness completed that sequence, repeated preparation and reload without an unhandled abort; the only abort-adjacent log occurred after deliberate client/storage teardown. In the live failed payment, the stale deposit path is confirmed, but a fresh authenticated browser retry is still required to prove whether the 31 overlay errors disappear after the confirmation/sync fix. If an abort remains after the confirmed mint and explicit sync, it is a separate SDK lifecycle issue and must not be treated as harmless.

### Existing 0.13 USDC SPP payment — 2026-12-27

Status: **SPP DEPOSIT CONFIRMED — RECOVERY CORRECTION IMPLEMENTED; WITHDRAWAL NOT SUBMITTED**.

Read-only verification maps the supplied hashes as follows: Arbitrum Sepolia approval `0x25db85eb9f73fb4c4f89ad50322b7bd52a4e22f84d9260732b619f89ae32dbd2` approved `150000` USDC base units to Circle's TokenMessenger; burn `0x738ead11d17ddd94264ea38ada70316c70de89f9c4534042c58369add14cc9c5` succeeded from source wallet `0x532647b5e7a59f53f531e0e2ae793db96c2aff98`, burning `130217` units. Circle Iris reports the attestation complete, destination domain `27`, executed fee `16` units and net mint `130201` units (`0.130201 USDC`). The confirmed Stellar mint is `79091ecfb1eba6c3f7e065251ff14e7d9b754c9f7ccd0495cd375999185dd735`, successful at ledger `6467316`, with the mint routed to `GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX`.

The confirmed SPP transaction is `a5ede91b877f49b76c984aeefd91640480025658219099144e491abd964bfdb7`, successful at ledger `6467318`, sourced and signed by that same funding G account. It called the configured USDC pool `CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX`, transferred `1302010` Stellar base units into the pool, used `1000` base units as the pool fee, and emitted two `new_commitment_event` records. The funding account's public USDC balance is now `0`; a read-only SAC simulation reports the pool balance `1302010` units (`0.1302010 USDC`). The private note value available for this payment is `1301010` units (`0.1301010 USDC`), enough for the intended `1300000`-unit withdrawal plus the `1000`-unit withdrawal fee, leaving `10` units of private dust. No SPP withdrawal, outbound CCTP burn, Base destination mint or merchant receipt has occurred.

The exact `no spendable notes` cause is the SDK's documented pending-note boundary: a confirmed deposit creates notes that `balance()` and spend selection exclude until `Client.sync()` observes the pool event chain. The inbound path synchronized before deposit but the recovery path attempted withdrawal without synchronizing after the already-confirmed deposit. `executeSppToEvm` now performs one explicit `sppRuntime.client.sync()` immediately before a new SPP withdrawal, including recovery, so the existing deposit is not repeated. Targeted TypeScript compilation and `git diff --check` pass. No transaction was submitted by this investigation.

The active Chrome Default Local Storage table contains both `tacenda:spp-funding-identity:v1` and `tacenda:payout-identity:v1` as AES-GCM/PBKDF2-shaped encrypted blobs under `localhost:3001`, and its plaintext SPP setup marker records funding `GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX`, payout `GAXIRQ5BQ6PX76JDK3FSHWU7WKZR2UIBOOTBWBRILMML2WJPYGSZYRMB`, and pool `CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX`. This matches the confirmed SPP funding address. The encrypted payloads were not decrypted or copied, so signer restoration, live SDK-account access and public-key equality remain unverified without the active Vault session/passphrase. The safe recovery is to preserve the current record and use the same `localhost:3001` browser session only after the identities are successfully unlocked; do not create a replacement or submit another deposit.

### Development origin pin and payment recovery — 2026-12-27

Status: **3001 PINNED — EXISTING PAYMENT NOT YET RESUMED — 3020 MIGRATION BLOCKED UNTIL PRESERVATION IS VERIFIED**.

Read-only process and HTTP inspection found two Next.js servers, both from this Tacenda frontend directory, serving the Tacenda title and Pay UI. Port `3000` was a duplicate Tacenda process, not a distinct application. That duplicate was stopped; the surviving Tacenda server is `http://localhost:3001/` and returned HTTP 200. `frontend/package.json` now runs `next dev --port 3001`, so a future conflict fails clearly instead of silently moving to another port.

The active Chrome Tacenda tab is `http://localhost:3001/`. This is the authoritative origin for the existing recovery attempt. The agent cannot read the user's encrypted browser values without the Vault passphrase or a browser debugging session, so it does not claim to have opened the signer. The source recovery path does, however, preserve the existing burn and confirmed Stellar mint hash, skips `mint_and_forward`, waits for the existing mint, synchronizes SPP, and then requests only the existing SPP deposit. No customer burn, mint, deposit, withdrawal or settlement was initiated by this checkpoint.

The recovery boundary was corrected for this SPP payment: hash recovery now decrypts and validates the saved SPP funding identity rather than the legacy confidential account, recognizes the already-consumed CCTP nonce and locates the confirmed Stellar credit by read-only Horizon lookup, preserves the entered merchant amount instead of substituting the larger public arrival amount, and writes `settlementMode: "spp"` so resume cannot fall back to the legacy route. Resume also refuses to create either SPP identity when an active payment is being recovered; a missing identity is reported as an origin/persistence blocker.

The records are origin-scoped and use separate browser stores: Vault and active-payment records use `localStorage`; Smart Account Kit uses IndexedDB; SPP notes and SDK keys use encrypted OPFS; worker URLs are same-origin; WebAuthn credentials are subject to the browser's RP/origin rules. Consequently `localhost:3020` will not automatically see the `localhost:3001` localStorage, IndexedDB or OPFS records. There is no verified in-app export/import for the encrypted SPP OPFS database, Smart Account IndexedDB records or WebAuthn-bound state. Therefore Tacenda must not be switched to `3020` after settlement until a preservation/restore procedure for all four layers is implemented and browser-verified. No storage was cleared or migrated here. The older `0.10 USDC` payment remains separate.

### Original SPP signer recovery audit — 2026-12-27

Status: **ENCRYPTED RECORDS FOUND IN CHROME DEFAULT — LIVE SIGNER ACCESS STILL UNVERIFIED; NO REPLACEMENT CREATED**.

The current adapter creates a random Stellar G keypair, stores the secret and public address together in an AES-GCM/PBKDF2 encrypted `localStorage` blob under `tacenda:spp-funding-identity:v1`, and restores it only by decrypting that exact blob with the Vault passphrase. The payout identity uses the separate `tacenda:payout-identity:v1` key. The encrypted blob is the only recovery material in this implementation; the public address and on-chain balance cannot derive the private key.

The earlier `strings`-based scan was a false negative: Chromium LevelDB SSTable prefix compression can split key strings across entries. A read-only LevelDB table decode of the active Chrome `Default` profile found the two exact identity keys under `localhost:3001`, each with a 436-byte JSON-shaped encrypted blob (`version`, `salt`, `iv`, `ciphertext`, ciphertext length 348). The active SPP setup marker independently records the confirmed funding address and a distinct payout address. Older `localhost:3000` identity records also exist in a separate live table. No ciphertext, secret, passphrase or private key was printed, decrypted, copied, cleared or overwritten.

The observed error cannot now be classified as a genuine missing-record, decryption failure or address mismatch from disk evidence alone. `hasFundingIdentity()` would return false only for a different origin/profile or if the renderer's current storage view differed from this profile table; `unlockFundingIdentity()` has not been allowed to run in the live tab, so decryption and address equality remain untested. Source tracing shows no `removeItem` path for either SPP identity key, and Vault re-registration writes only confidential-root/state records; it does not call or migrate the SPP identity keys. The current code also contains no legacy SPP identity-key migration. The prior scan was therefore not reliable evidence of deletion.

The original signer appears recoverable from the encrypted `localhost:3001` record if the active Vault passphrase still decrypts it; the public address, active-payment record, Stellar balance, SPP notes and CCTP hashes alone cannot recover it. Chrome's Apple-Events JavaScript boundary still returned `Access not allowed`, and no CDP endpoint is exposed, so the active React state/SDK account objects and signer equality could not be inspected without refreshing/restarting or user-side browser access. No replacement identity, storage mutation or transaction was performed.

## Permissionless destination mint submission

Status: **CONFIGURED AND FUNDED — ready for the final permissionless mint**.

Stellar outbound CCTP burns encode `destinationCaller = bytes32(0)`. The new `/api/relayer/cctp-destination` endpoint accepts only Base Sepolia or Arbitrum Sepolia, validates Stellar source domain, selected destination domain, open caller, TokenMessenger recipient and the exact merchant `mintRecipient`, simulates `receiveMessage`, checks the relayer's native balance against estimated gas, then submits only `MessageTransmitter.receiveMessage(message, attestation)`. The merchant supplies only the destination-chain address. `CCTP_DESTINATION_RELAYER_PRIVATE_KEY` is a dedicated gas key, not a customer spending key; it must be configured and funded with Testnet native gas before this path is executable. No destination transaction was submitted by this correction.

This removes the final destination wallet authorization prompt. A dedicated Base Sepolia-only relayer key is stored in ignored frontend/.env, with public address 0xfEDAa7982C5F42095CD0599A6EB62df4349e0d91. Read-only RPC verification reports chain ID 84532, latest block 77114141 and a balance of 0.001 ETH; at the observed gas price this covers a conservative 1,000,000-gas reserve, while the endpoint performs an exact estimate against the actual attested message before submission. The local app is running at http://127.0.0.1:3001, and its runtime SPP pool configuration is CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX. No destination mint or customer USDC transaction was submitted. It does not create an independent confidential payout identity and does not improve the address/timing/amount correlation between the customer's Stellar account and merchant receipt. The real improvement is reduced merchant/customer wallet coupling and one fewer customer interaction; remaining privacy risks are documented below.

## External-wallet onboarding checkpoint

Status: **IMPLEMENTED BUT UNVERIFIED — Stellar signer authorization remains to be run manually**.

The reported `19995.39 XLM` was not Michael's EVM-wallet balance. `frontend/src/app/api/portfolio/route.ts` was
falling back to the shared `DEPLOYER_SPONSOR_ADDRESS` whenever an EVM address was present, then returning that
Stellar account's native XLM in the connected-assets list. The fallback is removed: Stellar discovery now runs only
when the caller supplies an explicit Stellar `G...` address. An EVM-only session therefore cannot display sponsor or
unrelated Stellar assets.

The active contract link and local public contract configuration now point to the deployed OpenZeppelin Confidential
USDC token `CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW`, not the retired custom `private_shield`
contract. The retired contract remains referenced only by fail-closed historical code and evidence; it is not the
active Vault or Pay target.

### Compatibility trace

**REAL AND VERIFIED from source plus official documentation:** the deployed Confidential Token accepts a Stellar
`Address` and the official wallet-integration specification describes raw 32-byte signer roots for a smart-account or
other contract address. **HISTORICAL PRE-ADAPTER CHECKPOINT:** the browser runtime was then only the pinned
`stellar-confidential-token-sdk` `ChainClient`. Its `Signer` contract is a G-address source signer, `ChainClient.invoke`
loads that G-account as the transaction source, and `confidentialWallet.ts` delegates signing to Freighter. It has no
adapter for a passkey smart account's C-address authorization entry or `executeAndSubmit` flow; the follow-up section
below records the adapter now implemented.

The official `stellar/smart-account-kit` can create/connect a per-user Soroban smart account and sign contract calls
with WebAuthn. The active token no longer requires a separate allowlist admission for a new C address. A genuine
integration still needs the official account WASM and WebAuthn verifier configuration, a per-user C-address deployment,
an account-scoped proof/opening record under that C-address, and a configured relayer if fees are to be sponsored. The
current legacy relayer endpoints are HTTP 410 and cannot be reused. No passkey ceremony, account deployment, CCTP
transaction or sponsor-funded principal was performed here.

The CCTP direction is not interchangeable with the external EVM wallet: inbound CCTP can target a Stellar contract
recipient through Circle's forwarder, and the adapted runtime can route the separate confidential deposit through the
passkey C account. Outbound CCTP likewise requires the adapted smart-account-authorized call to the Stellar
TokenMessengerMinter; it cannot be authorized by an OKX EVM address. Both C-account CCTP paths remain live-unverified
and are no longer gated by per-account Confidential Token allowlist admission; live authorization and reconciliation
remain unverified.

Passkey smart-account persistence is also a different layer from the current encrypted confidential-root persistence.
The Smart Account Kit stores a passkey session/credential and derives a deterministic contract address from its
credential/deployer configuration; the Confidential Token still needs its own root/openings bound to that C-address.
Neither layer makes the EVM funding wallet unlinkable. The EVM burn, CCTP recipient, Stellar contract activity,
timing and amount can form direct or deterministic links. The long-lived private-payment infrastructure remains the
supported vault/session. A disposable settlement account or custom spending policy is not part of this correction
and would not prove unlinkability.

At the pre-adapter checkpoint, the smallest genuine alternative was an explicit Stellar Freighter G-account signer for the
Confidential Token, while OKX/MetaMask remains an external funding source. The UI now says that distinction plainly,
routes `Set up private payments` to Vault, and never treats an EVM connection as a passkey unlock. Adaptive
Dust-Sweep priority/utilization controls were restored with browser persistence and optional five-point increases;
they are planner-only and remain unverified on a live route.

## Smart-account authorization follow-up

Status: **IMPLEMENTED — deployment and smart-account wrapper fixes verified by focused checks; live C-account authorization remains pending**.

The official `smart-account-kit@0.11.1` is configured for Stellar Testnet with account WASM hash
`c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1`, WebAuthn verifier
`CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F`, IndexedDB credential/session storage and the local
`/api/relayer/smart-account` fee-only endpoint. Account deployment and smart-account calls use the kit's
`createWallet`, `connectWallet` and `executeAndSubmit` flows. The relayer accepts only the published account WASM
deployment and configured Confidential Token/CCTP methods; it pays fees only and never accepts payment principal.

### Smart-account wrapper rejection trace and correction

The exact reported rejection was the relayer's HTTP 403: `This relayer only sponsors the configured Testnet
smart-account, confidential-token and CCTP operations.` The production adapter sends each state-changing call as
the smart account's outer `execute` invocation, while the relayer previously checked only that outer target. That
deterministically rejected registration, deposit/merge, inbound `mint_and_forward`, withdrawal and outbound
`deposit_for_burn` before Testnet simulation.

The relayer now validates the outer C contract's on-chain instance WASM against the configured smart-account hash,
decodes the `execute` target/method envelope, and applies the existing allowlist to the inner Confidential Token or
CCTP operation. It does not broaden the target set, inspect or sponsor principal, bypass WebAuthn authorization, or
submit a transaction during this correction. Focused TypeScript compilation, smart-account XDR tests and diff checks
pass. The next required step is the corrected read-only registration check for Michael's full C address; only a
confirmed registered account should proceed to unlock, while an unregistered account must preserve the existing root
and use an explicit registration retry. Subsequent OKX approvals, CCTP burns, confidential calls and merchant payout
remain wallet-authorized Testnet work.

### SDK14/SDK17 read-boundary correction

Michael's Vault error is a separate confirmed compatibility failure: the confidential SDK is pinned to Stellar SDK
`14.6.1`, while `smart-account-kit@0.11.1` bundles Stellar SDK `17.5.0`. A C-account simulation returns wire
credential type `2`, `sorobanCredentialsAddressV2`; SDK14 has no such enum member and throws
`XDR Read Error: unknown SorobanCredentialsType member for value 2` before `confidential_balance` can be read.

`SmartAccountChainClient` now builds and parses all smart-account simulations with SDK17, converts only the returned
`ScVal` back to SDK14 for the confidential SDK, and reads smart-account transaction ledgers through SDK17 as well.
Authorization entries do not cross back into SDK14. The focused regression reproduces the SDK14 failure and confirms
the SDK17 round trip; TypeScript compilation and the smart-account test set pass.
A targeted SDK17 read-only Testnet simulation also parsed an RPC response successfully at ledger `6459565`; no
transaction was submitted.

The Vault's `Unlock confidential identity` label is currently only evidence of an encrypted local root: it comes from
`hasEncryptedIdentity(address)` and does not prove on-chain registration. Michael's registration state is therefore
**UNKNOWN**, not confirmed successful or failed, until the full C address is read with the corrected SDK17 boundary.
No identity, credential, encrypted record or transaction was created or changed during this correction.

### Passkey deployment failure trace and correction

The reported line 72 was only the adapter unwrapping the official kit's `TransactionFailure`. In
`smart-account-kit@0.11.1`, `createWallet()` saves the WebAuthn credential as `pending`, builds and simulates one
`CreateContractV2` operation, and `submitDeploymentTx()` catches relayer/RPC failures and returns the typed failure.
Therefore the Apple Passwords credential had already been created locally before this error was displayed. The
reported message did not include a transaction hash, so it does not prove whether the sponsored deployment reached
Testnet; the corrected UI now includes any hash returned before a failure and preserves the kit's pending record.

The failing boundary was the fee-only relayer route: the browser kit and generated account binding use Stellar SDK 17,
while the route was decoding and preparing the kit's host-function payload with Tacenda's SDK 14 copy. The route now
uses the kit's SDK 17 XDR class for decoding, simulation, signing and submission. The separate confidential SDK 14 →
SDK 17 `ScVal` conversion remains in `SmartAccountChainClient`; it is not bypassed. A read-only Testnet reproduction
with a synthetic credential built the configured WASM/verifier deployment with one authorization entry and prepared
the sponsored transaction successfully. Michael's browser has since returned a deployed C address, but its complete
address and creation hash remain in the official browser deployment record; no allowlist change or confidential
registration transaction was sent by this pass.

The original downstream `Cannot read properties of undefined (reading '0')` was not caused by a missing array in the
adapter's line 72. The supplied browser error omitted the relayer stage and transaction hash, so the exact internal
RPC response array cannot be named without the original browser network response. The corrected relayer reports the
stage (`XDR decoding`, sponsor lookup, simulation or submission), and the adapter reports a returned Testnet hash;
this makes any remaining failure attributable on the next manual attempt without guessing or hiding it.

Retries are now safe: a stored `pending` or `failed` credential is checked for on-chain occupancy and redeployed
through `kit.credentials.deploy()`; an `occupied` or ambiguous record blocks setup instead of creating another
credential. The Vault onboarding panel has a direct **Set up Passkey Smart Account** action, catches the rejected
promise, and preserves the existing OKX/EVM funding session. No merchant address is involved in setup.

`SmartAccountChainClient` is the minimum adapter for the pinned confidential SDK. Reads and StateEngine recovery stay
on the SDK 14 `ChainClient`; only `invoke` crosses into the official kit. Each SDK 14 `ScVal` is re-decoded by the
kit's SDK 17 XDR class before generated smart-account argument serialization. A targeted regression test reproduces
the foreign-class failure with the unconverted value and passes the converted value through the actual binding.
This covers register, deposit, merge, confidential transfer, withdrawal and the CCTP calls using the same boundary.

Compatibility remains conditional, not a live success claim. OpenZeppelin confidential operations accept a Soroban
`Address` and require authorization, so a C address can be a principal in principle. The active token now has
`compliance_config.policy = None`, so a new C address does not need administrator admission before registration or
holding USDC. The browser still needs Michael's manual passkey ceremony and confidential registration authorization.
The permissionless configuration transaction is confirmed above; no CCTP transaction or sponsor-funded principal was
performed by this pass.

Privacy finding: passkey control does not provide unlinkability. The primary EVM funding address, CCTP burn, Stellar C
recipient, public contract activity, timing and amounts remain correlatable. The smallest supported correction is
operational separation: use a separately funded external EVM address for CCTP source burns rather than Michael's
primary wallet. That separation has not been performed or represented as a cryptographic guarantee.

## Milestone 1B frontend integration

Status: **PARTIAL — browser sequence verified; deposit, persistence and remaining exit checks remain**.

The Vault tab now integrates the pinned OpenZeppelin v0.8.0 SDK through `frontend/src/lib/confidentialWallet.ts` and `frontend/src/components/ConfidentialWalletPanel.tsx`. It keeps confidential roots and state openings encrypted in browser local storage, generates and verifies proofs in the browser, requests public transaction signatures from Freighter, replays StateEngine events, reads the exact Circle USDC issuer and SAC backing balance, and exposes confirmed hashes/ledgers with explorer links.

The frontend defaults to Live Testnet mode. Sample balances remain simulator-only; fake wallet fallbacks and local live-mode deductions were removed. The legacy `/api/pay`, `/api/relayer/inbound` and `/api/relayer/outbound` routes return sanitized HTTP 410 responses, while `/api/relayer/smart-account` is the narrowly allowlisted fee-only passkey route. The obsolete confidential-admission route was removed after the token compliance policy was rotated to `None`. The browser prover assets are served with COOP/COEP headers.

Alice and Bob independently recovered their original confidential identities in the browser. An incorrect passphrase was rejected and the correct passphrase unlocked the existing identity. The browser then completed an Alice → Bob confidential transfer, Bob's merge, Bob → Alice confidential transfer, Alice's merge and Alice's withdrawal. The transaction sequence and final balances were independently confirmed with read-only Horizon and Soroban RPC queries below. `TESTING.md` records the remaining manual evidence matrix: browser deposit, persistence/reload proof, targeted negative checks, repeatability and a browser network-panel check confirming simulator separation.

## Current scope-correction implementation

Status: **IMPLEMENTED BUT UNVERIFIED end to end**.

The Pay Privately surface now contains a real wallet-authorized execution path for Base Sepolia and Arbitrum Sepolia USDC: scan genuine discovered balances, quote Circle CCTP fees, plan smallest-fragment-first funding, approve and burn the exact source USDC, wait for Iris attestation, deliver to Stellar through the official `CctpForwarder`, deposit into the verified confidential vault, withdraw for settlement, and mint to a merchant EVM address. It never performs local live-mode deductions and fails closed when a quote, wallet, runtime, address, balance or receipt is missing. The route module has deterministic regression coverage, but no CCTP transaction was authorized or broadcast by this pass.

| Route / capability | Status | Current boundary |
| --- | --- | --- |
| Base Sepolia → Stellar confidential vault | IMPLEMENTED BUT UNVERIFIED | Requires a connected EVM wallet, native source gas, USDC, Iris attestation and Freighter vault authorization. |
| Arbitrum Sepolia → Stellar confidential vault | IMPLEMENTED BUT UNVERIFIED | Same user-authorized requirements as Base. |
| Stellar confidential vault → Base/Arbitrum merchant | IMPLEMENTED BUT UNVERIFIED | Requires a merchant EVM address and a configured application gas relayer funded with destination native Testnet gas; the merchant/customer destination wallet no longer signs `receiveMessage`. |
| Stellar-native Receive Privately invoice | UNSUPPORTED | Current `M...` preview is synthetic; no genuine `W...` muxed contract address or invoice deposit route is exposed. |
| Solana route | UNSUPPORTED IN TACENDA | Official support is conditional here until an exact Testnet contract/API path is executed and reconciled. |
| Passkey smart account | IMPLEMENTED BUT UNVERIFIED | Official kit adapter, Testnet deployment configuration and fee-only relayer are wired; permissionless token configuration is verified, while manual passkey registration and live C-account authorization remain pending. |
| Transaction-scoped selective disclosure | RESEARCHED FUTURE FEATURE | Not part of the current Pay/Receive/Vault product; account-scoped auditor access is not transaction-scoped disclosure. |

Official route constants were checked against Circle documentation: Base Sepolia domain `6`, Arbitrum Sepolia domain `3`, Stellar domain `27`; Stellar Testnet uses TokenMessengerMinter `CDNG7HXAPBWICI2E3AUBP3YZWZELJLYSB6F5CC7WLDTLTHVM74SLRTHP`, MessageTransmitter `CBJ6MTCKKZG73PMDZCJMSFRD7DQEMI4FKDH7CGDSV4W6FHCRBCQAVVJY` and `CctpForwarder` `CA66Q2WFBND6V4UEB7RD4SAXSVIWMD6RA4X3U32ELVFGXV5PJK4T4VSZ`. Stellar CCTP delivery and confidential deposit are separate state transitions in this implementation.

### CCTP waiting and recovery correction

Status: **IMPLEMENTED — focused verification passed; live payment remains Testnet/manual-authorized**.

The prior source tracing found the route was Standard Transfer only: both EVM→Stellar and Stellar→EVM burns encoded `minFinalityThreshold = 2000`. The current implementation prefers Fast for new EVM→Stellar burns when Circle returns a valid quote, falls back to Standard, and keeps Stellar→EVM Standard-only. Circle currently lists Base and Arbitrum as Fast-capable and Stellar as Standard-only. The current Iris Testnet fee API returned Fast `1.3 bps` and Standard `0 bps` for Base→Stellar and Arbitrum→Stellar, and `0 bps` for Stellar→Base and Stellar→Arbitrum. Circle's published average attestation times are ~15–19 minutes for Standard Base/Arbitrum sources, ~8 seconds for Fast Base/Arbitrum sources, and ~5 seconds for Standard Stellar sources. These are estimates, not guarantees; fees remain live-quoted and are not hardcoded.

The previous poller treated `404`, pending confirmation, API failure and a non-complete message alike, had no last-check timestamp, and timed out after 10 minutes—shorter than the documented Standard Base/Arbitrum average. The corrected poller records the actual Iris status, last successful check, delayed/failed state and a 30-minute Standard timeout. The Pay surface persists the confirmed burn hash and exact plan before polling, shows elapsed time, authorization boundaries, estimates only for documented routes, and resumes a stored burn without re-running approval or burn. Confirmed hashes remain visible. TypeScript compilation and the focused CCTP suite pass; no transaction was submitted by this correction.

Privacy review: the complete graph includes source wallet funding, EVM burn, Iris attestation, Stellar arrival, confidential deposit/transfer/withdrawal, destination mint, smart-account deployment or funding, fee sponsorship, merchant settlement, timing, amount and invoice reuse. Direct address exposure and deterministic links remain public; timing and amount matching can create probabilistic links. Confidential balances are not an anonymity or universal unlinkability guarantee.

## Test 3 read-only reconciliation

Status: **REAL AND VERIFIED READ-ONLY; browser persistence is separate**.

Horizon and Soroban RPC were queried after the user-reported continuation. Alice's public USDC is `19.4200000`, Bob's is `0.1200000`, and the confidential token's backing SAC is `0.4600000` USDC at Soroban ledger `6454678`. Using the existing local recovery roots in memory only, the pinned StateEngine replayed both accounts through ledger `6454673` with registration and commitment consistency intact: Alice spendable `0.2800000`, receiving `0`, and Bob spendable `0.1800000`, receiving `0`. The total is conserved: `19.42 + 0.12 + 0.46 = 20.00` USDC.

| Test 3 operation | Transaction | Ledger | Fee |
| --- | --- | ---: | ---: |
| Alice deposit `0.1000000` USDC | `27afbbf86050bc4c6ce5625506398166417d51aea1ce62cdeea19fd7521b2329` | 6454183 | `0.0012852 XLM` |
| Alice merge | `9524967848f26428cd32a7958f3f80e510efb5a62a12dee76e05db2fd2b8007d` | 6454185 | `0.0006237 XLM` |
| Additional Alice merge observed in history | `e7fe744871861a632a6a9dba2d064f50408505e9b44b00947030e2c21db89688` | 6454190 | `0.0006143 XLM` |
| Alice → Bob confidential transfer `0.0500000` USDC | `40e56a31e21678b878207224753c9267b4baacbb954d39460a40c669b5cbbc1e` | 6454204 | `0.0105675 XLM` |
| Bob merge | `7914c9cedeef53d7ae80a9df271127c047888119c7d6bf091f2bb825a7173d6e` | 6454215 | `0.0006237 XLM` |
| Bob withdrawal `0.0200000` USDC | `15c54200de4708bc31e6a2d53223582c9228b513eab0ba005b205746e8e910df` | 6454221 | `0.0103394 XLM` |

## Milestone 1B targeted recovery investigation

Status: **TARGETED FIX IMPLEMENTED — manual browser verification remains outstanding**.

Read-only Stellar Testnet verification at latest ledger `6453070` established the following current state:

| Item | Alice | Bob / recipient2 |
| --- | ---: | ---: |
| Public Circle USDC | `19.5000000` | `0.1000000` |
| Confidential spendable balance | `0.3000000` (`3,000,000` units) | `0.1000000` (`1,000,000` units) |
| Confidential receiving balance | `0.0000000` | `0.0000000` |
| Registered key match | raw 32-byte root matches spending key and public viewing key | raw 32-byte root matches spending key and public viewing key |
| Allowlist / registration | yes / yes | yes / yes |
| StateEngine consistency | `ok: true` | `ok: true` |

The exact public asset is `USDC` issued by `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`; its Stellar Asset Contract is `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`. The confidential token is `CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW`, and its underlying SAC balance is `0.4000000` USDC (`4,000,000` units).

The balance discrepancy was a documentation/unit-label error, not stale UI data or wrong-asset selection. USDC uses seven decimal places, so the original script's `5_000_000`, `2_000_000` and `1_000_000` values were `0.5000000`, `0.2000000` and `0.1000000` USDC. The chain and the evidence JSON therefore correctly show Alice `20.0000000 → 19.5000000`, Bob `0 → 0.1000000`, Alice confidential `0.3000000` and Bob confidential `0.1000000`. The prior prose claiming 5/2/1 whole USDC and public 15/1 was incorrect.

The recovery failure was a derivation mismatch. The original script used `deriveKeys(rawRootScalar, addressToField(token))`; the browser used `deriveSk(root, token, account)` and then derived keys. For both accounts, only the raw-scalar candidates match the registered on-chain public keys. The browser then reached `StateEngine.sync()` with incompatible keys and surfaced a generic `StateDivergedError` message.

The fix in `frontend/src/lib/confidentialWallet.ts` compares supported derivation candidates with the registered on-chain spending/viewing keys before event replay, preserves the matched legacy identity, postpones imported-root persistence until the match succeeds, and maps identity, contract/network, event-retrieval, event-recovery and local-storage failures to sanitized actionable errors. No transaction, registration or deployment was performed for this investigation.

The subsequent storage investigation found the exact local error. The frontend writer encoded bigint openings as strings ending in `n`, but its reader called `BigInt()` without removing that suffix; `BigInt("3000000n")` fails and was wrapped as `Local storage failure: saved confidential state is unreadable.` The encrypted state reader now accepts both that already-written format and the official SDK `0x...` format, while new writes use the SDK-compatible encoding. The known SDK legacy `ctd:state:<G-address>` namespace is migrated into encrypted storage after a successful save.

Import previously used the persistent state store during `StateEngine.sync()`, so an unreadable or passphrase-mismatched existing state could block event replay. Registered-account import now uses an in-memory staging store, performs the registered-key match and commitment-checked event recovery there, asks for explicit replacement confirmation only after recovery succeeds, and then commits the encrypted root/state pair. A failed recovery or cancelled confirmation does not intentionally overwrite the previous records; a local commit failure attempts to restore both records. This is covered by the confidential regression suite (10/10), but no browser session has been observed.

## Milestone 1B XDR serialization and balance retrieval fix

Status: **IMPLEMENTED — read-only Testnet verified; manual browser verification remains outstanding**.

The failing operation was the read-only backing SAC call in `readBackingUsdc()`:
`ChainClient.simulate(CONFIDENTIAL_USDC_SAC, "balance", [new Address(CONFIDENTIAL_TOKEN_ID).toScVal()])`.
The frontend directly depended on `@stellar/stellar-sdk@17.5.0`, while the pinned
`stellar-confidential-token-sdk` commit `aad17069714713bcb36fa376d0f2a87743e8e2a7` resolved its own nested
`@stellar/stellar-sdk@14.6.1`. The frontend `Address.toScVal()` therefore returned a `ScValAddress` instance
from SDK 17, and the SDK 14 `Contract.call()` serializer received an object from a different XDR class graph.
Reproducing that boundary produced the exact failure:
`XDR Write Error: AAAAEgAAAAGf5EsaDpIuq8M9H9tfCFNnVoadROURVZGfnAuyBUY6YA== has union name undefined, not ScVal`.
The address itself was valid; the incompatible constructor identity was the defect. Constructing the same
argument with the SDK 14 `Address` serialized successfully.

The smallest correction pins Tacenda's direct `@stellar/stellar-sdk` dependency to `14.6.1`, the official
SDK's resolved version, and regenerates the lockfile so both imports share one XDR class instance. The direct
balance call no longer suppresses the type with `as never`. The official SDK's `submitRegister`, `submitDeposit`,
`submitMerge`, `submitTransfer` and `submitWithdraw` builders were inspected: they construct address, amount and
payload arguments from their own SDK import, so dependency deduplication fixes the same class-boundary risk for
those operations without changing their transaction behavior. No transaction was built, signed or submitted for
this correction.

Previously, `refreshConfidentialRuntime()` awaited public Horizon and backing SAC reads with `Promise.all`.
The backing serialization rejection therefore rejected the whole refresh, leaving the panel snapshot unset and
making every metric display a dash even though StateEngine recovery had already produced verified confidential
balances. It now uses `Promise.allSettled`: public and backing fields are nullable, failed fields remain `—`, and
an actionable read-error message is shown. Verified spendable, receiving and ledger state are retained; no failed
read is converted to zero or a fabricated value.

Read-only Testnet verification after the correction, using the recovered Alice and Bob roots, returned:

| Item | Alice | Bob / recipient2 |
| --- | ---: | ---: |
| Public USDC | `19.5000000` | `0.1000000` |
| Confidential spendable USDC | `0.3000000` | `0.1000000` |
| Receiving USDC | `0.0000000` | `0.0000000` |
| Registered | yes | yes |
| StateEngine synced ledger | `6453070` | `6453070` |

The SAC backing balance read returned `0.4000000` USDC. Regression coverage now performs actual SDK
`Address` → `ScVal` → `Contract.call().toXDR()` serialization and checks that optional public/backing failures
do not discard verified recovered state. The later browser progress checkpoint records the remaining exit gates;
no milestone advancement is claimed.

## Milestone 1B browser progress checkpoint

Status: **PARTIAL — the reported browser sequence is verified on Testnet; Milestone 1B remains open**.

The following browser-observed operations were confirmed read-only through Horizon as successful Soroban
`invoke_host_function` transactions. The user-reported operation labels and amounts match the ordering of the
two holder histories; no transaction was generated by this checkpointing pass.

| Browser operation | Transaction | Ledger | Horizon fee |
| --- | --- | ---: | ---: |
| Alice confidential transfer to Bob, `0.1000000` USDC | `7781b7c439c22ede92c9716bc94455b6b8a7da15945f8bb789fa74c29c0e1982` | 6453232 | `0.0105661 XLM` |
| Bob merge of incoming balance | `0002fba23f11ef0369113e288b8163333762135982c82a6a73bf9881a7c87c1d` | 6453288 | `0.0006237 XLM` |
| Bob confidential transfer to Alice, `0.0500000` USDC | `13321702a814ff8effb703aec695d9b4e95f06e5c01031a1618f8ceeb93378da` | 6453315 | `0.0105677 XLM` |
| Alice merge of incoming balance | `b75cee6cb78eee1c2799914907a64ebddace014c872bde262030ddb81b4ff6b8` | 6453327 | `0.0006237 XLM` |
| Alice withdrawal to public balance, `0.0200000` USDC | `c4398e2c8e27e9d273af24c9350f340aca310eee2928a340658ec8af1cccb6b5` | 6453342 | `0.0103382 XLM` |

Post-sequence read-only reconciliation at ledger `6453500` returned:

| Item | Alice | Bob / recipient2 |
| --- | ---: | ---: |
| Public USDC | `19.5200000` | `0.1000000` |
| Confidential spendable USDC | `0.2300000` | `0.1500000` |
| Receiving USDC | `0.0000000` | `0.0000000` |
| Registered | yes | yes |
| Shared backing SAC | `0.3800000` | — |
| StateEngine synced ledger | `6453500` | `6453500` |

The browser recovery and incorrect-passphrase checks are **REAL AND VERIFIED** from the user's manual report;
the transaction success, fees, ordering and final balances are **REAL AND VERIFIED** from read-only Testnet
queries. Milestone 1B is not complete: browser deposit, persistence after reload/unlock, remaining targeted
negative checks, repeatability and simulator network-panel evidence remain pending.

The earlier UX list is now reflected in the corrected source: merge is above deposit/withdrawal, holdings are separated, amount inputs are separate, Pay Privately calls the wallet-authorized route foundation, and protocol details are collapsed. Remaining UX work is tracked in `TESTING.md`.

The seven relevant confidential events were independently read from Testnet: register Alice (`12a6d7d04afb80e0b880b131b9058b7eeae98f38bd0b7656251e03c1df75b7d8`, ledger `6451181`), register recipient2 (`dc401b27f062b538bddb99cd1cae45914791c969b03fb7032805071951a6b214`, `6451183`), deposit (`4b7b235fd68928b6f4cecd0b156429067e9314af54a2baee5df030f1b07163a0`, `6451185`, `5,000,000` units), Alice merge (`90ca5413c825a6f0b09215abcaacced2ac8125b505f5fef9952ef050d0bd9201`, `6451186`), transfer (`d2e62620bb050b2fd967a2fcc669e806fd2612a128e4ac3f0ced7f335f8783ab`, `6451188`, `2,000,000` units), recipient2 merge (`6ce71004b3ed9eb77975dfca2205ccbda46399ae96d9676aade1662b27afab88`, `6451189`) and withdrawal (`0d75df7ed9978b05dddef1c6c3f4c1246b62907439ada452dc9fcd6ed3f6c501`, `6451191`, `1,000,000` units). The faucet transaction remains `28d30898af246f443fa2355c3391c9f573c1ea6345879d722b79de56bf639a43`, ledger `6451047`.

## Last completed milestone

Commit `f440f8d` addressed the previously reported 79-character `STELLAR_SPONSOR_SECRET` failure. It added SDK configuration validation, sanitized stage errors, deterministic burner derivation, Horizon memo-based replay detection, partial-execution reporting and frontend deduction/duplicate guards.

The reported failure occurred at `Keypair.fromSecret(sponsorSecret)` before transaction submission. The invalid value was a 79-character environment value; the required value is a raw 56-character Stellar `S...` seed. The merchant address in that incident was valid. No transaction was associated with the failed attempt.

## Evidence and test results

### REAL AND VERIFIED

- `npm run test:pay` passed 5/5.
- `npm run test:confidential` passed 10/10, including bigint serialization compatibility, unreadable-state import staging, replacement confirmation, commit rollback, error classification, account isolation, actual SDK XDR serialization and isolated balance-read failure handling.
- `cd frontend && npx tsc --noEmit` passed after the storage recovery correction.
- `npm run build` passed. Next.js emitted the existing `@stellar/freighter-api` deprecation warning.
- `git diff --check` passed after the documentation edits.
- The reported browser sequence was confirmed read-only: five successful Soroban transactions at ledgers `6453232`, `6453288`, `6453315`, `6453327` and `6453342`; final StateEngine/Horizon/SAC reconciliation synced at ledger `6453500`.
- Milestone 0 environment repair: Homebrew `libgit2` 1.9.7_2 referenced missing `libllhttp.9.4.dylib`; reinstalling only `libgit2` upgraded that package to 1.9.8 and restored Cargo execution. No incompatible symlink was created.
- After the repair, `contracts/cargo test --offline` passed 4/4 custom contract tests and 0/0 doc tests.
- `frontend/src/app/api/pay/config.mjs` validates public keys, contract IDs, secret-seed format and sponsor-key matching without printing secret contents.
- The current `/api/pay` route is fail-closed in Milestone 1B and returns HTTP 410. The historical sponsor-funded XLM implementation remains unreachable for context only.
- Pre-existing Testnet smoke evidence, verified in the prior milestone as XLM only:
  - shield leg `8622ee853d3bf6274b03934d3c107478c60ff72940b63bfbdb14a281fba41f28`, ledger `6449629`;
  - burner leg `4ee550aaa962dee9d07776d95a043e64bf0a6f0f6d5d341a0b0289826574aa49`, ledger `6449630`.

### IMPLEMENTED BUT UNVERIFIED

- `contracts/src/lib.rs` contains custom Soroban invoice, vault, burner and view-key entry points.
- The custom contract has unit-test source and snapshots, but those tests were not run in this environment.
- `/api/portfolio` contains read-only multi-chain discovery and 30-second caching.
- `/api/pay` contains deterministic-burner and Horizon memo idempotency logic for the current XLM path.
- `SpendPrivatelyTab.tsx` contains a smallest-fragment-first allocation calculation.
- The repository includes a deployed-contract ID and SAC ID as reported artifacts; this audit did not independently re-query the network because the local environment could not resolve the public RPC host.
- OpenZeppelin `stellar-contracts` v0.8.0 source and examples were inspected at commit `ddc327eb92d63709436da3a8455f641c2d5476c5`.
- The official SDK source at commit `aad17069714713bcb36fa376d0f2a87743e8e2a7` compiled in an isolated temporary checkout. Its fast suite passed, and its real proving test generated and locally verified register, withdraw, transfer, set-spender and spender-transfer proofs against the pinned VKs.
- Horizon read-only verification confirmed the Testnet USDC issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`; Stellar CLI derivation confirmed SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.
- The official v0.8.0 deployment guide is a build-and-deploy recipe; it does not publish reusable Testnet contract IDs. Tacenda has deployed its own official v0.8.0 verifier, auditor registry, factory, allowlist and confidential-token suite against the verified Circle USDC SAC. A third-party deployment candidate was not used because read-only Soroban checks did not establish that its advertised contracts existed on Testnet.

### SIMULATED

- `formatMuxedAddress()` and `generateEphemeralBurnerAddress()` generate strings without SDK construction/checksum validation. The generated M address was directly checked with the Stellar SDK and was invalid.
- Invoice creation is browser state, not a call to `create_muxed_invoice`.
- `verifyAuditorViewKey()` is a local SHA-256 equality check, not official auditor-key or selective-disclosure verification.
- `executePrivateCheckout()` sends source metadata and hashes to `/api/pay`; it does not transfer source-chain funds.
- `walletPersistence.ts` keeps sample balances simulator-only and rejects fake live-wallet fallbacks; confidential balances come from the browser SDK/Horizon refresh.
- The sample fragmented wallet uses fictional balances.
- `invokePrivateShieldSponsored()` has a ledger-anchored simulated-hash fallback after missing/failed sponsor execution.
- `/api/relayer/outbound` derives a fake external-chain hash for non-Stellar destinations.

### UNSUPPORTED

- A completed, browser-verified Milestone 1B evidence set. The wallet integration is implemented but awaits manual Freighter sequences.
- Muxed invoice receive, merchant checkout and cross-chain user-funded settlement evidence.
- Verified Base Sepolia or Arbitrum Sepolia source authorization, CCTP burns, attestations or destination settlement.
- Three independent CCTP route executions with complete Iris, forwarder and destination evidence.
- A browser-verified passkey/WebAuthn smart-account transaction; the adapter is implemented but its manual ceremony and confidential registration remain pending.
- A browser-verified passkey-controlled merchant USDC settlement.
- Post-settlement chain balance refresh and source-transfer reconciliation.
- Adaptive dust-sweep execution, source-chain reconciliation and cross-chain partial-failure recovery.

### UNKNOWN

- Independent current deployment state and source verification of the reported `private_shield` contract.
- Browser proof performance under a real Freighter session and the final manual UX evidence.
- The exact final UX and recovery policy for a multi-source partial failure.
- Whether the current CCTP delivery can be composed with a confidential deposit without a separate user-authorized transaction; the implementation currently treats them as separate operations.

## Technical findings

### Contract and privacy

The custom contract stores a readable `shielded_amount` and updates one `BytesN<32>` commitment. It does not use `stellar-confidential`, Pedersen commitments, the official verifier registry, auditor registry, Noir/UltraHonk proofs or client-side opening recovery. Its tests call `env.mock_all_auths()`, so they do not demonstrate real wallet authorization.

The official OpenZeppelin v0.8.0 stack is feasible on Testnet and wraps SEP-41 assets, including SAC-compatible assets, but requires deployment and a client SDK. It hides balances and transfer amounts inside the wrapper, not addresses, timing, operation types, deposits, withdrawals or all graph correlation. Official auditors are account-scoped; selective disclosure is a separate event/recipient/nonce-bound off-chain proof layer.

### Addressing

The current frontend’s synthetic `M...` string is not a valid Stellar muxed account. It is not a muxed contract address and is not linked to the Soroban invoice mapping. Official Stellar documentation distinguishes `M...` muxed accounts from the newer `W...` muxed contract address type. Any implementation milestone must choose the correct type and use the SDK’s constructor/validator.

### CCTP

Circle’s current docs list Base Sepolia (domain 6), Arbitrum Sepolia (domain 3) and Stellar (domain 27) for standard CCTP USDC transfers. The exact Base and Arbitrum Testnet USDC contracts and Stellar `TokenMessengerMinter`, `MessageTransmitter` and `CctpForwarder` IDs are documented in `README.md`. `frontend/src/lib/cctp.mjs` and `frontend/src/lib/cctp-runtime.ts` construct the route. Historical P1/P2/Standard/private-only and Client A/B CCTP settlements are independently reconciled in `docs/SUBMISSION_TRANSACTION_LEDGER.md`; the current deployed browser interaction remains unverified. A valid new flow still needs source wallet signatures, source gas, burn, finality, Iris attestation, Stellar forwarder delivery and then a separate confidential deposit/state update.

### Payment execution and accounting

The legacy `/api/pay` implementation validated a merchant and sent native XLM from the configured sponsor, but Milestone 1B no longer exports that path: the route returns HTTP 410 before reading a request body or constructing a transaction. The `sources` values in the old UI were never authorization or proof of movement.

The old `handleBurnerPaid()` LocalStorage deduction path is restricted to the explicit sample simulator. Live confidential operations update only after a confirmed SDK receipt and a fresh chain/state recovery; no source-chain transfer or merchant settlement is implied.

### Recovery environment

- Free space was `9.7G` before cleanup and `12G` after deleting the verified regenerable repository `target/` directory. It is currently approximately `12G`.
- The active toolchain is rustup `1.101.0-aarch64-apple-darwin` with Cargo, rustfmt, clippy and `wasm32v1-none`; a dependency-free `cdylib` compiled to a valid WebAssembly module.
- No Cargo cache, rustup data, wallets or user files were deleted. The official SDK source and proof artifacts were preserved; its dependencies were restored from the lockfile for the live client workflow.

### Milestone 1 Testnet deployment evidence

- Verifier: `CDS2JS5WCLUZYLRJR4XUWJIARQNPNQ5UIE42OBPB3OIXFP5TL5W2C7GW`; deploy tx `417d6caec35a00d96d3d124db3c9bc4b716c32f8045cf175a0c68b9c1801068a`.
- Auditor registry: `CCZ75CJFVDQQAYBJY63VD4WY7N64NRMLWNYR4XKE77IZL4FAYZIYE7AL`; deploy tx `b5162edfce51c6f85fefa914193d91fa44b958b086cafe320bb8e8a122270288`; random auditor-key registration tx `ed871d07d52661d7f23de89b5b10ee682099ce7524e76e67549098652edda0db`.
- Factory: `CAZSW224WXM7547CETUPVWGP4HYB44TLG5QEBOFQ7XNJALWPEUNYMBIC`; deploy tx `00f6a30296727138a96051a56435e45af8d711d08caf98a431d7459742cef02c`.
- Allowlist: `CAYQKHJ2PP37Z6ADSD27I7O2Q2GACC2SCU6BPVFHVF76VIJTZLPCDACS`.
- Confidential USDC token: `CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW`; factory transaction `701f708dd700699738b6625023a3f38331011b09122b138de33f2486ba463a76`.
- Circle Testnet USDC SAC: `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.
- Alice and recipient2 have real USDC trustlines. Alice’s trustline transaction is `2e15c218c5a1cbd569581fd5ec25ce9cc83a0693b672118d2ecb0929dccf6052` in ledger `6450782`; recipient2’s trustline was accepted in ledger `6450885`.
- Alice’s Circle faucet payment is confirmed as `20.0000000 USDC`, transaction `28d30898af246f443fa2355c3391c9f573c1ea6345879d722b79de56bf639a43`, ledger `6451047`, with the exact verified issuer. The original script moved `0.5000000` USDC into the confidential token and later withdrew `0.1000000` USDC from recipient2; the raw unit values, not the prose labels, are authoritative.
- The six verifier VK registrations succeeded on the existing verifier: register `2a849f6ab42bb7bb8a48878237df30e0ca9ff0d5712de64f9e3ebc94941b9118` (ledger `6451171`), withdraw `d8a178446c32a0142dd015f6fe84d1bba735490c6cdbf7176c2f0a0fe9d6b535` (`6451172`), transfer `9580ed83aac0747b8cb7403d6afef1e48a4a4c33ef5ffef6d25ee77c5dfa09e5` (`6451173`), spender transfer `d8dc3f8f0e7353d3d613b1074532869613f798eaf9edcf53416b5d1201608036` (`6451174`), set spender `74082fbaf6b4451b50d87aea4167f74ea4529d429d9f7ddbd090c63e795cb3d5` (`6451175`), and clawback `0a88a6bd1574dc3da52f3985daf65b95f2d23a1f2dae72896833afed4d7b44ef` (`6451176`).

### Live holder-flow evidence

- Alice registration: `12a6d7d04afb80e0b880b131b9058b7eeae98f38bd0b7656251e03c1df75b7d8` · ledger `6451181`.
- Recipient2 registration: `dc401b27f062b538bddb99cd1cae45914791c969b03fb7032805071951a6b214` · ledger `6451183`.
- Alice deposited `0.5000000` USDC: `4b7b235fd68928b6f4cecd0b156429067e9314af54a2baee5df030f1b07163a0` · ledger `6451185`; Alice merge: `90ca5413c825a6f0b09215abcaacced2ac8125b505f5fef9952ef050d0bd9201` · ledger `6451186`.
- Alice transferred `0.2000000` confidential USDC to recipient2: `d2e62620bb050b2fd967a2fcc669e806fd2612a128e4ac3f0ced7f335f8783ab` · ledger `6451188`; Alice’s recovered spendable balance was `0.3000000` USDC.
- Recipient2 merge: `6ce71004b3ed9eb77975dfca2205ccbda46399ae96d9676aade1662b27afab88` · ledger `6451189`; recipient2’s recovered spendable balance was `0.2000000` USDC before withdrawal.
- Recipient2 withdrew `0.1000000` USDC publicly: `0d75df7ed9978b05dddef1c6c3f4c1246b62907439ada452dc9fcd6ed3f6c501` · ledger `6451191`; recipient2’s final confidential balance was `0.1000000` USDC.
- Public/backing accounting conserved 20 USDC: Alice public `20.0000000 → 19.5000000`, recipient2 public `0 → 0.1000000`, and the confidential token’s underlying SAC balance `0 → 0.4000000`. Both `StateEngine` event-recovery consistency checks passed. Register, transfer and withdrawal proofs were locally verified before submission. A one-byte-corrupted proof was rejected in simulation with error `3506`; no transaction was submitted for that rejection.

## Current blockers

### Superseded Checkpoint A controller investigation — ARCHIVED FINDINGS — 2026-12-26

The user explicitly stopped the custom payment-intent controller investigation. The same-account confidential route is not treated as a product blocker: it is the shortest supported workflow with the currently deployed official infrastructure, and customers are not required to create or manage an additional settlement identity. The experiment remains as a record of what the rejected controller design could and could not enforce; it is not a requirement for Pay Privately completion.

The feasibility trace found no existing safe component that can be composed into the proposed non-custodial controller:

- Circle's Stellar forwarder is publicly callable and atomically forwards minted USDC to one hook recipient; it does not enforce merchant, destination, amount, expiry, nonce or completion semantics. See the [official CCTP Stellar contract reference](https://developers.circle.com/cctp/references/stellar-contracts).
- The deployed OpenZeppelin Confidential Token requires the addressed owner to authorize `deposit`, `merge`, `confidential_transfer` and `withdraw`. Its `confidential_transfer_from` spender path is a capped delegation, not a merchant/destination-bound payment intent. See the [official Confidential Token operations](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/operations) and [spender model](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/spenders).
- The pinned Smart Account Kit exposes one `executeAndSubmit(target, method, args)` execution per transaction. Its built-in spending-limit policy limits amount over a ledger period, but does not bind the exact merchant, destination chain, CCTP message, unique payment nonce or completion state. Soroban authorization entries cannot be reused across asynchronous CCTP attestations.

No production controller was added, no contract was deployed, and no new financial transaction was submitted for that investigation. The implementation proceeds with ordinary protocol authorization, public-call relaying where available, duplicate-payment prevention and recoverable stage persistence.

### Checkpoint A — confidential-token boundary experiment — ARCHIVED — 2026-12-26

The smallest local Soroban experiment is in [`contracts/src/payment_intent_boundary.rs`](contracts/src/payment_intent_boundary.rs). It uses a controller-shaped contract call and a mock with the same relevant confidential-token method shape, then inspects the actual Soroban authorization tree:

- One owner authorization reaches the controller and its nested confidential-token call in a single invocation tree. This establishes that a customer need not repeatedly authorize the nested operation during the same submitted call.
- The controller's intended amount is present only in its own authorization arguments. The nested confidential-transfer boundary receives only `from`, `to` and proof data; changing the intended amount leaves the nested public call shape unchanged.
- If the owner retains the confidential balance, the owner can also invoke `confidential_transfer` directly, with an authorization tree that contains no controller. A controller that merely observes or schedules the owner's balance cannot prevent that bypass.
- Therefore the controller cannot enforce that a client-generated confidential transfer moved exactly the intent principal or stayed below a fee ceiling using the deployed token API alone. The spender path has the same limitation for this purpose: it is a capped delegation, not an intent-bound merchant/destination authorization.

This experiment is retained as test-only evidence and is not part of the product architecture. It does not block the supported route because Tacenda is not attempting to govern how the customer spends their own confidential balance. The exact next action is the focused manual Pay execution: approve the external source transactions and required Stellar confidential/outbound operations, then reconcile the merchant receipt without repeating any confirmed stage.

### Existing in-flight Base payment — read-only reconciliation — 2026-12-26

- Circle Iris currently reports the original Base burn `0x175f9827eed3d322694ed38cb76aa1944f112b76a00e6f6716eeaa29a8f4934c` as `complete`, with destination mint `e698a3cb76ee2fc61a9ba0935089a7da93fcda137faf3014f67ae5dfbebdcce9`.
- Soroban RPC reports `e698…` (`6460447`), `5bc…` (`6460450`) and `7a…` (`6460458`) all `SUCCESS`. Michael's C address currently has `1,000,000` SAC units (`0.1000000` USDC) at latest verified ledger `6461058`.
- A read-only TokenMessengerMinter event scan found no outbound burn for the specified Arbitrum merchant. The payment remains at the public Stellar C-address; no burn, mint, deposit, withdrawal, payout or duplicate recovery was repeated.

### Confirmed Base burn recovery evidence — 2026-12-26

- Read-only verification of Base Sepolia burn `0x175f9827eed3d322694ed38cb76aa1944f112b76a00e6f6716eeaa29a8f4934c` confirmed block `77006410`, successful `depositForBurnWithHook`, source payer `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`, amount `100000` USDC units (`0.100000`), Stellar destination domain `27`, Standard finality `2000`, and the existing `CAFABPPK64ISPHIUVSVBSI4WAAIDR2UU65PK4HBVHTMIXLECOIO7WYOF` hook recipient.
- Circle Iris Testnet returned `complete` with attestation and message present. The message nonce is `0x97decbdd37c2fc9f0f5964691394759f867d87ffcd9d626773fb7482184bb3e1`; the attested fee is `0`.
- Browser recovery initially read the wrong Iris shape (`message.decodedMessageBody`). Iris returns `message.decodedMessage.decodedMessageBody`; the shared parser now supports the actual nested format and keeps CCTP amounts in six-decimal integer units. The production recovery function was exercised read-only against this hash and returned `0.100000` USDC with `attestationStatus: complete` and `isNonceUsed: false`.
- Read-only Soroban simulation of Stellar `MessageTransmitter.is_nonce_used` returned `false`; no mint, deposit, withdrawal, settlement or duplicate burn was submitted.
- The Pay UI now has a targeted “Resume a confirmed CCTP burn” recovery action. It validates the source receipt, Iris payload, Stellar recipient, exact amount, nonce and nonce usage before persisting the existing burn for resume. Michael must still provide/confirm the intended merchant fields and authorize the Stellar forward/deposit and subsequent merchant settlement.

### Reconciled recovered payment and outbound burn blocker — 2026-12-26

- Read-only Soroban RPC reconciliation marked all three reported Stellar transactions `SUCCESS`: `e698a3cb…` ledger `6460447` (`mint_and_forward`), `5bc7669e…` ledger `6460450` (confidential `deposit`), and `7a161e45…` ledger `6460458` (confidential `withdraw`). No outbound `deposit_for_burn` transaction was submitted.
- The USDC SAC read-only state is `1,000,000` local units on Michael’s C-address, `decimals() = 7`, and allowance to the Circle Stellar `TokenMessengerMinter` is `0`. A targeted SAC `transfer_from` simulation with that zero allowance reproduces `HostError: Error(Contract, #9)`. This is the allowance boundary reached by CCTP’s `deposit_for_burn`, not a confidential-proof or registration failure.
- The production path now checks/requests an exact short-lived SAC allowance, converts the requested six-decimal CCTP amount and fee to Stellar’s seven-decimal local units before calling `deposit_for_burn`, and persists the confirmed withdrawal hash so resume cannot repeat it. The fee-only relayer allowlist now admits only SAC `approve` for this configured route.
- Targeted verification passed: `npm run test:cctp`, `npx tsc --noEmit --incremental false`, and `git diff --check`. No transaction, deployment or full suite was run.

### Existing 0.13 USDC outbound attestation recovery — 2026-12-27

- Read-only Soroban verification marked the reported outbound sequence successful: `fadeba6f…9266` is the SPP withdrawal of `1,300,000` seven-decimal units (`0.1300000` USDC) to the payout G-account, `b3e2b536…b6fe` is the exact `1,300,000`-unit SAC allowance to Circle's Stellar `TokenMessengerMinter`, and `785323d6…8b23` is the successful `deposit_for_burn` to Base Sepolia domain `6` for `0.130000` USDC with the original merchant mint recipient.
- Circle Iris accepts the confirmed Stellar burn under source domain `27` as the unprefixed 64-hex hash and returns `complete`, with destination domain `6` and the original Base merchant recipient. The payout identity's current USDC balance is `0.0000000`, and the merchant's current Base Sepolia USDC balance is `0`; no destination mint has been submitted by the failed resume.
- Root cause: the resume guard and shared Iris helper required an EVM-style `0x` prefix for every source hash. Soroban returns Stellar transaction hashes without that prefix, so the confirmed burn was rejected before the Iris request. `normalizeCctpSourceTransactionHash` now keeps strict `0x` validation for EVM domains and sends Stellar domain `27` hashes without `0x`.
- Targeted verification passed: normalization checks, the patched Iris request for `785323d6…8b23` (`complete`), `npm run test:cctp`, `npx tsc --noEmit --incremental false`, and `git diff --check`. No transaction, mint, retry, or duplicate stage was submitted.

### Existing 0.13 USDC destination mint — 2026-12-27

- The configured destination endpoint was reached, but its `receiveMessage` simulation failed locally before RPC submission because the Base `MessageTransmitter` constant had invalid mixed-case checksum casing. Viem reported `Address ... is invalid`; no destination transaction was created by that failed request. Two stale Next dev listeners were also present on port 3001; the IPv4 listener was responsive and the IPv6 listener did not answer short HTTP probes.
- The relayer now lowercases this fixed contract ID at the viem boundary in [`frontend/src/app/api/relayer/cctp-destination/route.ts`](frontend/src/app/api/relayer/cctp-destination/route.ts). Read-only simulation then returned `true`, with relayer `0xfEDAa7982C5F42095CD0599A6EB62df4349e0d91`, `0.001` ETH, estimated gas `174197`, and required gas `1045182000000` wei.
- The existing Iris message was submitted exactly once through the configured local relayer. Base Sepolia destination transaction: `0xb58561f4cf2f837f13e07799be7ede0cae2cbaef54ac446f51feb9a9f7c6a84d`, block `77238347`, status `success`, gas used `171667`. The merchant balance is `130000` USDC base units (`0.130000`), and re-simulating the same message now reverts `Nonce already used`.
- This is direct relayer settlement evidence, not a successful browser/UI submission. No source funding, SPP deposit, withdrawal, allowance or Stellar burn was repeated. The browser may retain its stale “Resuming” state because the destination hash was created outside that UI request.

1. Milestone 1B still requires browser persistence/reload evidence, remaining targeted negative cases, at least three independent successful live executions with varied conditions, and browser network-panel confirmation. Test 3 is now independently reconciled read-only, but its browser persistence evidence is not recorded here.
2. CCTP needs manual wallet authorization and testnet funds before source burns, attestations, forwarder delivery and destination mint can be verified. Passkey setup now needs the user's WebAuthn ceremony and confidential registration authorization; no administrator admission is required. The Receive invoice route, transaction-specific disclosure, adaptive dust-sweep execution and partial cross-chain recovery remain incomplete.

## Recommended next milestone

## Milestone status

- **Milestone 0 — Development Environment: COMPLETE.** The narrow `libgit2` repair restored Cargo and the existing contract suite passes.
- **Milestone 1 — Official Confidential Tokens Foundation: COMPLETE.** The official v0.8.0 architecture, SDK, artifacts, WASM build, verifier-key registry, Testnet deployment, user-funded `0.5000000` USDC deposit, `0.2000000` USDC proof-backed confidential transfer, `0.1000000` USDC withdrawal, event recovery, invalid-proof rejection and backing-asset conservation are verified. It is the Stellar privacy core for the corrected cross-chain product.
- **Milestone 1B — Frontend wallet integration: PARTIAL.** Browser identity recovery, passphrase rejection/unlock, two confidential transfers, two merges and one withdrawal are evidenced on Testnet. Browser deposit, persistence/reload, remaining negative checks, repeatability and simulator network-panel evidence remain outstanding.

## Recommended next milestone

Complete the manual evidence matrix in `TESTING.md`, then manually verify the shortest Base/Arbitrum → Stellar confidential → merchant route with user wallet authorization. Do not claim cross-chain privacy or merchant settlement until three independent executions, stage-by-stage reconciliation and the privacy graph review are recorded.

### Main application SPP Vault integration — IMPLEMENTED, browser balance check pending — 2026-12-28

- The main `Vault` tab previously rendered only `ConfidentialWalletPanel`, the legacy OpenZeppelin Confidential Token wallet. It did not open the existing SPP client, read SPP notes or feed SPP balance into the main header/Pay flow.
- The main application now renders `SppVaultPanel` as the primary Vault. It unlocks the saved encrypted SPP funding identity, requires the verified note owner `GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX`, unlocks an already-saved payout identity, opens the existing configured SPP pool, calls explicit `sppSync`, then reads `sppBalance` and `sppNotes`. It has no identity-creation or registration-transaction path.
- The SPP balance is now the main `vaultBalanceUsdc` source for the header and Pay Privately. Pay's SPP preparation/readiness gates use the unlocked SPP Vault access instead of requiring the legacy confidential-token runtime. The legacy panel remains preserved under `Legacy Confidential Token wallet (separate)` for recovery and legacy route compatibility.
- Targeted checks passed: `npm run test:spp` (`6/6`), `npx tsc --noEmit`, `npm run build`, `git diff --check`. The restarted single dev server returned HTTP `200` for `/` and `/receive-test`; its served page chunk contained `SPP Private Vault`, `Unlock SPP Vault` and `Legacy Confidential Token wallet`.
- No browser storage, encrypted identity, OPFS record, note, recovery record or transaction was modified. The previously reconciled two receiving deposits imply `0.4998000` USDC across two checked SPP notes, but this environment has no attached Chrome profile, so the live UI unlock/balance display remains a manual browser verification gate rather than claimed browser evidence.

## Official references

- [Stellar Hacks — Full Orbit details](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail)
- [Stellar muxed accounts and muxed contract addresses](https://developers.stellar.org/docs/build/guides/transactions/pooled-accounts-muxed-accounts-memos)
- [OpenZeppelin Confidential Token](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/confidential)
- [OpenZeppelin Confidential Token Testnet SDK walkthrough](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/build-with-the-sdk)
- [OpenZeppelin auditing](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/auditing)
- [OpenZeppelin selective disclosure](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/selective-disclosure)
- [Stellar Smart Account Kit](https://github.com/stellar/smart-account-kit)
- [Circle CCTP supported blockchains](https://developers.circle.com/crosschain-transfers/supported-blockchains)
- [Circle CCTP on Stellar](https://developers.circle.com/cctp/references/stellar)
- [Circle CCTP Stellar contracts](https://developers.circle.com/cctp/references/stellar-contracts)

### Isolated LayerZero XLM gas-station PoC — PARTIAL / approval-gated — 2026-12-29

The immediate gas-station investigation is isolated under
[`poc/layerzero-gas-station`](poc/layerzero-gas-station). It does not change the
Tacenda frontend, wallet state, browser storage, approved CCTP route or
historical receipts.

- The live LayerZero registry reports ACTIVE Stellar Testnet EID `40600`,
  Arbitrum Sepolia EID `40231`, and Base Sepolia EID `40245`, with current
  Endpoint V2, ULN, Executor and active DVN entries recorded in the PoC
  evidence file.
- A read-only Soroban simulation against the public upstream Postcard OApp
  accepted a Type-3 `lzReceive` + `lzNativeDrop` option. A `0.0005 ETH` drop
  quoted at `101852689` stroops (`10.1852689 XLM`); `zro_fee` was `0`.
- The isolated Stellar source OApp passes host `cargo check` against the pinned
  LayerZero monorepo revision `b013ffef`; the isolated EVM destination OApp
  compiles with pinned LayerZero/OZ packages. The required `wasm32v1-none`
  target was unavailable locally, so a release WASM build remains pending.
- No deployment, peer configuration, account funding, XLM send, LayerZero
  delivery, native ETH drop or USDC transaction has been broadcast.
- The protected SPP note-owner address is excluded. A separate public
  `deployer` alias (`GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5`)
  has a read-only Horizon balance of `19,987.3378409 XLM` and is a candidate
  source gas identity, subject to the consolidated approval.

The route is credible but not complete. Before any broadcast, obtain one
consolidated approval naming the separate Stellar gas account, fresh zero-ETH
Arbitrum recipient, destination OApp, exact XLM/ETH limits, USDC amount and
recovery boundaries. The detailed evidence and commands are in the isolated
PoC directory.

### LayerZero PoC authorized-run checkpoint — stopped before payment — 2026-12-29

The bounded execution request was processed through the safe preflight boundary.
A disposable Arbitrum Sepolia wallet was generated at
`0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50`; its local key is Git-ignored with
directory mode `0700` and file mode `0600`. Read-only Arbitrum state at block
`0x14663728` showed exactly `0 ETH` and `0 USDC` for that recipient. The approved
source `0x532647B5E7a59F53f531e0e2ae793db96C2aff98` showed `0.0099832161357715
ETH` and `18.797066 USDC`.

The existing funded-wallet signer is unavailable in this session. The only
local EVM key is the distinct, unfunded CCTP destination-relayer identity
`0xfEDAa7982C5F42095CD0599A6EB62df4349e0d91`; it was not used as a substitute.
Per the authorized stop conditions, no USDC transfer, LayerZero quote for the
fresh recipient, XLM send, LayerZero message, native drop, or final USDC
transfer was submitted. Evidence remains in
[`poc/layerzero-gas-station/evidence/route-verification-2026-12-29.md`](poc/layerzero-gas-station/evidence/route-verification-2026-12-29.md).

### LayerZero PoC resumed-run checkpoint — recipient funding mismatch — 2026-12-29

The user reported manually funding the existing recipient with `0.001000 USDC`.
Independent reads at Arbitrum Sepolia heads `0x14663ee3` (PublicNode) and
`0x14664130` (official Arbitrum RPC) both returned exactly `0 ETH` and `0 USDC`
for `0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50`. A recent 500,000-block
native-USDC `Transfer` scan found no incoming event. The exact return-call
preflight reverted with `ERC20: transfer amount exceeds balance`; no transaction
was signed or submitted.

The Stellar `deployer` alias was independently resolved to
`GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5`. A local offline
signature probe over a read-only built envelope succeeded, without broadcasting
or spending XLM. The prior `10.1852689 XLM` native-drop quote was not refreshed,
because the recipient-funding gate failed first. The proof remains **PARTIAL**;
no LayerZero GUID, Stellar transaction, native delivery or return transfer
exists.

### LayerZero PoC Test A — fee-cap stop before broadcast — 2026-12-29

The preparatory USDC dependency was removed from the native-drop test as
authorized. A final official Arbitrum Sepolia read at block `0x14664b9f`
confirmed the recipient `0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50` still held
exactly `0 ETH`. The existing upstream OApp peer, Arbitrum Endpoint V2,
receive library, one-required LayerZero Labs DVN and registry executor were
verified read-only; detailed values are in the PoC evidence file.

The fresh exact-recipient quote was `103378424` stroops (`10.3378424 XLM`),
with `zro_fee = 0`. Exact send simulation reported a `157678528`-stroop
Stellar transaction fee (`15.7678528 XLM`, including `100` stroops inclusion
fee). The paid path would therefore cost `26.1056952 XLM`, above the approved
`20 XLM` maximum. The fee stop was honored: no signing, broadcast or resend
occurred, and actual XLM expenditure is `0 XLM`.

Test A is **PARTIAL / NOT EXECUTED DUE TO FEE CAP**, not a native-delivery
failure. There is no actual Stellar hash, LayerZero GUID, destination
execution hash or ETH receipt. Test B — spending previously gas-blocked USDC —
is **PENDING** and remains independent. Evidence:
[`poc/layerzero-gas-station/evidence/route-verification-2026-12-29.md`](poc/layerzero-gas-station/evidence/route-verification-2026-12-29.md).

### LayerZero PoC Test A — native ETH delivery PASS — 2026-12-29

The approved total cap was increased to `50 XLM`. The final quote remained
`10.3378424 XLM`, and exact-envelope simulation proposed a total of
`26.2188395 XLM`, so the single authorized broadcast proceeded.

Stellar transaction
[`21c4dc885144dd91f8e394d80d3dd42ac12ca355794edf14b8437488f89a6a94`](https://stellar.expert/explorer/testnet/tx/21c4dc885144dd91f8e394d80d3dd42ac12ca355794edf14b8437488f89a6a94)
was successful on ledger `6509370`. Actual charged fee was `13.8099724 XLM`:
`13.8099624` resource plus `0.0000100` inclusion. The LayerZero native fee
was `10.3378424 XLM`, for actual total source expenditure `24.1478148 XLM`.
The proposed fee allocation exceeded the charged fee by `2.0710255 XLM`,
which was refunded/unused.

LayerZero GUID:
`b4aa2ce74855ab895bc49f9a1719131e5c1a514553039cdd0a1834c81318ca8c`.
The destination OApp execution succeeded in
[`0x28195695586b18f5174e6eb8fa5260af67010447c207aea38e3ff7fb745f875d`](https://sepolia.arbiscan.io/tx/0x28195695586b18f5174e6eb8fa5260af67010447c207aea38e3ff7fb745f875d),
and the native-drop transaction succeeded in
[`0xc4d64ece171d710c65da46ebc948ac953b073c1ede0f98cb714cfa341e1c24c2`](https://sepolia.arbiscan.io/tx/0xc4d64ece171d710c65da46ebc948ac953b073c1ede0f98cb714cfa341e1c24c2).

Official Arbitrum RPC reads independently verified the recipient at exactly
`0 wei` immediately before the drop and exactly `500000000000000 wei`
(`0.0005 ETH`) at and after the drop. Test A is **PASS**. Test B remains
**PENDING** and was not attempted.

### LayerZero PoC final feasibility benchmark — 2026-12-29

The final read-only benchmark preserved Test A as **PASS** and found the
recipient still at exactly `0.0005 ETH` and `0.000000 USDC` on Arbitrum
Sepolia. The intended USDC return call still reverts with
`ERC20: transfer amount exceeds balance`; no Test B transaction was signed or
repeated. Exact funding instructions and all read-only estimates are in
[`poc/layerzero-gas-station/evidence/feasibility-benchmark-2026-12-29.md`](poc/layerzero-gas-station/evidence/feasibility-benchmark-2026-12-29.md).

The benchmark measured a direct Arbitrum ETH transfer at `21,166` gas and
`0.00000042332 ETH`, versus the recorded LayerZero Test A source debit of
`24.1478148 XLM` for `0.0005 ETH`. A drop-only option relying on the verified
enforced `500,000` `lzReceive` gas quoted `10.1852521 XLM`, lower than the
full redundant option's `10.3378298 XLM`; this is an optimization candidate,
not a new delivery proof. The observed Testnet debit is not within a 10%
premium of the cheapest self-funded direct transfer, and mainnet economics
remain unverified because no mainnet OApp pair is deployed in this project.

The isolated custom OApp build status in this older checkpoint is superseded
by the resource-fee investigation below.

### LayerZero resource-fee investigation and refill benchmark — 2026-12-29

No new LayerZero message or Test A repeat was performed. The successful
transaction envelope and v4 Soroban metadata were decoded read-only. The
`13.8099624 XLM` resource charge is correct: non-refundable resource fee was
`0.0064113 XLM`, refundable resource fee was `13.8035511 XLM`, and the metadata
reports `13.8031028 XLM` of that as rent. Six archived footprint entries were
declared and their TTLs were restored/extended; the proposed `15.8809879 XLM`
resource allocation refunded `2.0710255 XLM`. This explains the apparent
582-fold gap from the current simulation floor. The historical envelope
re-simulated against the warmed current state at `0.0031138 XLM`; five fresh
drop-only simulations returned `0.0030958 XLM` each. These are state-dependent
floors, not universal first-use budgets.

Fresh read-only drop-only quotes/simulations for `0.000005`, `0.00001`,
`0.000025`, `0.00005` and `0.0001 ETH` returned respectively `0.4611647`,
`0.5593879`, `0.8540575`, `1.3451734` and `2.3274053 XLM`; every requested
amount was accepted. A positive `1 wei` quote was also accepted, but the
smallest practical refill is `0.000005 ETH`. With a 20% destination gas
margin, the measured estimates support 3/6/16/33/66 ordinary USDC transfers
or 1/2/6/13/26 approval-plus-CCTP-burn sequences. Full details are in
[`poc/layerzero-gas-station/evidence/resource-fee-investigation-2026-12-29.md`](poc/layerzero-gas-station/evidence/resource-fee-investigation-2026-12-29.md).

The manual benchmark found a live public ChangeNOW minimum of `1.6968831 XLM`
for XLM→ETH on Arbitrum. Amount-specific estimates required an API key;
SimpleSwap's range/estimate endpoints likewise returned `401`, so no exact
exchange output or fee was fabricated. The isolated custom Stellar OApp now
**COMPILES** with official rustup `1.101.0` and `wasm32v1-none` (WASM SHA-256
`59325cbba40c3f209efb34e3ca4e47c2f8b087f662f1d497cfc1a7d3ed38bac9`); the EVM
OApp also compiles. No deployment occurred. Frontend integration is **NO-GO**
until resource/rent preflight is state-aware; Test B remains **PENDING**.

### LayerZero state-aware gas-station preflight — 2026-12-29

Status: **IMPLEMENTED, 18/18 DETERMINISTIC TESTS PASS — LIVE EXECUTION NO-GO / NO TRANSACTION**.

The isolated PoC now has `scripts/state-aware-preflight.mjs`. It obtains a
fresh `quote_postcard`, builds the exact upstream `send_postcard` envelope,
calls Soroban `simulateTransaction`, inspects `minResourceFee`, resource
limits, footprint counts and RPC `stateChanges`, accounts for a separate
`restorePreamble` transaction when returned, checks available XLM above the
classic reserve, and binds quote/simulation data to the source, destination,
amount, payload, options, route and ledger. It never signs, broadcasts,
restores, deploys or resends.

The current live read-only run for the existing upstream route returned quote
`10.1852689 XLM` at Soroban ledger `6511043`, minimum resource fee
`0.0031001 XLM`, `13,086,723` instructions, `288` disk-read bytes, `1,184`
write bytes, a `34` read-only / `5` read-write / `0` archived-entry footprint,
five updated state changes and no restoration preamble. The source had `19,963.1900261 XLM` and
`19,962.1900261 XLM` above its calculated `1 XLM` classic reserve. Expected and
maximum allocated total before unknown TTL/rent were both `10.1883790 XLM`,
inside the supplied `50 XLM` cap. The preflight nevertheless returned **NO-GO**
because this RPC response has no explicit TTL field and the boundary is
required to fail closed when restoration/extension cannot be bounded.

Regression coverage is `18/18` and includes warm, archived/restoration,
explicit TTL extension, high-rent evidence fixture, insufficient reserve,
unknown RPC, stale quote, fee increase, recipient/amount drift, duplicate
submission, pending delivery, delivered-without-native-credit and mainnet
rejection. The successful Test A resource fixture records `13.8099624 XLM`
resource charge, `13.8031028 XLM` rent and six archived entries. The exact
evidence and deployment plan are in
[`poc/layerzero-gas-station/evidence/state-aware-preflight-2026-12-29.md`](poc/layerzero-gas-station/evidence/state-aware-preflight-2026-12-29.md).

Custom Stellar/EVM OApps remain compiled and undeployed. Proposed next plan:
fresh recipient, emergency `0.000005 ETH` drop, and a provisional hard ceiling
of `50 XLM` inclusive of deployment/configuration plus the first drop, pending
read-only deployment-fee simulation and explicit approval. Custom deployment
is **NO-GO**; Test A remains accepted **PASS** and Test B remains **PENDING**.

### LayerZero revised native-value deployment and exact-once proof — 2026-12-29

Decision B was deployed and verified on Testnet. The existing Stellar OApp was
reused; its peer was updated to the revised EVM receiver, and the source sent
one ABI `(recipient, amountWei)` message with a value-bearing `lzReceive`
option. The finalized source transaction is
`958b02b6b1658b4ed842bad64c6c48c7fba13771e1e6da6fc0e04f6f2c938bb4`; the
LayerZero GUID is
`0xf2267a450a124a62e62603accd3b61e1d5a1e1d2f8cb76bcc7e3fea6bda049eb`; and
destination execution is
`0x8c847cf896dfb9fad0a18f49897e877c53e2e50ffcad3c5790d9b7e325c38e85`.

The revised receiver is
`0xac83db8225735b98fbaaefe8a4d69c66cab55bbe`. It recorded the GUID once,
forwarded exactly `5,000,000,000,000 wei`, and left the fresh recipient at
exactly that balance. LayerZero reports `nativeDrop = N/A`; six observations
over 30 seconds found one receiver event and no additional credit. The
original nativeDrop duplicate remains a historical **exact amount FAIL / exact
once FAIL** and was not repeated.

Actual incremental expenditure was `0.4783912 XLM`, leaving `34.2912387 XLM`.
Conservative Arbitrum expenditure including recipient credit and Executor gas
was `0.000077013560646 ETH`, leaving `0.000024779429354 ETH` of the remaining
authorized ceiling. The detailed checkpoint is
[`poc/layerzero-gas-station/evidence/native-value-exact-once-deployment-2026-12-29.md`](poc/layerzero-gas-station/evidence/native-value-exact-once-deployment-2026-12-29.md).

Gas Station status: **GO for experimental Testnet frontend integration**.
This does not certify production, mainnet economics, or the rejected
nativeDrop mechanism. The original custom nativeDrop exact-amount and
exactly-once proof remains **FAIL** because upstream Executor behavior
performed duplicate native credits; the revised native-value path is **PASS**
with exactly `0.000005 ETH` received once. Mainnet economics are unverified.
Frontend integration has **not started**. Test B USDC spending remains
**PENDING** and non-blocking. Public Gas Station transactions must use a
customer-controlled public Stellar funding identity; protected SPP identities
must never fund them.

Checkpoint verification commands:

```sh
npm run compile:evm --prefix poc/layerzero-gas-station
(cd poc/layerzero-gas-station/contracts/evm && forge test --use solc --offline -vv)
npm run test:preflight --prefix poc/layerzero-gas-station
git diff --check
```

## Latest Gas Station authorization diagnosis — 2026-12-30

The repeated `The reviewed Gas Station contract call changed` error is now
confirmed as an XDR type-comparison bug, not a changed call. The reviewed
operation exposes the source OApp as `ScAddress` (`scAddressTypeContract`),
while validation compared it with `new Address(sourceOApp).toScVal()`
(`scvAddress`). A decoded local reproduction found the source account,
destination EID, payload, options and MessagingFee map byte-for-byte equal;
only that address comparison rejected the valid operation. Validation now uses
`toScAddress()` and keeps exact XDR comparison for all five arguments,
function, source, recipient, amount and route.

Fee validation now uses an explicit upper-bound invariant: quote components must
reconcile to expected expenditure, the displayed maximum cannot be lower than
expected and the actual transaction total cannot exceed that maximum. Quotes
still set maximum equal to expected because the reviewed envelope is signed
directly, LayerZero's native fee is exact and no safe arbitrary overpayment or
default 1% allowance has been established. Gas Station regression is now
`11/11`, including the ScAddress/ScVal distinction, security-field drift and
over-maximum rejection. No customer signature or broadcast occurred; resume
with one fresh Ready quote and one `Authorize Stellar refill` click.

## Integrated quote-to-signing audit — 2026-12-30

The repeated maximum-expenditure error had a second, distinct cause. Quote
preparation calculated `resourceFeeStroops` from the earlier
`simulateTransaction.minResourceFee`, but authorization read the resource fee
embedded in the later `prepareTransaction` envelope. Soroban preparation can
change that value by a few stroops. With maximum deliberately equal to expected,
the validator correctly rejected the prepared transaction rather than silently
overcharging the customer.

The authoritative calculation now uses the final prepared envelope throughout:
`LayerZero native fee + ZRO fee + prepared Soroban resource fee + 100-stroop
inclusion fee`. The prepared transaction's total fee is independently required
to equal `resource fee + inclusion fee`; no fee is double-counted and no unit or
rounding conversion is used. The same shared calculation is used to populate
the quote, display expected/max, validate the unsigned envelope and compare the
wallet-returned transaction body.

A live read-only Testnet regression prepared and validated a fresh unsigned
envelope at ledger `6528729`:

- native fee: `4,613,540` stroops;
- ZRO fee: `0`;
- prepared resource fee: `67,496` stroops;
- inclusion fee: `100` stroops;
- calculated and displayed maximum: `4,681,136` stroops;
- difference: `0` stroops;
- signing boundary reached: yes; broadcast: no.

The same regression rejected changed recipient, amount, source account, route
contract and expenditure above the maximum, while accepting an explicitly
larger cap only when the actual prepared envelope remained below it. No 1%
allowance is enabled by default.

### Ordinary-customer Arbitrum refill reconciled — 2026-12-30

The real browser refill completed for the ordinary Varial/Freighter customer
`GBYKY6SZVDJGNTJ7P6UVY3JI3AE3S7QMH6L5PK36RDQ3RLXFY2HBLJWM` and OKX destination
`0x41ffcd1ec27bb20cdac68e0973720c8cb23d0605`. Independent public reads confirm
source `b0c81188236624c1cc3ad965f1c1cf74afae6ccfbf1d32a9756ff713a7408cc2`,
GUID `0x13fc682e2a51df3153defe90deb1170c2c6d02f72d3d3199205266690c344b9e`,
destination `0x19050b255dc7e2d769afc176c12a1649fc83a8b253d16cbfec695bee82996b96`,
one matching receiver event, `consumedGuid == true`, exact recipient delta
`5,000,000,000,000 wei`, and zero receiver balance. Actual XLM expenditure was
`9,942,448` stroops (`0.9942448 XLM`): native fee `4,613,540`, actual Soroban
resource fee `5,328,808`, inclusion `100`. The `1.0735956 XLM` maximum was
`4,613,540 + 6,122,316 + 100`; the `793,508`-stroop difference was unused
Soroban fee headroom, not a duplicate charge.

The post-refill Pay warning was confirmed stale state. Return-to-Pay now clears
only the cached operation-scoped gas eligibility and preflight result; the
preserved draft and wallet bindings remain intact, and the next explicit review
performs a fresh gas check. Relevant integration regression is `12/12`, gas
preflight `7/7`, UI/Pay/related regression subset `26/26`, and TypeScript
passes. Merchant settlement was subsequently independently reconciled and is
documented below as ordinary-customer acceptance **PASS**.

## Ordinary-customer Arbitrum merchant settlement — 2026-12-30

The resumed Standard Pay transaction completed through the connected OKX
wallet after the customer-funded refill. Independent Arbitrum Sepolia reads
confirm the native Circle USDC transfer
`0x468ee9c02e5eb130a415b348264103999a869474bb271af6581b281d594033ef`:
receipt status `0x1`, sender
`0x41ffcd1ec27bb20cdac68e0973720c8cb23d0605`, merchant
`0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4`, and raw amount `250000`
(`0.250000 USDC`). The merchant moved from `0` to `250000` base units; the
customer USDC balance is `0` after settlement.

The customer paid `1,280,826,470,000 wei` (`0.00000128082647 ETH`) in actual
Arbitrum gas. The customer ETH balance moved from the verified refill balance
`5,000,000,000,000 wei` to `3,719,173,530,000 wei`; no second refill was
started. This closes the ordinary-customer Arbitrum contextual Pay milestone
as **PASS** for the browser workflow: Varial authorized the Stellar refill,
OKX authorized the Standard merchant transfer, the exact native gas delivery
was independently reconciled, and the exact USDC merchant delta was verified.

## Transaction feedback correction — 2026-12-30

The missing success message was a lifecycle bug. Completion was correctly
archived to Activity and persisted as the active completed record, but an
immediate effect cleared the Pay composer before rendering a customer-facing
result. A shared `TransactionConfirmationModal` now keeps verified success
visible until the customer chooses `View receipt` or `Done`. It displays the
amount, asset, recipient, destination, payment type, available fee data and
expandable transaction links/details. `View receipt` opens Activity; `Done`
returns to a clean composer only after the receipt has been communicated.

Standard Pay, Private Pay and Private Vault withdrawal use the same Pay
confirmation boundary. Verified Receive shielding and Gas Station exact-native
delivery use the same shared modal; pending and failed states remain explicit
and recoverable in their existing progress surfaces. Activity continues to
load completed and recoverable records from browser storage and now links to
persisted explorer URLs where available.

Verification: transaction-feedback `4/4`, Pay `6/6`, UI workflow `8/8`,
receipt `2/2`, Receive `4/4` plus request `6/6`, Gas Station integration
`12/12`, live unsigned envelope `1/1`, CCTP `10/10`, TypeScript, production
build, local HTTP health `200`, and `git diff --check` passed. The live
envelope test reached the signing boundary with `broadcast:false`. No
browser storage, wallet identity, contract or route configuration was changed.

## Checkpoint state — Arbitrum customer acceptance complete — 2026-12-30

The ordinary-customer Arbitrum contextual Pay workflow is **PASS** and is
ready to checkpoint: Varial/Freighter authorized the XLM-funded refill,
LayerZero delivery was independently reconciled as exact-once, OKX authorized
the resumed Standard Pay transfer, and the merchant received exactly
`0.250000 USDC`. The shared verified transaction confirmation surface is now
in place and the completed receipt remains available through Activity.

This checkpoint does not begin BNB customer acceptance, gasless research,
Solana implementation, or any further route work. Those remain separate
future milestones. The current branch still contains unrelated staged and
unstaged contract, research and implementation changes; they are intentionally
excluded from this checkpoint.

## Mandatory UI dimensions and retry reliability correction — 2026-12-31

The Pay workspace now follows the approved exact dimensions: 60vw from 1280px,
85vw from 1024px to 1279px, and 16px CSS margins below 1024px. Header and
workspace share the same container. Pay uses a 3:2 split with a 12px gap. The
review modal is 75vw, max 1120px, max-height `calc(100dvh - 48px)`, with one
desktop summary row, a full-width recipient row, aligned source allocations,
side-by-side network authorization and a persistent action footer.

Gas retry now clears the failed operation-scoped plan, waits for the allocator
to restore the exact sources, starts one fresh read-only review, times out
fail-closed after 45 seconds and releases stale/cancelled guards. Locked private
payments use the saved Vault unlock interface inside the payment preparation
modal and resume the same draft after successful unlock without authorization.

Full-viewport 100% screenshots and measured results are recorded in
`docs/UI_DIMENSIONS_AND_RETRY_ACCEPTANCE_2026-12-31.md`. TypeScript, diff check,
UI `11/11`, gas retry `4/4`, gas preflight `10/10` and Pay `6/6` pass. The
isolated render is layout evidence only; no live wallet signature or broadcast
was performed, and real-passphrase continuation remains unverified in this
turn.

## Receive #1 MetaMask approval reconciled; burn prompt ready — 2027-01-01

The preserved independent Base Sepolia payer browser was revalidated after the
customer authorized the exact approval. Read-only chain evidence at
`2027-01-01T05:49:38.815Z` showed Account 2
`0xbAf228755E5D97112F6EfBf79E03d179eE534fdA` with `0.059974 USDC`,
`0.000500 ETH`, and an exact `0.050006 USDC` allowance to the Circle
TokenMessenger. The finalized approval is
`0xbc2c7f90ae7cfa8c7ca1702231b62640b903437993607fc85cd0d65efd9f7bdc`,
confirmed in Base Sepolia block `0x4ba0939` at `2027-01-01T05:40:53Z`,
with receipt status `0x1`, exact Approval event amount `50006` units and
actual gas fee `0.000001307922217987 ETH`.

The checkout's read-only validation was rerun successfully, clearing the
stale pre-finalization allowance error. The application then prepared the
separate MetaMask burn prompt and stopped before confirmation. At
`2027-01-01T05:54:08.166Z`, the deterministic payload was independently
revalidated: Base domain `6`, Stellar domain `27`, `depositForBurnWithHook`,
amount `50006` (`0.050006 USDC`), max CCTP fee `6` (`0.000006 USDC`), Fast
threshold `1000`, Stellar forwarder bytes32 as both mint recipient and
destination caller, and hook recipient
`GDGP7TZ4PS3ANGQ7IN3BFLHOPOI6K2K7YMIEZF2K3WEGD2WSH52YSXTM` bound to
request `receive-909d3dff-f5a7-41d4-80a9-bfc4f3f3f680`. No burn transaction
has been submitted. Customer intervention is required only at the open
MetaMask `Confirm` boundary for this exact burn.

## Receive #1 burn failure reconciled; retry fail-closed — 2027-01-01

The customer clicked Confirm on the prepared MetaMask burn prompt, after which
the wallet reported failure and Tacenda displayed its generic checkout error.
Read-only reconciliation completed at `2027-01-01T06:06:23.271Z` through
`2027-01-01T06:11:17.863Z`:

- No transaction hash was returned or retained; the payer latest and pending
  nonce both remained `0x1`, and no matching pending transaction exists.
- Account `0xbAf228755E5D97112F6EfBf79E03d179eE534fdA` still has
  `0.059974 USDC`, `0.000500 ETH`, and exactly `0.050006 USDC` allowance to
  the Circle TokenMessenger. The earlier approval remains reusable.
- `eth_call` of the exact burn returned `0x`, and `eth_estimateGas` succeeded
  with `0x1e1ab`; the CCTP calldata itself does not reproduce a contract
  revert.
- A 10,000-block Base Sepolia event scan found no new `DepositForBurn` for
  the payer and no new approval. No CCTP message, attestation or burn receipt
  exists.
- The request-bound Stellar address exists but has zero USDC and only its
  account/trustline setup history. There is no shielding or Vault credit.

The payer account currently returns EIP-7702 delegation code
`0xef010063c0c19a282a1b52b07dd5a65b58948a07dae32b`, delegating to MetaMask's
Delegator implementation. The evidence therefore classifies this as a
MetaMask delegated-account/sponsored-execution rejection before broadcast,
not an on-chain revert. The exact raw wallet message cannot be recovered from
the old generic UI state because it discarded the cross-realm provider error;
the checkout now preserves wallet/RPC codes and transaction hashes when
available.

The focused correction in `frontend/src/components/ReceivingCheckout.tsx`
now detects the EIP-7702 code during read-only validation, explains that this
Receive checkout requires ordinary EOA execution, blocks authorization after
failure, and does not request another approval or burn from the failed state.
Focused Receive/provider/CCTP verification passed `39/39`; TypeScript and
`git diff --check` also passed. No full regression suite, storage reset,
identity replacement, approval, burn or other transaction was performed.

Retry is not yet safe. The minimum wallet-side action is to revert the
MetaMask smart-account setting for Base Sepolia (a wallet operation that may
itself require a small testnet gas transaction), then revalidate the same
request and allowance. Until that is done, do not authorize anything in the
preserved browser.

## Receive #1 EIP-7702 reassessment and execution-path correction — 2027-01-01

The prior blanket EIP-7702 conclusion is superseded. Delegated code did not
prove that ordinary `eth_sendTransaction` was impossible, and Tacenda did not
recover the original raw wallet error. Receive no longer rejects solely from
`eth_getCode`.

Fresh read-only reconciliation at `2027-01-01T06:41:20.819Z` found Account 2
`0xbAf228755E5D97112F6EfBf79E03d179eE534fdA` with `59974` raw (`0.059974`)
USDC, `499812319927468` wei (`0.000499812319927468` ETH), exact TokenMessenger
allowance `50006` raw (`0.050006` USDC), and latest/pending nonce `0x3`.
Chain-head code is now `0x`. A finalized type-4 set-code transaction
`0xfb57036f2d29677958def3d19c6e62d0e50e8485645238b654598b9dc3561044` at
Base block `79316587` cleared the prior delegation; it is not a CCTP burn.
There is no new payer-bound `DepositForBurn`; the request-bound Stellar
address remains at `0.0000000` USDC with no shielding or Vault credit.

The exact request-bound burn, simulated with Account 2 as `from`, returned
`0x` and estimated `0x1e1ab` gas at `2027-01-01T06:45:09.192Z`. The earlier
approval hash is also not a plain EOA-shaped transaction: it is type 2 from
`0xb01caea8c6c47bbf4f4b4c5080ca642043359c2e` to
`0xdb9b1e94b5b69df7e401ddbede43491141047db3`, with calldata containing the
Account 2 approval. That proves wallet-side transformation for the approval,
not that delegation caused the later burn failure.

Historical receipts prove both shapes: Base Receive Client A succeeded
through a type-2 wrapper call; Arbitrum Receive Client B succeeded as a
type-2 direct hook call; historical private and Standard Pay burns succeeded
as direct type-0 calls. The hook and delegated execution are therefore not
standalone root causes. The concrete source difference was that Standard
CCTP ran a bound-provider `eth_call` plus `eth_estimateGas` immediately before
its burn prompt, while Receive only did configured gas preflight. Both use
explicit provider binding, account/network checks, exact allowance checks and
plain `eth_sendTransaction`; Tacenda calls no `wallet_sendCalls`, EIP-4337 or
sponsorship API.

The smallest correction removes the unsupported delegation block and adds the
same final provider simulation to Receive. Structured wallet/RPC error and
hash reporting remains, as does the post-failure revalidation gate. Focused
verification passed `39/39`, TypeScript and `git diff --check`. No full suite,
storage reset, identity replacement, approval, burn or wallet configuration
change was performed. The existing Chrome view was visually inspected at
`2027-01-01T06:46Z`: Receive #1 remains loaded with `0.050000 USDC`, Base
Sepolia, fresh `0.050006` quote and MetaMask Account 2, with no prompt open.
Next action is **Connect wallet and review**, then **Validate payment without
signing**. Do not authorize an upgrade or a second approval; stop at the next
valid burn prompt.

## Receive #1 recipient verification correction — 2027-01-01

The supplied burn and arrival were independently reconciled read-only. At
`2027-01-01T07:12:40.300Z`, Base Sepolia and Circle Iris reported:

- source burn `0x868751edaafc0340c5154f625a5446ad018f4aee6fb655a17a43c1ca6718412f`
  is finalized with receipt status `0x1`, type `0x4`, outer target
  `0xdb9b1e94b5b69df7e401ddbede43491141047db3`, and gas used `0x48902`;
- the receipt contains an authenticated `DepositForBurn` emitted by the
  configured TokenMessenger, with native Base USDC, depositor
  `0xbAf228755E5D97112F6EfBf79E03d179eE534fdA`, gross `50006`, destination
  domain `27`, Stellar forwarder mint recipient and destination caller, max fee
  `6`, Fast finality `1000`, and the exact Receive #1 hook;
- Iris status is `complete`, nonce
  `0xdcc18ac23f7f1ba3f8461298120952fa7ebc7329f67fdd2dceadecb8d698e0e6`, and
  the attested net is `50000` (`0.050000 USDC`); the existing Stellar arrival
  remains `2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117`.

The recipient failure was an application assumption, not a failed payment:
the verifier required the outer transaction `to` to equal TokenMessenger. The
MetaMask type-4 wrapper placed TokenMessenger in an internal call, so that
check rejected a valid burn before inspecting the authenticated receipt event.

The smallest correction is in `frontend/src/lib/cctp-runtime.ts` and
`frontend/src/lib/cctp.mjs`: wrapper transactions are now accepted only when
the configured TokenMessenger receipt event matches the Iris attestation on
contract, token, depositor, amount, destination domain and messenger, caller,
fee, finality and exact request-bound hook. Direct EOA calls retain their
calldata and sender checks. Multiple matching burns are blocked as ambiguous;
nonce usage and existing-credit checks remain unchanged.

Focused CCTP, Receive request and Receive balance tests pass `34/34`; TypeScript
and `git diff --check` pass. No payment, burn, approval, storage reset,
identity replacement, shielding operation or Vault mutation was performed.
The preserved request, receiving identity and Vault are ready for the manual
recipient step: click **Verify received payment** again. Do not send another
payment and do not click **Shield verified payment into Vault** until the
updated verifier reports the existing burn as verified.

## Submission documentation — Stellar customer-value correction — 2027-01-01

The judge-facing documentation now connects customer problems directly to the
Stellar capability that solves them. README, customer-value map, attribution,
architecture, engineering decisions, journey index, capability matrix, rubric,
demo narrative and Gas Station acceptance docs were updated.

Gas Station wording now distinguishes the customer payment asset, Stellar's
funding/treasury infrastructure, LayerZero transport and native ETH/tBNB
received. Customer-funded XLM and bounded customer-funded USDC are documented
as two inputs converging on the same Stellar-powered delivery path, with the
USDC collection/delivery custody and non-atomic limits preserved. No runtime
code, wallet state, storage, transaction or deployment was changed.
## Receive #1 final acceptance — 2027-01-01

The preserved Receive #1 request
`receive-909d3dff-f5a7-41d4-80a9-bfc4f3f3f680` is now complete. The existing
Base burn
`0x868751edaafc0340c5154f625a5446ad018f4aee6fb655a17a43c1ca6718412f`, Stellar
arrival
`2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117` and SPP
shielding transaction
`137ed2e6dc923a269b2b319a4dc29c7b46a3b5bececc91514c794d132b904a86` are
successful and independently reconciled. The shielding XDR contains
`ext_amount=0.0500000` and `public_amount=0.0499000`; the `0.0001000 USDC`
difference is the deployed SPP pool fee. The receiving G's public USDC balance
is `0.0000000`, and the browser-local request/Activity record stores all three
hashes with status `complete`.

The successful manual sequence opened Vault first, unlocked the existing Vault,
returned to Receive and shielded the existing verified arrival. The direct
Receive inline unlock still has a signer-discovery UX inconsistency. No signer
replacement, storage reset, new request, new payer transaction or additional
wallet authorization was performed. Full evidence is in
`docs/RECEIVE_1_ACCEPTANCE_2027-01-01.md`.
