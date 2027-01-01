# Gas Station — Final Customer Acceptance Checkpoint

Checkpoint date: 2026-12-30
Branch: `checkpoint/arbitrum-customer-acceptance-2026-12-30`
Classification: **PASS — XLM-funded native routes and limited USDC-funded Arbitrum acceptance complete**

## Customer-language boundary

Tacenda separates the asset the customer uses to pay from the infrastructure
that funds delivery, the transport protocol and the native gas received:

1. **Customer-funded XLM:** the customer authorizes XLM from a Stellar wallet.
2. **Customer-funded USDC:** the customer authorizes a bounded USDC charge; the
   relayer collects USDC and the Stellar treasury funds delivery with XLM.

Both branches use the same Stellar-funded cross-chain gas delivery through
LayerZero. LayerZero is transport, not the Stellar privacy layer. Native ETH on
Arbitrum or native tBNB on BNB is what the destination customer receives. The
USDC branch therefore does not require the customer to hold XLM or USDC on
Stellar, although the service-controlled treasury does use XLM. The USDC
collection/delivery boundary is custodial, non-atomic and Testnet-only.

The XLM-funded Arbitrum workflow is reconciled below, including source,
delivery, GUID consumption and the subsequent `0.250000 USDC` payment. The
bounded USDC-funded Arbitrum workflow is reconciled in
[`GASLESS_USDC_IMPLEMENTATION_2026-12-30.md`](GASLESS_USDC_IMPLEMENTATION_2026-12-30.md):
the customer charge is [`0xa20c0761…abba43`](https://sepolia.arbiscan.io/tx/0xa20c0761cf5f7c5c02b1f3945d4ccedb5a5a844183b46a39e9bc70b9deabba43),
the Stellar source is [`8e8764b9…a4e079`](https://stellar.expert/explorer/testnet/tx/8e8764b9461d7b5ed47ec4a355fda11288a47e3b88be396623726b04a8a4e079),
and the exact native delivery is [`0x99afae66…c1a328`](https://sepolia.arbiscan.io/tx/0x99afae6629306b0fe6d1ed0a5289818f68c116b452d165f1e4ca0fc5a5c1a328).

## BNB customer acceptance — PASS — 2026-12-30

The ordinary customer BNB acceptance is independently reconciled and complete.
No second refill was initiated.

### Customer-funded refill reconciliation

- Stellar source transaction: [`df03f8f861cad31ff7d537f5c7318e9ac63b9ac8b98879df95569dd4ee7565f0`](https://stellar.expert/explorer/testnet/tx/df03f8f861cad31ff7d537f5c7318e9ac63b9ac8b98879df95569dd4ee7565f0), successful in ledger `6530127`, source `GBYKY6SZVDJGNTJ7P6UVY3JI3AE3S7QMH6L5PK36RDQ3RLXFY2HBLJWM`, sequence `28029081127747586`.
- LayerZero GUID: `0xe46e725ced1056e32c1843c65e6450a43d9208ce9d4432af3b38557399d08125`.
- BNB destination transaction: [`0xf3214937ece7ac874ddadcb94dd86a6425212508e8a94ad2f366c38db8ad97a4`](https://testnet.bscscan.com/tx/0xf3214937ece7ac874ddadcb94dd86a6425212508e8a94ad2f366c38db8ad97a4), successful in block `151583369`.
- Recipient `0x41ffcd1ec27bb20cdac68e0973720c8cb23d0605` increased from `0` to `10000000000000` wei: exact `0.00001 tBNB`.
- Receiver `0x370915a84465069bdC3F9E506dFE3BA95353f407` retained `0` BNB after delivery.
- Exactly one matching receiver event and destination transaction were found for the GUID in the bounded destination log scan; `consumedGuid(bytes32)` returned `true`. No duplicate destination delivery or duplicate source transaction was found. Stellar account history contains the source transaction once at the reviewed sequence, and Tacenda did not automatically resend it.

### XLM expenditure reconciliation

The source event carried a LayerZero native fee of `13,936,976` stroops
(`1.3936976 XLM`), consisting of executor `4,638,390` stroops
(`0.4638390 XLM`) and DVN `9,298,586` stroops (`0.9298586 XLM`). Stellar
charged `24,289` stroops (`0.0024289 XLM`): `0.0019569` non-refundable,
`0.000462` refundable and `0.0000100` minimum operation fee.

Therefore actual customer expenditure was `1.3961265 XLM`. The reviewed
maximum was `1.3966862 XLM`, leaving `0.0005597 XLM` unused. The maximum was
not exceeded.

### Rate-limit failure and recovery behavior

The initial browser state was `submitted` and displayed `BNB Chain Testnet RPC
failed: limit exceeded` because the configured BNB endpoint rejected the
destination `eth_getLogs` request. The application did **not** self-heal.

Codex made a targeted code fix before reconciliation: BNB destination reads now
use `https://bsc-testnet-rpc.publicnode.com`, and BNB log inspection is bounded
to a `9,000`-block lookback so the public endpoint accepts the query. The
customer then manually refreshed the page and reopened the existing
transaction. The persisted active receipt was loaded and normal read-only
reconciliation produced the confirmation modal. No transaction status, local
receipt, balance or success state was manually edited or inserted. The modal
was produced from the successful Stellar source, matching BNB event, exact
recipient balance delta and consumed GUID.

This recovery mechanism can resume a persisted receipt when the configured
reconciliation endpoint and bounded query are available. A future temporary
RPC outage or rate limit still requires a reachable endpoint and a manual
refresh/reopen; automatic endpoint failover, automatic retry and automatic
resend are not demonstrated and must not be claimed.

### Activity and presentation evidence

Activity accessibility is **PASS**: all three completed records were visible in
the Activity view after selecting `View receipt`. The existing evidence is
preserved in the user-provided screenshot
`/Users/michaeltemmy/Desktop/Screenshot 2026-12-30 at 18.22.02.png`.

The final terminology cleanup is implemented in the Activity and Gas Station
surfaces: completed refills display **Refill completed**, native amounts use
human-readable `ETH`/`tBNB` units, and customer-facing storage wording no
longer says “browser origin.” Expandable technical details retain the exact
integer amount and internal status, including `exact-native-credit-received`.

### Subsequent customer-authorized native transfer

After the refill, the customer approved a single native transfer from
`0x41ffcd1ec27bb20cdac68e0973720c8cb23d0605` to the existing merchant EOA
`0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4` on **BNB Chain Testnet** (chain
`97`). The reviewed amount was `0.000001 BNB`; the read-only estimate was
`21,000` gas at `0.1` gwei, or `0.0000021 BNB`, for an estimated total debit of
`0.0000031 BNB`. The customer authorized it in OKX; Tacenda did not sign on
the customer’s behalf.

The mined transaction is
[`0xefc62ee831fc45ae983665204318579d03ae255ad5bd731465612a6028f8477e`](https://testnet.bscscan.com/tx/0xefc62ee831fc45ae983665204318579d03ae255ad5bd731465612a6028f8477e),
successful in block `151590366`, with `21,000` gas used at an effective gas
price of `0.12` gwei. Actual network fee was `2,520,000,000,000` wei
(`0.00000252 BNB`); total customer debit was `0.00000352 BNB`. The merchant
balance increased exactly `0.000001 BNB`, from zero to
`1,000,000,000,000` wei. The customer balance reconciled from
`0.00001 BNB` to `0.00000648 BNB`.

### Preserved screenshots

The customer-provided visual evidence remains outside the repository and was
not moved or modified: `17.34.56`, `17.38.38`, `17.42.24`, `17.43.11`,
`17.57.10`, `18.22.02`, `18.34.30`, `18.35.53` and `18.38.05` screenshots on
the Desktop. They show wallet setup, the BNB refill review and authorization,
the rate-limit state, the genuine confirmation modal, Activity, and the OKX
native-transfer authorization.

Acceptance result: **PASS**. No mainnet transaction, real-money expenditure,
new refill, or unrelated change was made.

## Scope

This checkpoint covers the already verified native Gas Station routes and links
the separately reconciled limited USDC-funded route:

- Stellar Testnet EID `40600` → Arbitrum Sepolia EID `40231`, native ETH.
- Stellar Testnet EID `40600` → BNB Chain Testnet EID `40102`, native tBNB.
- Bounded USDC authorization/collection → Stellar treasury XLM source → Arbitrum Sepolia native ETH; see [`GASLESS_USDC_IMPLEMENTATION_2026-12-30.md`](GASLESS_USDC_IMPLEMENTATION_2026-12-30.md) for the customer charge, treasury debit, delivery and subsequent Standard payment.

Solana remains deferred and disabled in the typed route registry. No Solana
toolchain, program, NEAR integration or mainnet transaction was started. BNB
stablecoin Pay/Receive is not enabled by this native-gas route.

## Evidence already complete

Both destination contracts use the verified payable native-value path. The
receiver validates the trusted peer and exact native value, consumes the GUID,
forwards atomically to the requested recipient and retains no application
liquidity. The browser adapter uses a fresh quote, state-aware Soroban
simulation, classic XLM reserve check, reviewed-envelope binding and explicit
Freighter signing. It signs the reviewed prepared envelope directly within its
validity window, persists an active receipt, resumes read-only delivery
inspection after refresh, and never automatically resends.

Existing contract-level evidence:

- Arbitrum exact native-value proof: source
  `958b02b6b1658b4ed842bad64c6c48c7fba13771e1e6da6fc0e04f6f2c938bb4`, GUID
  `0xf2267a450a124a62e62603accd3b61e1d5a1e1d2f8cb76bcc7e3fea6bda049eb`,
  destination
  `0x8c847cf896dfb9fad0a18f49897e877c53e2e50ffcad3c5790d9b7e325c38e85`.
  Fresh recipient delta: exactly `0.000005 ETH` once; GUID consumed.
- BNB exact native-value proof: source
  `8de9896d053809a48a3c8ca818f0160eb5738961fc3102ef9bf65eb77f5e41e0`, GUID
  `0x32a34d55f35fd0c683dd95a18bbfd90344e9882ed0ade7a82b72861017c835a2`,
  destination
  `0xaffdb920131ae311df351a82f7881a7235906ac0a66f3fed81173c51ce9ed1fd`.
  Fresh recipient delta: exactly `0.000005 BNB` once; GUID consumed.

These are protocol/deployment proofs, not ordinary-customer browser evidence.

## Manual acceptance session — initial read-only wallet inventory

The following public RPC reads were performed before any browser connection or
authorization:

| Address / role | Network | Read-only balance | Decision |
|---|---|---:|---|
| `GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5` | Stellar Testnet | `19,945.9613652 XLM`; 0 subentries; approximately `19,944.9613652 XLM` above the 1-XLM classic reserve | Exclude: deployment account |
| `GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX` | Stellar Testnet | `9,997.7455151 XLM`; 1 subentry; approximately `9,996.2455151 XLM` above the 1.5-XLM classic reserve | Exclude: protected SPP identity |
| `GBYKY6SZVDJGNTJ7P6UVY3JI3AE3S7QMH6L5PK36RDQ3RLXFY2HBLJWM` | Stellar Testnet | `10,000.0000000 XLM`; 0 subentries; approximately `9,999.0000000 XLM` above the 1-XLM classic reserve; no USDC balance or trustline | **Selected ordinary Varial customer** |
| `0x532647B5E7a59F53f531e0e2ae793db96C2aff98` | Arbitrum Sepolia (`421614`) | `0.0099832161357715 ETH`; `18.797066 USDC` | Exclude: not zero native gas |
| `0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50` | Arbitrum Sepolia (`421614`) | `0.00040895 ETH`; `0 USDC` | Exclude: previously used and not zero |
| `0x2d9a5e22BEE64e74881da7772282Da569639eF72` | BNB Testnet (`97`) | `0.0008628164 tBNB` | Exclude: deployment account |
| `0xF2dfdF1EaFa5926860a42B0C16C79341D9c73194` | BNB Testnet (`97`) | `0.000005 tBNB` | Exclude: already funded proof recipient |

The selected ordinary customer account is
`GBYKY6SZVDJGNTJ7P6UVY3JI3AE3S7QMH6L5PK36RDQ3RLXFY2HBLJWM`, connected through
Varial/Freighter in the existing Chrome profile. This replaces the previous
Stellar customer candidate; use only this address for the acceptance run.
No seed, private key or browser storage was read.

Friendbot funding is verified read-only by successful Horizon transaction
`0af5488b0108bb933c2fdbc3e598c12dc93196ba348b33b91ba0dc7d1eb2d607` in ledger
`6526029`, whose `create_account` operation funded this address with exactly
`10,000.0000000 XLM`. The current account response reports zero subentries,
zero sponsoring/sponsored entries and only a native XLM balance. Therefore the
USDC balance is `0` and no USDC trustline is present. With the current Testnet
classic base reserve of `0.5 XLM`, its required reserve is `1.0000000 XLM` and
spendable XLM above reserve is `9,999.0000000 XLM`. The Horizon root response
does not expose `base_reserve_in_stroops`; the reserve figure is explicitly
derived from the current protocol constant, not claimed as a returned Horizon
field.

The fresh OKX customer EOA was checked read-only on Arbitrum Sepolia before
funding: `0x41ffcd1ec27bb20cdac68e0973720c8cb23d0605`, chain ID `421614`,
ETH `0 wei`, native Circle USDC `0` raw units, and account code `0x`. This is
the accepted zero-native-balance destination for the Arbitrum contextual run.

The user-confirmed USDC funding was reconciled read-only afterward. Native
Circle USDC contract `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d` reported
`250000` raw units (`0.250000 USDC`) for the fresh account, while ETH remained
`0 wei`. The matching successful `Transfer` event was in transaction
`0x199e0a16e5f4101b6832b2c6bf92cc11c7bacefbf1233e77b909a496bbfd7e38`, from
the documented funded sender `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`,
with receipt status `0x1`. The recipient account remains an EOA (`eth_getCode`
returned `0x`).

For the Standard Pay acceptance, the existing merchant wallet is intentionally
reused rather than creating an unnecessary address:
`0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4`. Read-only Arbitrum Sepolia
verification reports chain ID `421614`, native Circle USDC contract
`0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d`, initial merchant USDC `0` raw
units (`0.000000 USDC`), ETH `0 wei`, and account code `0x`. The post-settlement
acceptance condition is therefore merchant USDC exactly `250000` raw units,
with an exact increase of `0.250000 USDC`.

## Local acceptance evidence

The following checks pass against the current worktree:

- Gas Station integration regression: `11/11`.
- Route capability matrix: `4/4`.
- Gas preflight: `6/6`.
- UI workflow: `8/8`.
- External wallet boundary: `4/4`.
- Pay regression: `6/6`.
- Receipt accounting: `2/2`.

The checks cover route-specific EIDs/receivers/assets/presets, ordinary
Freighter signer selection, protected SPP identity rejection, reviewed
prepared-envelope validation, exact recipient/amount/GUID reconciliation,
persistent active recovery, exact-once history and disabled automatic resend.
TypeScript and the guarded production build pass. `git diff --check` also
passes. The single Next.js server was restored on port `3001` after the build.

The local app responds with HTTP 200 at
[`http://localhost:3001`](http://localhost:3001). This is an HTTP health check;
it is not rendered browser evidence.

## Arbitrum quote blocker — diagnosed and fixed locally

During the manual acceptance attempt, `quote_gas_drop` succeeded read-only for
the ordinary customer account, the reviewed Arbitrum recipient and the
Emergency `0.000005 ETH` amount. The subsequent exact `send_gas_drop`
simulation failed before any authorization. Full Soroban diagnostics identified
the existing source OApp `CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW`
and reported `send_gas_drop` → `UnreachableCodeReached`; no LayerZero receiver,
peer or destination operation ran.

The cause was an adapter encoding mismatch. The deployed Stellar
`MessagingFee` contract type declares `native_fee` and `zro_fee` as `i128`, but
the frontend had encoded both as `u128`. A read-only CLI-built envelope with
the identical source account, recipient, payload, value-bearing options and
quoted fee encoded `i128` and simulated successfully. The adapter now uses
`i128` for both fields and includes decoded Soroban diagnostic events in
simulation failures. The corrected frontend-shaped simulation succeeded with
no error, four state changes and `minResourceFee` `65104` stroops. No wallet
signature, source transaction or destination delivery was created during this
diagnosis. The next browser action is a fresh quote in the existing modal.

The next quote attempt then failed at reserve discovery with `Stellar Testnet
base reserve is unknown`. This was not an account, network or unit-conversion
failure: the live account response still reports `10,000.0000000 XLM`, but
Horizon 30’s root response no longer includes `base_reserve_in_stroops`. The
latest closed-ledger collection does include the authoritative value. The
adapter now reads `/ledgers?order=desc&limit=1` and validates its
`base_reserve_in_stroops` field before calculating the account reserve.
Read-only validation returned ledger `6527814`, base reserve `5,000,000`
stroops, required reserve `10,000,000` stroops and spendable balance
`99,990,000,000` stroops (`9,999 XLM`). Missing or malformed ledger metadata
still stops the quote. No transaction was signed or broadcast.

## Reviewed-envelope authorization blocker — diagnosed and fixed locally

The first authorization click after a successful fresh quote stopped with
`The LayerZero quote or Soroban envelope changed`. The submit path had created
another read-only quote and compared the full fingerprint. Two live
preparations of the same ordinary customer source, Arbitrum recipient and
Emergency amount preserved the source sequence, LayerZero native fee,
destination EID, OApp/function, recipient/amount payload, options, fee-map
arguments and Soroban footprint. They differed in normal preparation metadata:
the latest ledger advanced, the 180-second time bound was regenerated and the
Soroban resource fee moved from `65,720` to `65,724` stroops. The total Stellar
fee and envelope hash therefore changed by four stroops.

This was not a reason to discard the customer's reviewed transaction, and the
resource fee is not treated as ignorable: it remains part of the exact maximum
XLM binding. The adapter now validates the reviewed prepared XDR directly
within the 60-second quote window. It rechecks the source and unchanged account
sequence, time bound, source OApp, `send_gas_drop` function, destination EID,
recipient/amount payload, options, LayerZero fee map, Soroban resource fee,
inclusion fee and maximum authorized expenditure. After Freighter signs, the
returned transaction's unsigned body must equal the reviewed body before any
submission. No fee is silently increased, no alternate provider is used and
no automatic resend is enabled. No customer signature or source transaction
has been created by this diagnosis; the next browser action is a fresh quote
followed by one explicit authorization.

## Required browser acceptance

Use the existing browser profile and the exact origin
[`http://localhost:3001`](http://localhost:3001). Do not clear localStorage,
OPFS, cookies, encrypted identities, payment records or wallet credentials.
Do not use the protected SPP note owner, deployment account or a server signer.

### Arbitrum contextual acceptance

1. Connect the ordinary customer Freighter Stellar Testnet G-account and a
   fresh customer-controlled Arbitrum Sepolia wallet with zero ETH. The Stellar
   account must have enough spendable XLM above reserve for a fresh quote.
2. Use a fresh small USDC balance and fresh merchant recipient; do not drain a
   previously documented wallet to manufacture a gas shortfall.
3. Start a Standard USDC payment, confirm the operation-scoped native-gas
   preflight reports insufficient/unknown ETH, and open the contextual Refuel
   action.
4. Confirm the panel retains the Pay draft, shows Arbitrum/ETH and the reviewed
   recipient, obtains a fresh quote and state-aware simulation, and displays
   expected and maximum XLM expenditure.
5. Explicitly authorize through Freighter. Record the Stellar source hash,
   GUID, Arbitrum destination hash, receiver event, consumed GUID, recipient
   initial/final balance and exact balance delta.
6. Refresh the page without clearing storage. Confirm the receipt remains
   contextual and recoverable, then use `Refresh delivery` only. Confirm no
   automatic resend occurs and the completed receipt is recorded once.
7. Return to Pay, refresh gas readiness, explicitly authorize the original
   reviewed payment and verify the fresh merchant settlement. Do not treat the
   refill alone as proof of the complete Pay journey.

### BNB standalone customer acceptance

BNB stablecoin Pay/Receive is intentionally unsupported, so this acceptance is
the standalone native-gas workflow rather than a BNB stablecoin payment.

1. Keep the same ordinary Freighter-controlled Stellar account boundary and use
   a fresh customer-controlled BNB Chain Testnet wallet with exactly zero tBNB.
2. Select BNB Chain Testnet, confirm the tBNB asset and BNB-specific Emergency,
   Small reserve or Custom amount, and obtain a fresh quote/simulation.
3. Explicitly authorize through Freighter. Record the same source, GUID,
   destination, event, consumption and balance evidence as Arbitrum.
4. Refresh without clearing storage, inspect the persisted route-specific
   receipt, use read-only `Refresh delivery`, and verify one exact completed
   history item with no automatic resend.
5. Confirm Arbitrum remains unchanged and no BNB stablecoin Pay/Receive control
   appears as supported.

## Historical pre-reconciliation browser checkpoint — superseded

The following table is retained as a dated checkpoint from before the later
ordinary-customer Arbitrum and BNB acceptance evidence above was reconciled.
It is not the current route classification. The current classification is the
**PASS** stated at the top of this document: XLM-funded Arbitrum and BNB native
routes plus bounded-USDC Arbitrum acceptance are complete within the recorded
Testnet scope.

| Route | Protocol/native delivery | Local workflow | Ordinary customer/browser | Status |
|---|---|---|---|---|
| Arbitrum Sepolia | Exact native-value proof, GUID consumed | Automated pass | Freighter + contextual Pay + rendered browser pending at this checkpoint | **PARTIAL — historical** |
| BNB Chain Testnet | Exact native-value proof, GUID consumed | Automated pass | Freighter + standalone browser pending at this checkpoint | **PARTIAL — historical** |
| Combined milestone | Existing routes preserved | Local checks pass | Browser session/customer authorization unavailable at this checkpoint | **PARTIAL — historical** |

At that historical checkpoint, portable encrypted Vault recovery had **not
started**. It was the next milestone only after the browser acceptance steps
were completed and recorded; no Vault, Receive or payment architecture changes
belonged in that checkpoint. Later Vault recovery evidence is documented
separately and does not change this preserved chronology.

## Repeated authorization error — confirmed XDR type mismatch

The later `The reviewed Gas Station contract call changed` error was reproduced
without signing or broadcasting. The decoded reviewed Soroban operation was:

- contract address type: `scAddressTypeContract` (`ScAddress`);
- function: `send_gas_drop`;
- arguments: five values, each byte-for-byte equal to the expected source
  address, destination EID, recipient/amount payload, value-bearing options and
  `MessagingFee` map.

The validator incorrectly compared the operation's `ScAddress` against
`new Address(sourceOApp).toScVal()`, which is an `scvAddress` argument wrapper.
Those XDR values are semantically related but different union types, so the
comparison rejected every otherwise valid reviewed call. The comparison now
uses `new Address(sourceOApp).toScAddress()` and continues exact `ScVal` XDR
comparison for all contract arguments. Recipient, amount, source, route,
function and contract drift still fail closed.

Fee authorization is now bounded rather than requiring expected and maximum to
be equal at validation time. Quote components must reconcile, the displayed
maximum must cover expected expenditure, and the actual transaction total must
remain at or below that maximum. The quote builder currently sets maximum equal
to expected because the reviewed prepared XDR is signed directly, LayerZero's
native fee is an exact contract argument, and no safe arbitrary overpayment or
default 1% allowance has been established. No extra XLM is silently authorized;
the bounded validator is ready for a future explicitly quoted cap if protocol
semantics justify one.

Regression coverage is now Gas Station `11/11`, including the live
ScAddress/ScVal serialization failure, exact argument binding, security-field
drift and expenditure above the displayed maximum. TypeScript, route tests and
`git diff --check` pass. No customer signature, source transaction or
destination delivery has been created by this diagnosis.

## Integrated quote-to-signing audit — confirmed fee-source mismatch

The repeated `The reviewed Gas Station expenditure exceeds the displayed
maximum` error was not resolved by freshness because quote preparation and
authorization used different resource-fee sources. The quote used the earlier
Soroban `simulateTransaction.minResourceFee`; authorization inspected the
resource fee embedded in the later `prepareTransaction` envelope. Those values
can differ by a few stroops as Soroban prepares a current transaction. With an
exact expected=max quote, rejecting the difference was correct and prevented an
unpriced customer debit.

The pipeline now has one authoritative expenditure calculation based on the
final unsigned envelope:

`LayerZero native fee + ZRO fee + prepared Soroban resource fee + inclusion fee`

The raw Stellar transaction fee must equal `prepared resource fee + inclusion
fee`. This prevents double-counting, rounding drift and unit confusion. The
same calculated total populates expected expenditure and maximum authorized
expenditure, is checked during reviewed-envelope validation and remains bound
when the wallet's signed body is compared before broadcast.

The live read-only end-to-end regression prepared a fresh Testnet envelope at
ledger `6528729` and passed the complete pre-signing validator:

| Component | Stroops |
|---|---:|
| LayerZero native fee | 4,613,540 |
| ZRO fee | 0 |
| Prepared Soroban resource fee | 67,496 |
| Inclusion fee | 100 |
| Calculated expenditure | 4,681,136 |
| Displayed maximum | 4,681,136 |
| Difference | 0 |

The regression reached the signing boundary without invoking a wallet and did
not broadcast. It rejected changed recipient, amount, source, route contract
and expenditure above the maximum. An explicitly larger maximum is accepted
only when the actual prepared envelope remains within it; no arbitrary 1%
allowance is enabled.

## Ordinary-customer Arbitrum refill — browser evidence reconciled — 2026-12-30

The customer-funded refill completed through the real browser workflow using
the ordinary Varial/Freighter account
`GBYKY6SZVDJGNTJ7P6UVY3JI3AE3S7QMH6L5PK36RDQ3RLXFY2HBLJWM` and the OKX
destination `0x41ffcd1ec27bb20cdac68e0973720c8cb23d0605`. The user-provided
browser screenshots show the successful source, exact delivery, receiver event,
consumed GUID and preserved `$0.25` Pay draft. The following public RPC reads
independently reconcile that evidence; no resend was issued.

| Evidence | Result |
|---|---|
| Stellar source | `b0c81188236624c1cc3ad965f1c1cf74afae6ccfbf1d32a9756ff713a7408cc2`, successful, ledger `6529092` |
| LayerZero GUID | `0x13fc682e2a51df3153defe90deb1170c2c6d02f72d3d3199205266690c344b9e` from the source `gs_sent` event |
| Arbitrum delivery | `0x19050b255dc7e2d769afc176c12a1649fc83a8b253d16cbfec695bee82996b96`, receipt status `0x1` |
| Receiver event | One `GasStationReceived` event for this GUID, receiver `0xac83db8225735b98fbaaefe8a4d69c66cab55bbe`, recipient and amount matched |
| Recipient delta | `0` → `5,000,000,000,000 wei` (`0.000005 ETH`) exactly |
| Receiver retained balance | `0 wei` after delivery |
| GUID state | `consumedGuid(GUID) == true`; no second event or credit for this GUID |

The source transaction's public Horizon effects show the LayerZero native fee
debited from the customer as `4,613,540` stroops (`0.4613540 XLM`). Its
`fee_charged` was `5,328,908` stroops; subtracting the `100`-stroop inclusion
fee gives an actual Soroban resource fee of `5,328,808` stroops. Actual XLM
expenditure was therefore:

`4,613,540 + 5,328,808 + 100 = 9,942,448 stroops = 0.9942448 XLM`.

The displayed/authorized maximum of `1.0735956 XLM` was not an additional
delivery or duplicate charge. The source envelope carried `max_fee = 6,122,416`
stroops, consisting of a `6,122,316`-stroop resource-fee cap plus the
`100`-stroop inclusion fee. Thus the maximum reconciles exactly as:

`4,613,540 + 6,122,316 + 100 = 10,735,956 stroops = 1.0735956 XLM`.

The unused headroom was `793,508` stroops (`0.0793508 XLM`); it was not
charged. The increase from the earlier approximately `0.4680425 XLM` display
was entirely in the prepared Soroban fee cap, not in the native ETH amount or
the LayerZero delivery amount. The final prepared envelope is authoritative;
Soroban's resource-fee cap can vary with the live preparation/fee market, while
the executed `fee_charged` remained lower. Mainnet economics are not implied.

The remaining `Insufficient network gas` message after returning to Pay was a
confirmed stale pre-refill eligibility entry. The verified refill refreshed the
portfolio, but the Pay component retained the earlier `insufficient` result;
that result filtered Arbitrum out before `Review payment` could invoke a new
gas check. The fix clears only that operation-scoped gas/preflight state when
the customer selects `Return to Pay`, preserving the draft and wallet bindings.
The next explicit `Review payment` now performs a fresh read-only gas check and
restores Arbitrum to the allocation.

## Ordinary-customer Arbitrum merchant settlement — PASS — 2026-12-30

The original `$0.25` Standard Pay draft was resumed after the verified refill
and authorized through the connected OKX wallet. Independent public Arbitrum
Sepolia reads confirm:

| Evidence | Result |
|---|---|
| Settlement transaction | `0x468ee9c02e5eb130a415b348264103999a869474bb271af6581b281d594033ef` |
| Receipt | Status `0x1`; native Circle USDC contract `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d` |
| Sender | `0x41ffcd1ec27bb20cdac68e0973720c8cb23d0605` |
| Merchant | `0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4` |
| Merchant delta | `0` → `250000` raw units = exactly `0.250000 USDC` |
| Customer USDC | `0` after settlement |
| Actual ETH gas | `1,280,826,470,000 wei` = `0.00000128082647 ETH` |
| Customer ETH | `5,000,000,000,000` → `3,719,173,530,000 wei` |

No additional refill or resend was initiated. The ordinary-customer Arbitrum
contextual Pay milestone is therefore **PASS**: Varial authorized the XLM
refill, exact native ETH delivery was reconciled, the original draft was
preserved, OKX authorized the merchant transfer, and the merchant received
the exact requested amount.

## Transaction feedback correction — 2026-12-30

The reported `$0.00` reset was a UI lifecycle defect, not a settlement failure.
The completion path archived the receipt correctly but immediately cleared the
active completed payment before rendering any success state. A shared
`TransactionConfirmationModal` now keeps verified outcomes visible until the
customer explicitly chooses `View receipt` or `Done`. It includes the amount,
asset, recipient, destination, payment type, available fee data, explorer
links and expandable technical details. `View receipt` opens Activity; `Done`
then returns to a clean Pay composer. Activity remains the durable source for
completed and recoverable receipts across refresh.

The shared surface is used by Standard/Private Pay and Vault withdrawal via
the Pay completion boundary, verified Receive shielding, and verified
Gas Station exact-native delivery. Pending and failed operations remain in
their recoverable progress states and are not presented as success. Regression
coverage is transaction-feedback `4/4`; directly affected Pay, UI, receipt,
Receive, Gas Station and CCTP suites, TypeScript, production build, local
health and diff checks passed.
