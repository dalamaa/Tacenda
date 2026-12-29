# Tacenda — independent submission scoring and judge simulation

The published hackathon rubric is Working product (30 points), Innovation (25), Market fit (25) and Code quality (20). The scores below are internal estimates, not official judging results. They award points only for implementation or evidence that is available at the frozen checkpoint; roadmap items, unsupported claims, simulator state and unverified browser behavior receive no points.

## Evidence basis and scoring assumptions

- Checkpoint: `2a7727bc46e60218a0812f6f73bc924e9c41406f`.
- Verified historical evidence: `.130000` private payment, `.500000` fragmented private payment, `1.000000` Standard payment, `.490000` private-only withdrawal, and separate Client A/B receiving deposits. Full hashes and amounts are in [`SUBMISSION_TRANSACTION_LEDGER.md`](SUBMISSION_TRANSACTION_LEDGER.md).
- Current application: public Testnet deployment and source are available, but the preserved browser profile, wallet extensions, encrypted OPFS and Vault state were not exercised in this packaging session.
- README revision: the customer-facing opening, current action boundaries, Stellar explanation, evidence table and evaluator setup were rewritten during this packaging pass. This improves clarity only; it does not create new runtime evidence.
- Screenshots: no screenshot artifacts are present in the repository. The capture manifest is [`screenshots/README.md`](screenshots/README.md).
- Privacy: the evidence supports confidential settlement-state and signer/ownership separation, not anonymity or universal unlinkability.
- Scope: Base Sepolia and Arbitrum Sepolia USDC through Circle CCTP into Stellar Testnet. Other chains and generic assets are not counted.
- Gas: destination relayer gas checks exist, but route-wide customer gas/reserve preflight is incomplete and is not advertised as implemented.

## Complete scoring table

| Evaluation | Working product /30 | Innovation /25 | Market fit /25 | Code quality /20 | Total /100 |
| --- | ---: | ---: | ---: | ---: | ---: |
| A — automated rubric evaluator | 21 | 19 | 16 | 16 | **72** |
| B — technical human judge | 22 | 20 | 15 | 17 | **74** |
| C — product and market judge | 18 | 15 | 18 | 13 | **64** |

These are deliberately different perspectives. The technical judge rewards the depth of the evidence graph and implementation boundaries; the product judge discounts the missing current screenshots and incomplete receiving journey; the automated evaluator rewards explicit labels and links but cannot independently infer a live browser state that is not captured.

## Evaluation A — automated rubric evaluator

### Score

| Criterion | Maximum | Estimated | Evidence supporting the score | Significant deductions |
| --- | ---: | ---: | --- | --- |
| Working product | 30 | **21** | Public Testnet application, clearer current README scope, route metadata, focused tests, exact historical receipts, explorer/Iris links, recovery records and documented run instructions. | No preserved screenshot artifacts, no current wallet/browser verification, no demonstrated repeatability, and no complete receive-to-spend lineage. The receiving page is a controlled harness and the invoice preview is unavailable. |
| Innovation | 25 | **19** | Explicit composition of CCTP, Stellar Private Payments, confidential-token state, fragmented allocation, receiving identities, fresh payout identities and Standard/private choice. | SPP, Confidential Tokens and CCTP are upstream. The P2 recipient was reused, the strict historical cap failed, and the privacy claim is narrower than anonymity. |
| Market fit | 25 | **16** | Opening explains fragmented balances and public financial exposure; customer actions are Pay, Receive and Vault; no merchant account is required for the destination address; customer segments are clearly examples. | Only two external source chains are supported; receiving invoice UX is unavailable; the integrated receive-then-spend journey is unproven; Testnet and experimental SDK limitations reduce immediate customer confidence. |
| Code quality | 20 | **16** | Pinned upstream versions, raw-unit accounting, provider/network binding, fail-closed states, recovery checkpoints, duplicate prevention, encrypted local identities, targeted tests and explicit unsupported-route boundaries. | Gas preflight is partial, current browser runtime stability is not demonstrated, and staged contract experiments must be excluded from the documentation-only commit. |
| **Total** | **100** | **72** |  |  |

### Automated evaluator weaknesses and fast improvements

An automated evaluator can verify explicit requirement coverage well, but it will penalize missing image paths and may not distinguish a historical receipt from the current deployed implementation unless the labels are repeated near every claim. The README rewrite improves explicit requirement coverage, but the highest-value remaining non-feature work is to add real redacted screenshots from the preserved origin and link each image to a screen and evidence label.

## Evaluation B — technical human judge

### Score

| Criterion | Maximum | Estimated | Evidence supporting the score | Significant deductions |
| --- | ---: | ---: | --- | --- |
| Working product | 30 | **22** | The judge can trace complete historical graphs across EVM, Circle, Stellar SPP and destination settlement; the rewritten README makes Standard and Private boundaries clear; receipts and recovery stages are implemented. | The route is not shown as a current clean end-to-end browser run; repeatability is limited; no atomicity across independent chains; receiving and later private spending are separate evidence sets; gas readiness is incomplete. |
| Innovation | 25 | **20** | The original work is the orchestration and role model: exact fragmented funding, amount/provider binding, delegated receiving, independent payout, recoverable stages and an evidence-first distinction between public and private routes. | The cryptographic/privacy primitives are upstream. A skeptical judge can argue that the product is a careful composition rather than a new protocol, and the reused P2 recipient weakens the strongest privacy demonstration. |
| Market fit | 25 | **15** | The problem is concrete and payment-shaped, the merchant needs no Tacenda account, and the Standard/private choice is understandable. | The customer must still understand Testnet, wallet authorization, experimental SDK behavior and browser-local recovery. The main receiving invoice is unavailable and the supported route set is narrow for an everyday payment product. |
| Code quality | 20 | **17** | The source has clear boundaries, integer accounting, fail-closed live paths, recovery, tests and explicit attribution. The audit surfaces the strict-cap failure instead of rewriting it. | Partial gas awareness, experimental upstream SDK/runtime, browser-console uncertainty and the staged experimental contract work create review risk if the commit boundary is not explained. |
| **Total** | **100** | **74** |  |  |

### Technical judge weaknesses and fast improvements

The strongest technical improvement is an evidence walkthrough: show the source functions, the role-separation diagram and one linked historical graph side by side. A clean preserved-browser screenshot set would improve confidence without changing the implementation. Gas-awareness implementation is not the best packaging action: the safe correction requires route-wide native-gas quotes/reserve checks and focused regression coverage, not a quick copy edit.

## Evaluation C — product and market judge

### Score

| Criterion | Maximum | Estimated | Evidence supporting the score | Significant deductions |
| --- | ---: | ---: | --- | --- |
| Working product | 30 | **18** | The rewritten opening makes the customer problem and Pay/Receive/Vault actions legible, and the demo can show historical private/public receipts and a private-only spend path with exact amounts. | The product cannot currently be judged from a preserved rendered screenshot set; receiving is a harness; the invoice preview is unavailable; the end-to-end receive-to-spend journey is not proven; reliability evidence remains limited. |
| Innovation | 25 | **15** | The customer workflow uses Stellar for a meaningful settlement/privacy role rather than merely displaying a Stellar address. | The benefit can be confused with a bridge, burner or privacy pool unless the 30-second explanation shows why CCTP alone is insufficient. Upstream attribution and the reused P2 recipient prevent a higher score. |
| Market fit | 25 | **18** | The opening states a broad everyday crypto payment problem, not a freelancer-only restriction; the merchant account requirement is low; the Standard/private choice is legible. | Testnet-only scope, two source chains, manual wallet prompts, browser-local recovery and incomplete receiving reduce practical readiness. |
| Code quality | 20 | **13** | The evidence package is candid, structured and reproducible at the repository/evidence level. | A product judge cannot see the current browser states from this checkout; partial gas handling and experimental protocol dependencies need explanation, not marketing language. |
| **Total** | **100** | **64** |  |  |

### Product judge weaknesses and fast improvements

The most valuable short action is a clean, tightly edited 2–3 minute demo using existing receipts and one safe review state. It should put the customer problem first, show the Pay/Receive/Vault shell, make Stellar visible in the Private route, and state the limitations before the judge has to infer them. Screenshots and a short video are evidence work, not feature development.

## Required question checks

| Question | Answer | Evidence / boundary |
| --- | --- | --- |
| Is Stellar indispensable to Tacenda's distinctive capabilities? | **Yes, for the distinctive Private route; no, for the separate Standard route.** | SPP pool deposits/notes, confidential state, delegated receiving and the payout-signer separation disappear if Stellar is removed. CCTP-only public payments could remain, but they would not be Tacenda's distinctive privacy architecture. |
| Is Tacenda differentiated from bridges, wallets and privacy applications? | **Moderately to strongly, with evidence caveats.** | It combines fragmented funding, CCTP transport, Stellar private settlement, independent receiving, fresh payout roles and exact receipt/recovery UX. It does not claim a new privacy primitive. |
| Does original work extend beyond integrating SDKs? | **Yes, at the application/orchestration layer.** | Original work includes raw-unit allocation, strict review binding, provider/network checks, role separation, recovery, duplicate prevention and evidence labeling. The upstream protocols and proving systems are credited to their authors. |
| Can a judge understand the product within 30 seconds? | **Mostly, after the README opening revision; demo execution remains unverified.** | The opening states the two customer frustrations, the Pay/Receive/Vault actions and Stellar's central role before architecture. A screenshot or recording is still needed to prove the rendered experience. |
| Can a judge independently verify the major claims? | **Mostly for historical Testnet claims; not for current browser claims.** | The transaction ledger provides hashes, amounts, contracts, explorers and implementation commits. Current browser state, screenshot evidence and three-run repeatability remain unverified. |
| Are experimental and incomplete capabilities distinguished? | **Yes in documentation, subject to preserving the labels in the final submission.** | Controlled receiving harness, unavailable invoice, experimental SDK, partial gas preflight, historical strict-cap failure and unproven note lineage are explicitly labeled. |
| Have all mandatory submission requirements been satisfied? | **Documentation coverage: yes. Evidence package: not fully.** | README, diagrams, ledger, attribution, rubric, demo and gas audit are present. Required screenshots and a current preserved-browser visual run are still missing. Repeatability remains an internal engineering gate, not an additional official rubric requirement unless the published rules say otherwise. |

## 15-, 30- and 60-minute improvement options

These are packaging improvements only and assume a preserved browser session is available. They are estimates of likely judging impact, not guaranteed official score changes.

| Time | Improvement | A score impact | B score impact | C score impact | Risk / condition |
| --- | --- | ---: | ---: | ---: | --- |
| 15 min | Capture `01-pay-workspace.png` and `02-fragmented-review.png` from the preserved origin; add captions saying review/historical where applicable. | +2 | +1 | +3 | Requires a reachable local server and existing state; no transaction submission. |
| 30 min | Capture the remaining safe Vault/Receive/receipt views and assemble the 2–3 minute demo with the exact limitation narration. | +3 | +2 | +5 | Do not unlock or expose secrets on recording; missing states remain “not captured.” |
| 60 min | Perform the complete screenshot matrix, clean-console check and local-link/hash audit; attach a concise evidence index to the submission. | +4 | +3 | +6 | Browser/profile must be preserved. This cannot prove repeatability or fix an unavailable invoice. |
| 30–60 min | Implement route-wide gas awareness. | +0 to +1 | +1 to +2 | +0 to +1 | Not recommended for packaging. The safe scope is larger than a copy change and carries financial-path regression risk; see [`SUBMISSION_GAS_AUDIT.md`](SUBMISSION_GAS_AUDIT.md). |

## Improvement ranking by judging impact, time and risk

| Rank | Action | Expected impact | Time | Regression risk | Decision |
| ---: | --- | --- | ---: | --- | --- |
| 1 | Preserve and capture real screenshots; attach honest captions and paths. | High, especially Product/Market and automated requirement coverage | 15–60 min | Low if read-only | Do before final submission if the browser profile is available. |
| 2 | Record the concise demo using historical receipts and the role-separation diagram. | High for human judges; clarifies Stellar's role | 30–60 min | Low | Do without new transactions. |
| 3 | Run local relative-link, hash and screenshot-path verification; preserve the docs-only commit boundary. | Medium; improves reproducibility and evaluator confidence | 15–30 min | Very low | Do before commit approval. |
| 4 | Implement route-wide gas awareness. | Medium at best until the route is visually and operationally proven | 0.5–1 engineering day plus focused tests | Medium/high on financial paths | Keep as an engineering finding for this submission. |

## Final assessment

The bounded submission is credible and technically substantive, but it is not a complete production payment product. After the README restructure, the strongest defensible internal range is approximately **64–74/100** across the three judge simulations. The main remaining submission weakness is missing current visual/browser evidence, not an absent feature. The final package should lead with the customer problem, show Stellar as the private settlement core, link the historical transaction graphs, disclose every incomplete boundary, and exclude the pre-existing staged experimental contract changes from any documentation-only commit.
