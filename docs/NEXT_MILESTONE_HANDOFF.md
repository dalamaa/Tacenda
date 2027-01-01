# Tacenda — Next Milestone Handoff

**Prepared:** 2026-12-29
**Purpose:** authoritative handoff for the next development conversation
**Product state:** documentation/submission baseline; application feature work remains frozen
**Deadline:** January 1, 2027, 11:00 AM UTC-6
**Budget and network policy:** $0 budget; Testnet only; no mainnet activity

## Fresh-session submission handoff — 2026-12-31

Application checkpoint: `29ea76f` (`Reconcile orphaned payment state and
restore Pay grid`). The customer independently verified the dedicated Tacenda
profile through `brave://version` at
`/Users/michaeltemmy/Library/Application Support/Tacenda Acceptance Profile/Default`.
Wrong-profile use is ruled out. Do not reopen profile investigation, reset
storage, create a replacement identity or start another speculative Payment #2
patch cycle.

### Payment #2 — unresolved historical orphan

Payment #2 is `1798760188181`; payout identity metadata remains bound to
`GBSDPU…ZH4J`, while the authoritative `tacenda:cctp:active-payment:v1` record
was deleted by the pre-`6bdd042` recalculation path's
`persistActivePayment(null)`. The draft, encrypted payout identity and evidence
must be preserved. The current code prevents this deletion for fresh payments,
but it cannot recreate the historical record from a draft alone.

Exact remaining reconciliation gate:

1. Read source-chain approval/burn history for the payment's reviewed payer,
   networks, amounts and Circle TokenMessenger; check CCTP attestations and
   destination mints.
2. Read Stellar CCTP arrivals, SPP deposits/withdrawal, confidential burn and
   payout-side evidence bound to the preserved identity.
3. If no submitted operation exists, reconstruct the authoritative record only
   through the supported lifecycle using the original payout identity, source
   selections and preferences. If an operation exists, restore recovery from
   its durable receipt state. Offer cancellation only after proving it is safe.
4. Verify through the ordinary UI that reload, Activity discovery, Continue,
   refreshed review and the first required authorization all use the original
   identity. No transaction is authorized by this handoff.

The customer screenshot confirms that the desktop Pay two-column layout is
restored. It does not prove Payment #2 continuation or transaction execution;
the Codex screenshot runner could not launch Chrome/Chromium.

### Completed live Testnet evidence inventory

The full stage-level hashes, receipts, contract addresses and explorer links
remain authoritative in [`SUBMISSION_TRANSACTION_LEDGER.md`](SUBMISSION_TRANSACTION_LEDGER.md).
The completed workflows are:

| Workflow | Primary receipts and reconciled outcome | Classification |
| --- | --- | --- |
| P1 `.130000` private | `0x891acb89…bb23`, `6bad974c…ce9d`, `d5d5cac1…d9f8`, `b0984a74…508a`, `04fea03c…adfc`, `0x49f44a…5370`; exact `.130000 USDC`; Circle `.000016`, SPP `.000100`. | One completed private journey. |
| P2 `.500000` fragmented private | `0x92f3402f…d6b0a`, `0x7a28c8c7…d70e8`, `4a2f44ae…b417`, `3064bc01…c48b`, `ccb3d062…18fc`, `fb004811…25e1`, `b9be3240…c380`, `6087d46e…9f15`, `0x84a4c219…ba25`; exact `.500000`, gross `.500366`, Circle `.000064`. | Completed private journey, but strict cap failed by 2 raw units and the recipient was reused. |
| Standard `1.000000` | `0x6139bc59…2d1a`, `0x856203a0…0e35`, `0x33669c70…8a86`; gross `1.000075`, Circle `.000075`, exact merchant credit. | Completed public Standard journey. |
| Private-only `.490000` | `3ab2c316…7d11f`, `a870558a…9bfd`, `55f9f1d3…ba31`, `0xfaba5d75…27dd`; SPP `.000100`, exact `.490000`. | Completed private-only journey; note lineage not proven. |
| Fragmented Private #1 `1.200000` | `0x294e601d…057706`, `0xed7e0c09…1e5eb`, `0xdcf42532…673fb`, `0x3a46f2d4…39fd8`, `6b3d7fee…120f4`, `74f8aa29…9c98`, `2f4ab538…a677`, `c31336b1…866d`, `f519c973…a29ed`, `0x1d16ba7a…67a98`; gross `1.200431`, actual USDC fees `.000431`, exact merchant credit. | Completed corrected-cap private journey and live Ethereum Sepolia coverage. |
| Receive Client A / B | `0xbdf133c7…d602` → `61a04f0b…6f8a` → `2b053993…93f7`; `0x641c2f5a…c8c4` → `d41f5668…5b99` → `b3486563…7239`; `.200000` and `.300000` arrivals, `.000100` SPP fee each. | Two deposit graphs, not checkout-to-Vault acceptance. |
| XLM Gas Station `c68dc09` | `b0c81188…08cc` → `0x19050b25…96b`, exact `.000005 ETH`, actual `.9942448 XLM`; payment `0x468ee9c0…33ef`, exact `.250000 USDC`, `.00000128082647 ETH` gas. | Completed Arbitrum customer workflow. |
| XLM Gas Station `0c156a6` | `df03f8f8…565f` → `0xf3214937…97a4`, exact `.00001 tBNB`, actual `1.3961265 XLM`; transfer `0xefc62ee8…477e`, `.00000252 BNB` gas. | Completed BNB native workflow, not BNB USDC Pay/Receive. |
| USDC Gas Station `d5129b5` | `0xa20c0761…abba43`, `8e8764b9…4e079`, `0x99afae66…c1a328`, then `0xcbb63930…f5d0d9`; exact `.001000 USDC` collection and `.000005 ETH` delivery. | Completed limited custodial/non-atomic Testnet workflow. |
| Portable Vault | `5008e17e…66efa`; accepted at `839ea8e` / `portable-vault-withdrawal-accepted-2026-12-31`; `.0000010 USDC`, Horizon fee `9,813,235` stroops. | Accepted milestone; no three-run quota. |

Common route contracts: Base USDC
`0x036CbD53842c5426634e7929541eC2318f3dCF7e`, Arbitrum USDC
`0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d`, EVM TokenMessenger
`0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA`, MessageTransmitter
`0xE737e5cebeeba77EFE34d4AA090756590b1CE275`, Stellar USDC SAC
`CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`, and SPP pool
`CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX`. Gas Station
receiver/OApp addresses and the separate `3ccffed` / `375d799` contract proofs
remain in [`GAS_STATION_CUSTOMER_ACCEPTANCE.md`](GAS_STATION_CUSTOMER_ACCEPTANCE.md).

### Publication safety and priority

`29ea76f` is the safest application code state. Its focused lifecycle,
persistence, UI and TypeScript checks pass; recent recovery changes protect
fresh recalculation/reconnection paths, separately from the unresolved
historical orphan. The worktree also contains unrelated experimental source
changes, deleted experiments, research documents and compiled LayerZero
artifacts. No staged changes are present and the filename audit found no wallet,
seed, encrypted identity or private-key file to publish. Stage only reviewed
publication files after a final secret/content scan.

Next session priorities, in order:

1. Resolve genuine release blockers, without speculative Payment #2 repair.
2. Publish the verified code and documentation locally; do not push.
3. Complete high-priority Receive and Gas Station evidence only where feasible
   and explicitly authorized.
4. Finalize README, submission description, screenshots, rubric mapping,
   Stellar attribution and language/claims audit; reconcile stale counters in
   `SUBMISSION_EVIDENCE_AUDIT.md` with the ledger and capability matrix.
5. Verify deployment, separating HTTP availability from rendered and
   wallet-backed browser evidence.
6. Submit.

## Current milestone — production-style private receiving integration

The primary Receive surface is now request-first and locally wired to the
verified CCTP → Stellar forwarder → delegated SPP receiving runtime. It accepts
an amount, optional reference and Base/Arbitrum/Ethereum Sepolia sender network;
requires the existing SPP Vault; creates a fresh request-bound receiving G;
keeps the protected primary note owner separate; binds the payer account,
network and native Circle USDC contract read-only; and exposes wallet
authorization only through an explicit payer action. Request metadata and
public receipt hashes persist in `tacenda:receiving:requests:v1` and Activity;
source-burn recovery is resumable after refresh. No private key, passphrase,
wallet prompt, transaction, deployment or storage clear occurred.

Status is **PARTIAL** until browser inspection and a customer-authorized live
receipt are completed manually. Base/Arbitrum receiving have historical
verified evidence. Ethereum Sepolia is implemented and bounded read-only
compatible, but live receiving is not claimed. Use only `http://localhost:3001`
with the existing browser profile; never switch to `127.0.0.1` if that would
change the storage origin.

> The approved documentation package was committed as `a1061b5f5ead79377d32dc82964b9af4d4f4b364`. The submission tag is created on the following metadata-cleanup commit, which retains that package. The application source checkpoint being packaged is `2a7727bc46e60218a0812f6f73bc924e9c41406f`.

## Custom OApp deployment result — 2026-12-29

The separately authorized custom-OApp deployment milestone has now executed.
The deployed Stellar OApp is
`CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW`; the Arbitrum
Sepolia receiver is `0x370915a84465069bdC3F9E506dFE3BA95353f407`. Peer and
enforced-option configuration succeeded and was read back on both contracts.
The custom send passed the state-aware preflight (`21/21` tests), produced
GUID `0x5736c4c3b1978a243a9b16435c26aa18bc9cee6c89cd510494f91c34fd14c737`,
and reached the destination.

The primary custom native-drop transaction was
`0x7477f3764c2ed9315c6e3d413acc18e835c8fd5d814e6dfae9d8cf1e946de564`.
Independent block reads found a second successful Executor native-drop call,
`0xa742737912c41a4ebe79010374fcf94c537617a60e1ab3680d9300beecf7af47`,
which credited the same recipient a second `0.000005 ETH`. The receiver OApp
executed once, but the recipient ended at `0.000010 ETH` instead of the
requested exact `0.000005 ETH`. No resend or return transaction was attempted.
The exact ledger, fees and remaining budgets are in
[`custom-oapp-deployment-2026-12-29.md`](../poc/layerzero-gas-station/evidence/custom-oapp-deployment-2026-12-29.md).

The duplicate diagnosis is complete. The source packet contains one native-
drop option and the custom receiver executed once. Two independent successful
`Executor.nativeDrop` transactions used the same packet origin/nonce and the
same recipient/amount; the second Executor caller funded the additional
`0.000005 ETH`, and the Stellar sender incurred no second charge. This is an
upstream Executor job/retry duplicate, not Tacenda option construction. The
exact scheduler cause remains unavailable from public chain data. Delivery
accounting now reports message pending, native credit pending, exact, excess,
insufficient and failed states without automatic resend. Regression is
**21/21**. Exact native integration is **NO-GO**; no retest was broadcast. Full
diagnosis: [`duplicate-native-drop-diagnosis-2026-12-29.md`](../poc/layerzero-gas-station/evidence/duplicate-native-drop-diagnosis-2026-12-29.md).

## Native-value exactly-once investigation — 2026-12-29

Decision: **B — the `lzReceive(gas,value)` forwarding alternative is supported
and locally implemented, but it is not live-accepted yet**. The active
Executor contract permits both observed admin callers to invoke standalone
`nativeDrop` and does not consume a GUID/nonce before transferring, so that
path remains NO-GO for exact-amount integration. The revised isolated receiver
binds the trusted Stellar peer, GUID, recipient and exact payable `msg.value`,
then forwards the value atomically. Seven focused tests pass and the revised
artifact compiles. A read-only quote for the exact recipient/amount message
was `4,613,540` stroops; no transaction was broadcast.

The next step is not a general feasibility investigation: it is one approved,
fresh-recipient value-path retest using the existing Stellar OApp and current
LayerZero infrastructure where compatible. It must use a fresh quote and
state-aware preflight, contain no nativeDrop instruction, and fail acceptance
if the recipient receives anything other than exactly `5,000,000,000,000 wei`
once. Full evidence, hashes, Executor callers and official reporting channels
are in [`native-value-exact-once-investigation-2026-12-29.md`](../poc/layerzero-gas-station/evidence/native-value-exact-once-investigation-2026-12-29.md).

## Final gas-awareness acceptance — 2026-12-29

The local gas-awareness checkpoint is accepted as **EVM PASS / Stellar PARTIAL / browser PENDING**. `gasPreflight.ts` estimates the exact reviewed approval, CCTP burn and Standard merchant-transfer legs, includes Base L1 data fees, does not add a second Arbitrum L1 fee, aggregates a 20% reserve, excludes insufficient/unknown sources before allocation and rechecks before submission. Portfolio discovery now also reports classic Stellar XLM balance, reserve and available-after-reserve values, but it deliberately leaves payment readiness unknown until Soroban resource, SPP deposit/withdrawal and any future trustline/payout operation fees are estimated.

Read-only Testnet evidence used payer `0x532647B5E7a59F53f531e0e2ae793db96C2aff98` and Stellar account `GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKQYDNSJ2X2GGTOO64CNSPXAFX`: Base block `78198113`, `0.008996214852114739 ETH`, `7.941805 USDC`, allowance `0`, approval `56,240` gas and Base L1 fee `1,713,580` wei; the burn-only estimate reverted because the current allowance is zero. Arbitrum block `342218528`, `0.0099832161357715 ETH`, `18.797066 USDC`, allowance `0.617914 USDC`, and `119,144` gas for the reviewed burn; the historical `0.582086 USDC` debit is allowance-covered. Stellar ledger `6507567` reported `9,997.7455151 XLM`, `1.5000000 XLM` classic reserve and `9,996.2455151 XLM` available above that reserve. No transaction was submitted. The provider-failure path remains covered by the deterministic unknown-status regression; it does not treat malformed/failed RPC data as zero gas.

The remote baseline is unchanged: `HEAD` and the local tag dereference to `c4d82fc4c5816bd8af3960f89763baf2f08004b4`; `origin/main` is `2a7727bc46e60218a0812f6f73bc924e9c41406f` and is an ancestor; the remote `submission-baseline-2026-12-29` tag dereferences to the same `c4d82fc…`. The ten pre-existing staged experimental paths remain untouched. Current gas/docs work is not committed or deployed. The preserved browser profile and `http://localhost:3001` origin are required for final Portfolio/Pay/Vault/SPP/OPFS/extension/console/100%-75%-zoom acceptance; no HTTP result substitutes for that inspection.

The next recommended milestone is independently receiving with a fresh receiving G, distinct funded payer(s), explicit source-gas evidence, wallet authorization and complete CCTP → Stellar → SPP reconciliation. That milestone requires fresh approval; Receive implementation and transactions are not part of this checkpoint.

## 1. Product position and customer problem

Tacenda is an everyday crypto payment application that makes paying and receiving money easier and more private. It is designed for consumers, freelancers, remote workers and independent business owners, but those are customer segments rather than access restrictions.

It addresses two practical frustrations:

1. A customer may have enough money overall but be unable to spend it easily because balances are fragmented across supported blockchains.
2. A customer may need to pay or receive on a public blockchain without exposing more financial information than the payment requires.

The product surface is **Pay**, **Receive** and **Vault**. Pay discovers supported balances and prepares a public Standard or Stellar-settled private route. Receive demonstrates independent receiving identities through a controlled Testnet harness. Vault exposes the browser-local private-note state. Stellar is the settlement and privacy core, not a decorative chain integration.

## 2. Authoritative repository checkpoint

| Item | Current record | Qualification |
| --- | --- | --- |
| Branch | `milestone-receive-privately` | Local branch before the documentation commit. |
| Application source checkpoint | `2a7727bc46e60218a0812f6f73bc924e9c41406f` | Last committed application checkpoint; the current gas-awareness work is an uncommitted local worktree change. |
| Documentation package commit | `a1061b5f5ead79377d32dc82964b9af4d4f4b364` | Contains the approved README, evidence package and handoff content. |
| Submission tag | `submission-baseline-2026-12-29` | Must point to the final documentation commit. |
| Existing milestone tags | `milestone-7b-standard-payments-verified` → `e60e8bca4d90762df82cfeaab8bc0669acb4d3d1`; `pay-privately-fragmented-checkpoint-2026-12-27` → `7b2c27215e3d72d9afe78b419920deca63f20935`; `pay-privately-strict-allocation-final-2026-12-27` → `55e4f30b6a120ba7ca53dfd046da33a9c94b3534` | Historical milestone references; not replacements for the new baseline tag. |
| GitHub remote | `https://github.com/dalamaa/Tacenda.git` | Uses the existing `dalamaa` HTTPS account. |
| Last recorded GitHub state | `origin/main` at `2a7727bc…`; remote baseline tag dereferences to `c4d82fc…` | Read-only remote ref/tag check completed; no fetch, push or force operation was performed. |
| Verified Vercel deployment | [`EphNz6H1uh17Cy5up1anSwBj4QJJ`](https://vercel.com/lammics-9899/tacenda/EphNz6H1uh17Cy5up1anSwBj4QJJ) | Successful deployment record for the application checkpoint. |
| Public alias | [`https://tacenda-theta.vercel.app/`](https://tacenda-theta.vercel.app/) and [`/receive-test`](https://tacenda-theta.vercel.app/receive-test) | HTTP availability was recorded as 200 HTML; a public-browser wallet/Vault execution is not claimed. |

The documentation commit changes no application behavior. If Vercel rebuilds from that commit, the resulting deployment must not be described as freshly browser-verified merely because the build succeeds.

## 3. Verified capabilities and evidence labels

The complete capability inventory is in [`SUBMISSION_CAPABILITY_MATRIX.md`](SUBMISSION_CAPABILITY_MATRIX.md). The important handoff classifications are:

| Capability | Classification | Current evidence |
| --- | --- | --- |
| Wallet connectivity, provider selection, network detection and supported-balance discovery | IMPLEMENTED AND AUTOMATED-TEST VERIFIED | Source and focused wallet/Pay tests; current real extension session remains unverified. |
| Fragmented funding, strict allocation, adaptive planning, order preferences and fee accounting | IMPLEMENTED AND AUTOMATED-TEST VERIFIED | `dustSweep.ts`, CCTP/Pay tests and reviewed plans. Historical strict-cap payment failed by two raw units; corrected planner was not live-executed. |
| Standard public payments | LIVE VERIFIED | Historical `1.000000 USDC` payment; current deployed browser interaction unverified. |
| Circle CCTP transport | LIVE VERIFIED | Historical Base, Arbitrum and Stellar inbound/outbound burns, mints and Iris attestations. |
| Stellar Private Payments private settlement | LIVE VERIFIED for historical executions | P1, P2 and `.490000` private-only settlement records; current SPP browser/OPFS execution unverified. |
| Just-in-time private funding | IMPLEMENTED BUT LIVE UNVERIFIED | Current route orchestration exists; no current deployment end-to-end run is claimed. |
| Fresh payout identities | LIVE VERIFIED historically | P2 and `.490000` records show a payout signer distinct from the note owner. |
| Independent receiving identities | LIVE VERIFIED historically; UI is a CONTROLLED TESTNET HARNESS | Client A and Client B deposit records; invoice preview is unavailable. |
| Private note ownership and Vault holdings | IMPLEMENTED BUT LIVE UNVERIFIED | Browser-local encrypted state and delegated SPP account binding exist; the preserved browser state is not reproducible from the repository or Vercel. |
| Spending received private funds | INCOMPLETE | Receiving deposits and the `.490000` private-only spend are individually verified, but note-level lineage between them is not proven. |
| Progress, recovery, duplicate prevention and receipts | IMPLEMENTED AND AUTOMATED-TEST VERIFIED | Persisted stages, nonce checks, recovery tests and historical receipts; current public-wallet recovery is unverified. |
| Existing smart-account and fee-sponsorship path | IMPLEMENTED BUT LIVE UNVERIFIED | Adapter, Soroban authorization and fee-only relayer are present; live passkey/C-account authorization is not established. |
| Genuine invoice/muxed receiving | RESEARCHED FUTURE FEATURE | Synthetic/legacy helpers are not evidence; the current UI explicitly marks invoice preview unavailable. |
| Selective disclosure / global auditor / anonymity | RESEARCHED FUTURE FEATURE | No production capability or universal privacy guarantee. |

## 4. Historical transaction evidence

These are historical Testnet executions. They demonstrate what settled at the recorded milestone commits, not that the current Vercel browser was exercised. The full ledger, contract identifiers and explorer links are in [`SUBMISSION_TRANSACTION_LEDGER.md`](SUBMISSION_TRANSACTION_LEDGER.md).

### Private payment P1 — `.130000 USDC`

Arbitrum Sepolia source wallet `0x532647…ff98` → Stellar domain 27 → SPP → fresh payout identity → Base Sepolia merchant `0xbAf228…34fdA`.

- Inbound burn: [`0x891acb89…bb23`](https://sepolia.arbiscan.io/tx/0x891acb89a8de77e16fe59f7188dbf832f54da445b8d72e91fe3240044a42bb23), gross `0.130217`, Circle fee `0.000016`, net `0.130201`.
- Stellar forward: [`6bad974c…ce9d`](https://stellar.expert/explorer/testnet/tx/6bad974cf5024e4e383e48cb46ccaf5063fd788a25e03c179b1a8a4ec468ce9d).
- SPP deposit: [`d5d5cac1…d9f8`](https://stellar.expert/explorer/testnet/tx/d5d5cac19a114381acb09201ed033b732e7bbe81e59dbc915fd5901289f4d9f8), with `0.0001000` pool fee.
- SPP withdrawal: [`b0984a74…508a`](https://stellar.expert/explorer/testnet/tx/b0984a74be0d9cbb3851e91b2368368e7051a35c7ed89a63490f54ffdf9508a4).
- Outbound burn: [`04fea03c…adfc`](https://stellar.expert/explorer/testnet/tx/04fea03cd3bb0ca31e46c9a23119416030af6b6ac78220b0b0c53dc7a495adfc).
- Final Base mint: [`0x49f44a…5370`](https://sepolia.basescan.org/tx/0x49f44a507d4195b0a1ea01f945b33adbeb5678a9d0dc9262fbc965da48a95370), exact `0.130000 USDC`.

### Private payment P2 — `.500000 USDC`, fragmented sources

One connected wallet `0x532647…ff98` supplied Base Sepolia and Arbitrum Sepolia balances. Base burn [`0x92f3402f…d6b0a`](https://sepolia.basescan.org/tx/0x92f3402f0826d58358febead83f21d7601db317d84832bfd372a34f2facd6b0a) was `0.439991` gross; Arbitrum burn [`0x7a28c8c7…d70e8`](https://sepolia.arbiscan.io/tx/0x7a28c8c7690aa64137f71174085775bb3d67a3c5c04407d548a8449b3a6d70e8) was `0.060375` gross. Circle fees totaled `0.000064`; net Stellar arrival was `0.500302`.

The Stellar forwards were [`4a2f44ae…b417`](https://stellar.expert/explorer/testnet/tx/4a2f44ae79afb3803345f773a92206c93b3fde9c4c276defa56417854babd417) and [`3064bc…c48b`](https://stellar.expert/explorer/testnet/tx/3064bc017fcad4ae81f9881110aa2d174c6a195fc32f67ac090826ddaa3ec48b). SPP deposits were [`ccb3d062…18fc`](https://stellar.expert/explorer/testnet/tx/ccb3d0623ae7964eb9e266bff809b05fd62357209aaa5c003fbc0256c44818fc) and [`fb004811…25e1`](https://stellar.expert/explorer/testnet/tx/fb004811d2ab503c8f439daa1b554fa4964de52205fa62d5fe51f7aac28425e1). The private withdrawal was [`b9be3240…c380`](https://stellar.expert/explorer/testnet/tx/b9be324054e11da8beddb90e99b4fd5056dbc089dda0daa21a086c570bd2c380), outbound burn [`6087d46e…9f15`](https://stellar.expert/explorer/testnet/tx/6087d46ea8fd00ab2e921227df43c77b5d3f0f9c16924eda4385c99c51945f15), and final Base mint [`0x84a4c219…ba25`](https://sepolia.basescan.org/tx/0x84a4c219236ea27f9ae83753f2d87f8ab4ed9373d03ed9d46b153e5a7b19ba25), exact `0.500000 USDC`.

Important qualifications: the strict five-percent floor cap failed historically (`0.439989` cap versus reviewed `0.439990` and confirmed `0.439991`); the recipient was reused from the Standard route; this is one successful historical execution, not repeatability proof.

### Standard payment — `1.000000 USDC`

Arbitrum burn [`0x6139bc59…2d1a`](https://sepolia.arbiscan.io/tx/0x6139bc597234c91c94125203f2cbd654e25e239808f7607b28c56894f7b02d1a) was `0.582086` gross with `0.000075` Circle fee; Base mint [`0x856203a0…0e35`](https://sepolia.basescan.org/tx/0x856203a097909f55e623f25ed150607dbda32f1c6fe187dcd082c72350340e35) delivered `0.582011`; the same-chain contribution was `0.417989`; merchant transfer [`0x33669c70…8a86`](https://sepolia.basescan.org/tx/0x33669c70b60499c1666cb23fb0c6b5aaa54890bff9d26002723922b5b55b8a86) credited exactly `1.000000 USDC`. This route intentionally does not use SPP or private notes.

### Private-only spend — `.490000 USDC`

The historical browser snapshot reported `0.4998040 USDC`. SPP withdrawal [`3ab2c316…7d11f`](https://stellar.expert/explorer/testnet/tx/3ab2c316b460dcce15cb326808677f8d8e61b4791b99f13abe338ad16e17d11f) sent `.4900000` to fresh payout identity `GBX7A57…NL6U` and charged `.0001000` SPP fee. SAC allowance [`a870558a…9bfd`](https://stellar.expert/explorer/testnet/tx/a870558a4df7f95558a38f4cd031560a88469cb12cdb81c93b06f11e1c589bfd), outbound burn [`55f9f1d3…ba31`](https://stellar.expert/explorer/testnet/tx/55f9f1d39ac8b21a6ade2a1cba3f85f4e7af8aba5ed133905acf98fe701eba31), complete Iris attestation, and Base mint [`0xfaba5d75…27dd`](https://sepolia.basescan.org/tx/0xfaba5d75a3779472451c2b443be221cb90988151f366e6e62f54f92fc8ed27dd) prove exact `.490000 USDC` to `0x9AF147…0dB3f`. The source debit was `.4901000`; outbound CCTP fee was zero. This is separate verified evidence from the receiving deposits; note-level lineage is not proven.

### Receiving identities

- Client A: Base Sepolia burn [`0xbdf133c7…d602`](https://sepolia.basescan.org/tx/0xbdf133c75c5fa2caf25e2ae445b65a336e5c28d08942d91ef6740c270493d602), net `.200000`, receiving G `GCQTZT…XR7`, Stellar forward [`61a04f0b…6f8a`](https://stellar.expert/explorer/testnet/tx/61a04f0b56a338eecf10ceacadfcef2f675d576f0fc8e50326f21b21e4466f8a), SPP deposit [`2b053993…93f7`](https://stellar.expert/explorer/testnet/tx/2b053993577f14e83437645c5daf016ebdb08e93a4dca5846359266dd7f893f7).
- Client B: Arbitrum Sepolia burn [`0x641c2f5a…c8c4`](https://sepolia.arbiscan.io/tx/0x641c2f5a48c98f1cde9c2440d399381be2d7122dc1365bba7d71c61767dcc8c4), net `.300000`, receiving G `GD2XLL…74EB`, Stellar forward [`d41f5668…5b99`](https://stellar.expert/explorer/testnet/tx/d41f566885616efb107747ded43d04e300e47fc2133c58a264b98e2f2e445b99), SPP deposit [`b3486563…7239`](https://stellar.expert/explorer/testnet/tx/b348656361008721c36b4a08edf36687913820d7216d6ce5468bfcf3274d7239).

The expected two-note total was `.4998000`; the later local snapshot was `.4998040`, a `.0000040` difference. No claim is made that those exact notes funded the later `.490000` withdrawal.

## 5. Architecture and source map

| Boundary | Relevant implementation |
| --- | --- |
| Product shell and navigation | `frontend/src/app/page.tsx` |
| Pay lifecycle, review, recovery and immutable receipt | `frontend/src/components/SpendPrivatelyTab.tsx`, `frontend/src/lib/paymentReceiptAccounting.ts`, `frontend/src/lib/paymentGuards.mjs` |
| Receive surface and controlled harness | `frontend/src/components/ReceivePrivatelyTab.tsx`, `frontend/src/app/receive-test/page.tsx`, `frontend/src/lib/receivingRequest.ts` |
| Vault and private state | `frontend/src/components/SppVaultPanel.tsx`, `frontend/src/components/ConfidentialWalletPanel.tsx`, `frontend/src/lib/spp.ts`, `frontend/src/lib/confidentialWallet.ts` |
| CCTP route graph and execution | `frontend/src/lib/cctp.mjs`, `frontend/src/lib/cctp-runtime.ts`, `frontend/src/app/api/relayer/cctp-destination/route.ts` |
| Fragmented funding | `frontend/src/lib/dustSweep.ts`, `frontend/src/lib/cctp-runtime.ts` |
| Managed receiving and payout identities | `frontend/src/lib/payoutIdentity.ts` |
| Smart-account and sponsorship boundary | `frontend/src/lib/smartAccountAdapter.ts`, `frontend/src/app/api/relayer/smart-account/route.ts` |
| Browser persistence and recovery | `frontend/src/lib/confidentialWallet.ts`, `frontend/src/lib/walletPersistence.ts`, `frontend/src/lib/payoutIdentity.ts` |
| Legacy route boundary | `frontend/src/app/api/pay/route.ts` returns HTTP 410; it is not a fallback execution path. |

Current route: supported native USDC on Base Sepolia or Arbitrum Sepolia → official Circle CCTP → Stellar Testnet → SPP/private state or Standard destination → optional CCTP destination settlement. Stellar domain is 27; supported contract and pool identifiers are recorded in [`SUBMISSION_TRANSACTION_LEDGER.md`](SUBMISSION_TRANSACTION_LEDGER.md).

Historical and abandoned approaches must remain separate from current implementation: the old custom `private_shield` route, synthetic burner/address helpers, fake proof/hash helpers, and legacy API endpoints are not current privacy evidence or execution paths. The OpenZeppelin Confidential Tokens foundation is also a separate isolated foundation flow; it must not be conflated with Stellar Private Payments.

## 6. Why Stellar is indispensable

Tacenda credits upstream work accurately. Stellar Private Payments comes from the pinned `stellar-private-payments@0.5.0` implementation; the confidential-token foundation uses the pinned Confidential Tokens SDK and OpenZeppelin v0.8.0 contracts; Circle provides CCTP. Tacenda’s original contribution is the customer-facing orchestration and safety boundary: supported-route discovery, exact raw-unit allocation, CCTP/SPP sequencing, encrypted identity roles, independent receiving signer binding, payout separation, recovery checkpoints, duplicate prevention, immutable receipts and evidence reconciliation.

Stellar is indispensable to the distinctive private route because it supplies the SPP pool/note state, delegated receiving and payout identity boundaries, Soroban confidential-token foundation, Stellar CCTP ingress/egress and the settlement records joined in the receipt. Removing Stellar leaves a useful public Standard payment and perhaps generic EVM balance aggregation, but it removes Tacenda’s verified private settlement, private-note ownership, receiving delegation and observed payout separation. It does not make Tacenda’s current privacy claims universal or unlinkable.

## 7. Payment, allocation, authorization and recovery boundaries

- Payment amounts must be positive six-decimal values. Invalid or incomplete amounts clear stale quotes and allocations and fail closed.
- Planning uses integer raw units, explicit CCTP/SPP fees, gross-up, source caps and a reviewed immutable binding. The customer sees source legs, gross debit, fees and destination amount.
- Strict allocation is implemented and tested but the historical P2 transaction failed its cap by two raw units. Adaptive allocation is implemented and tested but has no live execution evidence.
- The connected wallet authorizes its own source approvals, burns and public transfers. Relayers are fee/gas infrastructure only; they do not hold customer principal.
- SPP deposits/withdrawals use encrypted note ownership and delegated receiving/payout signer roles. A fresh payout identity may sign the outbound CCTP burn without being the original note owner.
- Progress checkpoints persist submitted, observed, attestation, deposit, withdrawal, settlement and recovery stages. CCTP nonce checks and exact-once history prevent duplicate destination settlement/receipts.
- Recovery resumes a confirmed stage and rechecks persisted payer/provider/amount context. It does not currently revalidate the entire remaining native-gas budget before continuation.
- Smart-account and sponsorship paths are existing, fee-only Soroban infrastructure. They are not evidence of a live passkey deployment unless explicitly reproduced.

## 8. Privacy, storage and security boundaries

Protected or reduced exposure:

- SPP private notes and confidential holdings are not plain public balances.
- Receiving identities can be separate from the primary note owner.
- Payout identities can be fresh and separate from the note owner.
- Browser-local encrypted identity/note records use the existing encrypted storage boundary; no seed, private key or recovery secret belongs in the repository.
- Payment records preserve transaction-scoped evidence and recovery stages rather than claiming a global auditor or anonymity service.

Still public or correlatable:

- Funding wallet relationships, public addresses, chain/domain, transaction timing, amounts, CCTP burns/mints, Stellar pool activity, payout/receiving account activity and merchant history.
- Historical wallet graph contamination can link reused recipients or prior funding relationships.
- Amount and timing matching can create deterministic or probabilistic correlation even when note balances and transfer amounts are private.
- Complete anonymity, universal unlinkability, production readiness, seed-phrase-only recovery and cross-device recovery are not demonstrated.

Preservation rules for the next conversation: use the existing `http://localhost:3001` origin; do not clear cookies, localStorage, OPFS, encrypted identities, notes, payment records or wallet credentials; do not recreate private accounts; do not switch origin to Vercel when inspecting local Vault state. Vercel has a separate origin and cannot see the local private holdings.

## 9. Gas-awareness audit and Gemini research status

The supported EVM customer-paid path now has a locally implemented, read-only native-gas quote/reserve check bound to the reviewed plan. It aggregates approval, burn and Standard merchant-transfer legs, includes Base L1 data fees, avoids Arbitrum L1 double-counting, fails closed on unknown RPC reads, excludes blocked sources before allocation and rechecks before execution. The portfolio also computes classic Stellar XLM available above the account reserve; Soroban resource fees, SPP fees, future trustline/payout requirements and full route-wide Stellar readiness remain partial. The destination CCTP relayer retains its own gas check. Browser verification remains pending. See [`SUBMISSION_GAS_AUDIT.md`](SUBMISSION_GAS_AUDIT.md).

No Gemini research artifact was found in the repository or current supporting documentation during this handoff audit. Therefore no Gemini statement is treated as a verified fact. Any future Gemini-derived suggestion about gas, intent settlement, refuelling, additional networks, invoice design or private recovery must be labeled an untested proposal until it has source evidence, a zero-cost Testnet route, focused tests and a complete reconciliation graph.

## 10. Known bugs, limitations and incomplete features

- Clean-profile browser verification of the pinned SPP SDK, generated WASM/worker runtime and `AbortError` status remains outstanding.
- Current Vercel wallet, OPFS, Vault unlock, note synchronization and extension behavior are not independently verified.
- The invoice preview is unavailable; `/receive-test` is a controlled Testnet harness, not a general invoice product.
- Receiving deposits and the later private-only spend do not have proven note-level lineage.
- Historical strict allocation failed; corrected planner tests do not retroactively fix that transaction.
- EVM gas awareness is locally implemented and read-only-live-probed for the supported customer-paid legs; classic Stellar reserve discovery is implemented, but Stellar resource-fee/SPP/payout readiness and generic sponsorship remain partial, and browser verification is pending.
- Smart-account registration, passkey ceremony and live C-account authorization remain environment-dependent/unverified.
- Browser-local encrypted recovery is not portable or cross-device demonstrated.
- Selective disclosure, global auditor views, mainnet, unsupported networks/assets, XLM gas refuelling and production compliance are deferred.

## 11. Relevant tests and safe commands

Run from `frontend/` with one Tacenda server only:

```sh
npm install
npm run dev                 # use frontend/scripts/dev-single.sh; port 3001
npx tsc --noEmit
npm run test:pay
npm run test:cctp
npm run test:dust
npm run test:spp
npm run test:smart-account
npm run test:external-wallet
npm run build               # stop dev gracefully first; never share .next
```

Run Soroban tests from `contracts/` with the offline toolchain:

```sh
cargo test --offline
```

These commands do not authorize transactions. Do not run a wallet flow, deployment, new transaction or mainnet operation without fresh explicit approval.

## 12. Unrelated staged changes — do not modify

The following were already staged before documentation packaging and are outside the approved submission package:

- `.gitignore`
- `contracts/src/lib.rs`
- `contracts/src/payment_intent_boundary.rs`
- `contracts/test_snapshots/payment_intent_boundary/tests/experiment_records_the_amount_binding_gap_explicitly.1.json`
- `contracts/test_snapshots/payment_intent_boundary/tests/one_owner_auth_reaches_nested_confidential_operation_without_repeated_customer_auth.1.json`
- `contracts/test_snapshots/payment_intent_boundary/tests/owner_can_still_call_the_token_directly_if_the_owner_retains_the_balance.1.json`
- `frontend/scripts/confidential-admission-regression.test.mjs`
- `frontend/scripts/external-wallet-regression.test.mjs`
- `frontend/scripts/smart-account-adapter.test.mjs`
- `frontend/src/app/api/relayer/confidential-admission/route.ts`

Do not use `git add .`, `git commit -a`, broad formatting, contract tests that rewrite snapshots, or any command that clears/rebuilds browser state. The documentation commit must use an explicit path list and leave these paths staged.

## 13. Next milestone and explicit deferrals

The authorized milestone **gas-aware portfolio discovery, payment preflight and funding allocation** is complete locally and remains uncommitted/unpublished. Classic Stellar reserve discovery is now included, but operation-specific resource fees remain open. The next safe work requires a fresh authorization: independent receiving with a fresh receiving G and distinct funded payer(s), followed by a bounded Stellar resource-fee/sponsorship decision only if receiving evidence requires it. Do not expand routes or chains.

Explicitly deferred until separately approved and verified:

- New application features outside gas-aware preflight/allocation.
- Mainnet or funded transactions.
- New chains/assets/bridges, including Solana, BNB, Tron, generic USDT or XLM refuelling.
- Genuine invoice/muxed receiving and selective disclosure.
- Portable or seed-phrase-only recovery.
- Generic Stellar fee sponsorship, complete Stellar resource-fee/SPP/payout preflight and browser verification.
- Contract deployments, custom cryptography, mandatory payment controllers, persistent spending policies and application-level restrictions on a customer spending their own funds.

## 14. Handoff acceptance checklist

- [ ] Confirm final documentation commit SHA and `submission-baseline-2026-12-29` points to it.
- [ ] Confirm the docs-only push succeeded on `milestone-receive-privately`; do not push unrelated staged changes.
- [ ] Confirm staged paths after the push remain exactly the 10 unrelated paths listed above.
- [ ] Treat the public README as product/evidence documentation; keep internal scoring only in the supporting rubric document.
- [ ] Before any browser work, preserve the localhost origin and inspect existing storage without resetting it.
- [ ] Keep historical Testnet transaction evidence separate from current-deployment verification.
- [ ] Do not initiate a transaction, deployment or feature implementation during handoff review.

## Latest Gas Station checkpoint — revised native-value path — 2026-12-29

Decision B is now live-verified on Testnet. The existing Stellar OApp was
reused with revised receiver
`0xac83db8225735b98fbaaefe8a4d69c66cab55bbe`. Finalized source transaction:
`958b02b6b1658b4ed842bad64c6c48c7fba13771e1e6da6fc0e04f6f2c938bb4`.
LayerZero GUID:
`0xf2267a450a124a62e62603accd3b61e1d5a1e1d2f8cb76bcc7e3fea6bda049eb`.
Destination transaction:
`0x8c847cf896dfb9fad0a18f49897e877c53e2e50ffcad3c5790d9b7e325c38e85`.

The fresh recipient moved from zero to exactly `0.000005 ETH`, the receiver
consumed the GUID once, and six observations over 30 seconds found no second
credit. LayerZero reports `nativeDrop = N/A`; the historical nativeDrop proof
remains exact-amount/exactly-once **FAIL**.

Actual incremental spend was `0.4783912 XLM`, leaving `34.2912387 XLM`.
Conservative all-in Arbitrum movement including recipient credit and Executor
gas was `0.000077013560646 ETH`, leaving `0.000024779429354 ETH`. Focused
tests are 7/7, compilation passes, and state-aware preflight remains 21/21.
Test B remains pending. See
[`poc/layerzero-gas-station/evidence/native-value-exact-once-deployment-2026-12-29.md`](poc/layerzero-gas-station/evidence/native-value-exact-once-deployment-2026-12-29.md).

The original custom `nativeDrop` exact-amount and exactly-once proof remains
**FAIL** because upstream Executor behavior duplicated the native credit; the
revised native-value path is **PASS** with exactly `0.000005 ETH` received
once. Mainnet economics are unverified. Frontend integration has **not
started**. Test B is **PENDING** and non-blocking. Public Gas Station
transactions require a customer-controlled public Stellar funding identity;
protected SPP identities must never fund them.

Checkpoint commands:

```sh
npm run compile:evm --prefix poc/layerzero-gas-station
(cd poc/layerzero-gas-station/contracts/evm && forge test --use solc --offline -vv)
npm run test:preflight --prefix poc/layerzero-gas-station
git diff --check
```
