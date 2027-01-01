# Tacenda handoff

## Connected Wallet Assets USDT visibility correction — 2027-01-01

The Ethereum Sepolia USDT discovery path was already correct. The missing
visible balance was a collapsed network-summary issue: groups with USDC showed
only the USDC subtotal and hid other discovered token symbols until Details was
opened. `ConnectedWalletAssets` now includes non-USDC balances in the All
discovered summary, including `100 USDT · not Private Pay eligible`, while the
Supported funding view and Private Pay USDC filter remain unchanged.

Evidence: UI regression **11/11**, Pay regression **6/6**, TypeScript and
production build pass. No wallet, browser storage, balance or transaction state
was accessed or changed.

## Public submission entry-point correction — 2027-01-01

The public header no longer exposes the Demo Simulator / Live Testnet toggle,
the sample fragmented wallet, or `Explore Guided Demo`. Next.js redirects
`/guided-demo` to `/` while the existing Guided Demo source and styles remain
unchanged as rollback material. The real Testnet-first application and its
wallet, Pay, Receive, Vault, Activity and Gas Station flows are unchanged.

README navigation points judges to the actual `/` workspace, and the historical
simulator screenshot is no longer listed as a submission capture. Focused UI/Gas
Station regressions pass **32/32**, TypeScript and production build pass. An
isolated temporary Chrome profile rendered 1440px, 390px and 360px without
horizontal overflow; Pay, Receive, Vault and Activity navigation was clicked
without wallet prompts. The built `/guided-demo` request returns HTTP 307 to
`/`. Existing browser profiles, wallet sessions, Vault data and Testnet state
were not accessed or changed.

## Final sponsor security and submission accuracy checkpoint — 2027-01-01

The `/api/relayer/smart-account` boundary was reviewed and corrected locally.
Smart-account execution and shared-deployer deployment now require decoded
address credentials whose root invocation matches the submitted host function;
the Stellar Testnet simulation/submission path remains responsible for actual
signature, nonce and expiration verification. Direct unauthenticated token and
SAC invocations are no longer accepted. The only public exception is the
request-shaped CCTP `mint_and_forward` call used by the verified inbound route.

The route now has bounded request size, duplicate fingerprint rejection,
per-client/global in-memory rate limits, in-flight limits and a maximum
prepared fee before sponsor signing. These limits are process-local and do not
replace a distributed quota or independent WebAuthn verifier.

Evidence: `smart-account-relayer-regression.test.mjs` 3/3; deterministic
frontend regressions 176/176; TypeScript, diff check and production build pass.
No wallet or financial transaction was performed. `rules.md` and the opening
README navigation were corrected for the current implementation boundary, and
`.github/workflows/ci.yml` runs deterministic tests, TypeScript and build while
excluding only live-RPC and local-Chromium tests. `npm audit` still reports 28
production-path advisories; dependency upgrades remain a separate reviewed
decision.

## Guided Demo implementation checkpoint — 2027-01-01

The submission-critical isolated Guided Demo is implemented at
`frontend/src/app/guided-demo/` and is linked from the live `VaultHeader` as
`Explore Guided Demo`. The route is deliberately standalone: it imports React
state and icons only, uses fixed sample data plus in-memory state, and has no
wallet/session/Vault/Activity/payment imports, browser storage access, network
fetches or financial mutation paths. It provides deterministic, restartable
missions for fragmented Pay, Receive and protect, and Gas Station delivery,
with visible simulated-vs-historical boundaries and genuine public evidence
links.

Evidence so far: focused regression `guided-demo-regression.test.mjs` passed
5/5; TypeScript, `git diff --check`, production build and read-only HTTP checks
for `/guided-demo` and `/` passed. The build lists `/guided-demo` as a static
route. The temporary server was stopped after the smoke check. No wallet
provider, live API, browser storage, identity, payment record or Testnet
transaction was touched. Generated `frontend/.next` was cleared only after an
ENOSPC build-artifact failure, as permitted by the project rule.

Remaining acceptance: inspect the rendered route in an isolated browser at
1440x900, 1280x800, 1024x768, 390px and 360px; click all three missions,
including restart and evidence links; then run the focused test/build once
more if the visual pass changes source. Do not use the preserved Brave
acceptance profile. The implementation is **IMPLEMENTED BUT UNVERIFIED FOR
RENDERED BROWSER ACCEPTANCE** until that inspection exists.

## MetaMask Account 2 Receive #1 provider-binding checkpoint — 2027-01-01

The checkout provider correction is implemented and browser-verified through
the first MetaMask transaction prompt. EIP-6963 metadata is authoritative for
MetaMask selection; a Rabby-compatible `isMetaMask` flag is not enough, and the
existing provider-change safety comparison remains enforced. The reviewed
provider key is carried through validation and CCTP execution. Focused wallet,
receive-balance and receive-request checks pass 29/29; TypeScript and diff
checks pass.

The preserved Receive #1 request remains
`receive-909d3dff-f5a7-41d4-80a9-bfc4f3f3f680` for `0.050000 USDC` to
`GDGP7TZ4PS3ANGQ7IN3BFLHOPOI6K2K7YMIEZF2K3WEGD2WSH52YSXTM`. MetaMask Account
2 is `0xbAf228755E5D97112F6EfBf79E03d179eE534fdA`; Base Sepolia read-only
evidence shows `0.059974 USDC`, `0.000500 ETH`, zero TokenMessenger allowance
and pending nonce `0x1`. The exact `0.050006 USDC` allowance prompt to Circle
TokenMessenger is open and has not been confirmed. No approval, burn, Stellar
arrival or Vault mutation exists from this checkpoint.

The exact burn parameters and browser evidence are in
[`docs/METAMASK_PROVIDER_BINDING_CORRECTION_2027-01-01.md`](docs/METAMASK_PROVIDER_BINDING_CORRECTION_2027-01-01.md).
The next customer action is to approve only that exact allowance after checking
Account 2, Base Sepolia, native USDC and the TokenMessenger address. Do not
approve the later burn until it is separately displayed and reviewed. The
changes were published in local commit `fd82370` to `dalamaa/Tacenda` `main`;
unrelated dirty files remain unstaged. This is source publication, not proof of
a hosted deployment, and no deployment status is claimed from the local
browser check.

## Verified post-cancellation payment checkpoint — published 2026-12-31

The preserved Brave profile records historical Payment #2
(`1798760188181`) as cancelled and a subsequent completed customer payment
(`1798772061625`) to Arbitrum Sepolia. Public read-only reconciliation confirms
the Base and Arbitrum source burns, Circle-attested Stellar arrivals, two SPP
deposits, outbound Stellar burn and exact `0.500000 USDC` merchant mint. The
actual reviewed plan was mixed: Private Vault `0.000480`, Base `0.377235` and
Arbitrum `0.122649`, with total debit `0.500364 USDC`. Do not describe it as a
Base/Arbitrum-only payment. See
[`docs/POST_CANCELLATION_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md`](docs/POST_CANCELLATION_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md).

The application rollback reference before the next corrections is `e1a957e`.
The evidence checkpoint `f335f9d` and tag
`checkpoint-post-cancellation-private-payment-accepted-2026-12-31` are now
published to `dalamaa/Tacenda` `main`. Preserve the unrelated dirty worktree
listed by `git status`; only the reviewed application, test and documentation
files are publication candidates. The correction evidence is in
[`docs/PAY_WORKSPACE_CORRECTIONS_2026-12-31.md`](docs/PAY_WORKSPACE_CORRECTIONS_2026-12-31.md).
The follow-up Pay correction release is published at `f3c5942` on `main`.
The independent on-chain reconciliation of successful payment
`1798772061625` is in
[`docs/SUCCESSFUL_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md`](docs/SUCCESSFUL_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md).

## Current customer lifecycle and Pay UX checkpoint — 2026-12-31

The payment lifecycle correction is implemented locally. Pay and Activity now
share a real read-only reconciliation boundary before cancellation. The
historical Payment #2 verifier reused the completed source-chain/Stellar scan
and refreshed current EVM nonce, USDC balance/allowance, payout balance and
merchant balance state. It returned no-submission-confirmed; no source
funding, current pending authorization, Stellar USDC or intended merchant
balance was found. The current Arbitrum allowance is a standing allowance and
is not treated as the missing Payment #2 approval.

The preserved orphan now has a customer-visible Reconcile action followed by
an explicit Cancel confirmation. A confirmed cancellation would preserve the
encrypted payout record, mark its metadata retired, clear only temporary
payment inputs, release the active binding and add an accurate Activity record
with no fabricated transaction hash. It has **not** been executed in this
session because the product requires the affected customer’s explicit final
approval. If the verifier finds funding, authorization, pending nonce or an
unknown state, it leaves the payment unresolved and explains the exact blocker.

Active operation snapshots now restore the original payment ID, destination,
recipient, amount, sources, funding preferences, excluded sources and the
execution-derived operation plan after reload. Pay presents monotonic overall
operation progress with internal stages, keeps recovery diagnostics contextual,
and excludes the Vault from a fresh draft until explicitly selected. Existing
reviewed snapshots are preserved. The preserved browser tab loaded the
corrected local Pay response without changing wallet, Vault identity, storage
or Testnet transaction state. Visual 100%/75% inspection remains pending; full
details are in [`docs/PAY_WORKSPACE_CORRECTIONS_2026-12-31.md`](docs/PAY_WORKSPACE_CORRECTIONS_2026-12-31.md).

Focused lifecycle/persistence/Pay/UI regressions pass 31/31; the full frontend
bundle passes 162/162; TypeScript, production build and `git diff --check` pass.
The local server was stopped before the build. The public Vercel alias and
`/receive-test` returned HTTP 200 and served the current bundle markers for
operation progress, contextual recovery and Vault source selection. This was
a read-only deployment check; wallet/Vault authorization and transaction
execution remain unperformed.

## Payment #2 read-only reconciliation — 2026-12-31

The requested reconciliation is complete. Payment #2
(`1798760188181`, payout G ending `…ZH4J`) has no matching source-chain
approval or CCTP burn on Base Sepolia or Arbitrum Sepolia, no pending funding
wallet transaction, no Circle message, no Stellar USDC arrival/SPP withdrawal
and no destination merchant balance. Stellar shows only payout account and
USDC-trustline setup. The external evidence classifies the orphan as safe to
cancel from a financial-submission perspective; exact evidence is in
[`docs/PAYMENT_2_READ_ONLY_RECONCILIATION_2026-12-31.md`](docs/PAYMENT_2_READ_ONLY_RECONCILIATION_2026-12-31.md).

The remaining blocker is the local lifecycle: the authoritative active-payment
record was deleted, so the current app correctly shows
`active-payout-without-active-payment` and refuses to fabricate or cancel it.
No storage, identity or payment mutation was performed. A narrow retirement
operation that preserves the encrypted payout record and durably records the
no-submission reconciliation is the minimum action needed before clearing the
orphan draft. The real browser rendered this recovery state; no wallet
authorization was reached.

## Fresh customer-browser boundary — 2026-12-31

An isolated temporary Brave profile loaded the current local app without the
preserved Payment #2 state. Pay accepted a positive `0.500000` draft and exact
recipient, produced a live Circle quote, then stopped safely at review because
the wallet was not connected. Receive produced a `0.500000` quote with
`0.500065` expected payer debit and `0.4999000` expected Vault credit, while
request creation stayed disabled because that profile's Vault was locked. No
request, identity, wallet authorization or transaction was created, and the
orphan recovery card did not appear.

This is independent fresh-browser evidence against recurrence of the orphan
defect, not completion of wallet/Vault customer acceptance. The preserved
customer profile and identities were not touched. The remaining acceptance
step is the existing wallet/Vault boundary, stopping before any signature.

## Final reliability verification — 2026-12-31

The final local reliability pass is green: `node --test scripts/*.test.mjs`
passed **158/158** with one local Next.js server. This includes the read-only
Gas Station envelope regression reaching `broadcast:false` and the disposable
SPP worker/storage browser regression. TypeScript compilation, the production
build and `git diff --check` also passed; the build has only the existing
Freighter deprecation warning.

Only test-harness boundaries were updated in this pass to match current source
interfaces. No wallet signature, transaction broadcast, deployment, browser
storage mutation or Payment #2 reconstruction occurred. Current customer Pay
and Receive journeys and rendered 100%/75% viewport inspection remain
unverified here. Payment #2 now has read-only no-funding evidence; local
cancellation remains unavailable until a supported retirement operation exists.
The dirty worktree remains preserved; review and stage only intended
publication files.

## Payment #2 profile and desktop recovery audit — 2026-12-31

The exact browser-state discrepancy is now identified. The customer independently
verified through `brave://version` that the dedicated Tacenda context is
`/Users/michaeltemmy/Library/Application Support/Tacenda Acceptance Profile/Default`,
display name `Personal`, origin `http://localhost:3001`. The ordinary Brave
user-data directory is separate, but wrong-profile use is ruled out and the
profile investigation must not be reopened.

The dedicated context's LevelDB history contains Payment #2
`1798760188181` and payout `GBSDPU…ZH4J`, then a delete write for
`tacenda:cctp:active-payment:v1` while the payout metadata remained active.
The root cause is the pre-`6bdd042` recalculation path, which called
`persistActivePayment(null)`. The current path preserves the active record, but
the deleted record cannot be reconstructed safely from the remaining draft and
payout metadata. Local absence is not proof that no on-chain operation exists.

The shared lifecycle projection now reports the orphan accurately: it is not an
Activity payment. Pay and Activity show a reconciliation card; no replacement
identity or local cancellation is offered. The card's `Reconcile payment
record` action rereads state and explains the blocker rather than fabricating a
Payment #2 record. The Pay recovery surface now sits above an inner
`lg:grid-cols-[3fr_2fr]` split so Pay remains left and wallet assets/estimate
remain right on desktop.

Focused checks pass: payment persistence 5/5, payment lifecycle 5/5, SPP payout
lifecycle 3/3, UI workflow 11/11, TypeScript and diff checks. The customer
provided a screenshot confirming that the desktop two-column layout is restored.
The screenshot runner could not launch Chrome/Chromium for an independent Codex
capture; Payment #2 continuation remains unverified.

Next exact customer action: do not click `Prepare identities` and do not
authorize a transaction. Payment #2 requires a read-only source-chain/Stellar
reconciliation of `1798760188181` and `GBSDPU…ZH4J` before the original record
can be restored or safely cancelled. Preserve the encrypted payout identity,
draft and browser storage.

## Final submission handoff — 2026-12-31

### Verified workflow inventory

The full stage-by-stage hashes, receipts, contract addresses and explorer links
remain in [`docs/SUBMISSION_TRANSACTION_LEDGER.md`](docs/SUBMISSION_TRANSACTION_LEDGER.md).
The reconciled inventory is:

| Workflow | Evidence and actual result | Classification |
| --- | --- | --- |
| P1 `.130000` private payment | Arbitrum burn `0x891acb89…bb23`, Stellar forward `6bad974c…ce9d`, SPP deposit `d5d5cac1…d9f8`, withdrawal `b0984a74…508a`, outbound burn `04fea03c…adfc`, Base mint `0x49f44a…5370`; exact `.130000 USDC`, Circle inbound fee `.000016`, SPP pool fee `.000100`. | Completed live Testnet private journey. |
| P2 `.500000` fragmented private payment | Base/Arbitrum burns `0x92f3402f…d6b0a` / `0x7a28c8c7…d70e8`, Stellar forwards `4a2f44ae…b417` / `3064bc01…c48b`, SPP deposits `ccb3d062…18fc` / `fb004811…25e1`, withdrawal `b9be3240…c380`, outbound burn `6087d46e…9f15`, Base mint `0x84a4c219…ba25`; exact `.500000 USDC`, gross `.500366`, Circle fees `.000064`; historical strict-cap failure by 2 raw units and reused recipient. | Completed private journey; excluded from corrected-cap acceptance. |
| Standard `1.000000` payment | Arbitrum burn `0x6139bc59…2d1a`, Base mint `0x856203a0…0e35`, merchant transfer `0x33669c70…8a86`; gross `1.000075`, Circle fee `.000075`, exact merchant credit. | Completed public Standard journey; no SPP. |
| Private-only `.490000` spend | SPP withdrawal `3ab2c316…7d11f`, SAC allowance `a870558a…9bfd`, outbound burn `55f9f1d3…ba31`, Base mint `0xfaba5d75…27dd`; SPP fee `.000100`, exact `.490000 USDC`. | Completed private-only journey; note-level funding lineage unproven. |
| Fragmented Private #1 `1.200000` | Base/Ethereum approvals `0x294e601d…057706` / `0xed7e0c09…1e5eb`; burns `0xdcf42532…673fb` / `0x3a46f2d4…39fd8`; arrivals `6b3d7fee…120f4` / `74f8aa29…9c98`; deposits `2f4ab538…a677` / `c31336b1…866d`; outbound burn `f519c973…a29ed`; Base mint `0x1d16ba7a…67a98`; gross `1.200431`, actual USDC fees `.000431`, exact merchant credit. | Completed corrected-cap private journey and live Ethereum Sepolia coverage. |
| Receive Client A / B | Base burn `0xbdf133c7…d602` → forward `61a04f0b…6f8a` → deposit `2b053993…93f7`; Arbitrum burn `0x641c2f5a…c8c4` → forward `d41f5668…5b99` → deposit `b3486563…7239`; `.200000` and `.300000` public arrivals with `.000100` SPP fees each. | Two completed deposit graphs, not independent checkout-to-Vault customer journeys. |
| Gas Station `c68dc09` | Stellar source `b0c81188…08cc`, Arbitrum delivery `0x19050b25…96b`; exact `.000005 ETH`, actual XLM expenditure `.9942448`, then merchant payment `0x468ee9c0…33ef` with `.00000128082647 ETH` gas and exact `.250000 USDC`. | Completed XLM-funded Arbitrum customer workflow. |
| Gas Station `0c156a6` | Stellar source `df03f8f8…565f`, BNB delivery `0xf3214937…97a4`; exact `.00001 tBNB`, actual refill expenditure `1.3961265 XLM`, then native transfer `0xefc62ee8…477e` with `.00000252 BNB` gas. | Completed XLM-funded BNB native workflow; not BNB USDC Pay/Receive. |
| Gas Station `d5129b5` | USDC collection `0xa20c0761…abba43`, Stellar source `8e8764b9…4e079`, Arbitrum delivery `0x99afae66…c1a328`; exact `.001000 USDC` collection and `.000005 ETH` delivery, followed by Standard transfer `0xcbb63930…f5d0d9`. | Completed limited custodial, non-atomic, Testnet-only USDC-funded workflow. |
| Portable Vault acceptance | Withdrawal `5008e17e…66efa`; accepted at `839ea8e` / `portable-vault-withdrawal-accepted-2026-12-31`; `.0000010 USDC` withdrawal, Horizon fee `9,813,235` stroops. | Accepted recovery/recovered-spending milestone; no three-run quota. |

Common verified contracts are listed in the ledger: Base native USDC
`0x036CbD53842c5426634e7929541eC2318f3dCF7e`, Arbitrum native USDC
`0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d`, EVM TokenMessenger
`0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA`, MessageTransmitter
`0xE737e5cebeeba77EFE34d4AA090756590b1CE275`, Stellar USDC SAC
`CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`, and SPP pool
`CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX`. Gas Station
receiver/OApp addresses and contract-level proofs remain in
[`GAS_STATION_CUSTOMER_ACCEPTANCE.md`](docs/GAS_STATION_CUSTOMER_ACCEPTANCE.md).

### Publication boundary and remaining work

`29ea76f` is the safest application checkpoint. Its recovery changes preserve
active payment records for fresh recalculation, use one lifecycle projection
for Pay/Activity decisions, and fail closed for an orphaned payout. Focused
regressions pass, but they do not repair the historical Payment #2 record or
prove current browser continuation. The current worktree contains unrelated
experimental source changes, deleted experimental files, research documents and
compiled `poc/layerzero-gas-station` artifacts. They are not publication-ready.
No staged changes are present; no wallet, seed, encrypted identity or private
key file is tracked or untracked by the filename audit. Stage only reviewed
publication files after a final secret/content review.

Priority for the fresh session:

1. Resolve genuine release blockers, beginning with read-only Payment #2
   source-chain/Stellar reconciliation; do not invent or silently cancel it.
2. Publish the verified application and documentation checkpoint locally only.
3. Complete high-priority Receive and Gas Station evidence only where feasible
   and explicitly authorized; do not count component proofs as journeys.
4. Finalize README, submission description, screenshots, rubric mapping,
   Stellar attribution and the language/claims audit. Reconcile the stale
   evidence-audit counters before publication.
5. Verify the deployment, labeling HTTP checks separately from rendered or
   wallet-backed browser evidence.
6. Submit. Do not push until explicitly authorized.

## Payment reconciliation and contextual authorization UX — 2026-12-31

The live `1.200000 USDC` Base + Ethereum Sepolia fragmented private payment is
preserved and fully reconciled. The earlier `0.000231 USDC` receipt display was
incomplete: the reviewed `0.000431 USDC` reserve consists of Circle
`0.000131`, two SPP deposit fees `0.000200` and SPP withdrawal `0.000100`, with
no unused reserve. Ethereum's manual `1.300000 USDC` approval left
`0.496659 USDC`; do not revoke it without separate authorization. Full evidence
is in [`docs/PAYMENT_UX_AND_RECONCILIATION_ACCEPTANCE_2026-12-31.md`](docs/PAYMENT_UX_AND_RECONCILIATION_ACCEPTANCE_2026-12-31.md).

The existing payment path now carries contextual authorization instructions,
requires exact post-approval allowance equality before burn, re-estimates burn
gas after approval, shows precise native fees, maps progress to customer terms,
and offers `Recalculate and review` for an unfunded network-change failure.
Receipt fees are separated into Circle, SPP pool and native wallet gas. Focused
checks pass: payment UX 3/3, Pay 6/6, UI workflow 11/11, CCTP 10/10, gas
preflight 10/10, receipt 2/2, TypeScript and diff checks. No new transaction,
signature, storage mutation, push or deployment occurred. Fresh headless Brave
capture was attempted but blocked by the Mac compositor; prior 100% screenshot
evidence remains the rendered layout boundary.

## Fragmented Private #1 live reconciliation — 2026-12-31

The reported `1.200000 USDC` Base + Ethereum Sepolia private payment is now
independently reconciled without submitting another transaction. Evidence is
in [`docs/FRAGMENTED_PRIVATE_1_RECONCILIATION_2026-12-31.md`](docs/FRAGMENTED_PRIVATE_1_RECONCILIATION_2026-12-31.md)
and the new Demo 5 section of the transaction ledger. The graph contains one
successful approval/burn on each source, exact Stellar arrivals
`0.3970390` and `0.8032610`, SPP deposits
`2f4ab538…a677` and `c31336b1…866d`, one outbound private burn
`f519c973…a29ed`, and one Base merchant mint
`0x1d16ba7a…67a98` for exactly `1.200000 USDC`.

The reviewed gross debit `1.200431 USDC` equals Base `0.397090` plus Ethereum
`0.803341` and matches the actual source debits. The complete fee disposition
is Circle `0.000131`, two SPP deposit fees `0.000200`, SPP withdrawal fee
`0.000100`, outbound Circle fee `0`; the earlier `0.000231` UI line omitted
the two deposit fees. Ethereum’s manually entered `1.300000 USDC` approval
left a confirmed `0.496659 USDC` residual; Base’s bounded approval was fully
consumed. Do not revoke it without separate authorization.

This run qualifies as corrected fragmented payment #1, Pay Privately and live
Ethereum route coverage. It does not complete the remaining two corrected-cap
runs or any Receive checkout quota. The payout G is separate from the funding
G but is reused from the earlier P2 record; state separate payout signing from
per-payment fresh identity claims.

Checkpoint: 2026-12-31
Branch: `checkpoint/bnb-customer-acceptance-2026-12-30`
Network and budget: Stellar/Circle Testnets only, $0

## Urgent Private Vault reopening incident — 2026-12-31

The original Brave storage disappearance remains unresolved. The approved
clean-profile reconstruction has completed in the dedicated Brave profile, and
Vault lock/unlock succeeded. Preserve the existing Chrome and Brave profiles
and both encrypted backups; do not reconstruct again, modify browser storage,
create an identity, or submit a transaction without fresh approval.

The pinned `stellar-private-payments@0.5.0` worker was exercised in a
disposable browser: default encrypted `create → close → open` passed;
`createNew: true` against an existing DB produced the exact purpose-mismatch
error; valid `createNew: false` reopen passed; empty directory overrides
failed. The adapter now classifies the mismatch and fails closed. The approved
clean-profile reconstruction has now completed in the dedicated Brave profile
and Vault lock/unlock succeeded. The original storage disappearance remains
unresolved; reconstruction success is not a claim that the incident was caused
or fully resolved. See
[`docs/PRIVATE_VAULT_REOPENING_INCIDENT_2026-12-31.md`](docs/PRIVATE_VAULT_REOPENING_INCIDENT_2026-12-31.md).

## Allowance-aware payment review — 2026-12-31

The live review deadlock was reproduced as a zero-allowance dependency:
`eth_estimateGas` for the Base and Ethereum CCTP burns reverted with
`ERC20: transfer amount exceeds allowance` before the approval could be
authorized. The shared preflight now estimates exact bounded approvals and
marks dependent burns as deferred. After an approval confirms, the execution
path rereads allowance and source balance, refreshes the Circle quote/finality,
and performs the final burn gas estimate before requesting burn authorization.
Sufficient allowances estimate the burn directly. Standard and Private paths
share the correction; no transaction was submitted while applying it.

The current raw approval reserves are Base
`404,928,000,000` wei (`0.000000404928 ETH`) and Ethereum
`274,379,273` wei (`0.000000000274379273 ETH`) with the current review amounts.
The former `0 ETH` display was six-decimal truncation. The review now shows
the precise sub-micro-ETH value and an expandable raw wei view.

The review modal and private-payment preparation modal now use the focused UI
polish scope: wider desktop layout, side-by-side information,
viewport-bounded scrollable content, persistent footer, compact spacing,
expandable technical details, responsive mobile behavior and accessible primary
actions at 100% and 75% zoom. This polish does not change the authorization
sequence or financial validation.

## Immediate Pay usability correction — 2026-12-31

The focused modal and interaction correction is now implemented. Preparation,
readiness, review, retry and start-payment handlers have operation-level guards,
immediate loading feedback and failure restoration. The Pay workspace uses a
centered 1120px desktop boundary. The modal has a fixed header/footer, a
viewport-bounded scroll region, compact summary, aligned funding rows and
side-by-side EVM authorization cards. Financial logic and authorization
sequencing are unchanged.

UI workflow 9/9, gas preflight 10/10, payment regression 6/6, TypeScript and
diff checks pass. Rendered evidence is in
[`docs/UI_POLISH_ACCEPTANCE_2026-12-31.md`](docs/UI_POLISH_ACCEPTANCE_2026-12-31.md).
The modal screenshots use an isolated non-transactional session draft and do not
prove live wallet execution. No transaction was signed or broadcast. The
production build is pending because the existing development server owns port
3001 and was intentionally left running.

## Final responsive/mobile polish checkpoint — 2026-12-31

The final mobile compatibility audit is complete for rendered responsive
layout. Isolated Chrome renders at 360px, 390px and 430px verified Pay,
Receive, Vault and Activity without horizontal overflow. The 360px wallet
picker and connected Demo Simulator Gas Station overlay also fit and scroll
within the viewport. The first connected-state pass found and corrected a
20px signer-row overflow; the final connected-state scroll width stayed within
the 360px viewport.

Responsive screenshots and the evidence boundary are in
[`docs/MOBILE_COMPATIBILITY_AUDIT_2026-12-31.md`](docs/MOBILE_COMPATIBILITY_AUDIT_2026-12-31.md).
This is not physical-device evidence. MetaMask Mobile detection, transaction
signing, EIP-712 typed-data authorization, mobile SPP WebAssembly/OPFS behavior,
physical-device recovery and mobile Testnet execution remain **NOT TESTED**.
The existing source boundaries are retained: EIP-6963/EIP-1193 provider
selection, account/chain binding, `eth_sendTransaction` and
`eth_signTypedData_v4` signer recovery. The accepted Brave backup recovery is
desktop-browser portability evidence only.

No wallet prompt, signature, transaction, browser-storage reset or identity
mutation was performed during this audit. The next submission action is
documentation/evidence packaging; do not add a mobile app, wallet adapter or
storage migration without fresh approval.

The final deterministic frontend bundle is green: **158/158 tests** across the
current regression scripts. The live Gas Station pre-signing envelope and SPP
browser-storage reopen checks required their documented network/local-bind
environments and passed without broadcasting or mutating wallet state.
Production build, TypeScript and diff checks also pass.

## Consolidated final acceptance plan — transaction authorization pending

The mobile compatibility milestone is closed within its documented scope. The
next milestone is final Testnet acceptance and submission packaging. Counts
below are customer journeys, not individual burns, mints, approvals or
attestations. A journey counts only after its complete graph and customer
receipt reconcile. Private-only, single-source and fragmented payments are
variants of the one Pay Privately capability; they do not create separate
three-run quotas.

| Major capability | Existing qualifying executions | Target | Remaining | Evidence boundary |
| --- | ---: | ---: | ---: | --- |
| Pay Privately | 4 | 3 | 0 | P1 single-source, P2 fragmented, the `.490000` private-only spend and corrected Fragmented Private #1 are four independently completed private settlements. P2 is excluded from the corrected-cap category, not from the completed Pay journey count. Evidence is linked in [`docs/SUBMISSION_TRANSACTION_LEDGER.md`](docs/SUBMISSION_TRANSACTION_LEDGER.md). |
| Receive Privately | 0 | 3 | 3 | Client A/Base and Client B/Arbitrum are independently reconciled deposit graphs, not complete checkout-to-Vault executions. |
| Fragmented payments with verified spending limits | 1 | 3 | 2 | Corrected Fragmented Private #1 matched reviewed source debits exactly. P2 exceeded its exact Base five-percent ceiling by two raw units and remains excluded. Two new runs must show the reviewed per-source cap and exact submitted debit. |
| USDC-funded gas refill followed by payment | 1 | 3 | 2 if practical | [`d5129b5`](docs/GASLESS_USDC_IMPLEMENTATION_2026-12-30.md) is one accepted limited custodial Testnet workflow. It is not a claim that all payment gas is removed. |
| XLM-funded gas refill followed by payment | 2 | 3 | 1 if practical | Arbitrum customer refill + Standard payment (`c68dc09`) and BNB customer refill + native transfer (`0c156a6`) are complete customer workflows. BNB is a native-gas route, not BNB USDC Pay/Receive. |
| Portable Vault recovery and recovered spending | Accepted | N/A | 0 | Accepted at `839ea8e` and tag `portable-vault-withdrawal-accepted-2026-12-31`; no three-run quota applies. |
| Ethereum Sepolia live coverage | 1 | 1 | 0 | Corrected Fragmented Private #1 includes one reconciled Ethereum Sepolia customer execution. Ethereum is a route-coverage gate, not a three-payment sub-quota. |

### Reconciled Gas Station evidence

The Gas Station record separates complete customer workflows from contract-level
proofs:

| Evidence | Classification | Result |
| --- | --- | --- |
| `c68dc09` | Arbitrum customer acceptance | PASS: XLM-funded `0.000005 ETH` refill, exact GUID/receiver reconciliation, preserved Pay draft, then exact `0.250000 USDC` merchant settlement. |
| `0c156a6` | BNB customer acceptance | PASS: XLM-funded `0.00001 tBNB` refill, then customer-authorized `0.000001 BNB` native transfer. This does not enable BNB stablecoin Pay/Receive. |
| `d5129b5` | USDC-funded gas-refill customer acceptance | PASS: exact `0.001000 USDC` collection, fixed `0.000005 ETH` delivery and subsequent Standard payment; limited, custodial and non-atomic Testnet scope. |
| `3ccffed` | Arbitrum contract-level proof | PASS: exact-once native delivery and consumed GUID; not an ordinary-customer workflow. |
| `375d799` | BNB contract-level proof | PASS: deployed/configured route and exact native delivery; the checkpoint itself classified ordinary-customer authorization separately, later superseded by `0c156a6`. |

The intended release at this checkpoint includes the BNB native Gas Station
descriptor as `executable: true` with its route-specific receiver and RPC. The
release does not expose BNB USDC Pay/Receive. Unrelated dirty research files do
not invalidate the accepted BNB customer result; historical evidence and
current-release route support are stated separately.

### Proposed authorized transaction sequence

1. Run the read-only preflight recorded below again immediately before each
   wallet prompt. Recheck balances, native gas, allowances, Circle quotes,
   Stellar reserve/trustline, Vault unlock and identity availability; freeze
   the exact amount, recipient, source plan and fee bounds only after that read.
2. Execute corrected fragmented Private payment **#1** for a target of
   `.500000 USDC`, with Ethereum Sepolia + Base Sepolia sources at a strict
   `5%` per-source utilization ceiling, adaptive increase off, and a fresh
   supported merchant recipient on Base Sepolia. This is the Ethereum-inclusive
   run: it covers Ethereum live route coverage and corrected fragmented
   acceptance in one journey. The preflight candidate wallet is the existing
   connected EVM account ending `ff98`, paired with the customer-controlled
   Stellar G-account and an unlocked Vault. Current public balances imply gross
   caps near `1.000000 USDC` on Ethereum and `0.397090 USDC` on Base, but the
   live review must recompute exact integer caps and fees.
3. Execute corrected fragmented Private payment **#2** for `.500000 USDC`,
   using Base + Arbitrum at the same strict `5%` ceiling, with a fresh merchant
   recipient on Arbitrum. Execute corrected fragmented Private payment **#3**
   for `.500000 USDC`, using Ethereum + Base or Base + Arbitrum according to
   the fresh gas/allowance preflight, with a different fresh merchant recipient.
   Each run must reconcile every source burn, attestation, Stellar arrival, SPP
   deposit, payout withdrawal, destination mint and final recipient delta. A
   run fails the category if any actual source debit exceeds its reviewed cap;
   no post hoc rounding or adaptive increase may reinterpret it.
4. Complete three independent Receive checkouts with fresh request IDs,
   receiving identities and payer-browser context: Base `.050000 USDC`,
   Arbitrum `.050000 USDC`, and Ethereum `.050000 USDC` are the preferred
   network spread. Each journey requires a request-bound receiving G, source
   burn, Circle attestation, Stellar arrival, delegated SPP shielding and a
   Vault receipt. Expected source gross is approximately `.050006 USDC` at the
   current 1.3-bps Fast quote on Base/Arbitrum and `.050005 USDC` at Ethereum's
   current 1-bps Fast quote; the live quote is authoritative. The expected
   private Vault credit after the `.0001000 USDC` SPP fee is `.0499000 USDC`.
5. Do not schedule extra Ethereum private payments, Standard payments or
   private-only withdrawals: their variants already count under Pay Privately,
   and the existing Standard/gasless evidence is supporting evidence rather
   than a separate major-capability quota. Pursue the remaining two USDC-funded
   gas-refill workflows or one additional XLM-funded refill + payment only if a
   fresh zero-gas customer wallet, current quote and safe reconciliation path
   are available. They are optional under “where practical” and must not delay
   the core corrected-fragmented, Receive and Ethereum gates.
6. Reconcile every accepted journey into the transaction ledger immediately,
   attach explorer/Iris links and screenshots, then run the focused regression
   suite and final editorial/rubric pre-screen. No item above authorizes a
   transaction by itself; each wallet prompt still requires explicit approval.

### Read-only preflight completed — 2026-12-31

The public preflight was completed without signing or submitting a transaction:

- Current candidate EVM account `0x532647…ff98`: Ethereum Sepolia `20.000000`
  USDC / `0.302495849 ETH`; Base `7.941805` USDC / `0.008996214 ETH`; Arbitrum
  `18.545966` USDC / `0.009879203 ETH`.
- Circle USDC, TokenMessenger and MessageTransmitter code are present on all
  three configured EVM Testnets. Current TokenMessenger allowances are
  Ethereum `0`, Base `0`, and Arbitrum `0.617914 USDC`; approval is therefore
  expected on Ethereum and Base for the proposed first run.
- Circle Fast inbound quotes are Ethereum `1 bps`, Base `1.3 bps`, and
  Arbitrum `1.3 bps`; the Standard destination quote currently selects `0 bps`.
  These are read-only quotes and must be refreshed before review.
- The customer Stellar G-account exists with `9,997.6096287 XLM`; its USDC
  trustline was not present in the Horizon account response, so it is a public
  funding/reserve account rather than a private Vault balance. The documented
  payout signer exists with `0.0000010 USDC` and `9,998.5958763 XLM`.
- The recovered protected owner exists and currently reports `0` public USDC;
  private SPP note state, encrypted identity unlock and available spendable
  notes remain browser-local and require a read-only browser check before any
  Vault-dependent journey.
- Soroban Testnet was healthy at latest ledger `6,542,203`. The no-broadcast
  Gas Station envelope preflight reached the signing boundary with expected
  and maximum expenditure `4,655,039` stroops and `broadcast:false`.
- Route code and automated route tests report Ethereum/Base/Arbitrum as the
  executable USDC CCTP set. The current release also reports Arbitrum and BNB
  native Gas Station routes as executable; BNB USDC Pay/Receive remains
  unsupported. Network support is not a substitute for a customer workflow.

No item above authorizes a transaction by itself. Each step requires explicit
authorization immediately before the relevant wallet prompt, with Testnet
funds only and no deployment or push.

## Portable Vault withdrawal acceptance verified — 2026-12-31

The recovered Brave Vault completed the explicitly authorized Testnet
withdrawal of `0.0000010 USDC` to
`GDJG6RFOYMTV7FNVSS4P66WLUFS4HPDNO67WDAQ4DT5AJKSV7E525N6V` through the pinned
SDK's normal execution path. No original external funding wallet was needed;
the original Chrome profile and database remain untouched.

Transaction [`5008e17edd22ef8bf37942888d889994a46398ccb78e54d3c1a93b41dac66efa`](https://stellar.expert/explorer/testnet/tx/5008e17edd22ef8bf37942888d889994a46398ccb78e54d3c1a93b41dac66efa)
is successful at ledger `6,541,060`. The recipient received exactly
`0.0000010 USDC` into its official trustline. Horizon charged
`9,813,235` stroops (`0.9813235 XLM`); the payout signer moved from
`9,999.5771998` to `9,998.5958763 XLM`, matching that fee exactly.

Private reconciliation: `0.0097040` → `0.0096030 USDC`; `10` → `11` notes;
`3` → `2` spendable notes; pending remained `0`. The submitted `0.0097000`
input was consumed, the `0.0001000` pool fee was charged, and a `0.0095990`
change note was created. The two pre-existing `0.0000020` notes remain
unspent. The UI's post-submit `0.0096010` selection was a fresh no-submit
preview, not the submitted input.

Evidence screenshot:
[`portable-vault-brave-withdrawal-confirmed-2026-12-31.png`](docs/screenshots/portable-vault-brave-withdrawal-confirmed-2026-12-31.png).
The prior lock/reopen persistence check was verified before spending; a
post-spend lock/reopen was not performed.

## Portable Vault reconstruction and persistence success — 2026-12-31

Isolated Path A reconstruction succeeded in Brave at `http://localhost:3001`
using `~/Downloads/tacenda-spp-identities.encrypted (1).json` and the existing
recovery passphrase. The recovered UI displayed `0.0097040 USDC` and `10`
synchronized notes. The full protected owner is
`GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX`; the withdrawal
signer is
`GDJG6RFOYMTV7FNVSS4P66WLUFS4HPDNO67WDAQ4DT5AJKSV7E525N6V`. Both public
values match the backup/documented identity and recovered Brave metadata, and
the roles are distinct.

Brave Profile 1's opaque SPP container `File System/005/t/00` was created at
`07:26:55 -0600` on the recovery date, with the largest payload modified at
`07:27:03`; no older Profile 1 container was found. This strongly supports
fresh storage before reconstruction, with the limitation that no pre-run
filesystem snapshot exists. The recovery used the public Stellar Testnet RPC,
not the original Chrome database and not an application-configured bootnode.
Public event evidence begins at ledger `6,492,267` and includes the documented
Client A/B ledgers `6,492,267` and `6,493,810`.

Exact reconciliation: `0.4998040 - 0.4900000 - 0.0001000 = 0.0097040 USDC`.
The historical SPP withdrawal, allowance, outbound burn and Base mint hashes
remain unchanged and are listed in
[`docs/PORTABLE_VAULT_RECOVERY_EVIDENCE_2026-12-31.md`](docs/PORTABLE_VAULT_RECOVERY_EVIDENCE_2026-12-31.md).

Screenshot evidence is preserved at
[`docs/screenshots/portable-vault-brave-recovered-2026-12-31.png`](docs/screenshots/portable-vault-brave-recovered-2026-12-31.png),
[`docs/screenshots/portable-vault-brave-notes-2026-12-31.png`](docs/screenshots/portable-vault-brave-notes-2026-12-31.png)
and [`docs/screenshots/portable-vault-brave-preflight-2026-12-31.png`](docs/screenshots/portable-vault-brave-preflight-2026-12-31.png).
The post-reopen capture is also preserved at
[`docs/screenshots/portable-vault-brave-unlocked-reopened-2026-12-31.png`](docs/screenshots/portable-vault-brave-unlocked-reopened-2026-12-31.png).
The expanded capture establishes all ten rendered amount, ledger, leaf and
spent/pending rows without exposing credentials or note contents.

The deployed SPP fee is `0.0001000 USDC`; the deposit minimum is `0.0100000
USDC`, so the recovered balance must not be deposited. Read-only Horizon checks
show `9,997.7455151 XLM` for the owner and `9,999.5771998 XLM` for the signer;
no additional Testnet funding is indicated. The smallest UI candidate,
`0.000001 USDC`, passed the non-broadcast SDK `checkTransact`/`estimate`
preflight for the existing controlled recipient. The estimate does not expose
the exact XLM amount, but the supported SDK withdrawal path performs the
required Soroban simulation, resource-fee application, authorization check,
signing, submission and confirmation internally; the withdrawal signer pays
the Testnet XLM fee. No transaction may be submitted without authorization.

Focused verification after recovery: `test:spp-recovery` **4/4**,
`test:spp-storage` **6/6**, `test:spp` **7/7**, and TypeScript compilation.
The original Chrome profile
and Brave recovery storage remain preserved. After the Lock step, the
customer unlocked the same Brave origin and the balance, note count, identities
and preflight remained unchanged. The post-reopen screenshot is preserved at
[`docs/screenshots/portable-vault-brave-unlocked-reopened-2026-12-31.png`](docs/screenshots/portable-vault-brave-unlocked-reopened-2026-12-31.png).

## Spending-authority preflight — 2026-12-31

The recovered Brave runtime ran the pinned SDK's `checkTransact` and `estimate`
for `0.0000010 USDC` to the existing payout signer
`GDJG6RFOYMTV7FNVSS4P66WLUFS4HPDNO67WDAQ4DT5AJKSV7E525N6V`. Horizon confirmed
the official USDC trustline for issuer
`GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`; current public
USDC balance is `0.0000000`.

Preflight passed: one SDK pool transaction, `0.0001000 USDC` pool fee,
`0.0097040 USDC` available, 3 spendable notes, 0 pending notes, SDK
`maxSpend()` `0.0096020 USDC`, selected `0.0097000 USDC` input at ledger
`6,499,985` / leaf `18`, `0.0095990 USDC` change and `0.0096030 USDC`
expected remaining balance. The protocol deposit minimum is `0.0100000 USDC`
and deposits are open; it does not constrain withdrawal.

Before authorization, no proof, signature or transaction was created. The pinned SDK's public
`estimate` does not expose the exact Soroban XLM resource-fee amount, but the
supported `withdraw` path performs simulation, resource-fee application,
authorization checking, signing, submission and confirmation internally. The
withdrawal signer pays the Testnet XLM fee. Customer authorization was the
remaining gate at that point; the authorized result is recorded at the top of
this handoff.

The recovered Brave Vault was safely locked through the visible Lock control;
the lock-state screenshot is preserved at
[`portable-vault-brave-locked-2026-12-31.png`](docs/screenshots/portable-vault-brave-locked-2026-12-31.png).
The customer then unlocked the same Brave origin with the existing recovery
passphrase, and the balance, note count, identities and preflight remained
unchanged. No original Chrome data was touched.

Immediate read-only Horizon balances before authorization preparation were
`9,997.7455151 XLM` for the protected owner and `9,999.5771998 XLM` for the
withdrawal signer. Both accounts had `0.0000000` public USDC and the official
USDC trustline. No external funding wallet is required for the direct SPP
candidate.

## Earlier isolated Path A probe — superseded 2026-12-31

The preceding disposable Chrome probe stopped before reconstruction because no
passphrase was entered. It is retained as historical context only; the Brave
success above is the current checkpoint.

## Live runtime and OPFS location follow-up — 2026-12-31 (historical pre-recovery evidence)

The running single `localhost:3001` server serves the rebuilt SPP bundle. The
normal Vault path requests `existing` / `createNew: false`; the pinned SDK
receives `spp.encrypted.db` and `open`. There is one application storage open
and one client construction, with the client receiving the already-open
storage.

Read-only inspection of the original Chrome `Default` profile mapped
`http_localhost_3001` to File System container `705`. That origin has a
non-empty pool under `.opfs-sahpool`; `.opfs-sahpool-encrypted`, the pinned
SDK's current encrypted default, is absent. The original data was not deleted
or cleared. Chromium's opaque payload files were reported only by path, size
and timestamp; no encrypted contents were opened. Preserved recovery
snapshots contain no Chrome File System tree.

The actual pinned worker was exercised in a newly allocated disposable Chrome
profile. Its default encrypted path completed `create`, `close`, and `open`.
An empty arbitrary directory override failed for both create and open; an
override to an already-valid SDK database worked. The app now leaves directory
resolution to the pinned SDK and fails closed on a legacy-only profile rather
than migrating or creating a replacement. No storage mutation, passphrase
change or transaction occurred.

Verified: `npm run test:spp-storage` **6/6**, `npm run test:spp` **6/6**,
`npm run test:spp-recovery` **4/4**, `npm run test:spp-storage-browser`
**1/1**, TypeScript, production build, and served-bundle checks. The original
browser LevelDB contains the encrypted funding-identity marker, and the
recommended encrypted backup is now confirmed at the exact Downloads path
above. Path A remains blocked on its existing passphrase; the public RPC
historical range is currently queryable, while a bootnode remains conditional
and unconfigured.

## Existing Vault unlock blocker — 2026-12-31

`b36ae6a` fixed purpose selection. `071c0c9` introduced a legacy-directory
override without behavioral SDK evidence; the disposable worker lifecycle
disproved it as a valid creation path and the override was removed. The
original Vault is a core regression and remains unresolved. Do not request
another manual unlock until a compatible database format or supported restore
artifact is identified.

## Latest feasibility — Portable Vault recovery — 2026-12-30

Status: **PATH A IMPLEMENTED LOCALLY; clean-profile funded-note acceptance
BLOCKED on the recovery passphrase**. The pinned SDK supports
`Storage.open({ createNew: true })`, `Client.sync()`, privacy-key derivation,
and note/balance reads with spent-state fields. A new client can therefore
rebuild state from deployment events when the RPC history is complete or a
trusted SPP bootnode supplies the missing range. Origin-scoped OPFS is not
itself a cryptographic impossibility in Tacenda's passphrase-derived key
scheme, but Tacenda has not implemented an archive boundary. The funded
identity has not yet been reconstructed in a clean profile, so the recovery
acceptance criterion remains open. The new Vault recovery control refuses a
populated SPP store, restores only encrypted identities, synchronizes history,
and refuses registration or financial operations. No transaction or
browser-storage mutation was performed. Full findings are in
[`docs/PORTABLE_VAULT_RECOVERY_FEASIBILITY_2026-12-30.md`](docs/PORTABLE_VAULT_RECOVERY_FEASIBILITY_2026-12-30.md).

Implementation checks: `npm run test:spp-recovery` **2/2**, TypeScript and
production build pass. Next proof: disposable clean-profile Path A
reconstruction, explicit
historical-sync/bootnode result and exact comparison of note IDs, amounts,
ledgers, `pending`, `spent` and spendable balance. Path B is a fallback that
requires a closed whole-directory encrypted archive and staged integrity
checks. Path C is unsupported without an official SDK note-state API.
Focused checks: confidential recovery **10/10** and SPP separation/recovery
**6/6**.

## Latest milestone — limited gasless USDC implementation — 2026-12-30

Status: **PASS — LIVE ACCEPTANCE COMPLETE**. The approved reduced proof
completed on Arbitrum Sepolia: fixed `0.000005 ETH` delivery, native USDC,
bounded EIP-3009 authorization, server-only collection, durable one-request
accounting, existing Stellar Gas Station delivery reconciliation, explicit
exact-USDC refund and a subsequent Standard USDC payment. It is custodial,
non-atomic and Testnet-only; no trustless, atomic or production-ready claim is
permitted. See
[`docs/GASLESS_USDC_IMPLEMENTATION_2026-12-30.md`](docs/GASLESS_USDC_IMPLEMENTATION_2026-12-30.md).

Funding preparation is independently complete. The existing source is
`0x532647B5E7a59F53f531e0e2ae793db96C2aff98`; the proof treasury candidate is
`GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5`; and the configured
service relayer/collection wallet is
`0xfEDAa7982C5F42095CD0599A6EB62df4349e0d91`. The customer fixture is
`0x728Ac67A12Ec81d931f1c0Cf1F04761A98aaC901`. It was collected for exactly
`0.001000 USDC`, received exactly `0.000005 ETH`, then sent exactly `0.000100
USDC` to the existing merchant
`0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4` on Arbitrum Sepolia. Final
customer balances are `0 USDC` and `0.00000389138011675 ETH`; the relayer
retained `0.000097932201984 ETH` after collection gas.

The refill hashes are collection
`0xa20c0761cf5f7c5c02b1f3945d4ccedb5a5a844183b46a39e9bc70b9deabba43`, Stellar
source `8e8764b9461d7b5ed47ec4a355fda11288a47e3b88be396623726b04a8a4e079`,
and delivery
`0x99afae6629306b0fe6d1ed0a5289818f68c116b452d165f1e4ca0fc5a5c1a328`. The
subsequent Standard payment is
`0xcbb639302904186766e42310353b01694c35d7b12c8a0c537bafad4f4fd5f0d9`.
The actual Stellar debit was `0.4645475 XLM` against a `0.4652217 XLM` cap;
the implementation note records the `6,742` stroop unused allowance.

The first customer signature attempt used a stale ten-minute quote and was
rejected by Circle as expired before any collection transaction was submitted.
The customer balance, relayer balance, EIP-3009 nonce state and Stellar
treasury were independently reconciled; the failed request is explicitly
`expired`. The timing fix now derives validity from the latest Arbitrum block,
checks chain time in the UI and server, and requires 30 seconds of headroom
before signing or collection. The stale request was later expired through
normal reconciliation. The raw stroops customer-facing formatting issue
remains recorded for final UI cleanup.

The subsequent fresh authorization was rejected in read-only preflight with
`FiatTokenV2: invalid signature`. The deployed `USD Coin`/version `2` domain,
chain ID `421614`, verifying contract, on-chain domain separator,
`ReceiveWithAuthorization` field set and expected digest were independently
verified. The exact OKX signature was not persisted, so its specific wallet-side
mismatch is not retrospectively identifiable. Browser and server signer
recovery, digest binding, post-switch chain verification and `v/r/s`
normalization are now implemented. That failed request was expired through
normal status reconciliation; the later settled request used the corrected
path. Hard refresh was required before the successful customer authorization;
browser storage was preserved.

The current proof uses existing sponsor/relayer fallback credentials because
proof-specific overrides are not configured. This is acceptable only as a
disclosed Testnet limitation and is not production key separation. Gasless
`2/2`, existing Gas Station `12/12`, route matrix `4/4`, UI workflow `8/8`,
TypeScript, production build and diff checks pass. Activity now retrieves the
settled gasless request from its browser request key and server ledger, while
the existing Standard completed-history key remains the source for the payment
receipt. Portable Vault recovery feasibility is the next milestone after this
local checkpoint.

## Authoritative current milestone — BNB customer acceptance — 2026-12-30

Status: **PASS**. BNB customer acceptance is complete and checkpoint-ready.
The ordinary customer refill delivered exactly `0.00001 tBNB` once, the
existing merchant received the separately authorized `0.000001 BNB` native
transfer, and both receipts were independently reconciled without a duplicate
source submission or duplicate destination delivery.

The durable evidence, exact hashes, GUID, balance deltas, XLM fee breakdown,
Activity PASS, screenshots and the honest RPC recovery limitation are in
[`docs/GAS_STATION_CUSTOMER_ACCEPTANCE.md`](docs/GAS_STATION_CUSTOMER_ACCEPTANCE.md).
The initial `limit exceeded` error was not self-healed: a targeted BNB RPC and
bounded log-lookback fix was required, followed by the customer’s manual page
refresh and reopening of the existing persisted receipt. No transaction status
or local receipt was manually modified. Future temporary endpoint failures
still require a reachable endpoint and manual refresh/reopen; automatic
failover/retry/resend is not demonstrated.

The requested customer-facing terminology cleanup is implemented locally:
completed refills say `Refill completed`, native amounts are human-readable,
technical storage wording is customer-friendly, and exact raw values/internal
statuses remain in expandable technical details. The later approved gasless
implementation milestone supersedes the earlier feasibility-only instruction.

## Gasless USDC feasibility — revised prefunded Stellar treasury — 2026-12-30

Read [`docs/GASLESS_USDC_SCOPE_REDUCTION_2026-12-30.md`](docs/GASLESS_USDC_SCOPE_REDUCTION_2026-12-30.md)
for the final 15-minute scope reduction. The recommended limited proof is
**CONDITIONAL GO within 4–6 focused engineering hours** using a
service-controlled EIP-3009 collection wallet, one fixed Arbitrum Sepolia
refill and the existing Stellar Gas Station. A new escrow router is not
strictly necessary for this proof, but the flow is custodial and non-atomic.

The existing Stellar sponsor candidate and funded Arbitrum source can provide
Testnet working capital without real-money expenditure. The configured EVM
relayer currently has zero ETH, and the current customer candidate is not a
zero-ETH USDC fixture, so Testnet funding transfers and a fresh customer
address are still required. The approved implementation is local only; live
execution remains gated on those customer-controlled funding actions. Portable
Vault recovery remains deferred until the proof is accepted and checkpointed.

## Current milestone — Final Gas Station customer acceptance — 2026-12-30

Status: **PARTIAL — contract proofs, local customer workflow and build checks
pass; ordinary-customer Freighter/browser acceptance remains outstanding**.

The final desktop dashboard density correction is implemented locally for the
100% browser-zoom target. The header is a compact 56px utility rail with
aligned Stellar/OKX rows and Add wallet beside them; the ledger number is no
longer visible. Pay now uses reduced page gutters, typography, field heights,
settlement selections, funding rows and primary-action height, with shared
dashboard density carried through Receive, Vault, Activity, Gas Station and
wallet assets. No wallet session, browser storage, payment logic or Vault
identity changed. Manual rendered inspection at 1280×800 and 1440×900 remains
the next browser action.

The durable acceptance record is
[`docs/GAS_STATION_CUSTOMER_ACCEPTANCE.md`](docs/GAS_STATION_CUSTOMER_ACCEPTANCE.md).
Arbitrum Sepolia and BNB Chain Testnet remain the only executable native Gas
Station routes. Arbitrum has the contextual Pay-to-Refuel path; BNB is a
standalone native-gas refuel because BNB stablecoin Pay/Receive is not
supported. Existing exact native-value proofs and Arbitrum configuration are
preserved.

The browser adapter obtains a fresh quote and state-aware prepared envelope,
then validates and signs that reviewed envelope directly within its 60-second
quote validity window. It does not re-prepare the transaction during the
Freighter authorization click, because Soroban ledger/resource metadata can
change between two otherwise equivalent read-only preparations.

Acceptance-focused local evidence is green: Gas Station `11/11`, route matrix
`4/4`, gas preflight `7/7`, UI workflow `8/8`, external wallet `4/4`, Pay
`6/6`, receipt accounting `2/2`, TypeScript, guarded production build and
`git diff --check`. The single server is restored at
`http://localhost:3001` with an HTTP 200 health check.

The manual Pay review blocker was fixed without changing the draft. Review and
execution now repair a stale EIP-6963 provider key only through the persisted
wallet brand plus an exact `eth_accounts` match for the already-bound customer
account. Same-account MetaMask, wrong-account OKX and arbitrary injected
provider fallback remain rejected. Focused wallet, Pay, CCTP and external
wallet regressions pass (`5/5`, `6/6`, `10/10`, `4/4`).

The read-only MetaMask Stellar Snap audit is preserved in
[`docs/METAMASK_STELLAR_SNAP_COMPATIBILITY.md`](docs/METAMASK_STELLAR_SNAP_COMPATIBILITY.md).
Both reviewed candidates are **BLOCKED**: each has an npm-valid tarball but a
manifest source hash that does not match its exact `dist/bundle.js`; do not
install or bypass validation. No browser profile, wallet or signer code was
changed. Continue customer acceptance with the selected Varial/Freighter
Stellar account and funded OKX Arbitrum account.

No attached browser/Freighter session was available for rendered inspection,
ordinary-customer wallet authorization, contextual Arbitrum continuation or
BNB standalone browser delivery. Those are explicitly pending, so neither
route is fully customer-verified. No browser storage was cleared or mutated.
Solana research remains preserved/deferred with no toolchain, program, NEAR
integration or mainnet transaction. Portable encrypted Vault recovery has not
started; it is the next major milestone only after this browser acceptance is
completed.

The latest functional blocker was isolated before any authorization. The
frontend `quote_gas_drop` simulation succeeded for the ordinary customer and
Emergency amount, but the exact frontend `send_gas_drop` simulation failed in
the deployed source OApp with `UnreachableCodeReached`. Full Soroban
diagnostics identified `send_gas_drop` on `CBX6...EP4CYW`; no receiver or
LayerZero delivery operation ran. The frontend fee map used `u128` values even
though the deployed `MessagingFee` fields are `i128`. The CLI-built equivalent
with `i128` simulated successfully, so the adapter now encodes both fee fields
as `i128` and retains decoded diagnostic events in errors/logs. Focused Gas
Station, route, gas-preflight and Pay tests, TypeScript, production build and
`git diff --check` pass. No transaction was signed or broadcast. Resume by
requesting a fresh quote in the open Arbitrum modal.

The following quote attempt failed because the adapter expected
`base_reserve_in_stroops` on the Horizon root document. Current Horizon 30
omits that root field, while the authoritative latest closed-ledger response
still reports it. The adapter now reads
`/ledgers?order=desc&limit=1`, validates the returned reserve as an integer
stroop value and preserves the fail-closed error when it is absent or invalid.
Live data validated ledger `6527814`, base reserve `5,000,000` stroops and
customer spendable balance `99,990,000,000` stroops (`9,999 XLM`). The account
endpoint, unit conversion and subentry formula were unchanged. No wallet
authorization or broadcast occurred.

The next manual authorization blocker was then isolated before signing. The
old submit path re-quoted and compared the entire fingerprint, including the
latest ledger and prepared envelope hash. Two live read-only preparations of
the same source, recipient and `0.000005 ETH` request had identical source
sequence, LayerZero native fee, contract, function, payload, options, fee-map
arguments and Soroban footprint. The send simulations differed only in
Soroban resource fee (`65,720` versus `65,724` stroops), so the total Stellar
fee and transaction envelope hash differed by the expected four stroops. Each
prepared transaction also received a new 180-second time bound and ledger
number. These are preparation metadata changes, not a destination or amount
change; the resource fee itself remains bound to the reviewed maximum and is
not silently increased.

The submit path now validates the reviewed XDR directly: exact Stellar source
and unchanged account sequence, unexpired time bound, source OApp and
`send_gas_drop` call, destination EID, recipient/amount payload, LayerZero fee
map, Soroban resource fee, inclusion fee and exact maximum XLM expenditure.
Freighter's returned signed transaction is compared to that reviewed unsigned
envelope before submission. No re-quote, fee increase, provider fallback or
automatic resend occurs. Focused Gas Station tests and TypeScript pass; no
wallet signature or transaction broadcast has occurred. The next browser
action is to obtain one fresh quote in the existing modal and click
`Authorize Stellar refill` once.

The next manual Pay blocker was the raw `signal is aborted without reason`
message from Arbitrum gas readiness. The configured public RPC returned the
ordinary customer's zero ETH balance in 6.683 seconds, just below the
frontend's seven-second timeout; the exact `0.250000` USDC transfer gas
estimate and gas price returned successfully in a read-only probe. No wallet
rejection or confirmed insufficiency was involved. The gas adapter now has a
12-second bounded timeout with a customer-friendly retry message, explicit
superseded/unmount cancellation and stale-result protection. Unknown gas
remains fail-closed and preserves the draft; the affected source is not
authorized, the payment estimate becomes unavailable rather than showing a
zero debit, technical details are collapsed, and `Retry gas check` clears only
the unknown state and reruns the original plan. Confirmed insufficient gas
still opens contextual Gas Station. Gas preflight `7/7`, Dust-Sweep `9/9`, UI
workflow `8/8`, TypeScript and diff checks pass. No wallet prompt or
transaction broadcast occurred.

The next browser action is to click `Retry gas check` in the preserved Pay
draft once. If the read succeeds, review should restore the original `0.25`
USDC source plan; if it reports confirmed insufficient ETH, continue with the
existing contextual Arbitrum Gas Station flow.

## Current milestone — Solana native Gas Station feasibility — 2026-12-30

Status: **PASS for nativeDrop primitive / BLOCKED for Tacenda exact-once
Solana delivery**.

Read [`docs/GAS_STATION_SOLANA_FEASIBILITY.md`](docs/GAS_STATION_SOLANA_FEASIBILITY.md)
for the second-pass source audit, current Devnet rent read, NEAR dry quote and
revised implementation estimate. Solana EID `40168` and the official protocol
programs are deployed. The Solana Executor can perform a direct System Program
nativeDrop to an arbitrary writable key, but its instruction does not consume a
GUID or nonce. The duplicate nativeDrop behavior proven on Arbitrum is therefore
a structural Solana risk; no Solana duplicate was broadcast.

The fastest safe architecture is an adaptation of LayerZero’s generic
`oapp-solana` template: Store/peer PDAs, dynamic recipient account discovery,
Endpoint `clear` before an exact Executor/payer-to-recipient System transfer,
and no OFT, ATA or application liquidity. The EVM receiver cannot be reused.
No implementation, faucet request, deployment, peer/configuration write or
broadcast occurred. The safe estimate is 8–16 focused hours after toolchain
setup. NEAR Intents has a mainnet XLM→SOL quote but no testnet deployment.

Read-only BNB quotes remain healthy for Emergency `0.000005` (`1.3666074 XLM`),
Small `0.00001` (`1.3936976 XLM`) and Larger `0.00002` (`1.4478780 XLM`); each
returned a state-aware preflight with no restoration. Arbitrum and BNB remain
preserved and executable; do not start Solana deployment without fresh approval.

## Current milestone — BNB Gas Station deployment and exact-once proof — 2026-12-30

Status: **PASS at contract level — frontend route integrated; ordinary customer
Freighter acceptance remains outstanding**.

BNB Testnet chain ID `97` / LayerZero EID `40102` was revalidated against the
Stellar EID `40600` pathway, including Endpoint, default libraries, required DVN,
Executor and the `0.01 BNB` native cap. The existing payable
`GasStationReceiver` was reused unchanged at
`0x370915a84465069bdC3F9E506dFE3BA95353f407`.

Deployment transaction:
`0x7da3ecb2a77a59517b1987034a6ef6cb4e6410adac62d2a24fc6ade91cbb3b36`;
actual fee `0.0001271334 tBNB`. BNB peer/options transactions are
`0x88de74673c9762180abb860fa023acdc1db4fbfb605ae789555cfb816dffc359` and
`0xb802520de1bdff9b7521618d0617e2e60820520624391f785e250cd8adf1be97`, with
actual fees `0.0000047843` and `0.0000052659 tBNB`. Stellar source
peer/options charged `0.0222544 XLM` total.

The fresh live quote paid `1.3666074 XLM` messaging fee and bounded the source
send at `1.5173022 XLM`; the submitted source transaction
`8de9896d053809a48a3c8ca818f0160eb5738961fc3102ef9bf65eb77f5e41e0` charged
`0.1310378 XLM`. Total actual XLM spend was `1.5198996 XLM`, within 50 XLM.

Fresh recipient `0xF2dfdF1EaFa5926860a42B0C16C79341D9c73194` moved from zero to
exactly `0.000005 BNB`. GUID
`0x32a34d55f35fd0c683dd95a18bbfd90344e9882ed0ade7a82b72861017c835a2` has
exactly one receiver event, `consumedGuid == true`, and destination transaction
`0xaffdb920131ae311df351a82f7881a7235906ac0a66f3fed81173c51ce9ed1fd`.
The receiver retains zero BNB. The existing Arbitrum peer/options read back
unchanged before and after.

The shared Gas Station registry/panel now enables only the proven Arbitrum and
BNB native routes, with route-specific assets, presets, quotes, destination RPC
reconciliation and persistent route receipts. BNB stablecoin Pay/Receive is not
enabled. Ordinary Freighter customer authorization and rendered browser
acceptance remain outstanding; do not call the route fully customer-verified
until those are tested.

## Historical BNB route preparation checkpoint — 2026-12-30

Status: **PARTIAL — BNB protocol feasibility and local deployment preparation
pass; route execution is funding-blocked before broadcast**.

Read [`docs/GAS_STATION_BNB_ROUTE_PROOF.md`](docs/GAS_STATION_BNB_ROUTE_PROOF.md)
before continuing. BNB Testnet is EID `40102` / chain ID `97`; Endpoint V2
reports support for Stellar EID `40600`. The read-only default path is one
required LayerZero Labs DVN, receive confirmations `1`, send confirmations `5`,
and Executor native cap `0.01 BNB`. Base’s `isSupportedEid(40600) = false`
result is confirmed as an endpoint/library limitation, not a missing Tacenda
default. Solana has transport metadata but no proven direct native-SOL refill
program/account route.

The existing `GasStationReceiver.sol` remains unchanged and is suitable for a
separate BNB deployment: payable `lzReceive`, trusted peer, exact native value,
GUID consumption, atomic recipient forwarding and no nativeDrop/prefunded
liquidity. The local read-only probe is
[`bnb-route-readiness.mjs`](poc/layerzero-gas-station/scripts/bnb-route-readiness.mjs)
and reports a receiver creation estimate of `1,282,361` gas / `0.0001282361`
tBNB at the observed Testnet gas price, plus native/WBNB transfer and approval
estimates (`21,225` / `34,565` / `46,145` gas). Run it with
`npm run readiness:bnb --prefix poc/layerzero-gas-station`.

The official online faucet requires `0.002 BNB` on BSC Mainnet, and the
official Discord/Telegram alternatives require external social authentication.
Neither path was attempted. The BNB deployer and fresh destination both had
zero native balance, so the authorized deployment stopped before any faucet
claim, signing, peer write or live refill. No complete source quote was
approved: the BNB quote correctly returned source error `#2001` while the BNB
peer was absent. The route remains **PARTIAL / NOT CUSTOMER-VERIFIED**.

Local evidence is green: EVM compile, Forge receiver tests **7/7**, and
state-aware preflight tests **21/21**. The probe has no signer, wallet-file,
configuration-write or broadcast path. Arbitrum remains the only executable
route; do not enable BNB in the product route registry until deployment,
peer/options readback, fresh quote/simulation and the authorized exact-once
delivery proof are complete. Do not modify the existing Arbitrum peer.

No deployment, peer update, wallet authorization, broadcast, faucet claim or
browser-storage change occurred in this checkpoint. The existing Arbitrum peer
and enforced option read back unchanged; BNB remains disabled in the registry.

## Multi-Network Gas Station feasibility — 2026-12-29

Status: **PARTIAL — evidence matrix and local fail-closed route selector
implemented; Arbitrum remains the only executable route**.

Continue from HEAD `fe45086` and preserve the dirty worktree. The read-only
matrix is in [`docs/GAS_STATION_MULTI_NETWORK_FEASIBILITY.md`](docs/GAS_STATION_MULTI_NETWORK_FEASIBILITY.md).
BNB Chain Testnet is promising but has no Stellar source peer or destination
receiver. Solana Devnet has LayerZero programs but needs a separate program and
account/PDA adapter. Base Sepolia is blocked by the current endpoint
`isSupportedEid(40600)` check. Ethereum is unproven; Tron and Polygon Amoy are
deferred.

`frontend/src/lib/gasStationRoutes.ts` is the typed capability boundary. Only
Arbitrum has `executable: true`; the Gas Station selector disables all other
routes and invalidates quotes when the selection changes. The existing
Arbitrum `gasStation.ts` adapter, exact-value receiver assumptions, fresh quote
binding, reserve/TTL checks, delivery reconciliation and no-resend behavior are
preserved. Do not add a generic cross-chain adapter that hides Solana or TVM
security differences.

The current source-peer map has only EID `40231`. A current read-only Arbitrum
quote attempt returned Soroban `#1114`; treat that as an operational blocker or
unknown for a new run, while retaining the historical exact-once evidence. No
new route has current quote economics. No deployment, peer config change,
wallet prompt, broadcast or financial transaction occurred.

Focused route/UI tests are **4/4**, existing Gas Station **6/6**, gas preflight
**6/6**, TypeScript, production build and `git diff --check` pass. The single
server is being restored at `http://localhost:3001`; rendered selector/focus
inspection remains pending because no browser session was inspected. Do not
deploy or configure BNB/Solana until the user explicitly authorizes the
route-specific proof sequence.

## Final Receive state isolation and refresh corrections — 2026-12-29

Status: **IMPLEMENTED LOCALLY — Receive-focused regressions 62/62, TypeScript,
production build and whitespace checks pass; browser acceptance is manual**.

The remaining Receive defect was stale shared state. On mount, the component
selected a persisted request automatically, and the draft quote/accounting
read from that selected request. Editing `0.300000` while the old `0.250000`
request was selected could therefore leave the old `0.2499000` Vault-credit
calculation visible.

The draft is now isolated from selected request details. Receive starts with a
clean composer; persisted requests are loaded for the list but selected only
after an explicit click or immediately after that request is newly created.
`New request` / `Back to new request` clears the composer without deleting
anything. Draft quotes are keyed to exact integer amount units and source
network, invalidated on relevant input changes, and guarded against out-of-
order responses. New public links are encoded from the exact newly created
request and continue to use the current application origin.

The `0.300000` reference accounting is exact: requested arrival `0.300000`,
CCTP fee `0.000039`, expected payer debit `0.300039`, SPP fee `0.0001000`,
expected Vault credit `0.2999000`. Receive/checkout/Activity/Vault do not add
continuous request polling. Manual request Refresh is read-only, has a loading
state and last-checked time, and no refresh path broadcasts or authorizes.

No browser storage, encrypted identity, wallet credential or blockchain state
was changed. The single server is restored at `http://localhost:3001`. Manual
browser checks at 100% and 75% zoom, console inspection and the live acceptance
transaction remain outstanding; stop before any live transaction.

## Separate receiver, payer checkout and Vault withdrawal — 2026-12-29

Status: **PARTIAL — local implementation, automated regression and production
build pass; browser and two-profile acceptance remain manual**.

Receive is receiver-only. It creates a request-bound independent G address,
copies a public unsigned `/receive-checkout` link, and imports a payer source
burn for read-only reconciliation before the receiver’s existing SPP runtime
shields the confirmed Stellar arrival. The payer checkout uses its own EVM
wallet, native USDC and gas; it stops after the public Stellar mint and never
opens the receiver’s Vault or protected identity. The link is deliberately
unsigned because no paid backend or custom cryptography was introduced, so the
checkout warns the payer to verify the request through a trusted channel.

Vault has a **Withdraw private funds** action that routes to the existing Pay
private-only settlement engine and excludes external funding balances. The
1.3-basis-point CCTP quote is rendered as `0.013%`; integer fee accounting is
unchanged.

The existing `0.250000 USDC` Base / `Video Editing` request was preserved. Its
`preparing-receiver` completion state was not directly inspectable without the
preserved browser profile and automation; no replacement identity or deletion
was performed. Manual source-hash import is the current cross-device
reconciliation mechanism. Authenticated request signing, passive notification
and automatic discovery of a second-device payment remain blockers.

## Production-style private receiving integration — 2026-12-29

Status: **PARTIAL — main Receive integration implemented and typechecked; live
browser acceptance and customer-authorized receipt remain pending.**

The retired invoice-first surface is replaced by a compact receiver request
flow. It uses the shared receiving capability registry for Base, Arbitrum and
Ethereum Sepolia; requires the existing Private Vault, creates a fresh
request-bound receiving G-account, and reuses the existing CCTP forward-to-G
and delegated SPP deposit runtime after verified payer evidence is imported.
It deposits `arrived - 0.0001000` USDC into the protected primary note owner’s
Vault.

`tacenda:receiving:requests:v1` stores only request/lifecycle/receipt metadata.
Activity reads these records. Interrupted source burns retain their hash and
can be resumed after refresh without a reburn. No private key, passphrase,
provider object, wallet prompt, broadcast, deployment or storage clear occurred.
Ethereum receiving is implemented locally and read-only compatible but not
live-verified; Base/Arbitrum retain the historical verified receiving evidence.
Browser rendering, 100%/75% zoom, clean-console and real customer execution
remain manual blockers.

## Network and asset architecture audit — 2026-12-29

Status: **PARTIAL — Ethereum Sepolia implementation and bounded read-only
compatibility checks pass; no live execution or browser acceptance occurred.**

`frontend/src/lib/networkRegistry.ts` is now the typed capability boundary for
discovery, exact native Circle USDC funding support and later gas/provider
eligibility. Ethereum Sepolia is wired through Pay/CCTP preparation, Standard
same-network and cross-network settlement, Private Stellar settlement,
fragmented funding, gas preflight, recovery, receipt accounting and the
destination relayer. Gas Station remains Stellar → Arbitrum only; Receive was
not changed; other discovered networks remain unsupported.

Exact route constants and the smallest customer acceptance plan are in
[`docs/ETHEREUM_SEPOLIA_ARCHITECTURE_AUDIT.md`](docs/ETHEREUM_SEPOLIA_ARCHITECTURE_AUDIT.md).
The ordinary customer wallet and separate Freighter funding account still must
be selected manually. No protected SPP identity, private key, wallet prompt or
transaction was used.

## Customer workflow and UI architecture correction — 2026-12-29

Status: **IMPLEMENTED LOCALLY, AUTOMATED-TEST AND BUILD VERIFIED — BROWSER
ACCEPTANCE PENDING**.

Pay is the default composer; primary navigation is Pay, Receive, Vault and
Activity. Connected Wallet Assets and native-gas readiness are in Pay and do
not require Vault unlock. Vault's public portfolio-assets surface was removed.
Activity persists unresolved recovery and completed receipts. The shared Gas
Station panel remains reachable from Pay and the Arbitrum gas row, with close/
return preserving the Pay draft and no automatic authorization.

The UI workflow regression is **6/6**. Gas Station `6/6`, gas preflight
`6/6`, Pay `6/6`, wallet connection `4/4`, Receive `4/4`, SPP `6/6`, receipt
`2/2`, TypeScript, whitespace checks and the guarded production build pass.
No wallet prompt, transaction, deployment or browser-storage change occurred.
Browser rendering at 100%/75% zoom remains manual because no browser session is
available. Keep the existing profile on `http://localhost:3001`; do not switch
to `127.0.0.1` or clear storage.

Before this restructuring, Gas Station was isolated as local commit `9acfee2`
and tag `gas-station-integration-implemented-2026-12-29` via a temporary Git
index, preserving unrelated staged/unstaged work. It was not pushed. The UI
correction remains uncommitted until manual browser acceptance; proposed
follow-up tag: `gas-station-ui-acceptance-ready-2026-12-29`.

Read-only acceptance preparation: the separate public Stellar reference
account `GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5` currently
has `19,947.4812648 XLM`, zero subentries and `19,946.4812648 XLM` above the
`1.0000000 XLM` classic reserve. It is the existing deployer identity, so use
it only as a funding-feasibility reference; the ordinary-customer acceptance
must connect a separate non-protected G-account through Freighter. The prior
disposable Arbitrum recipient `0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50`
now has `0.00040895 ETH` and `0 USDC` and must not be drained. The fresh
customer wallet and fresh merchant address are still unselected.

The revised value-path read-only preflight for `0.000005 ETH` returned
expected/max `0.4643426 XLM` at ledger `6513818`, with no signing or broadcast.
The read-only Arbitrum ERC-20 transfer estimate was `62,985` gas at
`20,948,000` wei (`0.00000131940978 ETH`, `0.000001583291736 ETH` with 20%
reserve). Re-quote and re-estimate after the ordinary customer wallet and
merchant are selected; these values are not live-transaction approval.

## Gas Station application integration — 2026-12-29

Status: **IMPLEMENTED LOCALLY, AUTOMATED-TEST AND BUILD VERIFIED — NO
FINANCIAL TRANSACTION**.

The browser Gas Station is integrated with Tacenda's existing Portfolio and
Pay review flow for the approved Stellar Testnet → Arbitrum Sepolia route. It
uses the deployed revised native-value path only; the browser path has no
`nativeDrop`, redeployment, server signer, sponsor or protected SPP note-owner
funding. Pinned deployment values are:

- Stellar source OApp: `CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW`
- Arbitrum receiver: `0xac83db8225735b98fbaaefe8a4d69c66cab55bbe`
- LayerZero route: source EID `40600` → destination EID `40231`

Portfolio Arbitrum gas rows expose **Refuel**. An insufficient exact Arbitrum
gas preflight from Pay opens the same panel with the required amount. The
customer selects Emergency, Small reserve or Custom native ETH; the panel
requires a public Stellar G-account connected through Freighter, re-quotes and
re-simulates immediately before signing, checks reserve/TTL/resource fees,
shows expected and maximum XLM expenditure, and rejects a changed quote
fingerprint.

The receipt verifier reads the Stellar source result and `gs_sent` GUID,
matches the receiver's `GasStationReceived` event to the reviewed recipient
and amount, confirms `consumedGuid`, and compares the destination native
balance delta. It stops on missing, insufficient, excess or discrepant
evidence; automatic resend is disabled. Local active receipts and exact-once
completed history survive refresh, and the panel returns to Pay after a
verified delivery.

Verified locally: `npm run test:gas-station` `6/6`, `npm run test:gas-preflight`
`6/6`, `npm run test:pay` `6/6`, `npx tsc --noEmit`, `git diff --check`, the
guarded production build, preserved LayerZero preflight `21/21`, and revised
receiver `forge test --use solc --offline -vv` `7/7`. No live transaction or
deployment was submitted. Browser rendering, wallet prompts, 100%/75% zoom,
and interactive delivery verification remain manual/pending in the absence of
an available browser session.

Acceptance-prep follow-up: `GasStationPanel.tsx` now clears a stale quote when
the modal closes or its source, destination or required refill changes, while
leaving persisted recovery and the underlying Pay draft intact. Focused tests,
TypeScript, whitespace checks and the guarded production build pass after the
fix; the single server is healthy at `http://localhost:3001`. The documented
Arbitrum payer currently has `0.0099832161357715 ETH` and `18.797066 USDC`, so
it must not be drained to manufacture the zero-ETH scenario. A suitable
customer-controlled Stellar account and fresh merchant address are still
required before fresh quote/read-only acceptance checks. Browser acceptance is
not complete; the pre-restructuring integration checkpoint is already
`9acfee2`/`gas-station-integration-implemented-2026-12-29`, while the UI
correction remains outside that checkpoint pending manual review.

## Current LayerZero custom OApp deployment result — 2026-12-29

The authorized incremental custom-OApp deployment completed on Testnet. The
full evidence ledger is [`custom-oapp-deployment-2026-12-29.md`](poc/layerzero-gas-station/evidence/custom-oapp-deployment-2026-12-29.md).

- Stellar OApp: `CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW`.
- EVM receiver: `0x370915a84465069bdC3F9E506dFE3BA95353f407`.
- Configuration transactions succeeded on both chains; owner/delegate,
  Endpoint, peers, enforced options and current LayerZero metadata were read
  back. No new DVN or Executor was deployed.
- Custom send: Stellar `8d2e934f5e743219737fde7d1e57918751c59c3498caf038bfc01d398cb05a14`;
  GUID `0x5736c4c3b1978a243a9b16435c26aa18bc9cee6c89cd510494f91c34fd14c737`;
  Executor delivery `0xc1f7e8ddb5d661d06f74484a13263393b45b31a10ee8f45bca99042cb03b93bf`;
  primary native drop `0x7477f3764c2ed9315c6e3d413acc18e835c8fd5d814e6dfae9d8cf1e946de564`.
- The state-aware custom preflight passed with `0.4611941 XLM` quoted and a
  `0.4815503 XLM` maximum send total; the deterministic suite remains **21/21**.
- Actual cumulative spend was `15.2303701 XLM` and owner-funded EVM movement
  was `0.00008820701 ETH`. Counting the observed duplicate recipient credit,
  total ETH movement was `0.00009820701 ETH`; both hard ceilings were respected.

The exact recipient balance did not remain exact: it was `0` before delivery,
then `0.000005 ETH` after the LayerZero native-drop transaction, and
`0.000010 ETH` after a second successful Executor call
`0xa742737912c41a4ebe79010374fcf94c537617a60e1ab3680d9300beecf7af47`.
The receiver OApp `received` counter is `1`, so the duplicate affected only
native-drop credit. Tacenda did not resend or submit a return transaction.
The milestone is therefore **custom delivery PASS / exact-once exact-amount
acceptance BLOCKED**. Test B remains pending and was not attempted.

## Duplicate native-drop diagnosis — 2026-12-29

The source transaction and packet were decoded and contain exactly one native-
drop instruction. Two separate successful `Executor.nativeDrop` calls later
used the same origin `(srcEid=40600, sender, nonce=1)`, OApp, recipient and
`5,000,000,000,000 wei` amount. The custom receiver executed once. The second
call was from a different Executor admin caller, so the duplicate is upstream
Executor job/retry behavior rather than Tacenda option construction or
receiver replay. The exact off-chain scheduler cause is not exposed by the
public chain. The second Executor caller funded the extra ETH; the Stellar
sender paid no second source fee.

Delivery accounting now distinguishes pending message, executed message with
native credit pending, exact credit, excess credit, insufficient credit and
failed delivery, and never automatically resends. The deterministic preflight
suite remains **21/21**. No retest was broadcast: without an upstream
duplicate-suppression safeguard, exact-native integration is **NO-GO**. See
[`duplicate-native-drop-diagnosis-2026-12-29.md`](poc/layerzero-gas-station/evidence/duplicate-native-drop-diagnosis-2026-12-29.md).

## Native-value exactly-once investigation — 2026-12-29

Decision: **B — supported as an isolated, non-broadcast implementation; live
acceptance remains pending**. The active Arbitrum Executor has two authorized
callers and its standalone `nativeDrop` has no message-consumption check, so
the existing native-drop route remains NO-GO for exact delivery. The revised
receiver instead accepts an ABI `(recipient, amountWei)` message, requires
trusted Stellar origin and exact `msg.value`, consumes the GUID, and forwards
the value inside payable `lzReceive`. Endpoint clearing and the forwarding
call are atomic on failure; successful GUID reuse is rejected.

The deployed Stellar OApp gave a read-only exact value-path quote of
`4,613,540` stroops. The active Executor fee library accepted the combined
500,000-gas plus `5,000,000,000,000 wei` lzReceive value option under its
native cap. The isolated receiver tests pass **7/7**, and the revised EVM
artifact compiles. No redeployment or retest was broadcast. See
[`native-value-exact-once-investigation-2026-12-29.md`](poc/layerzero-gas-station/evidence/native-value-exact-once-investigation-2026-12-29.md).

Next action, only with approval: fresh zero-balance recipient, fresh quote and
state-aware preflight, one value-path send with no nativeDrop option, and
independent confirmation of exactly one GUID execution and one exact balance
increase. Preserve the existing deployment, credentials, browser state and
duplicate evidence.

## Current implementation milestone — gas-aware portfolio and payment preflight — 2026-12-29

The authorized implementation milestone is complete locally and remains uncommitted/unpublished. The frozen baseline is commit `c4d82fc4c5816bd8af3960f89763baf2f08004b4`, tagged `submission-baseline-2026-12-29`. The last recorded Vercel deployment remains the prior checkpoint and does not contain this work.

Implemented locally:

- `frontend/src/app/api/portfolio/route.ts` discovers native ETH balances on Base Sepolia and Arbitrum Sepolia with explicit available/unknown statuses, and keeps ETH out of USDC totals.
- `frontend/src/lib/gasPreflight.ts` performs read-only native balance, gas-price and per-leg estimate checks, includes Base L1 data fees, deliberately avoids Arbitrum L1 double-counting, aggregates exact reviewed approval/burn/merchant-transfer legs and applies a 20% reserve buffer.
- `frontend/src/components/SpendPrivatelyTab.tsx` blocks non-ready review, removes gas-ineligible sources before allocation, shows reasons without silently increasing the debit, and performs a final read-only recheck before starting payment.
- `frontend/src/lib/cctp-runtime.ts` repeats the gas check immediately before Standard transfer, Standard CCTP approval/burn and private inbound CCTP approval/burn submissions, including recoverable execution paths.
- `frontend/src/app/page.tsx` and `frontend/src/lib/walletPersistence.ts` carry discovered native-gas status separately from stablecoin assets.
- `frontend/scripts/gas-preflight-regression.test.mjs` covers six deterministic cases; Dust-Sweep covers nine, including gas-ineligible source removal.

Verification: gas preflight `6/6`, Dust-Sweep `9/9`, Pay `6/6`, confidential `10/10`, CCTP `10/10`, receipt `2/2`, SPP `6/6`, receive `4/4`, receive-request `1/1`, wallet-connection `4/4`, smart-account `3/3`, TypeScript, `git diff --check` and the guarded production build pass. The preserved staged external-wallet test still contains its older UI-string assertion and was not changed. No wallet prompt, browser storage or OPFS access, identity change, contract deployment, mainnet action or financial transaction occurred. The bounded live read-only RPC probe passed; browser visual verification remains pending because no browser session was available. Do not push or deploy without explicit authorization.

Final acceptance addendum: the read-only Testnet probe used the documented payer `0x532647B5E7a59F53f531e0e2ae793db96C2aff98` and Stellar account `GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX`. Base block `78198113` reported `0.008996214852114739 ETH`, `7.941805 USDC`, and `0` TokenMessenger allowance; approval estimation was `56,240` gas plus `1,713,580` wei Base L1 data fee at `6,000,000` wei gas price. The current Base burn-only estimate reverted because the allowance is currently zero; this is recorded as a state-dependent read-only limitation, not a fabricated burn quote. Arbitrum block `342218528` reported `0.0099832161357715 ETH`, `18.797066 USDC`, and `0.617914 USDC` allowance; the reviewed `0.582086 USDC` debit therefore needs no approval, and the burn estimate was `119,144` gas at `20,062,000` wei gas price. No second Arbitrum L1 fee was added. Stellar ledger `6507567` / Horizon account ledger `6476253` reported `9,997.7455151 XLM`; the account’s classic reserve was `1.5000000 XLM` for one subentry, leaving `9,996.2455151 XLM` above classic reserve. Soroban resource fees, future trustline reserve changes and SPP operation fees remain unestimated, so Stellar payment readiness remains `unknown` even when native discovery succeeds. No transaction was submitted.

The portfolio now exposes the classic Stellar reserve calculation separately from payment readiness. It does not claim account creation, USDC trustline creation, Soroban resource, SPP deposit/withdrawal, payout setup or outbound-CCTP gas sufficiency. The existing destination CCTP relayer remains independently gas-checked by its server route; the SPP `WalletSigner` still has no prepared-inner-XDR sponsored-submit boundary.

Git acceptance: `HEAD` is `c4d82fc4c5816bd8af3960f89763baf2f08004b4`; `origin/main` is `2a7727bc46e60218a0812f6f73bc924e9c41406f`, an ancestor of `HEAD`; the remote tag `submission-baseline-2026-12-29` dereferences to `c4d82fc4c5816bd8af3960f89763baf2f08004b4`. The ten pre-existing staged experimental paths remain untouched. Gas/docs changes are still unstaged; `frontend/scripts/external-wallet-regression.test.mjs` is intentionally `MM` because its pre-existing staged layer and the current worktree stale-assertion correction must be reconciled explicitly before any commit.

Browser acceptance remains pending because the preserved Chrome profile is not attached. Use `http://localhost:3001`, keep DevTools Preserve log enabled, refresh the existing profile without clearing storage, inspect Portfolio native-gas rows, then review Standard, private, fragmented and private-only plans without authorizing a wallet prompt. Confirm the exact gas status/reason, source exclusion and revised allocation where a genuine insufficient/unknown source exists; inspect Vault sync, wallet diagnostics, SPP/OPFS console output and the same screens at 100% and 75% zoom. HTTP/build success is not browser evidence.

Recommended next milestone: after this checkpoint is separately approved, perform independent receiving with a fresh receiving G, distinct funded payer(s), exact source-gas preflight, explicit wallet authorization and stage-by-stage CCTP/SPP reconciliation. Do not implement or execute Receive as part of this gas checkpoint.

Bounded Stellar sponsorship feasibility: fee-bumping a customer-signed G-account inner transaction is technically feasible, but the current SPP `WalletSigner` has no prepared-inner-XDR/sponsored-submit boundary. The existing smart-account relayer is separate, allowlisted and sponsor-secret dependent. A future opt-in adapter would need exact SPP target validation, simulated resource fees, sponsor balance checks, fee-bump hash reconciliation and recovery tests; it was not implemented or exercised. See [`docs/SUBMISSION_GAS_AUDIT.md`](docs/SUBMISSION_GAS_AUDIT.md).

Preservation boundary: the ten pre-existing staged experimental paths remain staged and must not be modified, unstaged, reset or included in a documentation/feature commit. The current local gas files are unstaged and should be reviewed separately.

## Documentation baseline handoff — 2026-12-29

The authoritative next-conversation handoff is [`docs/NEXT_MILESTONE_HANDOFF.md`](docs/NEXT_MILESTONE_HANDOFF.md). The application source checkpoint is `2a7727bc46e60218a0812f6f73bc924e9c41406f`; the approved documentation package is committed as `a1061b5f5ead79377d32dc82964b9af4d4f4b364`, and the `submission-baseline-2026-12-29` tag is created on the final metadata-cleanup commit. The public README no longer contains internal numerical judge estimates.

The next authorized milestone was gas-aware portfolio discovery, payment preflight and funding allocation; its first implementation pass is now recorded above. Preserve the existing localhost origin, browser storage, OPFS, encrypted identities, private notes, payment records and wallet credentials. Do not modify the ten unrelated staged experimental paths listed in the next-milestone handoff, and do not initiate transactions, deployments or mainnet activity.

The evidence package separates historical successful Testnet executions from current-deployment browser verification. Stellar remains the private settlement core; Base Sepolia and Arbitrum Sepolia native USDC through Circle CCTP into Stellar Testnet are the only approved executable external routes. EVM gas awareness is implemented locally and automated-test verified; it is not a full route-wide Stellar gas guarantee or a browser/live-submission claim. The deadline is January 1, 2027 at 11:00 AM UTC-6.

## Final settlement verification and UX checkpoint — 2026-12-29

The requested private-only withdrawal is now **REAL AND VERIFIED ON TESTNET**. The recipient `0x9AF1473a4364E4BcA96bF8E4cAA7a1506100dB3f` on Base Sepolia received exactly `0.490000 USDC` in [Base CCTP mint `0xfaba5d75…`](https://sepolia.basescan.org/tx/0xfaba5d75a3779472451c2b443be221cb90988151f366e6e62f54f92fc8ed27dd) at `2026-12-29T05:53:32Z`. The graph is [SPP withdrawal `3ab2c316…`](https://stellar.expert/explorer/testnet/tx/3ab2c316b460dcce15cb326808677f8d8e61b4791b99f13abe338ad16e17d11f) → [Stellar burn `55f9f1d3…`](https://stellar.expert/explorer/testnet/tx/55f9f1d39ac8b21a6ade2a1cba3f85f4e7af8aba5ed133905acf98fe701eba31) → [Iris attestation](https://iris-api-sandbox.circle.com/v2/messages/27?transactionHash=55f9f1d39ac8b21a6ade2a1cba3f85f4e7af8aba5ed133905acf98fe701eba31). The CCTP nonce is consumed, and read-only evidence found one burn and one destination mint.

Accounting: reviewed source debit `0.4901000 USDC` = `0.4900000` SPP withdrawal/recipient credit + `0.0001000` SPP withdrawal fee. Circle outbound `feeExecuted` was zero. The reported `0.4998040` starting private balance therefore has an expected `0.0097040` remaining. The fresh payout identity `GBX7A57…NL6U` signed the outbound Stellar burn; the original note owner was not the burn signer. Amount, timing, pool activity and public graph edges remain correlation risks; no anonymity claim is made.

The targeted UX checkpoint keeps completed history and active recovery separate, makes Vault “Start a payment” clear completed state before opening a clean form, disables funding-order selection for one selected source, corrects the private-only fee reserve to `0.000100`, and adds route-aware progress stages derived from persisted execution checkpoints. Targeted TypeScript, Pay, receipt and Dust-Sweep checks pass. The pinned SPP SDK’s actual Chrome clean-console status remains a manual limitation.

## Final hackathon completion sprint — 2026-12-28

The submission surface is frozen. The main application now presents **Pay**, **Receive** and **Vault**. Receive links to the existing verified Testnet SPP walkthrough at `/receive-test`; the local invoice preview is explicitly unavailable. Vault has a direct handoff into Pay. A targeted execution correction allows a Private plan funded only by the unlocked SPP Vault to reach review without an external EVM wallet; external Base/Arbitrum source plans still require their explicitly selected provider and account binding.

At the time of this 2026-12-28 checkpoint, the final withdrawal was still customer-authorized work: existing private balance `0.4998040 USDC`, requested `0.490000 USDC`, Base Sepolia recipient `0x9AF1473a4364E4BcA96bF8E4cAA7a1506100dB3f`, and a fresh independent payout identity. The subsequent 2026-12-29 evidence above supersedes that pending status. Preserve the current localhost origin, encrypted identities, OPFS notes and checkpoints; do not create a replacement identity or clear storage.

The actual rendered localhost page was inspected at `1440x900`: dark theme, standard header and compact Pay/Receive/Vault navigation. Focused TypeScript and regression checks pass. The authoritative current commit is `2a7727bc46e60218a0812f6f73bc924e9c41406f`, pushed to both `main` and `milestone-receive-privately`. GitHub reports the current Vercel deployment [`EphNz6H1uh17Cy5up1anSwBj4QJJ`](https://vercel.com/lammics-9899/tacenda/EphNz6H1uh17Cy5up1anSwBj4QJJ) as successful and the public alias [`https://tacenda-theta.vercel.app/`](https://tacenda-theta.vercel.app/) is HTTP reachable. The remaining blockers are customer-browser authorization and clean-console verification of the pinned experimental SPP SDK in the preserved Chrome profile; Vercel cannot see localhost OPFS or private holdings. The final evidence package is in `docs/`; it includes the product narrative, verified contract/transaction evidence, setup, demo sequence, limitations and the official Working product / Innovation / Market fit / Code quality rubric map. Do not begin a new milestone after this checkpoint.

## Milestone 7B.1 — final Standard payment verification — 2026-12-28

The existing completed Standard payment is independently reconciled read-only and its receipt accounting is corrected. Merchant `0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4` on Base Sepolia received exactly `1.000000 USDC` in [one final transfer](https://sepolia.basescan.org/tx/0x33669c70b60499c1666cb23fb0c6b5aaa54890bff9d26002723922b5b55b8a86). The funding wallet reused the successful [Arbitrum approval](https://sepolia.arbiscan.io/tx/0xfcf40e74501f69a5642e38ff12600f849dab2db57833e864cfda25d1661fa2e3) for the [single `0.582086 USDC` CCTP burn](https://sepolia.arbiscan.io/tx/0x6139bc597234c91c94125203f2cbd654e25e239808f7607b28c56894f7b02d1a). Circle Iris reports a complete Fast attestation with `0.000075 USDC` fee and `0.582011 USDC` net; the [Base mint](https://sepolia.basescan.org/tx/0x856203a097909f55e623f25ed150607dbda32f1c6fe187dcd082c72350340e35) succeeded.

The complete receipt is now: Base same-network contribution `0.417989`, Arbitrum gross `0.582086`, gross source debit `1.000075`, CCTP fee `0.000075`, and merchant net `1.000000 USDC`. Base is reconciled from the reviewed plan plus the verified balance change (`8.359794` before mint to `7.941805` after settlement), not from a synthetic transaction. The Base contribution equals its exact five-percent floor cap; the Arbitrum debit is below its `0.968957` cap. The existing allowance is `0.617914 USDC`, no new Approval event occurred, and recent payer-bound scans found exactly one matching CCTP burn and one matching merchant transfer.

No SPP, Vault, private note or confidential operation was involved in this Standard payment. The history record was not duplicated; only its source breakdown was corrected in `paymentReceiptAccounting.ts` using exact six-decimal integer accounting. Deferred Milestone 7E defects are the false OKX-unavailable message before continuation, recovery timer, obsolete post-attestation bridge estimate, developer-facing receipt wording and the Standard-mode `Pay Privately` navigation label. Receipt `1/1`, Pay `6/6`, wallet `4/4`, TypeScript and diff checks pass. This is the handoff point for Milestone 7C — Vault; do not begin it in this checkpoint.

## Milestone 7B.1 Vercel deployment verification — 2026-12-28

Vercel completed the deployment for `e60e8bca4d90762df82cfeaab8bc0669acb4d3d1`; the public production alias is [`https://tacenda-theta.vercel.app/`](https://tacenda-theta.vercel.app/), with deployment record [`BATJMEzc8QtFCyr7qwPJkXv9dAUH`](https://vercel.com/lammics-9899/tacenda/BATJMEzc8QtFCyr7qwPJkXv9dAUH). The alias now serves the updated page bundle: `/` is `200 text/html`, its 17 referenced Next CSS/JavaScript assets are `200` with expected types, and the committed SPP manifest/core WASM/worker assets are `200` with JSON/JavaScript/WASM types. The new Standard payment markers are present and no Next development overlay/HMR/original-stack-frame markers are present.

This proves deployment and public asset serving, not a clean SPP browser runtime. Vercel has a different origin from the preserved localhost Vault, so local identities, OPFS notes, recovery records and the private balance do not appear there. Do not describe the SPP `AbortError` as fixed from this deployment audit; actual Vault unlock, synchronization, idle stability, navigation and console capture remain manual. No production wallet prompt or transaction was initiated.

## Urgent wallet connection regression correction — 2026-12-28

The current connection regression is corrected at the lifecycle boundary. Explicit OKX/MetaMask connection errors were previously swallowed in `connectWalletWithPersistence()`, which returned `DISCONNECTED_SESSION`; the page then showed `Connect Wallet` with no actionable error because `connectionError` was only passed to the Vault-only panel. This also masked a provider-not-found result caused by a late/missed EIP-6963 announcement.

Current behavior: every explicit EVM connect refreshes EIP-6963 announcements for 250 ms, selects only the requested provider, reads `eth_accounts` before `eth_requestAccounts`, preserves wallet rejection/unavailable-provider errors, and shows `Connecting…`/the actionable error beside the header control. No fallback to MetaMask, OKX or Phantom occurs when the requested provider binding is missing. The discovery cache is refreshed so a disabled/re-enabled extension cannot leave a stale EIP-6963 object selected. A read-only Standard recovery RPC check now times out with a recoverable message rather than leaving `Continue payment` checking forever.

Disconnect does not clear the separate active-payment checkpoint. On explicit reconnect, recovery accepts a changed EIP-6963 key only when the selected provider brand and exposed account match the persisted payer; it persists the refreshed key before execution. A different selected provider or account is rejected with no transaction submitted. The sanitized in-memory diagnostic ring is `window.__tacendaWalletDiagnosticsV1`; it records discovery paths, provider names/keys, phases and sanitized errors only.

Evidence: `npm run test:wallet-connection` `3/3`, Pay regression `6/6`, TypeScript and diff checks pass. The existing development server remains the sole listener at `http://127.0.0.1:3001` (PID `84879`). Read-only HTTP verification passed for the page and six referenced static assets (`200`, expected content types); the served page bundle contains the connection diagnostics and failure message. The real Chrome/OKX/MetaMask/Phantom session is not available here, so the extension lifecycle and clean-console verification remain manual. No wallet prompt, storage reset, Vault/SPP operation or financial transaction occurred.

Manual verification after a clean reload, preserving the existing origin and storage:

1. Open DevTools Console and run `window.__tacendaWalletDiagnosticsV1` after each attempt; record only the sanitized object.
2. Open the wallet picker and select OKX while MetaMask and Phantom remain installed. Confirm the header shows `Connecting…`, then the OKX prompt only. On success, verify the expected account and `OKX Wallet` label.
3. Disconnect, select OKX again, and verify the second attempt uses OKX—not MetaMask or Phantom. Reload and repeat the explicit reconnect if the saved provider key is unavailable.
4. With the paused Standard checkpoint visible, confirm the read-only gate reaches `Continue payment`, then click it. Verify `Checking existing payment` followed by `Awaiting Arbitrum wallet confirmation`; stop at the wallet prompt unless a separate payment authorization is explicitly given.
5. Check the Console for errors generated after the reload only. Do not clear storage, approve a transaction or begin a merchant payment during this verification.

## OKX provider identity mismatch correction — 2026-12-28

The reported five-provider list was being formatted from `name`/`discoveryPath`, but explicit selection used the separate strict predicate `item.brand === "okx"`. `classifyProvider()` checked `provider.isMetaMask` first. An OKX wrapper that exposes `isMetaMask` for compatibility was therefore branded `metamask` even when EIP-6963 metadata said `OKX Wallet` or the discovery path was `window.okxwallet`. With both OKX wrappers classified that way, no `okx` record existed for the strict predicate; the displayed names made the failure look contradictory. Provider keys were not the mismatch: EIP-6963 uses `eip6963:<uuid>`, the legacy direct object uses `window.okxwallet`, and explicit connection intentionally does not require a persisted key.

OKX identity now wins over the compatibility flag when the path/name/rdns identifies OKX or OKEX; MetaMask remains explicitly matched and no arbitrary fallback was added. EIP-6963 and legacy wrapper objects are still deduplicated only by object identity, so the actual five-entry snapshot remains observable and either OKX record is eligible. Explicit connection matches and formats one captured provider snapshot. Diagnostics now include the classified brand, key, UUID, rdns and `isMetaMask` flag so the next browser attempt can verify the exact predicate.

Regression evidence: `npm run test:wallet-connection` `4/4` (including the exact five-provider order, OKX compatibility flags, obsolete-key rejection and provider exclusion), `npm run test:pay` `6/6`, TypeScript and `git diff --check` pass. No production build was run while the dev server was active. No wallet prompt, storage reset, SPP/Vault change or financial transaction occurred. Manual next step: hard-reload the preserved `http://localhost:3001` tab, select OKX explicitly with Phantom and MetaMask still installed, then inspect `window.__tacendaWalletDiagnosticsV1` and the post-reload console. Do not authorize a payment.

## Milestone 7B.1 — recovery provider selection and stalled execution — 2026-12-28

The existing approval-confirmed/no-burn checkpoint was revalidated read-only after the reported Continue attempt. Arbitrum sender `0x532647B5E7a59F53f531e0e2ae793db96C2aff98` still has `19.379152` USDC, `1.200000` USDC allowance, latest/pending nonce `9`, and successful approval `0xfcf40e74501f69a5642e38ff12600f849dab2db57833e864cfda25d1661fa2e3` at nonce `8`. A recent 100,000-block payer-bound `DepositForBurn` query returned zero logs. No burn was initiated by this work.

The recovery bug was provider binding loss: after reload the source review did not pass `session.evmProviderKey`, and the discovery helper could fall back to a different injected extension if the exact key was not found. A second lifecycle bug persisted `resuming` before a wallet connection/switch request completed. The fix re-announces EIP-6963 providers before recovery selection, makes persisted keys strict, stores the selected provider key/name in each new active payment, requires explicit reconnect instead of fallback, bounds unresolved connection/network requests, and turns stale Standard `resuming` checkpoints into paused read-only recovery. It reuses the confirmed allowance and retains submitted-burn checkpoints so a retry cannot duplicate a burn.

Targeted evidence: Pay `6/6`, CCTP `10/10`, TypeScript and diff checks pass; the existing `dev-single.sh` server remains the only listener at `http://127.0.0.1:3001` (PID `84879`), with page/CSS/JS HTTP 200 checks and expected content types. The real browser with OKX, MetaMask and Phantom installed is not connected to this session, so manually verify provider identity, the `Connecting to OKX` → `Checking existing payment` → `Awaiting Arbitrum wallet confirmation` sequence, and clean-console behavior before authorizing anything. No storage, OPFS, Vault/SPP state, identities, notes, checkpoints or transaction were changed.

## Milestone 7B.1 — payment recovery deadlock correction — 2026-12-28

The recovery deadlock was caused by both Standard recovery buttons inheriting the private-only guard `paying || !privateVaultReady`. Standard does not need the Vault, so the restored approval-confirmed/no-burn payment was rendered with a disabled button despite sufficient on-chain allowance. `SpendPrivatelyTab` now performs a read-only `inspectStandardRecoveryState()` check against the configured source RPC before enabling Standard recovery. It validates the persisted payer and exact gross debit, allowance, balance, any persisted burn receipt, and a recent payer-bound CCTP `DepositForBurn` event. For the reported Arbitrum state, allowance is `1200000` raw units, balance is `19379152` raw units, approval is successful, and no payer-bound recent burn event exists.

The Standard burn hash is now checkpointed when the wallet returns a submitted hash, before receipt polling. This makes submitted/pending/confirmed burns resumable by hash and prevents duplicate burns. A reverted burn clears only the retry checkpoint and allows a fresh customer-confirmed corrected no-hook burn. A code `4001`/user-denied error before any funding receipt creates `Payment paused`; Continue resumes the existing state, Cancel archives the full checkpoint under `tacenda:cctp:cancelled-history:v1` before clearing the active pointer, and completed payment history remains unchanged. The elapsed timer stops while paused/failed and excludes paused duration after continuation. SPP/private execution was not modified.

Verification: production build passed; Pay regression `6/6`, TypeScript and diff check passed; the restarted `dev-single.sh` server is the sole listener on `127.0.0.1:3001` (PID `84879`), with page, CSS and JavaScript responses returning `200` and expected content types. A disposable isolated headless Chrome profile loaded a synthetic copy of the reported failed Standard state and, after the live read-only Arbitrum check, rendered `Payment paused`, an enabled `Continue payment` button and `Cancel payment`, dark shell, no exceptions and no Next overlay. No real browser storage, OPFS, identity, note, recovery record or transaction was touched. Safe next step: in the existing browser, reload the preserved localhost session, confirm the displayed recovery state and click `Continue payment` only when the exact intended amount is reviewed; the wallet confirmation is the customer authorization boundary. Do not submit another approval or any payment without that authorization.

## Milestone 7B.1 — live Standard execution and wallet correction — 2026-12-28

The first reported live Standard attempt has been reconciled without submitting another transaction. Read-only Arbitrum Sepolia shows sender `0x532647B5E7a59F53f531e0e2ae793db96C2aff98` with `19.379152` USDC, `0.0099861160120123` ETH, `1.200000` USDC allowance to the configured Circle TokenMessenger and latest/pending nonce `9`. Approval `0xfcf40e74501f69a5642e38ff12600f849dab2db57833e864cfda25d1661fa2e3` is confirmed successful at nonce `8` and approves exactly `1200000` raw units. No recent CCTP `DepositForBurn` event from that sender exists, so the failed run did not submit a burn. The manually entered `1.2 USDC` is recorded as actual chain state, not as Tacenda’s intended amount.

The exact reviewed Arbitrum → Base Standard burn was simulated read-only with `582086` raw USDC, `75` raw maximum fee, destination domain `6`, the connected wallet as mint recipient and zero destination caller. Existing `depositForBurnWithHook` calldata reverted with `Hook data is empty`; the root-cause fix uses no-hook `depositForBurn` selector `0x8e0250ee`, which simulated successfully and estimated `119150` gas. The app now runs the same `eth_call`/`eth_estimateGas` simulation before opening the wallet. Stellar’s hook-bearing CCTP path is unchanged.

EVM wallet connection/execution now shares EIP-6963 discovery and persists only a non-secret provider key/name in the wallet session. The selected provider is bound through review and execution, so an OKX selection cannot silently fall back to MetaMask when multiple extensions are installed. The Standard review shows recipient, Circle TokenMessenger spender, exact approval amount/copy action, allowance reuse, native-ETH gas separation and the final merchant transfer in its confirmation count. OKX RPC selection remains extension-controlled by the requested chain switch; no RPC override or gas-limit bypass was added.

Evidence: CCTP `10/10`, Pay `6/6`, Dust `8/8`, TypeScript, diff check, production build and isolated Chrome render/Pay navigation pass. Exactly one `dev-single.sh` listener is ready at `http://127.0.0.1:3001`; page/CSS/JS HTTP checks are 200 with expected content types. No wallet authorization, testnet transaction, storage reset, OPFS access, identity regeneration or SPP change occurred. Resume only after the user manually reviews the exact `582086`-unit allowance/burn path in the selected OKX wallet; do not reuse the 1.2 USDC manual amount as an application quote.

## Milestone 7B.1 — fragmented funding decoupled from privacy — 2026-12-28

Milestone 7B.1 is implemented and locally verified; no payment was authorized. The previous Standard same-network-only restriction is superseded. Standard now reuses the existing fee-aware fragmented funding planner but excludes the Stellar Vault source. It quotes each selected Base/Arbitrum source against the requested EVM destination, preserves exact six-decimal gross/net/fee units, strict utilization ceilings, source bindings and recovery checkpoints, then uses a separate Standard settlement strategy. Private keeps the existing planner inputs and verified Stellar/SPP strategy.

For Standard, an off-destination source burns through the existing CCTP V2 route and mints to the connected wallet on the requested destination chain through the existing permissionless relayer. Same-network balances remain in that wallet. After every cross-network leg has a verified attested mint, Standard performs one exact destination-chain USDC transfer to the merchant. The merchant therefore receives one transfer, while source legs remain independently non-atomic and recoverable. `pendingStandardCctp` is persisted after a confirmed burn; `source-burned` funding receipts and the final `merchant-settlement` receipt are distinct, and completion requires the exact final merchant transfer receipt.

The destination relayer accepts only Stellar or the enabled Base/Arbitrum CCTP source domains and rejects same-domain requests. No new bridge, contract, authorization architecture, cryptography, SPP change, storage reset or chain was introduced. Direct multi-leg merchant transfers were rejected for customer clarity; Stellar without SPP was rejected as an unnecessary extra route.

Illustrative Base destination plan with Arbitrum `5 USDC`, Base `6 USDC`, target `10 USDC`, a 1.3 bps Arbitrum → Base quote and smallest-source priority: Arbitrum gross debit `5.000000`, CCTP fee `0.000650`, net `4.999350`; Base gross/net `5.000650`; total source debit `10.000650`; one final Base merchant transfer of `10.000000`. Review re-fetches the live quote, and changed quotes, balances, provider identity, account, chain, USDC contract or approved gross amount stop execution without a transaction.

Evidence: CCTP `9/9`, Pay `6/6`, Dust-Sweep `7/7`, TypeScript, diff check, production build, HTTP asset checks and isolated headless Chrome render/navigation pass. The live Standard/Private wallet flow and merchant payment remain manual and must not be submitted without explicit authorization. The existing local `0.4998040 USDC`, browser storage, encrypted identities, OPFS, notes, recovery records and unrelated staged changes remain preserved. Do not begin Milestone 7C.

## Milestone 7B — customer-facing Pay workflow — 2026-12-28

Milestone 7B is implemented and locally verified; no payment was authorized. `SpendPrivatelyTab` now exposes explicit Private and Standard methods. Private retains the existing SPP path and fragmented source planner. Standard is intentionally executable only for one connected-wallet USDC source on the selected same-network destination; fragmented or cross-network Standard plans remain visibly unavailable rather than falling back to an unverified bridge.

The Pay review boundary captures each external source sequentially: selected injected provider identity, exposed payer account, target network, live raw USDC balance and (for Private) current TokenMessenger allowance. The binding remains in memory and is passed into the existing execution runtime, which rejects provider/account/network/balance/debit drift before customer authorization. Existing allowances produce one expected wallet confirmation; short allowances produce two (exact approval plus CCTP burn). Standard uses an exact ERC-20 transfer and verifies the confirmed USDC `Transfer` log to the merchant. A persisted Standard transfer checkpoint verifies a mined transaction on recovery instead of submitting it again.

The existing private identity and recovery path remains unchanged: the fresh prepared payout binding is required for new Private payments, historical recovery identities remain preserved, and private Vault notes are not read or modified by this implementation. No SPP SDK/WASM/circuit patch, cryptographic change, storage clear, identity regeneration or transaction was performed.

Evidence: CCTP `9/9`, Pay `6/6`, Dust-Sweep `7/7`, TypeScript, diff check and production build pass. The final `dev-single.sh` lifecycle has exactly one listener on `127.0.0.1:3001`; the main page and referenced CSS/JavaScript assets return 200 with expected content types. Headless Chrome rendered the normal dark Tacenda layout. Manual browser testing remains required for the real fragmented Private route: enter a merchant, choose Private, review the exact plan and expected Base/Arbitrum confirmations, then stop before authorizing any wallet transaction unless the user explicitly authorizes it. Do not begin Milestone 7C.

## Production deployment checkpoint — 2026-12-28

The current production alias is [`https://tacenda-theta.vercel.app/`](https://tacenda-theta.vercel.app/), with the receiving harness live at [`/receive-test`](https://tacenda-theta.vercel.app/receive-test). GitHub `main` and `milestone-receive-privately` both point to commit `328e084`. The deployed bundle contains the SPP Vault, controlled-inline lifecycle, diagnostic instrumentation, Base/Arbitrum Testnet markers and the verified SPP pool configuration.

Production asset evidence is real and verified: both HTML routes returned `200`; 17 referenced CSS/JavaScript assets and all 12 committed SPP-v5 JavaScript/WASM/manifest assets returned `200` with expected content types; COOP/COEP headers are present; and no development HMR/React Refresh/Next overlay markers were found. The public SPP pool ID now has a safe source fallback because Vercel did not inline the corresponding public env variable. Server-side env values were not exposed or independently verified.

Do not treat this as proof that the SPP `AbortError` is fixed. Vercel has a separate origin and cannot see the existing localhost encrypted identities, OPFS records or private balance. Actual Chrome/MetaMask unlock, synchronization, idle stability, navigation and clean-console evidence remain required. No new financial transaction was submitted.

## Final SPP Vault runtime correction — 2026-12-28

The installed `stellar-private-payments@0.5.0` dependency and generated WASM remain unchanged. The reported line `4947` is the expected `AbortController.abort()` cleanup binding. Source tracing found the actionable upstream behavior: inline pool reads call `ensure_synced`, and the SDK does not coalesce concurrent catch-ups. Tacenda previously compounded this with an explicit sync before `pool.balance()` and `pool.notes()`.

`frontend/src/lib/spp.ts` now serializes all post-open SPP-client operations, coalesces concurrent explicit `sppSync()` calls, waits for the operation queue before freeing route WASM handles, and converts/frees every `UserNoteSummary`. The main Vault calls a genuine serialized `pool.balance()` + `pool.notes()` snapshot without an extra redundant read sync. Deposits and withdrawals still retain explicit synchronization. Abort diagnostics remain non-suppressing and the Next overlay remains visible.

The panel prevents duplicate unlock/refresh actions, exposes collapsed note evidence and labels only known ledger correlations: Client A deposit `2b053993…` at ledger `6492267` (two commitment events), Client B deposit `b3486563…` at ledger `6493810` (two commitment events). The SDK does not expose source transaction or change-note metadata, so the extra `0.0000040 USDC` in the user-reported `0.4998040` balance and any change classification remain unresolved until the live nine-note snapshot is captured. The four new notes are expected to correlate as two A and two B notes; this is not claimed as browser-read evidence yet.

Pay preparation continues to require a current `prepared` fresh payout binding and exact encrypted storage key/address. A historical payout signer can remain available for read-only recovery, but it is explicitly marked historical and cannot be selected for a new payment. The Pay dialog shows read-only unspent-note candidates; exact withdrawal inputs are selected by the SDK only when authorization occurs. No payment was submitted.

Evidence: `npm run test:spp` `6/6`, TypeScript, `git diff --check` and production build pass. Actual Chrome clean-reload verification is still required: preserve the existing origin/storage, reload `http://localhost:3001`, unlock Vault, record the nine-note snapshot and `0.4998040` balance, wait idle, navigate Vault → Pay → Vault, and separate pre-reload console history from newly generated errors. No storage reset, identity regeneration, receiving test or financial transaction is authorized.

## Receive Privately Review → Validate SPP isolation correction — 2026-12-28

The browser reproduction exposed a second path that the earlier controlled-inline change did not address: the receiving harness opened `openSppReceivingRuntime()` during read-only `Validate`, then raised a sentinel after the EVM balance check and freed the SPP route handles. That unnecessarily exercised WASM client/OPFS/account/pool initialization and teardown during payer validation, allowing SDK-owned asynchronous work to reach the generated `AbortController.abort()` binding. It did not submit an EVM or Stellar transaction, but it was the wrong boundary for read-only validation.

`validateReviewedEvmSource()` now owns the strict EVM-only review/validation path. It preserves provider identity, payer, chain, USDC contract, fee quote, exact gross debit, utilization ceiling and raw balance checks, and reasserts the bound EVM context before success. The receiving page calls it directly. SPP runtime opening and explicit `sppSync()` remain in `Run Client A/B` immediately before the actual financial settlement; note-owner and independent receiving-signer checks are unchanged.

Evidence: `receive-balance-regression.test.mjs` `15/15`; the new test executes the read-only runtime boundary with reviewed/live `260000` and planned `200026`, confirms no transaction submissions, and asserts the harness validation slice contains no SPP open/sync/client call. TypeScript and diff checks pass. The served `/receive-test` chunk matches `.next` byte-for-byte (`36cf0476c03f7c60b99bd5b09e349168329d57ee756c8cf96999a6fe633e5434`); the installed/build WASM hash is `6a6adbc034ceef1c997997519fca3b2127790923e59241f8c44a76dc1766b6f1`; one SDK `0.5.0` instance is installed; no Tacenda background-sync invocation remains.

The actual Chrome profile is still not attached to this environment. Do not call runtime stabilization complete until the user hard-reloads `http://localhost:3001/receive-test`, repeats Review → Validate, verifies the read-only success and confirms no new `unhandledrejection`/Next.js AbortError. No browser storage or financial state was changed.

## Runtime stabilization — 2026-12-28

The first actual-browser capture returned undefined globals because the initial instrumentation was lazy: it only published after `openSppSession()` and only created SDK logs after an abort. This is corrected without changing SPP lifecycle behavior. Module load now exposes `window.__tacendaSppDiagnosticsV1` with status `inactive` before any SPP operation and `window.__tacendaSppSdkLogsV1` with status `not-captured` and a null log payload. Session startup updates the diagnostic status to `initializing`, `active` or `failed`; SDK logs remain non-sensitive and are captured only through the installed SDK ring buffer. The dev server bundle was verified to contain these markers on both `/` and `/receive-test`.

The stabilization boundary is still not browser-verified. The installed SPP SDK documents `stopBackgroundSync()` as a non-awaitable cancellation request. Tacenda keeps one shared Client and encrypted OPFS Storage across regular and receiving routes, and records bounded session/operation diagnostics without revealing sensitive values or suppressing unhandled failures. No financial transaction was initiated.

The user's existing Chrome/MetaMask/OPFS profile was not accessible from this session, so the repeated `AbortError` has not been attributed to a specific live SDK RPC, worker, storage or duplicate-init operation. The exact disconnect-wallet popup text is absent from Tacenda source, dependencies and readable installed extension assets; the app-owned redundant permission request was removed, while legitimate first-time access remains. Final popup ownership and runtime stability require the user's actual browser capture.

For capture, use the existing `http://localhost:3001` tab without clearing storage. Enable DevTools Preserve log, hard-reload, and run this before any SPP action; it should return `inactive` / `not-captured`, not `undefined`:

```js
copy(JSON.stringify({
  diagnostics: window.__tacendaSppDiagnosticsV1,
  sdkLogs: window.__tacendaSppSdkLogsV1 || "SDK log snapshot not captured",
}, null, 2))
```

Then unlock Vault or open the receiving SPP flow and run the same command again. The SPP status should become `active`, with `listenerInstalled: true` and `sdkTelemetryConfigured: true`; `failed` indicates the captured startup error. The SDK log payload is sanitized before exposure: private keys, 64-byte hex values, Stellar addresses/contracts and passphrase/secret/note fields are redacted.

Also record the popup's owning surface while visible: page DOM/iframe, MetaMask UI, OKX UI, or extension service-worker/devtools console. Do not authorize any approval, burn, deposit or merchant payment until the capture shows no recurring unhandled errors through the required navigation/account-change sequence.

## SPP WASM abort root cause and controlled synchronization correction — 2026-12-28

The installed browser SDK is `stellar-private-payments@0.5.0`, upstream tag `sdk-v0.5.0`, commit `95f1e4590b3ef0bec5d836d2f51d2b47b42e290e`. The browser stack maps to the generated abort binding: `__wbg_abort_76dea11221098ae5` invokes `AbortController.abort()`, and `__wasm_bindgen_func_elem_11947` is the rejected WASM future callback. Upstream `Client.backgroundSync()` spawns `BackgroundSync::run()` independently and resolves its own promise immediately after spawning. The loop's browser RPC requests use a 30-second timeout race; `reqwest`'s WASM `AbortGuard` aborts the fetch when the losing request future is dropped. This is why the app-level `activeOperations` list was empty: it tracked only the startup promise, not the SDK-owned loop.

Tacenda now selects the SDK's supported controlled/inline mode and does not call `client.backgroundSync()`. The shared Client and encrypted OPFS Storage remain long-lived. Pool reads use the SDK's inline `ensure_synced`; inbound deposits and outbound withdrawals retain explicit `sppSync()` before financial state changes. This is an evidence-backed upstream cancellation/error-surfacing correction, not global error suppression, arbitrary delay, storage reset, cryptographic change or financial-semantic change.

Local evidence: SPP separation `5/5`, TypeScript, `git diff --check`, production build and the restarted dev bundle pass. The real Chrome/MetaMask/OPFS session is not attached, so the required post-correction browser stability run remains open. No transaction was submitted.

## Receive Privately Client B replacement approval reconciliation — 2026-12-28

Client B's original approval hash `0x752f93eecae3095cd616bbfb8d59f0dbd65e482ffd0cd9b777b1e203b671af74` is absent from both Arbitrum Sepolia RPC observers. MetaMask's Speed up replacement `0xd250bc1f98dd0b89d93e5b72cb7bb38fbdb470364364ae9d540c0f14f092dc42` is confirmed successful at block `341952751`, nonce `6`, from wallet `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`, approving the CCTP TokenMessenger `0x8FE6B999DC680CcFDD5Bf7EB0974218be2542DAA` to spend native Arbitrum Sepolia USDC `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d`. The Approval event amount and current allowance are both exactly `300039` raw units. Latest and pending nonce are `7`.

The supplied replacement burn `0x641c2f5a48c98f1cde9c2440d399381be2d7122dc1365bba7d71c61767dcc8c4` is confirmed: nonce `7`, block `341959052`, successful `depositForBurnWithHook`, gross `300039`, destination domain `27`, Fast finality `1000`, and R2 hook `GD2XLL2YIEJSX4A3VHA7W7YRIYWENIK7FNISQK7DX4U3E6CVE2KU74EB`. Iris destination mint `d41f566885616efb107747ded43d04e300e47fc2133c58a264b98e2f2e445b99` succeeded at Stellar ledger `6493807` and emitted `mint_and_forward` of `3000000` SAC units to R2. The existing SPP deposit `b348656361008721c36b4a08edf36687913820d7216d6ce5468bfcf3274d7239` succeeded at ledger `6493810`, transferring `3000000` SAC units into the pool and emitting two new encrypted commitments. The prior R2 “no USDC” observation checked Horizon's classic asset balance rather than the Soroban SAC.

The EVM receipt observer now retains the submitted hash, searches the configured public RPC for a same-sender/same-destination/same-nonce/same-calldata replacement even when the obsolete original remains visible as pending, and continues tracking the replacement receipt. It records `replacementOf` and never automatically resubmits. The harness carries the confirmed burn as a resume-only checkpoint, reads already-selected `eth_accounts` before requesting wallet access, and persists source/mint/deposit settlement checkpoints without accepting a mismatched duplicate.

Targeted verification: receiving regression `14/14`, including public-RPC-pending replacement recovery; SPP separation `5/5`; CCTP regression `8/8`; receiving boundary `4/4`; receive-request `1/1`; TypeScript, diff checks and production build pass. The development server is restored at port 3001.

The SPP lifecycle instrumentation is deliberately non-suppressing. It reuses a page/HMR-surviving client and OPFS session and logs session ID, operation, Stellar RPC and storage-worker context for unhandled aborts. The reported browser aborts were not independently reproduced without the user's MetaMask/OPFS profile, so their exact originating operation remains an open browser-evidence item. No identities, keys, notes, OPFS or recovery records were cleared.

Next action: do not run Client B again. In the existing browser, unlock the existing primary identity and inspect the two newly synchronized private notes read-only. After the separate runtime-stability verification passes, the only remaining live step is the merchant-payment authorization.

## Receive Privately reliability corrections — 2026-12-28

The two requested reliability corrections are implemented without changing the Pay Privately architecture or any deployed contract.

EVM approval and burn submission still use the exact reviewed MetaMask provider and payer binding. After `eth_sendTransaction` returns, the hash is emitted and retained immediately. Confirmation now queries the route's configured public RPC for `eth_getTransactionReceipt` and `eth_getTransactionByHash`; only when that observer cannot locate the hash does it cross-check the same bound injected provider. The runtime retains explicit transaction states: `submitted`, `observed`, `pending`, `confirmed`, `reverted` and `unobserved`. An unobserved hash is reported as unobserved, not pending, and no retry/resubmission is automatic. The shared path covers both EVM approval and CCTP burn.

SPP now has one page-local long-lived `Client` and OPFS `Storage` session. Regular Pay and receiving openers use the same lifecycle coordinator, and compatible route runtimes reuse the session rather than starting a new background sync. Runtime stop frees only its account/pool handles; it does not call the SDK's non-awaitable `stopBackgroundSync()` and immediately dispose/close OPFS. This preserves the existing primary note-owner keys, independent receiving signer boundaries, encrypted identity records, notes and recovery state. The change relies on actual installed SDK behavior; it does not invent an awaitable shutdown or add a sleep delay.

Evidence after the correction:

- `receive-balance-regression.test.mjs`: `12/12`.
- `spp-separation.test.mjs`: `5/5`.
- `npm run test:cctp`: `8/8`.
- TypeScript compilation and `git diff --check`: pass.
- Headless Chrome read-only smoke: `/receive-test` returned HTTP `200` and rendered the expected harness. It used an isolated profile without MetaMask or the user's existing OPFS state, so the actual provider/OPFS lifecycle interaction remains to be run in the existing browser.

No Client B approval or burn was submitted by this correction. Manual next step: reload the existing `/receive-test`, select wallet 1 (`0x532647B5E7a59F53f531e0e2ae793db96C2aff98`) on Arbitrum Sepolia, run review and read-only validation, verify the displayed wallet/chain/balance/debit/provider binding, then click Run Client B once. Authorize only the exact approval if allowance remains below `300039`. Wait for the approval hash to be observed/confirmed before approving any burn. Preserve and report any hash on an unobserved, pending or reverted outcome.

## Receive Privately Client B approval recovery and SPP abort investigation — 2026-12-28

The supplied Arbitrum approval hash `0x48a06756a66f69ed994f33e9544048d01e34630ee1a857ed80429f96b6abe394` is absent from both the configured Arbitrum Sepolia RPC and PublicNode, with no receipt, no nonce increment (latest/pending remain `6`) and no allowance change (`69625`, below the required `300039`). Wallet state is ETH `9990988249184850` wei and USDC `19679191` units. No CCTP burn exists after the last confirmed nonce-5 burn. Treat the approval as non-canonical/dropped; it is not resumable.

Receipt polling is injected-provider-only, uses a 180-second `eth_getTransactionReceipt` loop and does not retain per-poll `null`/RPC diagnostics. The current source and compiled bundle retain a submitted hash in the timeout error; the quoted hashless message is from the earlier browser bundle. The SPP AbortError trace maps to the SDK's AbortController cancellation during the adapter's `stopBackgroundSync` → immediate client disposal → OPFS close sequence. The upstream stop API requests exit but cannot be awaited, so repeated fresh receiving sessions and the un-serialized receiving opener can race an in-flight background sync/storage request. This is independent of EVM receipt polling. Browser telemetry is needed to prove which session emitted all 41 entries; storage and identities must not be reset.

No new transaction or code fix was applied in this investigation. Local SPP, receiving-runtime, CCTP and TypeScript checks remain green. Retry sequence: select wallet 1 in MetaMask on Arbitrum Sepolia, perform read-only validation, confirm the exact wallet/chain/balance/provider diagnostic, then authorize only the approval if allowance is still insufficient. Re-read the allowance before any burn.

## Receive Privately Client B authorization failure and error retention — 2026-12-28

Client A completed through the approved receiving path (user-reported Base burn `0xbdf133c75c5fa2caf25e2ae445b65a336e5c28d08942d91ef6740c270493d602`, Stellar receipt `61a04f0b56a338eecf10ceacadfcef2f675d576f0fc8e50326f21b21e4466f8a`). Client B's read-only review passed for wallet `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`, Arbitrum Sepolia `421614`, reviewed/live balance `19679191` raw units and planned debit `300039` raw units.

The failed run left no new approval or burn on chain. Read-only RPC shows wallet ETH `9990988249184850` wei, USDC `19679191` units, TokenMessenger allowance `69625` units, and both latest/pending nonce `6`. The latest confirmed payer transaction is nonce `5`, the prior successful `60375`-unit burn `0x7a28c8c7690aa64137f71174085775bb3d67a3c5c04407d548a8449b3a6d70e8`; no later wallet-owner Approval or CCTP burn event exists. Approval gas estimation is `38704` gas, so gas was sufficient.

Root cause of the generic UI error: the harness converted any thrown value that was not an `instanceof Error` into `arbitrum receiving leg failed`, losing the provider/RPC code, message, data and any transaction context. Because nonce and allowance did not change, this run failed before a transaction hash was returned; an exact historical provider code/message is not recoverable from the chain. The targeted fix now wraps provider submission/receipt/post-approval failures with stage and hash, emits a hash immediately after submission, and displays structured failure/progress details in the temporary harness. It does not alter strict checks or auto-retry.

Local evidence is green: `receive-balance-regression.test.mjs` `10/10`, CCTP regression `8/8`, TypeScript and diff checks. Repeat Client B read-only validation and then one Client B run. Do not repeat Client A. If an approval is actually mined, the next run will read the existing allowance and skip a duplicate approval; if a hash appears with polling failure, inspect that hash before any resume.

## Receive Privately payer-binding correction — 2026-12-28

The browser failure root cause is confirmed: the receiving harness reviewed wallet 2 (`0xbAf228755E5D97112F6EfBf79E03d179eE534fdA`) at `260000` raw Base Sepolia USDC units, while unbound execution selected wallet 1 (`0x532647B5E7a59F53f531e0e2ae793db96C2aff98`) and read `8359794`. The harness now captures the exact EIP-1193 provider, payer, chain, USDC contract, reviewed balance and gross debit in an `EvmSourceReview` and forwards it through `executeEvmToSppReceiving` to `executeEvmToConfidentialVault`.

Execution uses the captured provider and payer for balance, allowance, approval and burn. It explicitly rejects account, provider, network, USDC-contract, balance or debit drift before any approval/burn. The SPP note-owner identity remains the existing `GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX`; it is not treated as an EVM payer.

Local targeted evidence is green: the actual receiving regression covers the old wallet-1 substitution, wrong-account rejection, provider replacement, network change, changed balance, accepted `260000`/`200026` read-only path and harness forwarding; existing receiving/SPP checks are `4/4`, request checks are `1/1`, CCTP, TypeScript and diff checks pass. No financial transaction was submitted. Browser revalidation is still required. Expected diagnostic: wallet `0xbAf228755E5D97112F6EfBf79E03d179eE534fdA`, reviewed/live `260000`, planned debit `200026`, chain `84532`, correct Base native USDC contract, `providerBound: true`.

## Receive Privately provider-binding correction — 2026-12-28

The provider error was a false strict-reference rejection. The harness and runtime each rediscovered MetaMask from the multi-wallet injected provider list, and the runtime rejected `currentInjectedProvider !== reviewedSource.provider`. Equivalent MetaMask wrappers can differ by JavaScript object reference. The shared selector now records `brand`, discovery path, provider slot, runtime-local object ID and stable selection key. Execution compares the reviewed/runtime identities, rejects a changed brand or slot, and uses the exact provider object captured during review for account, chain, balance, allowance, approval and burn calls.

The receive harness now stores `providerIdentity` alongside the reviewed EVM payer, chain, native USDC contract, raw balance and exact gross debit. It displays `reviewed` and `runtime` identities plus `referenceEqual`, `stableIdentityEqual` and `brandEqual`. Local regression coverage proves equivalent-wrapper acceptance and changed-slot rejection without submitting transactions. Browser read-only revalidation remains pending; do not authorize a transaction until it shows wallet 2, raw balance `260000`, planned debit `200026`, chain `84532` and the provider comparison.

## Receive Privately independent receiving checkpoint

The remaining receiving alternative is source-integrated but not live-verified. `frontend/src/lib/spp.ts` now opens a delegated SPP deposit session with `userAddress=existing primary` and `signerAddress=fresh receiving G`; `frontend/src/lib/cctp-runtime.ts` forwards inbound CCTP to that receiving G and deposits the full arrival; `frontend/src/lib/payoutIdentity.ts` persists each request-bound receiving key only in encrypted browser storage and supports encrypted recovery with the existing primary identity; `frontend/src/lib/receivingRequest.ts` creates a genuine-G application request without fake muxed addresses.

The installed SDK explicitly supports the boundary and `transferToKeys`, but the receiving signer need not register privacy keys because the primary note owner’s stored keys encrypt the output note. A private transfer to the primary is therefore unnecessary for the direct route. If a separate transfer is used, the SDK exposes only encrypted note outputs and a zero external amount; the exact SPP-to-SPP live confidentiality result remains unverified here.

Read-only preflight found only the known payer `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`, with Base `8.359794 USDC` / `0.008996494222369313 ETH` and Arbitrum `19.679191 USDC` / `0.00999098824918485 ETH`. The current Fast quote is `1.3` bps. The exact requested test needs two distinct payers with at least Base `0.200026 USDC` plus gas and Arbitrum `0.300039 USDC` plus gas. No second payer was available, so no burn, forward, deposit, withdrawal or settlement was submitted.

Fee semantics are verified rather than defective: SPP's SDK `deposit(amount)` argument is the desired private-note amount, and the deployed pool adds `1000` seven-decimal units to public `ext_amount`. Historical envelopes show public `ext_amount` equal to the CCTP arrival and private `public_amount` one fee lower. The receiving path reserves exactly one fee, matching the existing Pay path; no Pay change was needed.

Targeted checks: `npm run test:receive` 4/4, `npm run test:receive-request` 1/1, `npm run test:spp` 4/4, `npm run test:cctp` 8/8, TypeScript and `git diff --check`. Browser storage, OPFS, existing notes and payment history were not cleared or modified. The next live step is exactly the two-payer receiving test in `TESTING.md`; it requires the second payer and manual wallet authorization.

This file is the durable starting point for the next Codex session. Read it after `rules.md`, `STATUS.md` and `README.md`. It records the current implementation boundary, verified evidence, limitations and next milestone. Do not infer stronger claims from the existence of a working UI.

## Current LayerZero custom OApp checkpoint — 2026-12-29

The approved upstream native-drop proof remains accepted and was not repeated.
The isolated state-aware preflight now has a bounded read-only decision: it
uses `getLedgerEntries` for applicable `liveUntilLedgerSeq` values and binds
the LayerZero quote to the signed Soroban resource/inclusion allocation. An
archived footprint remains fail-closed unless its separate restoration
transaction has its own signed boundary and explicit authorization. The
deterministic suite is **21/21**. Current evidence is in
`poc/layerzero-gas-station/evidence/state-aware-preflight-2026-12-29.md`.

Custom OApps compile, but custom deployment is **NO-GO** without approval and
without two missing prerequisites: the Stellar WASM install must exist on-chain
before constructor/configuration simulation can succeed, and the dedicated
Arbitrum Sepolia EVM deployer currently has zero ETH. The read-only install
minimum is `4.0283888 XLM`; the EVM deployment estimate is
`0.000023280166668 ETH`; the custom LayerZero quote and configuration fees are
unknown. Predicted addresses, exact peer values and EVM calldata are recorded
in `poc/layerzero-gas-station/evidence/custom-oapp-readiness-2026-12-29.md`.
The previously discussed 50-XLM ceiling remains unapproved and is not yet
proven realistic. No custom transaction was signed or broadcast.

## Product purpose and user experience

Tacenda is a Stellar-centered cross-chain privacy application with three pillars:

1. Receive Privately: receive supported value into a genuine Stellar confidential balance where the selected Stellar address primitive and payer operation support it.
2. Pay Privately: allocate real USDC from supported connected wallets, settle through Stellar confidential state and deliver the requested amount to a merchant on Base Sepolia or Arbitrum Sepolia.
3. Future selective disclosure: provide protocol-supported, transaction-scoped disclosure only when implemented and verified; account-scoped auditor access is not transaction-scoped disclosure.

The current live Testnet route is an application-managed SPP funding identity and independent payout identity around Circle CCTP. Customers use the existing checkout and Vault surfaces; they do not manage a second wallet manually. The application stores Stellar signing material only in passphrase-encrypted browser storage. Server relayers pay narrowly scoped fees or destination gas and never receive customer spending keys.

## Hackathon alignment and non-negotiable boundaries

The relevant judging standard is independently verifiable working product evidence. The product constitution in `rules.md` remains authoritative:

- Stellar is the settlement and privacy core.
- Base Sepolia and Arbitrum Sepolia are the approved external Testnet routes.
- USDC is the v1 settlement asset; no silent substitution with XLM is allowed.
- Live mode fails closed on missing execution or reconciliation evidence.
- Confidential balances and proofs are not anonymity or guaranteed unlinkability.
- No new bridge, chain, mixer, custom cryptography, payment controller, persistent spending policy or unrelated financial feature is in scope.
- Testnet transactions require explicit authorization; no Mainnet funds are permitted.

The intended evidence standard is three independent successful end-to-end executions, preferably with varied amounts, payers, recipients and funding priorities. The current checkpoint has one complete execution, so the full reliability claim is still open.

## Current verified result

### Final fragmented execution — one complete payment

Status: **REAL AND VERIFIED — two genuine source contributions; repeatability pending**.

The final payment used funding wallet `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`, sources Base Sepolia and Arbitrum Sepolia, destination Base Sepolia, recipient `0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4`, and exact settlement `0.500000 USDC`. Actual source execution was Base `0.439991` gross / `0.000057` fee / `0.439934` net and Arbitrum `0.060375` gross / `0.000007` fee / `0.060368` net. The total gross debit was `0.500366 USDC`, total Circle fees `0.000064 USDC`, and net Stellar arrival `0.500302 USDC`.

Evidence chain:

| Stage | Transaction |
| --- | --- |
| Base inbound burn | [0x92f340…d6b0a](https://sepolia.basescan.org/tx/0x92f3402f0826d58358febead83f21d7601db317d84832bfd372a34f2facd6b0a) |
| Arbitrum inbound burn | [0x7a28c8…d70e8](https://sepolia.arbiscan.io/tx/0x7a28c8c7690aa64137f71174085775bb3d67a3c5c04407d548a8449b3a6d70e8) |
| Stellar inbound forwards | [4a2f44…d417](https://stellar.expert/explorer/testnet/tx/4a2f44ae79afb3803345f773a92206c93b3fde9c4c276defa56417854babd417), [3064bc…c48b](https://stellar.expert/explorer/testnet/tx/3064bc017fcad4ae81f9881110aa2d174c6a195fc32f67ac090826ddaa3ec48b) |
| SPP deposits | [ccb3d0…18fc](https://stellar.expert/explorer/testnet/tx/ccb3d0623ae7964eb9e266bff809b05fd62357209aaa5c003fbc0256c44818fc), [fb0048…25e1](https://stellar.expert/explorer/testnet/tx/fb004811d2ab503c8f439daa1b554fa4964de52205fa62d5fe51f7aac28425e1) |
| SPP withdrawal | [b9be32…c380](https://stellar.expert/explorer/testnet/tx/b9be324054e11da8beddb90e99b4fd5056dbc089dda0daa21a086c570bd2c380) to fresh payout `GDJG6RFOYMTV7FNVSS4P66WLUFS4HPDNO67WDAQ4DT5AJKSV7E525N6V` |
| Outbound Stellar CCTP burn | [6087d4…9f15](https://stellar.expert/explorer/testnet/tx/6087d46ea8fd00ab2e921227df43c77b5d3f0f9c16924eda4385c99c51945f15) |
| Base destination mint | [0x84a4c2…ba25](https://sepolia.basescan.org/tx/0x84a4c219236ea27f9ae83753f2d87f8ab4ed9373d03ed9d46b153e5a7b19ba25) |

The destination receipt succeeded and transferred exactly `0.500000 USDC` to `0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4`, the existing Standard merchant rather than a fresh recipient. No Arbitrum destination relayer funding was used. This is one complete execution and does not satisfy the constitution’s three-execution repeatability standard.

Strict-utilization verdict for this historical execution: **FAIL**. The exact Base ceiling was `439989` units (`0.439989 USDC`) from the live `8.799785 USDC` balance, but the reviewed debit was `439990` and the confirmed burn was `439991`. The receipt and signer-separation evidence remain valid; strict-cap compliance does not.

### Preserved prior single-source result

Status: **REAL AND VERIFIED — one complete payment; repeatability pending**.

The successful route was:

`Arbitrum Sepolia → Circle CCTP → Stellar mint/forward → SPP deposit → SPP private withdrawal → Stellar CCTP → Base Sepolia`

The merchant `0xbAf228755E5D97112F6EfBf79E03d179eE534fdA` received exactly `0.130000 USDC` in:

- [Final Base Sepolia settlement](https://sepolia.basescan.org/tx/0x49f44a507d4195b0a1ea01f945b33adbeb5678a9d0dc9262fbc965da48a95370)

Evidence chain:

| Stage | Transaction |
| --- | --- |
| Arbitrum inbound burn | [0x891acb…bb23](https://sepolia.arbiscan.io/tx/0x891acb89a8de77e16fe59f7188dbf832f54da445b8d72e91fe3240044a42bb23) |
| Stellar inbound mint/forward | [6bad974c…ce9d](https://stellar.expert/explorer/testnet/tx/6bad974cf5024e4e383e48cb46ccaf5063fd788a25e03c179b1a8a4ec468ce9d) |
| SPP deposit | [d5d5cac1…d9f8](https://stellar.expert/explorer/testnet/tx/d5d5cac19a114381acb09201ed033b732e7bbe81e59dbc915fd5901289f4d9f8) |
| SPP withdrawal | [b0984a74…508a](https://stellar.expert/explorer/testnet/tx/b0984a74be0d9cbb3851e91b2368368e7051a35c7ed89a63490f54ffdf9508a4) |
| Stellar outbound CCTP burn | [04fea03c…adfc](https://stellar.expert/explorer/testnet/tx/04fea03cd3bb0ca31e46c9a23119416030af6b6ac78220b0b0c53dc7a495adfc) |
| Base destination mint | [0x49f44a…5370](https://sepolia.basescan.org/tx/0x49f44a507d4195b0a1ea01f945b33adbeb5678a9d0dc9262fbc965da48a95370) |

The final Base receipt is a successful CCTP `receiveMessage`, its nonce is consumed, and its USDC `Transfer` to the merchant is `130000` base units. The destination transaction was submitted by the configured permissionless gas relayer. This proves on-chain settlement; it is not a browser event log or a claim that every checkout is error-free.

## Privacy result and the first failed privacy test

The primary funding wallet used in the tested route was `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`.

The fresh SPP funding identity was:

`GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX`

The fresh payout identity was:

`GB3DQFALFKITVG5MHMCOLSTLZDDEQCZV3XN465OZUYNHGOAEQDINTV2K`

The withdrawal transaction `b098…508a` has the payout identity as its transaction source and inherited operation source, with source-account Soroban authorization. Its recipient is also the payout identity. Raw envelope bytes, authorization entries, contract arguments and public events contain no funding identity. The outbound CCTP burn `04fea…adfc` is likewise sourced and authorized by the payout identity.

The first privacy attempt used the funding identity as both private-note owner and withdrawal signer. That created a deterministic public edge from the SPP withdrawal to the funding identity and failed the primary-wallet privacy requirement. Signer separation corrected that specific failure; it did not create anonymity.

From the merchant transaction, an observer can deterministically follow the payout branch back through CCTP and SPP. The observer cannot deterministically continue from the withdrawal to the funding identity or the primary EVM wallet because the SPP deposit and withdrawal use separate nullifiers/commitments and the withdrawal envelope does not reference the funding address. The funding identity is still public in the inbound/deposit branch. Amounts, timestamps, public entry/exit records, address histories, pool size and external knowledge remain correlation risks. The tested verdict is **PASS for the narrow primary-wallet deterministic-link criterion; PARTIAL for overall privacy**.

## Architecture and exact implementation paths

| Area | Current path and boundary |
| --- | --- |
| SPP browser integration | `frontend/src/lib/spp.ts`; upstream `stellar-private-payments@0.5.0`, encrypted OPFS storage, pinned workers/circuits, configured USDC deployment, `Client.account`, explicit privacy-key derivation, pool deposit/withdrawal and selective-disclosure context. |
| App-managed identities | `frontend/src/lib/payoutIdentity.ts`; encrypted AES-GCM/PBKDF2 browser records, funding identity for `userAddress`/note ownership, fresh payout identity for withdrawal and outbound CCTP signing. |
| Payment UI and recovery | `frontend/src/components/SpendPrivatelyTab.tsx`; persisted payment stages, exact source hashes, payout binding, read-only completed-payment reconciliation, resume without repeating completed stages and encrypted identity backup/restore controls. |
| CCTP execution | `frontend/src/lib/cctp-runtime.ts` and `frontend/src/lib/cctp.mjs`; exact integer fee gross-up, Fast inbound quote selection where supported, approval receipt/allowance re-read, resumable Iris attestation, Stellar forwarding, SPP settlement and destination nonce checks. |
| Destination gas relayer | `frontend/src/app/api/relayer/cctp-destination/route.ts`; validates attested message, domains, merchant, nonce and gas before a narrow `receiveMessage`; no customer key. |
| Fee-only Stellar relayer | `frontend/src/app/api/relayer/smart-account/route.ts`; allowlists supported contract calls and pays fees only. |
| Single development server | `frontend/scripts/dev-single.sh`; refuses an occupied port and starts exactly one Next.js listener on IPv4 `127.0.0.1:3001`. |
| Focused checks | `frontend/scripts/spp-separation.test.mjs`, `cctp-regression.test.mjs`, `pay-regression.test.mjs`, `confidential-regression.test.mjs`, `external-wallet-regression.test.mjs`, `smart-account-adapter.test.mjs`. |
| Test-only boundary experiment | `contracts/src/payment_intent_boundary.rs`; explicitly records Soroban auth propagation and the amount-binding gap. It is not a production payment controller. |

Verified SPP deployment configuration:

- Pool: `CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX`
- USDC SAC: `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`
- Classic issuer: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
- SPP fee: `1000` seven-decimal base units (`0.0001 USDC`) per pool operation
- App origin: `http://localhost:3001`

The six SPP deployment transactions and contract addresses remain documented in `STATUS.md`. No new pool or circuit is part of this checkpoint.

## Identity backup and recovery requirements

Never commit or print a seed, secret, passphrase, plaintext backup or browser-storage export. The app-managed identity records are encrypted with the existing Vault passphrase and keyed by their exact storage locator. Readiness for a new payment must not be confirmed until:

1. the funding identity and fresh payout identity are restored from the current origin;
2. both public addresses match their payment binding;
3. the SPP SDK derives and retrieves privacy keys for both required identities;
4. local encrypted-record integrity and address binding have been verified without exposing plaintext keys; encrypted backup export/restore remains available as explicit disaster-recovery tooling;
5. the pending payment record names the exact payout identity and cannot silently generate a replacement.

Preserve the older incomplete `0.10 USDC` payment, the completed `0.13 USDC` evidence and all existing notes. Do not clear localStorage, IndexedDB, OPFS or WebAuthn records as a recovery shortcut.

## Targeted verification at this checkpoint

All of the following passed locally:

- `npm run test:spp` — 4/4
- `npm run test:cctp` — 8/8
- `npm run test:pay` — 5/5
- `npm run test:confidential` — 10/10
- `npm run test:external` — 4/4
- `npm run test:smart-account` — 3/3
- `npx tsc --noEmit --incremental false --pretty false`
- `cargo test --manifest-path contracts/Cargo.toml` — 7/7 contract tests
- `git diff --check`

These are focused source/contract checks. They do not establish browser reload repeatability, three independent end-to-end executions, or error-free checkout. No transaction was submitted by these checks.

No tracked private keys, passphrases, encrypted customer backups, browser-storage databases, environment files or runtime credentials were found. `.env`, `.env*.local`, `.next`, `target` and TypeScript build-info files are ignored. Public SPP circuit/worker assets and deployment manifests are protocol artifacts, not credentials.

## Known limitations and unresolved work

- One complete private payment is verified; the required three independent executions are not complete.
- Fragmented multi-chain funding has one complete live execution; three-execution repeatability is not complete.
- The prior checkout encountered duplicate execution/allowance behavior; the guard and exact allowance confirmation are corrected, but this must not be described as an entirely error-free historical checkout.
- Timing, amount, address histories, public CCTP entry/exit and the small Testnet pool permit correlation.
- Receive Privately does not yet expose a genuine validated muxed contract invoice route.
- Transaction-scoped selective disclosure is future work and is not part of the current Pay/Receive/Vault product.
- Passkey smart-account live authorization and some browser persistence/reload gates remain separate from the completed SPP payment evidence.
- Testnet Circle issuer/revocation and deployment-admin trust warnings remain documented in `STATUS.md`.

## Phase A fragmented-funding feasibility checkpoint — 2026-12-27

This is the historical read-only preflight that preceded the final execution. It was **GO for the existing two-source route** and **not yet cleared for live funding** at the time. The current funding wallet had `8.799785 USDC` on Base Sepolia and `19.739566 USDC` on Arbitrum Sepolia, with native Testnet gas on both. Circle quoted Fast inbound at `1.3` bps and zero Standard outbound fee. The configured destination relayer had Base gas but zero Arbitrum gas, so Base was selected.

The proposed scenario is `0.500000 USDC` to a fresh unused Base Sepolia merchant address, with smallest-balance-first priority, a strict `5%` Dust-Sweep ceiling and adaptive increase disabled. The corrected planned gross debits are Base `0.439989 USDC` and Arbitrum `0.060375 USDC`; the detailed fee/note accounting and current allowance evidence are in `STATUS.md`. The existing Arbitrum allowance covers its planned debit, so only the Base exact approval is expected. Do not fund the Arbitrum destination relayer; this test settles on Base.

The existing implementation already persisted and resumed each source stage, prevented duplicate execution, used the funding identity for SPP note ownership and bound a new payout identity to the outbound withdrawal/burn. The final evidence above supersedes this preflight plan with actual hashes, fees and settlement.

## Strict allocation correction — 2026-12-27

The root cause was a unit-boundary mismatch: live ERC-20 balances were rounded to four decimals before planning, and a reviewed net contribution was grossed up again by the CCTP runner. The implementation now preserves raw token base units, computes fee/cap math with `bigint`, floors the five-percent cap, redistributes exact remainder only across eligible sources, and fails closed when the plan is insufficient.

Each new EVM source burn is bound to the reviewed gross debit, maximum cap, raw balance and fee quote. The runtime re-reads the live balance and fee quote, rejects stale plans or a gross/net mismatch before submitting, and checks the confirmed burn gross against the snapshot for safe recovery. Adaptive increase remains opt-in and cannot silently raise utilization.

Corrected read-only plan for the preserved balances: Base `0.439989` gross / `0.000057` fee / `0.439932` net; Arbitrum `0.060375` gross / `0.000007` fee / `0.060368` net. The combined `0.500300` arrival covers both `0.000100` SPP deposit fees, the exact `0.500000` settlement and the `0.000100` withdrawal fee. `test:dust` `7/7`, `test:cctp` `8/8` and TypeScript pass. No financial transaction was initiated; the historical strict-cap FAIL is preserved rather than repaired by another payment.

## Pay Privately UX correction — 2026-12-27

The Pay Privately workflow was compacted without changing the verified payment architecture. Payment creation now uses a single-select destination, keeps recipient/source planning visible, moves Dust-Sweep controls into collapsible funding preferences and uses `Review payment` as the primary action. Existing Vault unlock, identity preparation, local encrypted-record integrity/address verification and optional encrypted-backup export/restore appear only in a preparation dialog when needed; preparation never submits customer funding.

Only unresolved active payments show progress. Hashes are collapsed under transaction details, completed evidence is preserved in compact payment history, and settlement provides a receipt with `New payment`. Unresolved payment records remain recoverable. Static UI assertions, pay tests `5/5`, TypeScript, production build and diff checks passed. Rendered browser inspection at 100%/75% remains a manual gate. No financial transaction was initiated.

## Development asset recovery — 2026-12-27

The unstyled localhost page was a generated-artifact collision: `next build` ran against the shared `.next` directory while `next dev` was active, leaving development manifests pointing at missing/mismatched production assets. The dev listener was gracefully stopped, only `frontend/.next` was cleared, and `npm run dev` was restarted from `frontend/` via `scripts/dev-single.sh` on `127.0.0.1:3001`. CSS and JavaScript asset checks now return HTTP `200` with correct content types, and the served page chunk contains the corrected Pay Privately markers. Browser storage, identities, payment records and credentials were untouched; no transaction was initiated.

## Environment and startup

```bash
cd frontend
npm install
cp .env.example .env.local   # populate only approved Testnet values; never commit .env.local
npm run dev                  # fixed at http://localhost:3001
```

`dev-single.sh` fails clearly if port 3001 is occupied; it does not silently switch origins. Preserve the browser origin because encrypted app storage and SDK OPFS state are origin-scoped. The destination relayer private key, if configured, remains server-side and is never a browser or customer credential.

## Next milestone and acceptance criteria

The next milestone is **focused fragmented multi-chain funding through the existing private-payment architecture**. Do not implement it during checkpoint maintenance. When explicitly started, it must:

1. use the existing smallest-fragment-first allocator and Dust-Sweep preferences;
2. preserve exact source debit, Circle fee, SPP fee, withdrawal fee and merchant amount accounting;
3. keep the funding identity as note owner and a fresh payout identity as withdrawal signer;
4. persist every confirmed stage and never repeat a completed burn, mint, deposit, withdrawal or destination mint;
5. complete the authorized Testnet scenarios with independently verified hashes, ledgers, receipts and final balances;
6. inspect the resulting public graph and report deterministic links separately from amount/timing correlation;
7. record results in `TESTING.md` before any stronger product claim is made.

## Explicitly prohibited scope expansion

Do not add a custom controller, new proof circuit, privacy protocol, mixer, bridge, chain, token, merchant wallet requirement, unlimited allowance, server-held customer key, broad refactor, UI redesign, production deployment, Mainnet operation, push or merge without explicit authorization.

## Main application SPP Vault integration — 2026-12-28

The primary main-app Vault is now the existing SPP Vault at `http://localhost:3001/` → `Vault`. Enter the existing Vault recovery passphrase and choose `Unlock SPP Vault`. The panel validates the saved primary note owner `GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX`, unlocks an existing payout signer, synchronizes the existing encrypted OPFS-backed SPP session, and displays the SDK's checked `pool.balance()` plus note count. It does not create identities, register keys or submit transactions.

The same unlocked SPP access now drives the main header balance and Pay Privately's SPP readiness gates. The old OpenZeppelin `ConfidentialWalletPanel` remains under the collapsed `Legacy Confidential Token wallet (separate)` section and is not required for the SPP workflow. The receiving harness remains at `http://localhost:3001/receive-test`; it is evidence/recovery tooling, not a second wallet.

Verification status: `npm run test:spp` `6/6`, TypeScript, production build and served-bundle marker checks passed. The previous Client A and Client B receiving evidence remains preserved. Actual Chrome unlock and the live displayed `0.4998000` USDC balance still require manual inspection in the user's existing `localhost:3001` profile because this session has no browser-profile connector. Do not clear browser storage or regenerate identities if that manual check fails; capture the panel error and SPP diagnostics instead.

## Isolated LayerZero XLM gas-station PoC — 2026-12-29

The active task is an isolated, testnet-only proof of whether Stellar XLM can
pay a LayerZero V2 message that drops native ETH into a fresh Arbitrum Sepolia
wallet. Work is confined to [`poc/layerzero-gas-station`](poc/layerzero-gas-station)
and must not alter the main app or its browser state.

The live registry currently exposes Stellar Testnet `40600`, Arbitrum Sepolia
`40231`, and Base Sepolia `40245`. A read-only simulation against the cited
public Stellar Postcard OApp accepted the corrected Type-3 native-drop option:
`0.0005 ETH` requested, `101852689` stroops (`10.1852689 XLM`) quoted, and
`zro_fee = 0`. The isolated source and destination OApps are implemented;
the source passes host `cargo check`, the EVM receiver compiles, and the
WASM-target build is pending because the local `wasm32v1-none` target is not
installed.

No transaction has been broadcast for this PoC. Do not deploy, set peers/DVN
configuration, fund the fresh wallet, send XLM, or submit the USDC follow-up
until one consolidated approval records the exact accounts, destination,
route, maximum XLM/ETH spend, and recovery boundaries. The evidence file is
the durable checkpoint and records the current metadata addresses, option
bytes, quote command, upstream pins and remaining acceptance gaps.

The existing SPP note-owner identity is excluded. The separate public Stellar
`deployer` alias `GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5`
has a read-only balance of `19,987.3378409 XLM` and may be proposed as the
source gas identity only after approval. A fresh Arbitrum recipient address and
non-secret signing arrangement are still required before the broadcast plan
can be finalized.

## LayerZero PoC authorized-run stop — 2026-12-29

The user authorized the bounded Testnet proof, so the run generated the fresh
recipient `0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50` and verified its initial
Arbitrum Sepolia balance at exactly `0 ETH` and `0 USDC` (read-only block
`0x14663728`). The approved payer still had `0.0099832161357715 ETH` and
`18.797066 USDC`.

Execution stopped before any paid transaction because this session has no
signing path for the approved payer
`0x532647B5E7a59F53f531e0e2ae793db96C2aff98`. The only local EVM key derives
to the distinct, unfunded CCTP destination relayer
`0xfEDAa7982C5F42095CD0599A6EB62df4349e0d91`; it was not used. The fresh key
is retained only in the Git-ignored PoC wallet directory for a future
authorized recovery and is never recorded in documentation. No preparatory
USDC transfer, LayerZero quote for the fresh recipient, Stellar transaction,
GUID, native drop, or final USDC transaction exists. Treat the PoC as
**PARTIAL / stopped on the signing-authorization condition**, not as a route
execution.

## LayerZero PoC resumed-run stop — recipient funding mismatch — 2026-12-29

The existing recipient wallet was reused as requested. The reported manual
`0.001000 USDC` transfer could not be independently verified: PublicNode and
the official Arbitrum Sepolia RPC both returned exactly `0 ETH` and `0 USDC`,
and the recent native-USDC transfer scan found no incoming event. The exact
return-call preflight reverted with `ERC20: transfer amount exceeds balance`;
the wallet also had no native ETH for gas. No failed return transaction was
submitted.

The separate Stellar gas-funding authorization is available. `deployer` resolves
to `GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5`, and an offline
signature probe succeeded without spending XLM. The run stopped before a fresh
LayerZero quote or XLM broadcast because the required recipient-funding state
was absent. No Stellar hash, GUID, destination execution hash, native delivery,
or final USDC transfer exists. Continue only after the recipient's exact native
USDC balance and incoming transaction are visible on-chain.

## LayerZero PoC Test A — fee-cap stop before broadcast — 2026-12-29

The user then explicitly removed the preparatory USDC requirement for the
native-drop test. The current recipient was read at official Arbitrum Sepolia
block `0x14664b9f` and held exactly `0 ETH`. The source-to-destination peer,
Endpoint V2, receive library, required LayerZero Labs DVN and executor were
verified read-only against the deployed upstream OApp pair.

A fresh quote for `0.0005 ETH` to the exact recipient was `10.3378424 XLM`
(`zro_fee = 0`). Simulating the exact send envelope showed a Stellar
transaction fee of `15.7678528 XLM`, so total required source expenditure was
`26.1056952 XLM`, exceeding the approved `20 XLM` cap. The fee stop was
honored before signing; no XLM was spent, no paid message was sent and no
resend was attempted.

Test A is **PARTIAL / NOT EXECUTED DUE TO FEE CAP**. This does not classify
LayerZero native delivery as failed. There is no actual Stellar hash, GUID,
destination execution hash or ETH receipt. Test B, the separate USDC-spending
test, is **PENDING**. Full evidence is in
[`poc/layerzero-gas-station/evidence/route-verification-2026-12-29.md`](poc/layerzero-gas-station/evidence/route-verification-2026-12-29.md).

## LayerZero PoC Test A — native ETH delivery PASS — 2026-12-29

The cap was subsequently increased to `50 XLM` as explicitly authorized. The
fresh quote was `10.3378424 XLM`; the exact-envelope simulation proposed
`26.2188395 XLM` total including Stellar fees, so one broadcast proceeded.

Stellar transaction
[`21c4dc885144dd91f8e394d80d3dd42ac12ca355794edf14b8437488f89a6a94`](https://stellar.expert/explorer/testnet/tx/21c4dc885144dd91f8e394d80d3dd42ac12ca355794edf14b8437488f89a6a94)
succeeded on ledger `6509370`. Actual Stellar charges were `13.8099724 XLM`:
`13.8099624` resource plus `0.0000100` inclusion. The LayerZero native fee
was `10.3378424 XLM`, giving actual total expenditure `24.1478148 XLM`.
`2.0710255 XLM` of the proposed fee allocation was unused/refunded.

The actual LayerZero GUID is
`b4aa2ce74855ab895bc49f9a1719131e5c1a514553039cdd0a1834c81318ca8c`.
The destination OApp execution succeeded in
[`0x28195695586b18f5174e6eb8fa5260af67010447c207aea38e3ff7fb745f875d`](https://sepolia.arbiscan.io/tx/0x28195695586b18f5174e6eb8fa5260af67010447c207aea38e3ff7fb745f875d),
and the native-drop settlement succeeded in
[`0xc4d64ece171d710c65da46ebc948ac953b073c1ede0f98cb714cfa341e1c24c2`](https://sepolia.arbiscan.io/tx/0xc4d64ece171d710c65da46ebc948ac953b073c1ede0f98cb714cfa341e1c24c2).

Independent official Arbitrum RPC reads showed the recipient at `0 wei`
immediately before the drop and at exactly `500000000000000 wei` (`0.0005 ETH`)
at and after the drop. Test A is **PASS**. Test B remains **PENDING** and was
not attempted. Full evidence is in
[`poc/layerzero-gas-station/evidence/route-verification-2026-12-29.md`](poc/layerzero-gas-station/evidence/route-verification-2026-12-29.md).

## LayerZero PoC final feasibility benchmark — 2026-12-29

The recipient was re-read after the successful Test A and holds exactly
`0.0005 ETH` and `0.000000 USDC`; the intended USDC transfer remains blocked
by the observed `ERC20: transfer amount exceeds balance` revert. Test B is
still **PENDING**, with exact manual funding instructions in the benchmark
evidence:
[`poc/layerzero-gas-station/evidence/feasibility-benchmark-2026-12-29.md`](poc/layerzero-gas-station/evidence/feasibility-benchmark-2026-12-29.md).

The direct Arbitrum estimate was `21,166` gas (`0.00000042332 ETH`) for a
plain native transfer. The already executed LayerZero path cost
`24.1478148 XLM` to deliver `0.0005 ETH`, so the observed Testnet path is not
within the 10% convenience-premium target against the cheapest self-funded
case. A read-only drop-only option quote of `10.1852521 XLM` is a viable
optimization candidate because the destination OApp already enforces
`500,000` `lzReceive` gas; it was not broadcast.

LayerZero metadata confirms mainnet endpoints for Stellar, Arbitrum, Base,
BNB, Optimism, Solana and Tron, but this project has no verified mainnet OApp
pair or peer configuration for them. No mainnet quote or transaction was
attempted. The custom OApp WASM build status in this older checkpoint is
superseded by the resource-fee investigation below.

## LayerZero resource-fee investigation and refill benchmark — 2026-12-29

The successful Test A was not repeated and no new paid message was sent. The
exact envelope/result/meta decode reconciled the `13.8099624 XLM` resource fee:
`0.0064113 XLM` non-refundable, `13.8035511 XLM` refundable, including
`13.8031028 XLM` rent. Six archived Soroban footprint entries were declared;
their TTL restoration/extension accounts for the large first-use charge. The
`15.8809879 XLM` proposed resource allocation refunded `2.0710255 XLM`.
Re-simulating the exact historical envelope after the state was warmed returned
`0.0031138 XLM`; five current drop-only simulations returned `0.0030958 XLM`.
Those values are state-dependent floors and must not replace a first-use/expiry
resource policy.

The five requested read-only refill quotes were `0.4611647`, `0.5593879`,
`0.8540575`, `1.3451734` and `2.3274053 XLM` for `0.000005`, `0.00001`,
`0.000025`, `0.00005` and `0.0001 ETH`. All five quote paths succeeded; a
positive `1 wei` quote also succeeded, but `0.000005 ETH` is the smallest
practical refill. Under a 20% gas margin, these sizes support 3/6/16/33/66
ordinary USDC transfers or 1/2/6/13/26 approval-plus-CCTP-burn sequences.
Evidence and source links are in
[`poc/layerzero-gas-station/evidence/resource-fee-investigation-2026-12-29.md`](poc/layerzero-gas-station/evidence/resource-fee-investigation-2026-12-29.md).

ChangeNOW exposed a live public minimum of `1.6968831 XLM` for XLM→ETH on
Arbitrum, but its amount-specific estimate required an API key. SimpleSwap's
read-only range/estimate endpoints returned `401`; no exact exchange output
was invented. The isolated custom Stellar OApp now compiles with official
rustup `1.101.0` and `wasm32v1-none` (WASM SHA-256
`59325cbba40c3f209efb34e3ca4e47c2f8b087f662f1d497cfc1a7d3ed38bac9`), and the
EVM OApp compiles. No deployment occurred. Integration remains **NO-GO** until
state-aware resource/rent preflight is implemented; Test B remains **PENDING**.

## LayerZero state-aware preflight implementation — 2026-12-29

The isolated PoC now implements the missing execution boundary in
`poc/layerzero-gas-station/scripts/state-aware-preflight.mjs`. It performs a
fresh LayerZero quote, builds the exact upstream `send_postcard` transaction,
calls the live Soroban `simulateTransaction` RPC, inspects resource limits and
state changes, accounts for `restorePreamble` as a separate restoration
transaction, checks XLM above classic reserve, and binds all quote inputs to a
simulation envelope hash and ledger. It fails closed for missing resource,
state, reserve or TTL data. No signing, restoration, deployment, broadcast or
resend occurred.

The live read-only result at Soroban ledger `6511043` for
`0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50` and the public `deployer` source
returned `10.1852689 XLM` native fee, `0.0031001 XLM` minimum resource fee, a
`34` read-only / `5` read-write / `0` archived-entry footprint, five updated
changes and no restoration preamble. The source held `19,963.1900261 XLM`, with `19,962.1900261 XLM`
above the calculated `1 XLM` classic reserve. Expected/max simulated total was
`10.1883790 XLM`, but the current RPC did not expose explicit TTL data, so the
decision was **NO-GO** as required by the fail-closed policy.

`npm run test:preflight` passes `18/18` deterministic cases covering warm,
archived/restoration, explicit TTL extension, the actual Test A fee fixture,
high rent, insufficient reserve, unknown RPC, stale quote, fee increase,
recipient/amount drift, duplicate submission, pending delivery,
delivered-without-native-credit and mainnet rejection. The detailed evidence
and plan are in
[`poc/layerzero-gas-station/evidence/state-aware-preflight-2026-12-29.md`](poc/layerzero-gas-station/evidence/state-aware-preflight-2026-12-29.md).

The compiled custom Stellar and EVM OApps remain undeployed. The proposed
custom-route plan uses a fresh recipient and the emergency `0.000005 ETH`
preset, with a provisional `50 XLM` hard ceiling inclusive of deployment,
configuration and the first drop. That ceiling is not authorization; exact
deployment/configuration simulations and consolidated approval remain required.
Custom OApp deployment is **NO-GO**. Test A remains accepted **PASS** and was
not repeated; Test B remains **PENDING**.

## Latest Gas Station checkpoint — revised native-value path — 2026-12-29

The authorized Decision B milestone is complete on Arbitrum Sepolia Testnet.
The existing Stellar OApp was reused and pointed at revised receiver
`0xac83db8225735b98fbaaefe8a4d69c66cab55bbe`. The finalized source hash is
`958b02b6b1658b4ed842bad64c6c48c7fba13771e1e6da6fc0e04f6f2c938bb4`; GUID
`0xf2267a450a124a62e62603accd3b61e1d5a1e1d2f8cb76bcc7e3fea6bda049eb`; and
destination execution hash
`0x8c847cf896dfb9fad0a18f49897e877c53e2e50ffcad3c5790d9b7e325c38e85`.

The packet used ABI `(recipient, amountWei)` and one value-bearing Type-3
`lzReceive` option. LayerZero indexed `lzReceive` gas `500000`, value
`5000000000000`, and `nativeDrop = N/A`. The receiver's GUID consumption and
single `GasStationReceived` event were verified independently. The fresh
recipient moved from zero to exactly `5000000000000 wei`; receiver balance
returned to zero; six checks over 30 seconds found no second credit.

Deployment/configuration hashes:

- EVM deployment: `0xfa3996f98ad955ba80c9cba56ea14248f54b0c27461f442aecd0bc29c6c54970`.
- EVM peer: `0x5351a3b8549d9dbbcea6804cdb014ef44e2264da054a4ce08fe362400a1ddba3`.
- EVM enforced options: `0xa483d6b2017a30833b37d515fdb88e098f41adb65a0de32afe7a485912dc2605`.
- Stellar peer update: `5c2a93b2468006aff06926f2bc695b31f91d44fd8c807416b40e4def3ab73b7a`.
- Deployer top-up: `0x26cd7e06de890254ea672d5c5a03b95f7bc146a8134c0e1eeda8375b505e1698`.

Actual incremental spend: `0.4783912 XLM`, remaining `34.2912387 XLM`;
conservative all-in Arbitrum movement including recipient credit and Executor
gas: `0.000077013560646 ETH`, remaining `0.000024779429354 ETH`. Focused
receiver tests are 7/7, EVM compilation passes, and state-aware preflight
regression remains 21/21. Test B is still pending.

The authoritative evidence is
[`poc/layerzero-gas-station/evidence/native-value-exact-once-deployment-2026-12-29.md`](poc/layerzero-gas-station/evidence/native-value-exact-once-deployment-2026-12-29.md).
The prior duplicate-nativeDrop evidence remains historical and must not be
reclassified as exact-once success. The original custom nativeDrop
exact-amount and exactly-once proof remains **FAIL** because upstream Executor
behavior performed duplicate native credits; the revised native-value path is
**PASS** with exactly `0.000005 ETH` received once. Mainnet economics are
unverified. Frontend integration has **not started**. Test B remains
**PENDING** and non-blocking. Public Gas Station transactions require a
customer-controlled public Stellar funding identity; protected SPP identities
must never fund them.

Checkpoint commands:

```sh
npm run compile:evm --prefix poc/layerzero-gas-station
(cd poc/layerzero-gas-station/contracts/evm && forge test --use solc --offline -vv)
npm run test:preflight --prefix poc/layerzero-gas-station
git diff --check
```

## Latest Gas Station authorization diagnosis — 2026-12-30

The repeated authorization error is now confirmed as an XDR type mismatch, not
a stale quote. `invokeContract()` exposes the OApp address as `ScAddress`
(`scAddressTypeContract`), but the validator compared it with
`new Address(route.sourceOApp).toScVal()` (`scvAddress`). The decoded local
reproduction found exact equality for all five arguments: source G-address,
destination EID, payload, value-bearing options and the `MessagingFee` map.
The validator now uses `toScAddress()` for the contract comparison and retains
byte-exact `ScVal` comparison for every argument.

Fee validation is now an explicit bound: quote components must reconcile to the
displayed expected amount, the displayed maximum cannot be lower than expected,
and the actual transaction total cannot exceed that maximum. The quote builder
deliberately keeps maximum equal to expected because the reviewed XDR is signed
directly, LayerZero's native fee is exact and no safe arbitrary overpayment or
default 1% allowance has been established. Gas Station regression is `11/11`,
including serialization, security-field drift and over-maximum rejection. No
signature or broadcast occurred. Resume with one fresh Ready quote and one
explicit `Authorize Stellar refill` click.

## Integrated quote-to-signing audit — 2026-12-30

The repeated maximum-expenditure error had a second root cause. Quote
preparation used the earlier `simulateTransaction.minResourceFee`, while
authorization read the resource fee embedded in the later `prepareTransaction`
envelope. Soroban preparation can legitimately change that value by a few
stroops. Because maximum was exact expected expenditure, the validator rejected
the prepared transaction instead of authorizing an unpriced overage.

The authoritative expenditure calculation now uses the final prepared XDR:
LayerZero native fee + ZRO fee + prepared Soroban resource fee + the
100-stroop inclusion fee. It is shared by quote construction, review values,
unsigned-envelope validation and the signed-body boundary. The prepared
transaction fee must equal resource fee plus inclusion fee, so resource fees are
not double-counted and no rounding conversion is involved.

The live read-only regression prepared and validated a fresh unsigned Testnet
envelope at ledger `6528729`: native fee `4,613,540`, ZRO fee `0`, prepared
resource fee `67,496`, inclusion `100`, expected/max `4,681,136` stroops,
difference `0`. It reached the signing boundary and did not broadcast. It also
rejected changed recipient, amount, source, route contract and expenditure
above the cap, while accepting an explicitly larger cap only when actual
expenditure stayed below it. No default 1% allowance is enabled.

## Ordinary-customer Arbitrum refill evidence — 2026-12-30

The customer-controlled browser refill is independently reconciled and must be
preserved as submission evidence. Stellar source
`b0c81188236624c1cc3ad965f1c1cf74afae6ccfbf1d32a9756ff713a7408cc2` succeeded
in ledger `6529092`; its `gs_sent` GUID is
`0x13fc682e2a51df3153defe90deb1170c2c6d02f72d3d3199205266690c344b9e`.
Arbitrum destination execution
`0x19050b255dc7e2d769afc176c12a1649fc83a8b253d16cbfec695bee82996b96` has
status `0x1`, exactly one matching receiver event, `consumedGuid == true`, a
recipient balance change of `5,000,000,000,000 wei`, and zero balance retained
by the receiver. No resend or duplicate credit was observed.

Horizon effects show native LayerZero fee `4,613,540` stroops, actual
`fee_charged` `5,328,908`, and `max_fee` `6,122,416`. With the `100`-stroop
inclusion fee, actual expenditure is `9,942,448` stroops (`0.9942448 XLM`),
while the authorized maximum is `10,735,956` stroops (`1.0735956 XLM`). The
unused `793,508` stroops are Soroban fee-cap headroom. The prior Pay warning
was stale cached insufficient-gas eligibility; the Return-to-Pay path now
clears that cache only, so the next explicit review performs a fresh gas check
and restores Arbitrum allocation without changing the draft or signer.

Relevant integration regression is `12/12`; gas preflight is `7/7`; the
UI/Pay subset is `26/26`; TypeScript and `git diff --check` pass. The resumed
`$0.25` merchant settlement is now independently verified and closes the
ordinary-customer Arbitrum acceptance milestone. The connected OKX customer
`0x41ffcd1ec27bb20cdac68e0973720c8cb23d0605` sent exactly `250000` raw USDC
units (`0.250000 USDC`) to merchant
`0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4` in transaction
`0x468ee9c02e5eb130a415b348264103999a869474bb271af6581b281d594033ef`;
receipt status was `0x1`, merchant balance delta was exactly `250000`, and
customer USDC ended at zero. Actual Arbitrum gas was
`1,280,826,470,000 wei` (`0.00000128082647 ETH`). Arbitrum contextual Pay is
**PASS** for ordinary browser customer authorization: Varial authorized the
refill and OKX authorized the final merchant transfer after the exact refill.

The missing post-payment feedback was fixed without changing execution logic.
Completion is still archived to Activity, but it now opens a shared verified
transaction confirmation modal and does not reset Pay until the customer
selects `View receipt` or `Done`. The shared surface is also used by verified
Receive shielding and Gas Station delivery; Private Pay and Vault withdrawal
inherit it through the Pay flow. Activity preserves completed/recoverable
records across refresh and uses persisted explorer URLs where available.

Relevant verification: transaction-feedback `4/4`, Pay `6/6`, UI `8/8`,
receipt `2/2`, Receive `4/4` + request `6/6`, Gas Station `12/12`, live
unsigned envelope `1/1` (signing boundary reached, `broadcast:false`), CCTP
`10/10`, TypeScript, production build, local HTTP `200`, and diff check.

## Checkpoint handoff — Arbitrum customer acceptance complete — 2026-12-30

Current state: **PASS**. The ordinary customer workflow is complete through
the actual browser: Varial/Freighter authorized the exact XLM-funded Arbitrum
refill, the destination received exactly `0.000005 ETH` once, and OKX
authorized the resumed Standard Pay transfer of exactly `0.250000 USDC` to
the verified merchant. The source, destination, GUID, receiver consumption,
merchant delta and actual fees are recorded above and in
`docs/GAS_STATION_CUSTOMER_ACCEPTANCE.md`.

The transaction-feedback correction is also complete. Verified Pay, Receive
and Gas Station outcomes use the shared confirmation boundary; Pay no longer
resets before communicating success, and Activity remains the durable receipt
surface after dismissal or refresh.

Remaining work is intentionally out of scope for this checkpoint: BNB
customer acceptance, gasless research, Solana implementation and any new
route or feature work have not started. Preserve the existing browser state,
wallet identities, deployed contracts and unrelated dirty worktree changes
when continuing.

## UI dimensions and payment retry handoff — 2026-12-31

The latest focused correction is documented in
`docs/UI_DIMENSIONS_AND_RETRY_ACCEPTANCE_2026-12-31.md`. The application now
uses the mandated responsive width bands and compact 3:2 Pay workspace. The
review modal has a persistent footer and exact 75vw/1120px/`100dvh - 48px`
constraints. Full-viewport screenshots were captured at 1280×800, 1440×900,
1536×864, 360×800 and 390×844 at 100% zoom.

Retry gas is now operation-scoped: failed gas state is cleared before the
allocator rebuilds the exact plan; one fresh read-only review runs after the
plan is ready; repeated failure, cancellation, timeout and stale completion
release all guards. A locked private payment renders the existing saved Vault
unlock interaction inside Pay and resumes the preserved draft after success.

Verification is green for TypeScript, diff check, UI `11/11`, gas retry `4/4`,
gas preflight `10/10` and Pay `6/6`. The render used an isolated non-signing
profile with the 1.200000 USDC private review values. Do not treat it as live
wallet authorization, mobile transaction execution or proof that the real
customer passphrase continuation has been exercised. No signatures,
broadcasts, deployment or push occurred.

## Release blocker — customer-facing payment recovery — 2026-12-31

This section is superseded by
[`docs/PAYMENT_RECOVERY_PROFILE_AND_LAYOUT_AUDIT_2026-12-31.md`](docs/PAYMENT_RECOVERY_PROFILE_AND_LAYOUT_AUDIT_2026-12-31.md).
The dedicated acceptance context is
`~/Library/Application Support/Tacenda Acceptance Profile/Default` (`Personal`)
on `http://localhost:3001`; the ordinary Brave installation is a separate
user-data directory. Its LevelDB history contains Payment #2
`1798760188181`, then a delete of `tacenda:cctp:active-payment:v1` while
`GBSDPU…ZH4J` payout metadata remained active. The pre-`6bdd042` recalculation
path caused that delete. This is evidence of application state divergence, not
proof of withdrawal corruption, browser corruption or user deletion.

The current shared projection reports the orphan as a missing Activity record.
Pay and Activity show a reconciliation card; no cross-origin import, storage
reset, identity change, local cancellation or transaction occurred. Cancellation
now requires an explicit supported no-submission reconciliation proof and is
not offered by the current UI. The recovery card is outside the Pay split grid,
so desktop Pay remains left with wallet assets and estimate on the right.

Focused local verification: payment persistence 5/5, payment lifecycle 5/5,
SPP payout lifecycle 3/3, UI workflow 11/11, TypeScript, layout detector and
diff checks passed. The screenshot runner could not launch Chrome/Chromium, so
these are not browser acceptance.

Next customer action: open Pay in the dedicated Tacenda context and select
`Reconcile payment record`. If Payment #2 is unavailable, stop; do not prepare
a replacement identity or authorize a transaction.

## Receive #1 approval follow-up — 2027-01-01

The existing MetaMask Account 2 payer was preserved. Its exact approval was
independently reconciled on Base Sepolia: transaction
`0xbc2c7f90ae7cfa8c7ca1702231b62640b903437993607fc85cd0d65efd9f7bdc`,
block `0x4ba0939`, timestamp `2027-01-01T05:40:53Z`, status `0x1`, owner
`0xbAf228755E5D97112F6EfBf79E03d179eE534fdA`, Circle TokenMessenger spender,
amount `50006` raw (`0.050006 USDC`), actual gas
`0.000001307922217987 ETH`. A fresh read-only snapshot at
`2027-01-01T05:49:38.815Z` and the final burn-preparation snapshot at
`2027-01-01T05:54:08.166Z` both reported `0.059974 USDC`, `0.000500 ETH`,
and exact allowance `0.050006 USDC`.

The browser revalidation succeeded and the checkout reached the valid
MetaMask burn prompt. The prompt shows Account 2, Base Sepolia Testnet,
`0.050006 USDC` sent to the Circle TokenMessenger, and MetaMask-paid network
fee with smart-account activation. The request-bound burn is prepared but not
confirmed: source domain `6`, Stellar destination domain `27`, max CCTP fee
`0.000006 USDC`, Fast threshold `1000`, Stellar forwarder as mint recipient
and destination caller, and hook recipient
`GDGP7TZ4PS3ANGQ7IN3BFLHOPOI6K2K7YMIEZF2K3WEGD2WSH52YSXTM` for Receive #1.
Do not click Confirm until the customer explicitly authorizes this exact
burn. No burn hash, CCTP attestation, Stellar arrival, shielding or final Vault
credit exists yet.

## Receive #1 burn failure and safe retry boundary — 2027-01-01

The attempted MetaMask burn did not broadcast. At read-only snapshots between
`2027-01-01T06:06:23.271Z` and `2027-01-01T06:11:17.863Z`, the payer's latest
and pending nonce remained `0x1`; there is no transaction hash, receipt,
pending transaction, `DepositForBurn`, CCTP message/attestation, Stellar
arrival, shielding operation or Vault credit for Receive #1. The payer still
has `0.059974 USDC`, `0.000500 ETH`, and the exact existing
`0.050006 USDC` TokenMessenger allowance from approval
`0xbc2c7f90ae7cfa8c7ca1702231b62640b903437993607fc85cd0d65efd9f7bdc`.

The exact burn payload still succeeds under public `eth_call` and gas
estimation. The payer's `eth_getCode` is EIP-7702 delegation code
`0xef010063c0c19a282a1b52b07dd5a65b58948a07dae32b`, so the failure is
classified as MetaMask delegated-account/sponsored execution before
broadcast. The exact raw provider message was not retained by the prior
generic checkout error. Do not claim a specific RPC error string.

The local correction is fail-closed: Receive checkout formats structured
wallet/RPC errors, detects the delegation during read-only validation, clears
validation after a failed authorization, blocks retry, and preserves the same
request, payer identity and approval. Focused verification is `39/39` plus
TypeScript and diff checks; no full suite was rerun.

Next action is not another approval or burn. MetaMask must first return this
network/account to ordinary EOA execution, or a previously tested plain EOA
must be selected without importing keys or changing identities. After that,
revalidate the unchanged Receive #1 request and exact allowance; only then
prepare the next authorization boundary.

## Receive #1 delegation reassessment and ordinary execution correction — 2027-01-01

The previous section's claim that delegation was the proven cause is
superseded. The original wallet/RPC error was discarded by the old generic
checkout error, and on-chain delegation code alone cannot establish that an
ordinary `eth_sendTransaction` is impossible.

Fresh Base Sepolia reconciliation at `2027-01-01T06:41:20.819Z` reports
Account 2 `0xbAf228755E5D97112F6EfBf79E03d179eE534fdA`, USDC `59974` raw
(`0.059974`), ETH `499812319927468` wei (`0.000499812319927468`), exact
allowance `50006` raw, and latest/pending nonce `0x3`. Chain-head code is now
`0x`. Finalized type-4 set-code transaction
`0xfb57036f2d29677958def3d19c6e62d0e50e8485645238b654598b9dc3561044`
cleared the old delegation; it contains no CCTP call. No new burn, Circle
message, attestation, Stellar arrival, shielding operation or Vault credit
exists. The exact burn still passes read-only simulation with Account 2 as
sender (`eth_call = 0x`, `eth_estimateGas = 0x1e1ab`).

The earlier approval is direct evidence of wallet-side transformation: its
type-2 sender is `0xb01caea8c6c47bbf4f4b4c5080ca642043359c2e`, target is
`0xdb9b1e94b5b69df7e401ddbede43491141047db3`, and calldata carries the
Account 2 approval. Historical successful receipts include a Base Receive
hook call through that wrapper target, a direct Arbitrum Receive hook call,
and direct type-0 private and Standard Pay burns. The hook and delegated
execution are both possible in successful workflows; the exact failed
authorization remains an unobserved wallet-side rejection before broadcast.

Source comparison found one concrete Receive omission: Standard CCTP runs
`eth_call` plus `eth_estimateGas` through the bound provider immediately
before its burn prompt; Receive did not. Both use explicit EIP-6963 provider
selection, provider/account/network safeguards, exact allowance validation
and plain `eth_sendTransaction`. No batching, EIP-4337 or sponsorship API is
called by Tacenda. The correction removes the blanket delegation rejection
and adds the final Receive simulation while preserving actionable errors and
fail-closed revalidation after a real failure.

Focused tests passed `39/39`, TypeScript and diff checks passed. The existing
Chrome checkout was visually inspected with Receive #1 unchanged, Base
Sepolia selected, the fresh `0.050006` quote present, MetaMask Account 2
visible and no prompt open. No wallet setting, storage, identity, approval or
burn was changed by Tacenda. Next action: **Connect wallet and review**, then
**Validate payment without signing**. Do not authorize an upgrade or a second
approval; the next intervention, if reached safely, is only the exact CCTP
burn prompt.

## Receive #1 authenticated receipt verification correction — 2027-01-01

The recipient-side verification failure is resolved in source and focused
tests. The exact burn
`0x868751edaafc0340c5154f625a5446ad018f4aee6fb655a17a43c1ca6718412f` is a
successful Base Sepolia type-4 MetaMask wrapper transaction whose outer target
is `0xdb9b1e94b5b69df7e401ddbede43491141047db3`. Its receipt contains the
configured Circle TokenMessenger's authenticated `DepositForBurn` event; the
event and Iris attestation agree on payer Account 2, native USDC, amount
`50006`, destination domain `27`, Stellar forwarder, max fee `6`, finality
`1000`, and the exact hook for
`GDGP7TZ4PS3ANGQ7IN3BFLHOPOI6K2K7YMIEZF2K3WEGD2WSH52YSXTM`. Iris is complete
with nonce
`0xdcc18ac23f7f1ba3f8461298120952fa7ebc7329f67fdd2dceadecb8d698e0e6`; the
existing Stellar arrival is
`2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117` and
credits `0.050000 USDC` to the request-bound G address.

Root cause: `recoverCctpInboundBurn` treated the outer transaction target as
the CCTP call target. MetaMask's wrapper executes TokenMessenger internally,
so the old check rejected a genuine burn before checking its receipt. The
correction validates the authenticated TokenMessenger event against the Iris
message and request binding field by field, keeps direct-call calldata checks,
rejects ambiguous duplicate matching events, and leaves nonce/credit replay
guards intact. It does not remove contract authenticity verification.

Focused verification passed `34/34` across CCTP, Receive request and Receive
balance tests, plus TypeScript and diff checks. No new transaction or browser
storage operation was performed. The recipient can now click **Verify received
payment** on the preserved Receive #1 request. After verification succeeds,
the next manual step is the existing Shield action; do not submit another
payment or burn.

## Documentation milestone — 2027-01-01

The final submission narrative was updated to make Stellar's customer benefit
visible before the technical integration details. Start with
[`README.md`](README.md) and [`docs/SUBMISSION_CUSTOMER_VALUE_STELLAR_MAP.md`](docs/SUBMISSION_CUSTOMER_VALUE_STELLAR_MAP.md).

The Gas Station boundary is now explicit: direct customer-authorized XLM or a
bounded customer-authorized USDC charge (collected by the relayer) both lead to
Stellar-funded LayerZero delivery, with native ETH/tBNB received. The USDC path
does not require customer-held XLM or USDC on Stellar, but remains custodial,
non-atomic and Testnet-only. Existing transaction evidence in the Gas Station
reports is linked; no new financial action was taken.
## Receive #1 final acceptance — 2027-01-01

The preserved request
`receive-909d3dff-f5a7-41d4-80a9-bfc4f3f3f680` completed through the existing
Vault-first manual sequence: unlock Vault, return to Receive, shield the
already verified arrival. The reconciled graph is:

- Base burn: `0x868751edaafc0340c5154f625a5446ad018f4aee6fb655a17a43c1ca6718412f`
- Stellar arrival: `2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117`
- SPP shielding: `137ed2e6dc923a269b2b319a4dc29c7b46a3b5bececc91514c794d132b904a86`
- Public arrival: `0.0500000 USDC`; protected note amount: `0.0499000 USDC`
- SPP pool fee: `0.0001000 USDC`; receiving G public USDC after shielding: `0.0000000`

The request and Activity record are `complete`, and the settlement checkpoint
binds the same source, mint and deposit hashes. The direct Receive inline
unlock error remains a UX inconsistency; no replacement signer or risky
recovery change was introduced. Use
`docs/RECEIVE_1_ACCEPTANCE_2027-01-01.md` as the authoritative current
acceptance record. Later receiving-to-spend note lineage remains unproven.
