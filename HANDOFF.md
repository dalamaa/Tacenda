# Tacenda handoff

Checkpoint: 2026-12-28
Branch: `milestone-receive-privately`
Network and budget: Stellar/Circle Testnets only, $0

## Documentation baseline handoff — 2026-12-29

The authoritative next-conversation handoff is [`docs/NEXT_MILESTONE_HANDOFF.md`](docs/NEXT_MILESTONE_HANDOFF.md). The application source checkpoint is `2a7727bc46e60218a0812f6f73bc924e9c41406f`; the approved documentation package is committed as `a1061b5f5ead79377d32dc82964b9af4d4f4b364`, and the `submission-baseline-2026-12-29` tag is created on the final metadata-cleanup commit. The public README no longer contains internal numerical judge estimates.

The next authorized milestone is gas-aware portfolio discovery, payment preflight and funding allocation. Do not begin it during this handoff. Preserve the existing localhost origin, browser storage, OPFS, encrypted identities, private notes, payment records and wallet credentials. Do not modify the ten unrelated staged experimental paths listed in the next-milestone handoff, and do not initiate transactions, deployments, mainnet activity or feature work during handoff review.

The evidence package separates historical successful Testnet executions from current-deployment browser verification. Stellar remains the private settlement core; Base Sepolia and Arbitrum Sepolia native USDC through Circle CCTP into Stellar Testnet are the only approved executable external routes. Gas awareness remains an engineering finding, not an implemented submission claim. The deadline is January 1, 2027 at 11:00 AM UTC-6.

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
