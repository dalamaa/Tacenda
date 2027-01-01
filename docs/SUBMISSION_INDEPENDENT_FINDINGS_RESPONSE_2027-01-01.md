# Independent judge findings response — factual substantiation

Investigation baseline: published source checkpoint `0bc99a804d53663d227edcea85b41a962c268159`.

This report answers the independent findings against the published source,
transaction ledger, acceptance reports and Git history. It is an evidence
reconciliation document, not a score or a product claim beyond the referenced
scope. The investigation was read-only: no wallet authorization, transaction,
deployment, dependency upgrade or browser-storage change was performed.

## Final Receive #1 status supersession

The earlier finding below predates the preserved Receive #1 completion. The
existing Base burn, Stellar arrival and SPP shielding transaction are now
independently reconciled, the request is saved as `complete`, and one complete
checkout-to-Vault journey is counted. The successful manual sequence opened
Vault first, then returned to Receive. The direct Receive inline unlock's
signer-discovery error remains a UX inconsistency; no replacement signer was
created. Current hashes and accounting are in
[`RECEIVE_1_ACCEPTANCE_2027-01-01.md`](RECEIVE_1_ACCEPTANCE_2027-01-01.md).

## Executive finding

The review was correct that several technical boundaries were too easy to miss.
It was not correct to treat the absence of a single aggregate table as proof
that Stellar activity did not occur. The published evidence contains measured
Stellar settlement, SPP, Soroban and Gas Station activity, but it needed a
single reconciliation that distinguishes customer outcomes from component
transactions and historical checkpoints.

The most important factual conclusions are:

| Finding | Result | Current effect |
| --- | --- | --- |
| Why Stellar is used by Gas Station | **Partially agree with the criticism** | Stellar is a meaningful funding and execution boundary, but not the only technically possible relaying design. The direct-XLM and bounded-USDC branches, treasury XLM, Soroban source call, LayerZero transport and exact-once receiver are implemented and evidenced. |
| No measured Stellar ecosystem activity | **Disagree with the conclusion; agree presentation was insufficient** | The ledger contains five private settlement outcomes, seven private CCTP arrivals, seven private SPP deposits, three Receive arrivals, five private withdrawals/outbound burns and three accepted Stellar-funded Gas Station deliveries. These are deduplicated below. |
| Gas Station economics | **Agree with the concern** | The strongest USDC refill collected `0.001000 USDC` while the treasury spent `0.4645475 XLM`, plus relayer costs. This is Testnet evidence and is not cost-recovery or sustainable-pricing evidence. |
| Privacy | **Agree with the correlation warning** | Private settlement reduces a direct primary-note-owner-to-merchant signer edge. It does not hide the public source graph, amounts, timing, payout address, pool events or operator visibility. |
| Historical defects | **Partially agree** | P2's cap failure, reused merchant, fee-line omission and Vault-selection issue are real historical findings. The current published source includes targeted corrections for allocation, selection, provider binding, recovery and exact-once Gas Station delivery, but current public-browser replay is not claimed. |
| Receive completion | **Superseded by final acceptance** | Client A/B deposit graphs remain genuine component evidence. Receive #1 now has a complete preserved checkout-to-Vault graph with `0.0499000 USDC` protected credit. The earlier zero-count/arrival-only statement is historical; the direct Receive inline unlock inconsistency remains disclosed. |
| Dependency security | **Agree** | The current installed tree reports `32` audit findings: `1` critical, `28` high and `3` moderate. No dependency remediation was applied in this pass. |

## 1. Why Stellar matters to Gas Station

### Direct answer to the relayer question

Tacenda could send native ETH from a destination-chain relayer for a single
network. That would be a simpler architecture for that narrow case. The
implemented Gas Station instead makes Stellar Testnet the source funding and
authorization boundary: the customer or the service treasury funds a Soroban
source OApp with XLM, the OApp sends a value-bearing LayerZero message, and a
destination receiver validates and forwards the exact native amount.

This choice creates a demonstrated customer option that a direct destination
relayer does not provide by itself: a customer can authorize a bounded USDC
charge while the Stellar treasury supplies the XLM required for delivery. The
customer need not hold XLM or USDC on Stellar in that branch. The direct-XLM
branch is different and does require the customer to authorize XLM from a
Stellar wallet. Stellar is therefore a meaningful infrastructure choice, not a
claim of technical exclusivity or a free extra hop.

### Implemented capabilities and boundaries

| Capability | Implementation and source | Problem solved / payer boundary | Verified exercise | Classification |
| --- | --- | --- | --- | --- |
| Stellar treasury XLM | `frontend/src/lib/gaslessUsdcServer.ts`, `submitStellarFromTreasury`; server-only `GASLESS_STELLAR_TREASURY_SECRET` or `STELLAR_SPONSOR_SECRET` | Allows the bounded-USDC customer branch to use USDC as the customer payment asset while the treasury pays the Stellar source and LayerZero fee in XLM. | USDC collection [`0xa20c0761…abba43`](https://sepolia.arbiscan.io/tx/0xa20c0761cf5f7c5c02b1f3945d4ccedb5a5a844183b46a39e9bc70b9deabba43), Stellar source [`8e8764b9…a4e079`](https://stellar.expert/explorer/testnet/tx/8e8764b9461d7b5ed47ec4a355fda11288a47e3b88be396623726b04a8a4e079). | **Essential to the implemented USDC branch; operator-funded and non-atomic.** |
| Customer Stellar authorization | `frontend/src/lib/gasStation.ts`, `submitGasStationQuote`; Freighter signs the reviewed `send_gas_drop` transaction. | Lets a customer directly fund the refill with XLM, with source account, sequence, destination, amount, fee map and maximum expenditure bound to the reviewed envelope. | Arbitrum source [`b0c81188…08cc`](https://stellar.expert/explorer/testnet/tx/b0c81188236624c1cc3ad965f1c1cf74afae6ccfbf1d32a9756ff713a7408cc2); BNB source [`df03f8f8…565f`](https://stellar.expert/explorer/testnet/tx/df03f8f861cad31ff7d537f5c7318e9ac63b9ac8b98879df95569dd4ee7565f0). | **Essential to the direct-XLM branch; requires a Stellar wallet and XLM.** |
| Soroban source OApp | `poc/layerzero-gas-station/contracts/stellar/gas-station-oapp/src/lib.rs`: `quote_gas_drop` and authenticated `send_gas_drop`; the web adapter is `frontend/src/lib/gasStation.ts`. | Provides the Stellar-side call that quotes LayerZero, accepts the caller authorization and emits the `gs_sent` GUID while debiting the source XLM. | Three confirmed source transactions: the two customer-funded source transactions above and the USDC treasury source. | **Essential to the selected architecture; the isolated OApp does not implement treasury accounting.** |
| Stellar reserve/account checks | `gasStation.ts` reads Horizon balance, base reserve, subentries, sponsoring and sponsored counts, then computes XLM available above reserve. | Prevents a direct-XLM refill from consuming the customer's classic reserve and rejects insufficient source balance. | The accepted direct-XLM quotes display expected and maximum XLM; the BNB source explicitly reconciles the charged fee. | **Implemented and beneficial; no automatic account creation or reserve sponsorship.** |
| Soroban simulation and resource-fee accounting | `quoteGasStation` simulates the quote and send operations, requires state/TTL information, calls `prepareTransaction`, binds `minResourceFee`, and adds the `100`-stroop inclusion fee. | Prevents an apparently valid quote from authorizing a changed or underfunded Soroban envelope and separates LayerZero fee from Stellar resource/inclusion fee. | Arbitrum actual resource fee `5,328,808` stroops plus `100` inclusion; USDC treasury actual resource fee `31,835` plus `100`; BNB source total Stellar charge `24,289` stroops. | **Essential to safe expenditure bounding and verified in the three source receipts.** |
| LayerZero transport | The Soroban OApp calls LayerZero `__lz_send`; route registry and EVM receiver are in `gasStationRoutes.ts` and `GasStationReceiver.sol`. | Carries the value-bearing cross-chain message to more than one configured destination route. | Exact ETH/tBNB delivery on Arbitrum and BNB; GUIDs and receiver events are in [`GAS_STATION_CUSTOMER_ACCEPTANCE.md`](GAS_STATION_CUSTOMER_ACCEPTANCE.md). | **Transport, not Stellar privacy and not the customer payment asset.** |
| Exact-once destination delivery | `poc/layerzero-gas-station/contracts/evm/src/GasStationReceiver.sol`: trusted peer, fixed recipient/amount, `consumedGuid`, exact `msg.value`, atomic forwarding and revert-on-failure. | Prevents a retry from crediting a native-gas recipient twice and leaves a failed recipient call retryable rather than marking the GUID consumed. | Solidity tests cover duplicates and forwarding failure; the three accepted deliveries each show one event, exact balance delta and `consumedGuid == true`. | **Essential to the product safety boundary; original Tacenda receiver engineering around the upstream transport.** |
| Stellar fee bumps | No Gas Station implementation. `SUBMISSION_GAS_AUDIT.md` describes a future `sponsoredSubmit` boundary only. | Not used to pay any accepted Gas Station transaction. | No accepted Gas Station receipt uses a fee bump. | **Not implemented / not part of the current Gas Station claim.** |
| Sponsored reserves and account creation | Gas Station does not create or sponsor a customer's Stellar account or trustline. Reserve metadata is read; direct XLM requires an existing valid G-account. `SUBMISSION_GAS_AUDIT.md` records sponsored reserves as a separate feasibility result. | These mechanisms could reduce first-use Stellar setup in a future receiving flow, but they do not pay Soroban resource fees, SPP fees or external EVM gas. | No Gas Station acceptance exercises them. | **Not implemented in Gas Station; future feasibility only.** |
| Stellar-side smart-account sponsorship | `frontend/src/app/api/relayer/smart-account/route.ts` is a separate allowlisted host-function path. It is not the Gas Station source and does not sponsor arbitrary SPP calls. | Can reduce signing/fee friction for supported Stellar-side operations when separately configured. | Adapter/sponsor preparation tests exist; no claim that it pays external-chain gas. | **Separate capability; incidental to Gas Station and not attributed to its delivery cost.** |

The direct destination relayer in `frontend/src/app/api/relayer/cctp-destination/route.ts`
is a different boundary: it relays an already-open CCTP destination message and
checks its own destination native balance. The Gas Station route sends native
value from a Stellar-funded source OApp. It should not be described as the
relayer magically converting USDC to ETH without a funding boundary.

### Architecture comparison

| Concern | Implemented Stellar-funded route | Direct destination-chain relayer |
| --- | --- | --- |
| Customer payment asset | Direct XLM, or bounded USDC collected by the relayer | Usually USDC/service charge plus a destination-funded relayer; exact customer authorization is a separate design choice. |
| Source liquidity | Stellar XLM for each accepted delivery; USDC branch uses a service treasury | Destination-chain native gas must be prefunded or acquired by the relayer. |
| Network coverage | One Stellar source OApp and typed route registry currently serve accepted Arbitrum and BNB native routes. | Can be simpler for one destination; each additional chain needs its own sender/receiver and funding logic. |
| Customer wallet requirement | Direct-XLM branch requires Stellar wallet/XLM. USDC branch does not require customer Stellar holdings; the treasury still does. | Could avoid Stellar wallet requirements, but does not by itself solve a customer with USDC and no destination gas unless the relayer accepts another bounded payment asset or subsidizes the refill. |
| Delivery safety | GUID, trusted peer, exact amount, exact recipient and `consumedGuid` are checked at the receiver and reconciled by the client. | Depends on the relayer/receiver design; direct sending can be simpler but must still be idempotent. |
| Costs and operations | Adds Stellar Soroban/resource fees, XLM liquidity, LayerZero fees and a non-atomic USDC collection boundary. | May avoid the Stellar hop but needs destination prefunding, chain-specific operations and a clear customer charge/refund boundary. |
| Demonstrated status | Three accepted Testnet deliveries, not production scale. | Existing CCTP destination relayer exists, but a direct replacement for the accepted Gas Station customer flows was not implemented or measured. |

The demonstrated advantage is customer accessibility plus a single Stellar/XLM
funding boundary across the accepted routes. The demonstrated disadvantages
are extra execution cost, treasury custody, XLM liquidity, non-atomic USDC
collection/delivery and Testnet-only operations. Scalability and production
cost superiority remain hypotheses.

## 2. Measured Stellar ecosystem activity

The following counts are deduplicated by customer objective, not by every
approval, burn, mint, forward, pool call or receipt line. A payment that moves
through several Stellar stages is counted once as a customer outcome and its
component operations are shown separately.

| Activity | Deduplicated measured result | Evidence boundary |
| --- | --- | --- |
| Private Pay outcomes | Five distinct completed historical outcomes: `.130000`, historical P2 `.500000`, post-cancellation `.500000`, private-only `.490000` and corrected fragmented `1.200000`; total destination credit `2.820000 USDC`. | [`SUBMISSION_JOURNEY_INDEX.md`](SUBMISSION_JOURNEY_INDEX.md) and [`SUBMISSION_TRANSACTION_LEDGER.md`](SUBMISSION_TRANSACTION_LEDGER.md). P2 and post-cancellation are distinct records and are not one journey. |
| External USDC source burns into Private Stellar settlement | Seven source burns and seven corresponding Circle-attested Stellar arrivals across P1, P2, post-cancellation and corrected Fragmented Private #1: `1 + 2 + 2 + 2`. | The four ledger records and linked Circle Iris/Stellar transactions. The private-only `.490000` journey starts from existing private notes and is not counted as an inbound arrival. |
| Private SPP deposits | Seven private-route deposits: `1 + 2 + 2 + 0 + 2` across P1, P2, post-cancellation, private-only and corrected Fragmented Private #1. | The linked Stellar transactions in the ledger and reconciliations. |
| Private withdrawals and outbound CCTP exits | Five private withdrawals/outbound burns, one for each completed Private Pay outcome. | P1/P2/post-cancellation/private-only/Fragmented Private #1 evidence. |
| Independent Receive arrivals | Three distinct external-to-Stellar arrivals totaling `.550000 USDC`: Client A `.200000`, Client B `.300000`, Receive #1 `.050000`. Client A/B reached SPP deposits; Receive #1 now also has verified shielding with `.0499000 USDC` protected credit. | [`SUBMISSION_TRANSACTION_LEDGER.md`](SUBMISSION_TRANSACTION_LEDGER.md), [`RECEIVE_1_ACCEPTANCE_2027-01-01.md`](RECEIVE_1_ACCEPTANCE_2027-01-01.md) and README Receive evidence. |
| Accepted Gas Station source executions | Three confirmed Soroban `send_gas_drop` source transactions: two customer-funded XLM and one treasury-funded XLM for the bounded-USDC branch. | Arbitrum [`b0c81188…08cc`](https://stellar.expert/explorer/testnet/tx/b0c81188236624c1cc3ad965f1c1cf74afae6ccfbf1d32a9756ff713a7408cc2), BNB [`df03f8f8…565f`](https://stellar.expert/explorer/testnet/tx/df03f8f861cad31ff7d537f5c7318e9ac63b9ac8b98879df95569dd4ee7565f0), USDC-funded [`8e8764b9…a4e079`](https://stellar.expert/explorer/testnet/tx/8e8764b9461d7b5ed47ec4a355fda11288a47e3b88be396623726b04a8a4e079). |
| Native gas delivered through Stellar-funded LayerZero | Arbitrum customer-XLM: `.000005 ETH`; BNB customer-XLM: `.00001 tBNB`; Arbitrum bounded-USDC: `.000005 ETH`. Each has one matching receiver event and consumed GUID. | [`GAS_STATION_CUSTOMER_ACCEPTANCE.md`](GAS_STATION_CUSTOMER_ACCEPTANCE.md) and [`GASLESS_USDC_IMPLEMENTATION_2026-12-30.md`](GASLESS_USDC_IMPLEMENTATION_2026-12-30.md). |

Measured Gas Station source expenditure was `2.8549188 XLM` across those
three source transactions:

`0.9942448 + 1.3961265 + 0.4645475 = 2.8549188 XLM`.

That is a measured Testnet expenditure, not a transaction-volume, revenue or
liquidity-growth claim. It includes two customer debits and one service
treasury debit; it must not be relabeled as customer-paid XLM for the USDC
branch.

The three source receipts separately expose the following fee measurements:

| Source transaction | LayerZero native fee | Stellar-side charge | Maximum / unused |
| --- | ---: | ---: | ---: |
| Customer-XLM Arbitrum | `4,613,540` stroops | `5,328,908` total fee: `5,328,808` resource + `100` inclusion | Max `1.0735956 XLM`; actual `0.9942448`; unused `0.0793508 XLM` |
| Customer-XLM BNB | `13,936,976` stroops | `24,289` stroops total, including `19,569` non-refundable, `4,620` refundable and `100` minimum inclusion | Max `1.3966862 XLM`; actual `1.3961265`; unused `0.0005597 XLM` |
| Treasury-XLM bounded-USDC Arbitrum | `4,613,540` stroops | `31,935` total: `31,835` resource + `100` inclusion | Max `0.4652217 XLM`; actual `0.4645475`; unused `0.0006742 XLM` |

Potential future ecosystem impact—new users, adoption, liquidity, revenue or
acquisition—is not measured by these transactions.

## 3. Financial cost reconciliation

The table reports only amounts present in the published evidence. “Unavailable”
means the evidence did not expose a defensible amount; it is not a zero.

| Demonstration | Customer amount / merchant credit | Protocol and Stellar costs | Native network / relayer costs | Maximum, actual and payer |
| --- | --- | --- | --- | --- |
| Corrected Fragmented Private #1 | `1.200000 USDC` received; reviewed gross source debit `1.200431 USDC` | Circle inbound `0.000131 USDC`; two SPP deposits `0.000200`; SPP withdrawal `0.000100`; outbound Circle `0`; total protocol fees `0.000431 USDC`. Stellar tx fees: `59,263` + `59,289` stroops for inbound mints, `10,147,914` + `10,147,914` for deposits and `14,235` for outbound burn. | Customer Base approval + burn: `0.0000009084694 ETH`; customer Ethereum approval + burn: `0.000000273931598295 ETH`; destination relayer: `1,030,306,547,445 wei` (not customer-paid). | Reviewed debits `0.397090 + 0.803341`; both match the strict caps. Ethereum approval was manually `1.300000 USDC`, of which `0.803341` was consumed and `0.496659` remained—residual authorization, not consumed cost. |
| Successful post-cancellation Private Pay | `0.500000 USDC` received; reviewed total debit `0.500364 USDC` | Circle inbound `0.000064`; two SPP deposits `0.000200`; SPP withdrawal `0.000100`; outbound Circle `0`; total `0.000364 USDC`. Stellar fees: `60,136`, `60,136`, `10,413,010`, `10,417,154` and `14,235` stroops for the documented operations. | Base approval + burn: `1,044,011,800,000 wei`; Arbitrum burn execution: `2,632,082,112,000 wei`; destination relayer execution: `3,595,565,520,000 wei`. Arbitrum L1-inclusive total was not separately materialized. | Actual source debits are `0.377235 + 0.122649 + 0.000480 Vault contribution`; no unused protocol-fee reserve. The Vault contribution is application-confirmed, not a public note-level debit. |
| Customer-XLM Arbitrum Gas Station | `.000005 ETH` received; no merchant payment amount in the refill itself | LayerZero `0.4613540 XLM`; Stellar resource/inclusion included in actual source expenditure. | Destination delivery fee is embedded in the LayerZero source fee; no separate destination receiver balance remained. | Customer authorized max `1.0735956 XLM`; actual `0.9942448 XLM`; unused `0.0793508 XLM`; customer paid. |
| Customer-XLM BNB Gas Station | `.00001 tBNB` received; subsequent transfer paid `0.000001 BNB` to the merchant | LayerZero `1.3936976 XLM`; Stellar total `0.0024289 XLM`. | Follow-up BNB transfer: actual network fee `.00000252 BNB`; total customer debit including `.000001 BNB` merchant transfer: `.00000352 BNB`. | Customer max `1.3966862 XLM`; actual `1.3961265 XLM`; unused `.0005597 XLM`; customer paid. |
| Bounded-USDC Arbitrum Gas Station | Customer authorized and relayer collected `0.001000 USDC`; `.000005 ETH` received | Treasury LayerZero `0.4613540 XLM`; actual Stellar treasury debit `0.4645475 XLM`; Stellar actual fee `31,935` stroops. | USDC collection gas `0.000002067798016 ETH`, paid by the relayer. The subsequent Standard `.000100 USDC` payment used `0.00000110861988325 ETH`, paid by the customer. | Treasury quote max `0.4652217 XLM`; actual `0.4645475`; unused `0.0006742 XLM`; customer paid the bounded USDC, treasury paid XLM, relayer paid collection ETH. |

The post-cancellation payout account was created with `10,000 XLM` in the
published evidence. That is initial account funding and retained account
liquidity, not a consumed transaction fee. Gas Station currently checks an
existing G-account's reserve; it does not create accounts or sponsor reserves.

The bounded-USDC refill is therefore subsidized/illustrative Testnet pricing,
not proven cost recovery. The `0.001000 USDC` charge cannot be treated as
covering the `0.4645475 XLM` treasury debit, relayer ETH, infrastructure or
operator risk without an exchange-rate and pricing policy that the project
does not implement. Sustainable pricing would require an explicit cost quote,
treasury replenishment, custody/refund policy, failure handling and operating
margin; none is claimed or added here.

## 4. Exact privacy guarantees and public graph

| Observer | Directly visible | Protected or separated | Remaining linkability |
| --- | --- | --- | --- |
| Merchant in Private Pay | Merchant address, exact received amount and destination-chain receipt; the merchant does not receive the primary EVM funding wallet as the public settlement signer in the demonstrated private route. | The SPP note owner and the fresh payout signer are distinct roles. | Amount, timing, payout address history, destination and public CCTP exit remain visible. |
| Payer in Receive | Request-bound receiving G and the public payment request; payer can use a supported EVM wallet and does not receive the recipient's Vault credentials or primary Stellar wallet. | The receiving signer G is separate from the protected primary note owner; SPP delegated deposit binds those roles. | The receiving G, source burn, amount, timing, Stellar arrival and SPP deposit are public. Receive #1 shielding is verified; the protected note contents remain private. |
| Public chain observer | Source wallet, approvals, CCTP burns/mints, Circle messages, Stellar arrivals, funding G, SPP public event envelopes, payout G, amounts, timing and destination activity. | SPP encrypted note contents, openings, commitments and exact private note lineage are not exposed as ordinary Horizon asset-balance changes. | Amount/timing correlation, repeated identity use, pool activity and operational patterns remain inferable. A fresh G is not an anonymity proof. |
| Relayer/service operator | Customer address, bounded authorization, request state, source/destination, collection and delivery status, and treasury source for the USDC Gas Station path. | Browser secrets are not placed in the repository; the USDC branch is explicitly custodial and non-atomic. | The operator can observe and potentially misdirect/fail to refund within the stated server/key trust boundary. |

The historical P2 reused the Standard merchant and therefore does not prove
recipient-history separation. The corrected Fragmented Private #1 used the same
payout G seen in P2, so it proves separate payout signing but not per-payment
payout freshness. The post-cancellation payment has a distinct payout G from
P2 and a different Arbitrum destination, but public source and destination
timing/amount still remain observable.

Testnet Friendbot/account creation and XLM funding are public setup events and
are not privacy guarantees. Production would require an account-funding and
reserve policy for each Stellar G; the current Gas Station route does not hide
that requirement.

## 5. Historical defects versus current functionality

| Finding | Affected evidence / root cause | Correction and verification | Classification and remaining limit |
| --- | --- | --- | --- |
| Payout identity reuse | Historical P2 reused merchant `0xcF2648…265B4`; corrected Fragmented Private #1 reused the earlier P2 payout G `GDJG…5N6V`. This is an evidence limitation, not a proof that the two payments were one journey. | Current `loadOrCreateFreshPayoutIdentity` in `frontend/src/lib/payoutIdentity.ts` creates an encrypted candidate, refuses a new payment while an active identity is bound, and `SpendPrivatelyTab.tsx` binds the identity to the payment. Lifecycle/persistence tests cover no silent replacement. | **Historical limitation / current live replay unverified.** Do not claim per-payment unlinkability or that every historical payout was fresh. |
| Vault funding without explicit selection | Post-cancellation payment `1798772061625` included a `0.000480 USDC` Vault contribution although explicit customer selection was not evidenced. | Published commit [`f3c5942`](https://github.com/dalamaa/Tacenda/commit/f3c594289564a56a92ca34cb500f50310672fa71) sets `DEFAULT_DISABLED_SOURCE_IDS = ["stellar-vault"]`, preserves explicit selection in the plan and adds the `Vault discovery is not Vault funding consent` regression. | **Corrected in published source; awaiting live replay.** The historical receipt remains unchanged and the note debit is still not publicly observable. |
| Strict spending-cap overrun | P2 Base reviewed cap was `0.439989`, while reviewed/confirmed debit reached `0.439990`/`0.439991` because the earlier decimal path did not preserve the raw-unit floor boundary. | Published commit [`55e4f30`](https://github.com/dalamaa/Tacenda/commit/55e4f30b6a120ba7ca53dfd046da33a9c94b3534) moved the ceiling and fee math to integer raw units; dust tests cover the boundary. Corrected Fragmented Private #1 matched `0.397090 + 0.803341` exactly. | **Historical defect corrected and live corrected-cap execution verified.** P2 remains a historical FAIL; no retroactive rewrite. |
| Fee-display understatement | Corrected Fragmented Private #1 displayed/recorded `0.000231 USDC` as a protocol-fee line while two `0.000100` SPP deposit fees were omitted; actual total was `0.000431`. | Commit [`5fd7fb1`](https://github.com/dalamaa/Tacenda/commit/5fd7fb1990799e6d53ac32cda7e8535b9253b5eb) and the reconciliation expose the deposit fees separately and reconcile the exact merchant amount. | **Historical presentation defect corrected in the evidence package; current public-browser rendering not replayed in this pass.** |
| Over-approval | Ethereum in corrected Fragmented Private #1 was manually approved for `1.300000 USDC`, while `0.803341` was consumed and `0.496659` remained. | The Base approval was exact and current review code binds approval amount to the reviewed leg; the residual was not silently consumed and no revocation was submitted. | **Historical authorization boundary / evidence limitation.** Residual allowance remains a customer-controlled on-chain state; do not call it consumed cost or claim that a later receipt revoked it. |
| Wrapped CCTP verification | Outer-transaction-only target checks can reject a legitimate wrapper/delegated provider call. | Published commit [`fd82370`](https://github.com/dalamaa/Tacenda/commit/fd8237025c99f31e673dcd30943780c2e3f15156) binds the selected provider and authenticates the configured TokenMessenger `DepositForBurn` event against the request. Focused CCTP/Receive/provider tests are `34/34` in the published snapshot. | **Corrected and automated-test verified; current public-browser wrapper acceptance remains unverified.** |
| Gas Station duplicate delivery | The historical native-drop experiment did not provide the product-level packet-consumption boundary. | The published value-bearing receiver in `GasStationReceiver.sol` checks trusted peer, exact amount/recipient, consumes GUID once and forwards atomically. Commit [`375d799`](https://github.com/dalamaa/Tacenda/commit/375d799b4060b49c39e77f4901ea447836c17008) contains the route proof; [`0c156a6`](https://github.com/dalamaa/Tacenda/commit/0c156a6cb6e7a01f169265513aa7c4326bd7f663) records BNB customer acceptance. Solidity tests and three live Testnet deliveries found one event and one credit per GUID. | **Corrected and live verified for accepted Arbitrum/BNB routes.** Automatic resend and production-scale retry guarantees are not claimed. |
| Receive completion | Client A/Base and Client B/Arbitrum deposits are real; Receive #1 has verified Base burn, attestation, `.050000 USDC` Stellar arrival and SPP shielding. | The final acceptance record links the three transactions and saved `complete` request. The accepted manual sequence opened Vault first; the direct Receive inline unlock remains a UX inconsistency. | **One completed acceptance.** Complete independent checkout-to-Vault journeys are `1`; later note-level receiving-to-spend lineage remains unproven. |

## 6. Contradictory or stale documentation

| Apparent contradiction | Resolution |
| --- | --- |
| Gas Station `PASS` versus `PARTIAL` | `PASS` is the final 2026-12-30 customer acceptance classification at the top of `GAS_STATION_CUSTOMER_ACCEPTANCE.md`. The later table was a dated pre-reconciliation browser checkpoint and is now explicitly labeled as superseded historical evidence. Current claim: accepted XLM-funded Arbitrum/BNB native routes plus bounded-USDC Arbitrum; browser replay and production repeatability are not implied. |
| Gasless `PASS` versus authorization/browser pending | `PASS — LIVE ACCEPTANCE COMPLETE` records the later settled request with collection, Stellar source and exact delivery hashes. The later incident and pending lines describe pre-acceptance requests and are now labeled as historical pre-acceptance checkpoints. |
| Note table captured versus not captured | The Brave screenshot proves the aggregate `0.0097040 USDC` and `10` notes. It does not show the expanded per-note rows. The capability matrix and ledger correctly classify row-level note evidence as pending. |
| Test totals `162/162`, `31/31`, `34/34` and `165/167` | These are different dated scopes: `162/162` was an earlier full bundle, `31/31` a Pay/lifecycle focused bundle, `34/34` the current CCTP/Receive/provider focused suite and `165/167` the later full snapshot with two environment failures. None should be substituted for another. |
| Missing contract identifier table | A judge-facing identifier table was added to the README and the full configuration table remains in `SUBMISSION_TRANSACTION_LEDGER.md`. |
| Confidential Tokens attributed as the Private route | The published attribution already distinguishes Confidential Tokens from SPP: it is an isolated confidential-token foundation, not proof of the SPP route and not a replacement for SPP. Full current receive-to-spend integration remains partial. |
| Receiving/shielding described as complete | Current documents distinguish Client A/B component graphs from the one complete Receive #1 checkout-to-Vault acceptance and disclose the direct Receive inline unlock inconsistency. |

## 7. npm vulnerabilities and runtime compatibility

Read-only command: `npm --prefix frontend audit --json`, run against the
published lockfile-installed tree on 2027-01-01. Result: `32` findings across
`282` production and `344` development dependencies reported by npm (`1`
critical, `28` high, `3` moderate; optional/peer packages account for the
larger tree count).

| Dependency path | Direct/transitive | Reported issue boundary | Fix status |
| --- | --- | --- | --- |
| `next@14.2.35` | Direct production dependency | Npm reports critical Windows-hosted RCE advisories and multiple high/moderate DoS, SSRF, cache and RSC advisories in the installed range. No `next/image` usage or `remotePatterns` was found in `frontend/src`/`next.config.mjs`, but the Next server and App Router remain in the runtime. | Npm proposes `next@16.5.3`, a major upgrade. Not applied; requires an isolated compatibility/build/security review. |
| `@reown/appkit@2.0.0` and WalletConnect/es-toolkit/zod/semver paths | `@reown/appkit` direct; most findings transitive | Npm reports high findings through WalletConnect, `es-toolkit` and `zod`. No published source import of `@reown/appkit` was found, but it remains a declared production dependency. | Npm proposes a major AppKit update for the direct path. Remove or upgrade only after confirming why the dependency is declared and testing wallet behavior. |
| `@stellar/stellar-sdk@14.6.1`, `smart-account-kit@0.11.1`, `stellar-confidential-token-sdk` | Direct production dependencies with transitive SDK paths | `axios` and `toml` findings flow through Stellar SDK; `smart-account-kit` is used by the Stellar smart-account path; the pinned confidential SDK inherits the Stellar SDK finding. | The audit proposes incompatible/major or unavailable fixes for some paths. The confidential SDK is pinned to a commit and must not be upgraded indiscriminately because circuits/WASM and protocol behavior are coupled. |
| `@stellar/freighter-api@6.0.2` | Direct production dependency | Moderate `semver` path. | Npm's suggested version is a major downgrade (`4.1.0`), not a safe automatic fix. Needs API compatibility review. |
| `viem@2.58.15` and nested `ws` | Direct production dependency; `ws` transitive | High `ws` DoS findings through the installed viem range. The audit identifies `viem@2.58.19` as a non-major fix candidate. | Smallest candidate is a targeted viem patch upgrade after focused regression; not applied in this pass. |
| Dev tooling (`eslint-config-next`, `glob`, `minimatch`, `postcss`) | Direct dev dependency plus transitive | High/moderate findings are primarily lint/build tooling paths and are not automatically production-reachable, but the tree still reports them. | Npm proposes a major Next/lint upgrade. No `audit fix --force` was run. |

The source uses the Stellar confidential SDK, SPP workers/circuits, smart-account
kit and server routes, so a blanket install-time replacement is unsafe. The
smallest safe remediation is a separate dependency branch: first evaluate a
patched `viem`, then test a compatible Next security release, then separately
review AppKit/WalletConnect and pinned Stellar SDK/circuit dependencies. The
current runtime was Node `v20.15.0`; the installed tree declares requirements
including `>=20.18.0`, `>=20.19.0` and `>=22.12.0` for transitive/Soroban
packages. Use the package-declared supported Node version for future builds;
the current version is below some declared requirements and produced engine
warnings during installation.

No vulnerability was hidden or reclassified as unreachable. Reachability is
path-specific and requires a package review; the critical Next advisories are
especially material to a deployed server and remain an unresolved submission
weakness.

## 8. Original engineering contributions made visible

Tacenda does not claim invention of SPP, Confidential Tokens, CCTP, Soroban,
LayerZero, EIP-3009 or cryptography. Its original work is in the safety and
product boundaries around those protocols:

| Contribution | Naive implementation that was insufficient | Tacenda implementation and evidence | Stellar role / customer benefit |
| --- | --- | --- | --- |
| Exact-once gas delivery | Send a native drop and trust the transport/retry path. The historical native-drop experiment exposed the missing packet-consumption boundary. | Typed route registry, recipient/amount payload binding, trusted peer, `consumedGuid`, atomic forwarding, bounded log scan, destination balance delta and no automatic resend. Solidity negative tests cover duplicate/wrong amount/forwarding failure. | Stellar is the XLM-funded source and Soroban authorization boundary; the customer gets exact native gas without a duplicate credit. |
| Treasury-funded gas access | Ask the customer to acquire XLM or prefund every destination chain. | Bounded EIP-3009 USDC authorization, exact payee/value/nonce/expiry, server collection, treasury XLM delivery, durable state and operator-controlled refund path. | Stellar treasury XLM makes the demonstrated USDC branch accessible without customer XLM or a Stellar wallet. |
| Exact fragmented funding | Add displayed decimals or silently deduct a local balance. | Raw-unit fee gross-up, floor caps, deterministic allocation, reviewed provider/account/chain binding and strict execution rechecks. Commit `55e4f30`; corrected `1.200000` run matches both source debits. | Stellar receives Private-route value after allocation; Standard allocation is not attributed to Stellar. |
| Strict spending limits | Treat a percentage ceiling as a floating-point display value. | Integer floor boundary and dust tests; P2 remains as historical failure rather than being relabeled. | Stellar is the settlement destination for Private funds; the cap is Tacenda's source-control implementation. |
| Financial reconciliation | Show one “fee” line or a synthetic success hash. | Separate Circle, SPP, Stellar, LayerZero, relayer and destination amounts; immutable receipts and explorer links; corrected `.000431` reconciliation. | Stellar exposes the SPP and Soroban portions that must be included in the Private accounting. |
| Independent receiving/payout identities | Use the primary receiving/note-owner account for every public action. | Request-bound receiving G, delegated SPP deposit signer, protected note owner and payment-bound payout G; source validates genuine Stellar address types. | Stellar SPP account delegation and confidential note state make the role split possible; payer/merchant see less direct primary-wallet exposure. |
| Protected note ownership and portable recovery | Treat a browser balance or seed phrase as proof of private state. | Encrypted identity records, SPP sync, separate browser reconstruction and explicit disclosure that the ten-row table was not captured. | Stellar/Soroban/SPP are the protected state source; the backup restores the browser identity, not an ordinary MetaMask seed. |
| Authenticated wrapped CCTP verification | Trust only the outer transaction target or accept any event in a receipt. | Provider/account/network binding plus configured TokenMessenger event matching for token, payer, amount, destination, recipient, caller, fee and finality; `34/34` focused tests. | Stellar is the verified destination for Receive/CCTP ingress, but wrapper verification is Tacenda/Circle boundary logic. |
| Durable recovery | Clear a pending UI state or create a replacement after refresh. | Persisted stages, payment-to-payout binding, no replacement identity during unresolved recovery, read-only reconciliation and exact-once history. | Stellar hashes and SPP stages are part of the Private recovery graph; the lifecycle design is Tacenda-authored. |

## 9. Remaining genuine blockers

The evidence supports the following blockers without adding speculative ones:

- Testnet-only operation; no production treasury, relayer, pricing or key
  management claim.
- Current public-browser wallet replay is not claimed for the historical Pay
  results. Receive #1 has completed in the preserved local/Testnet profile,
  while the public Vercel wallet-connected replay remains unclaimed.
- The bounded-USDC Gas Station branch is custodial and non-atomic; treasury
  replenishment and sustainable pricing are not implemented.
- Gas Station fee-bump and sponsored-reserve mechanisms are not implemented;
  direct-XLM users need an existing funded Stellar account above reserve.
- Public amounts, timings, source relationships, pool envelopes and payout
  history remain correlation risks; no anonymity or unlinkability guarantee is
  supported.
- The npm audit findings, especially the critical Next.js finding, require a
  controlled dependency remediation branch before production deployment.
- The published verification snapshot has two environment-bound full-suite
  failures and current browser rendering/interaction is not equivalent to
  source or HTTP verification.

These are implementation or reproducibility boundaries, not suggested rubric
deductions or a new score.
