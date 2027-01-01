# Tacenda submission evidence audit

Audit date: 2026-12-31
Scope: final local acceptance checkpoint, repository evidence, historical Testnet transactions and read-only public verification
Network policy: Testnet only; no customer transaction, browser-storage reset, identity replacement or financial broadcast was performed by this audit

## 2027-01-01 addendum

### Final Receive #1 acceptance supersedes the earlier partial status

The preserved request is now complete. The Base burn
[`0x868751…412f`](https://sepolia.basescan.org/tx/0x868751edaafc0340c5154f625a5446ad018f4aee6fb655a17a43c1ca6718412f),
Stellar arrival
[`2d9fb760…f117`](https://stellar.expert/explorer/testnet/tx/2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117) and
SPP shielding
[`137ed2e6…4a86`](https://stellar.expert/explorer/testnet/tx/137ed2e6dc923a269b2b319a4dc29c7b46a3b5bececc91514c794d132b904a86) are
successful. The shielding XDR encodes `0.0499000 USDC` as the protected
credit after the `0.0001000 USDC` pool fee. The browser-local request and
Activity record are saved as `complete`. The accepted manual sequence opened
Vault first and then returned to Receive; the earlier direct Receive unlock
error remains a UX inconsistency and was not bypassed with a replacement
signer. See [`RECEIVE_1_ACCEPTANCE_2027-01-01.md`](RECEIVE_1_ACCEPTANCE_2027-01-01.md).

The following earlier text is retained as a historical checkpoint and is
superseded by the final acceptance above. At that checkpoint, Receive #1 had
independently reconciled Base burn, Circle Iris completion and Stellar arrival
evidence for `0.050000 USDC`. The recipient-side verifier was corrected to
authenticate the configured TokenMessenger `DepositForBurn` event inside a
MetaMask wrapper transaction rather than requiring the outer transaction
destination to equal TokenMessenger. Final SPP shielding and Vault credit were
then still unverified; that historical partial status no longer controls the
current count. See the
[journey index](SUBMISSION_JOURNEY_INDEX.md) and
[provider correction](METAMASK_PROVIDER_BINDING_CORRECTION_2027-01-01.md).

The post-cancellation evidence checkpoint `f335f9d` and tag
`checkpoint-post-cancellation-private-payment-accepted-2026-12-31` are published
to `dalamaa/Tacenda` `main`. The follow-up Pay correction evidence is in
[`PAY_WORKSPACE_CORRECTIONS_2026-12-31.md`](PAY_WORKSPACE_CORRECTIONS_2026-12-31.md):
focused checks `31/31`, full frontend regression `162/162`, TypeScript and
production build passed. The correction release was published as `f3c5942`;
the subsequent submission documentation checkpoint is the focused commit on
`main`; the
public Vercel alias and `/receive-test` returned HTTP 200 and served the
correction bundle markers. The preserved local Tacenda tab served the
corrected Pay response; rendered 100%/75% visual capture remains pending.

This package is the factual record for the submission. It separates a successful historical transaction from proof that the current public deployment has been exercised in a real browser. A capability is not described as fully working merely because source code and tests exist.

Detailed supporting records:

- [Capability matrix](SUBMISSION_CAPABILITY_MATRIX.md)
- [Transaction ledger and reconciliation](SUBMISSION_TRANSACTION_LEDGER.md)
- [Stellar attribution matrix](SUBMISSION_STELLAR_ATTRIBUTION.md)
- [Architecture and privacy boundary](SUBMISSION_ARCHITECTURE.md)
- [Gas-awareness audit](SUBMISSION_GAS_AUDIT.md)
- [Rubric evidence map](SUBMISSION_RUBRIC.md)
- [Demo script and screenshot requirements](SUBMISSION_DEMO.md)
- [Independent findings response](SUBMISSION_INDEPENDENT_FINDINGS_RESPONSE_2027-01-01.md)

## 1. Authoritative checkpoint

| Item | Verified value | Evidence / consequence |
| --- | --- | --- |
| Current branch | `checkpoint/bnb-customer-acceptance-2026-12-30` | Read from the local repository. Evidence and Pay correction releases were fast-forward published to `main`; unrelated dirty worktree paths remain local. |
| Current application release | `f3c5942` Pay correction release; this focused documentation correction | The application correction remains the latest application checkpoint; this documentation package is published separately. Current public-browser execution is not claimed from either checkpoint. |
| GitHub `main` | This focused documentation correction commit | Published on `dalamaa/Tacenda` `main`; no force push. |
| Remote feature branch | Not evaluated as current release evidence | Publication target is `main`; no force push or unrelated branch update was performed. |
| Vercel deployment | Read-only current-bundle verification passed | `https://tacenda-theta.vercel.app/` and `/receive-test` returned HTTP 200; the page bundle contained the operation-progress marker, `payment-recovery-card` and `stellar-vault`, with no permanent recovery-panel marker. This does not prove wallet session, browser storage or live transaction execution. |
| Public application | HTTP reachable | [`https://tacenda-theta.vercel.app/`](https://tacenda-theta.vercel.app/) and [`/receive-test`](https://tacenda-theta.vercel.app/receive-test) returned HTTP 200 HTML. This is availability evidence, not live browser or wallet-flow verification. |
| Working tree | Dirty, with unrelated source/research edits and final acceptance documentation under review | Existing contract/payment-intent, route, test and research edits are preserved. The final acceptance-document edits are being reviewed locally and will be committed without staging unrelated work. |
| Existing tags | `milestone-7b-standard-payments-verified` → `e60e8bca4d90762df82cfeaab8bc0669acb4d3d1`; `pay-privately-fragmented-checkpoint-2026-12-27` → `7b2c27215e3d72d9afe78b419920deca63f20935`; `pay-privately-strict-allocation-final-2026-12-27` → `55e4f30b6a120ba7ca53dfd046da33a9c94b3534` | These tags preserve earlier implementation/evidence boundaries. |

### Checkpoint discrepancies

1. Older README and status passages named the previous deployment or a previous checkpoint commit. The current authoritative deployment is the current `HEAD` above; those historical passages must not be used as current deployment evidence.
2. The P2 final transaction hash `0x84a4c219…ba25` is a destination `receiveMessage` transaction hash, not a recipient address. Its USDC `Transfer` event credits `0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4`, the same merchant address used by the Standard payment. It is not a fresh recipient.
3. P2 used one connected EVM funding wallet with balances on Base Sepolia and Arbitrum Sepolia. The source-chain fragments are not evidence of two customer wallets.
4. The historical P2 Base-ending chain graph is distinct from the later post-cancellation payment `1798772061625`, which ended on Arbitrum with different source burns, payout identity, destination hash and merchant. The cancelled local record `1798760188181` had no matching submitted transaction in the later read-only reconciliation.
5. Receiving Client A and Client B are live Testnet deposit records, but their exact note lineage into the later `.490000` private-only withdrawal is not proven. The combined deposits explain `.4998000 USDC`; the reported Vault snapshot is `.4998040 USDC`, leaving `.0000040 USDC` of unexplained pre-existing/private dust or state difference. A separate Brave Path A reconstruction now verifies the protected identity, `0.0097040 USDC` balance and ten-note aggregate after that withdrawal; it does not retroactively prove the individual note lineage.
6. The current public deployment is HTTP-available. An isolated Brave localhost session now proves Vault reconstruction and SPP synchronization without exposing secrets; Vercel remains a separate origin and does not contain the recovered local state. Current extension behavior and a new live payment remain unverified.

## 2. Product and route boundary

Tacenda is an everyday crypto payment application for people who use crypto as money: consumers, freelancers, remote workers and independent businesses. Those are customer segments, not access restrictions.

It addresses two frustrations:

- usable money is fragmented across supported blockchain balances;
- paying or receiving on public chains exposes more financial history than the customer intended.

The verified route boundary is deliberately narrow:

| Route | Current boundary |
| --- | --- |
| Private funding | One connected EVM wallet, with genuine native USDC balances on Ethereum Sepolia, Base Sepolia and/or Arbitrum Sepolia, allocated through Circle CCTP into Stellar Testnet and then the pinned Stellar Private Payments USDC pool. |
| Private settlement | SPP private withdrawal to a fresh app-managed payout G address, followed by Stellar CCTP and an Ethereum/Base/Arbitrum destination mint where that route is live. |
| Standard settlement | Separate non-private route. CCTP consolidates off-destination source value into the connected wallet, then one exact USDC transfer pays the merchant. No SPP or Vault. |
| Receiving | Controlled Testnet walkthrough: CCTP arrives at an independent receiving G, and the delegated SPP deposit binds the primary note owner while the receiving G signs the public deposit. |
| Stellar asset | Testnet classic `USDC` issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`, Circle USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`, and confidential token `CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW`. |
| Unsupported | BNB stablecoin Pay/Receive, Solana, Tron, generic USDT routes and mainnet. BNB native Gas Station is a separate executable route with historical customer acceptance; Solana remains research-only until a concrete tested route exists. |

### Customer benefit and Stellar attribution

The submission narrative now connects each Stellar-dependent customer benefit
to the capability that enables it. Stellar provides private settlement and
fresh payout separation for Private Pay, delegated receiving identities for
Private Receive, protected note/balance state for the Vault and the XLM-funded
source infrastructure for both Gas Station customer branches. In the Gas
Station XLM branch, the customer authorizes XLM directly; in the USDC branch,
the customer authorizes bounded USDC, the relayer collects it and the Stellar
treasury funds LayerZero delivery with XLM. LayerZero transports the message;
native ETH/tBNB is delivered. Standard fragmented allocation remains a
Tacenda/Circle capability and is not attributed to Stellar. See the
[customer value map](SUBMISSION_CUSTOMER_VALUE_STELLAR_MAP.md),
[attribution matrix](SUBMISSION_STELLAR_ATTRIBUTION.md) and
[architecture](SUBMISSION_ARCHITECTURE.md).

## 3. Capability verdict summary

The complete matrix is in [SUBMISSION_CAPABILITY_MATRIX.md](SUBMISSION_CAPABILITY_MATRIX.md). The most important verdicts are:

### Major acceptance counters

These counters use customer journeys rather than component transactions. The
three-run target applies to major capabilities; single-source, fragmented and
private-only payments are variants of Pay Privately.

| Major capability | Verified | Target | Remaining | Interpretation |
| --- | ---: | ---: | ---: | --- |
| Pay Privately | 5 | 3 | 0 | P1, historical P2, the distinct post-cancellation payment, private-only and corrected Fragmented Private #1 completed private settlements. P2 is not a corrected-cap pass. |
| Receive Privately | 1 | 3 | 2 | One complete preserved checkout-to-Vault journey is verified for Receive #1. Client A/B remain separate deposit graphs and are not counted as complete checkout journeys. |
| Fragmented payments with verified limits | 1 | 3 | 2 | Corrected Fragmented Private #1 matched the reviewed integer caps exactly; P2 remains excluded after its two-raw-unit cap overrun. |
| USDC-funded gas refill + payment | 1 | 3 | 2 if practical | `d5129b5`; limited custodial Testnet scope. |
| XLM-funded gas refill + payment | 2 | 3 | 1 if practical | `c68dc09` Arbitrum + Standard payment and `0c156a6` BNB + native transfer. |
| Portable Vault recovery and recovered spending | Accepted | N/A | 0 | Accepted at `839ea8e`; no three-run quota. |
| Ethereum Sepolia live coverage | 1 | 1 | 0 | Corrected Fragmented Private #1 includes one reconciled Ethereum Sepolia burn and attested Stellar arrival; this is route coverage, not three Ethereum private payments. |

Gas Station contract proofs `3ccffed` and `375d799` are not counted as
customer workflows. The current release keeps BNB native Gas Station
executable while BNB stablecoin Pay/Receive remains unsupported.

| Capability | Classification | What the evidence actually supports |
| --- | --- | --- |
| Public deployed surface | LIVE VERIFIED | Current alias and `/receive-test` are HTTP reachable and the deployment status is successful. Rendered browser flow remains unverified on the public origin. |
| Pay Privately / cross-chain private settlement | LIVE VERIFIED for five distinct historical completed journeys; IMPLEMENTED BUT LIVE UNVERIFIED for the current deployed interaction | P1, historical P2, the separate post-cancellation payment, private-only and corrected Fragmented Private #1 have successful private settlement graphs. P2’s strict utilization rule failed historically and P2 used a reused merchant address, so it does not count toward corrected fragmented-cap acceptance. No current-deployment browser execution was performed in this audit. |
| Standard fragmented payment | LIVE VERIFIED for one historical execution; IMPLEMENTED BUT LIVE UNVERIFIED for current interaction | The exact merchant transfer and CCTP mint are reconciled. It is a separate public route. |
| Receive Privately | LIVE VERIFIED as two historical deposit graphs plus one complete request-bound checkout-to-Vault acceptance | Client A and B each have successful CCTP arrival and SPP deposit records. Receive #1 adds a verified Base burn, attestation, Stellar arrival and SPP shielding transaction encoding the `0.0499000 USDC` protected credit. The direct Receive inline unlock remains a UX inconsistency; the accepted sequence used Vault-first unlock. |
| Adaptive allocation | IMPLEMENTED AND AUTOMATED-TEST VERIFIED | The planner is implemented and targeted tests cover it. Adaptive live execution was not used or verified. |
| Transaction recovery and duplicate prevention | IMPLEMENTED AND AUTOMATED-TEST VERIFIED | Stage/hash persistence, replacement observation and consumed CCTP nonce checks are covered by source and regression evidence; no current live recovery run is claimed. |
| Private note lineage from receiving to `.490000` spend | INCOMPLETE | Deposits and private-only spend are separately successful; the exact notes that funded the withdrawal are not demonstrated. |
| Production privacy guarantee | INCOMPLETE | The implementation removes one deterministic funding-identity signer edge, but public graph, timing, amount, pool, payout and historical wallet links remain observable. |

## 4. Engineering journey and privacy correction

The first private architecture exposed a direct funding-identity relationship through the withdrawal authorization. Public inspection showed why a pool alone was insufficient: the private note owner was still the signer/authorization source for the withdrawal and outbound settlement. The correction introduced a fresh app-managed payout signer and bound the withdrawal to that identity. The later `.500000` P2 and `.490000` private-only evidence show that the payout identity signed the relevant exit path rather than the preserved primary note owner.

That correction is meaningful separation, not universal unlinkability. Public observers can still correlate source and destination activity through amounts, timing, pool deposits/withdrawals, CCTP messages, payout identity history, merchant address reuse and the customer’s pre-existing wallet graph. The P2 recipient correction is especially important: the final merchant was reused from the Standard payment, so that historical evidence does not demonstrate fresh-recipient separation.

## 5. Security and privacy boundaries

### Protected by the implementation

- The SPP note owner is distinct from the independent receiving signer.
- A fresh payout identity is required for the new private exit path and signs the SPP withdrawal / outbound Stellar CCTP path.
- Private notes and managed identity records are stored in browser-local encrypted storage using AES-GCM with PBKDF2-derived keys. Secrets are not committed to the repository.
- Payment drafts, transaction hashes and recovery stages are persisted so a confirmed stage can be resumed instead of blindly rebroadcast.
- Provider, account, chain, USDC contract, quoted fee, reviewed balance and reviewed debit are bound before EVM approval/burn.
- Destination mint recovery checks the CCTP nonce before relaying and does not automatically retry an already-consumed message.
- Live paths fail closed on malformed Stellar/EVM addresses, stale balances, changed quotes, invalid amounts and missing stage evidence.

### Still public or unresolved

- EVM source wallet relationships, public funding balances, approvals, burns, timing and destination-chain records remain public.
- Stellar CCTP arrival, pool deposit/withdrawal, payout G, operation types, ledger timing and public asset movements remain observable.
- Amounts and timing can correlate source fragments, private pool activity, payout identity and merchant receipt.
- Existing wallet graph history can contaminate a newly generated payout identity or merchant address.
- The browser-local encrypted identity and SPP note state are origin/profile scoped. Cross-device recovery is not independently demonstrated; a passphrase alone is not claimed to recreate browser OPFS, IndexedDB, WebAuthn or all identity state.
- Testnet SPP and confidential-token dependencies are experimental and unaudited for production use.
- The old custom `private_shield` contract and synthetic invoice/view-key helpers remain historical/research artifacts, not evidence for the current private payment route.

## 6. What is not claimed

Tacenda does not claim complete anonymity, universal unlinkability, production readiness, seed-phrase-only recovery, a global auditor, a working invoice preview, a universal supported-chain route, live adaptive execution, three-run reliability for the incomplete Receive/corrected-fragmented categories, or that the historical P2 recipient was fresh.

The following are future research topics only and are not part of the supported submission route: Polygon Amoy, Solana Devnet, BNB stablecoin Pay/Receive, intent-based USDT consolidation and production gas sponsorship. The XLM-funded native Gas Station route is separately evidenced on Arbitrum and BNB, but further repeatability is optional and not evidence for BNB USDC payments.

## 7. Documentation readiness

The existing README contains useful route, contract and transaction material, but it mixed current checkpoint facts with older milestone narratives and used “fresh recipient” for the reused P2 merchant. The documentation package now provides progressive disclosure:

1. README: customer narrative, current scope, short verified evidence and honest limitations.
2. Evidence audit: checkpoint, verdicts and judge-facing conclusions.
3. Transaction ledger: exact hashes, amounts, contracts, source/destination identities and reconciliation.
4. Capability and attribution matrices: code-level implementation and upstream credit.
5. Architecture/privacy and gas audit: technical boundaries and open risks.
6. Rubric and demo documents: judge mapping, reproducible steps and screenshot requirements.

Remaining documentation assets to capture manually are listed in [SUBMISSION_DEMO.md](SUBMISSION_DEMO.md): current public-app screenshots at desktop/mobile sizes, the Pay review screen, a receiving identity/delegation screen, Vault note summary without secrets, a progress/recovery state, and explorer screenshots for each completed demo.

## 8. Final customer acceptance gate

The Receive checkout-to-Vault gate is now complete for one preserved Testnet
browser profile. The broader receiving-to-spending lineage gate remains open
because the exact received note later spent is not proven. The accepted Receive
sequence was:

1. Open Vault and unlock the existing primary private identity.
2. Run Client A and Client B with genuinely independent payer wallets, verifying source chain, wallet address, amount, fee and approval boundary before authorization.
3. Observe each CCTP burn, Stellar mint/forward and delegated SPP deposit.
4. Synchronize the Vault and record note count, private balance and ledger evidence without exposing secrets.
5. Start a new private payment, confirm a fresh payout identity distinct from the note owner, review exact debit/fees/recipient and complete `.490000` or another approved Testnet amount.
6. Verify that the private withdrawal, outbound CCTP burn, destination mint and recipient credit reconcile exactly.
7. Refresh, reopen history and confirm exact-once receipt/recovery behavior.
8. Return to Receive, shield the existing verified arrival and confirm the saved Activity receipt.
9. Capture clean-console behavior through Pay → Vault → Pay and the required responsive viewports.

The direct Receive inline unlock inconsistency remains a material UX finding,
but it does not invalidate the verified Receive #1 chain graph or its saved
receipt. Continue to label the later receiving-to-spend note lineage as
unproven.

## 9. Prioritized submission checklist

- [x] Freeze application scope and preserve the current Git checkpoint.
- [x] Record branch, commit, GitHub `main`, deployment and public HTTP availability.
- [x] Reconcile P1 `.130000`, P2 `.500000`, Standard `.1.000000` and private-only `.490000` evidence.
- [x] Correct P2 source-network and recipient-wallet attribution.
- [x] Reconcile Client A and Client B receiving deposits with the `.4998040` Vault snapshot, explicitly marking note lineage as unproven.
- [x] Separate Stellar Private Payments from Confidential Tokens in the evidence and attribution records.
- [x] Record the historical strict-cap failure and reconcile one corrected-cap live execution; two corrected-cap runs remain.
- [x] Complete gas-awareness audit and disclose the partial preflight boundary.
- [ ] Capture the required human screenshots and demo recording from the preserved browser profile.
- [ ] Complete the customer acceptance gate, if time and explicit Testnet authorization allow it.
- [ ] Assemble final submission copy from these records; do not add unsupported claims or treat staged experiments as shipped features.
