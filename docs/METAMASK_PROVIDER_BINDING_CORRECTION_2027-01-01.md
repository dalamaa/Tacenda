# MetaMask Account 2 provider-binding correction — 2027-01-01

Status: **HISTORICAL CHECKPOINT — SUPERSEDED BY RECEIVE #1 FINAL ACCEPTANCE**.

This provider-binding checkpoint predates the preserved Receive #1 completion.
The final request, arrival and shielding evidence are in
[`RECEIVE_1_ACCEPTANCE_2027-01-01.md`](RECEIVE_1_ACCEPTANCE_2027-01-01.md). The
correction remains part of the source history; its earlier “no burn submitted”
status is not the current Receive status.

## Scope preserved

This correction was limited to the independent Receive #1 payer checkout. The
existing request, receiver identity, unlocked recipient Vault and browser
storage were preserved.

- Request ID: `receive-909d3dff-f5a7-41d4-80a9-bfc4f3f3f680`
- Requested arrival: `0.050000 USDC`
- Source route: Base Sepolia native USDC
- Request-bound Stellar destination:
  `GDGP7TZ4PS3ANGQ7IN3BFLHOPOI6K2K7YMIEZF2K3WEGD2WSH52YSXTM`
- Expected payer debit / maximum allowance: `0.050006 USDC`
- Expected Vault credit after the existing receive path: `0.0499000 USDC`

## Correction

`frontend/src/lib/evmWalletDiscovery.ts` now treats EIP-6963 provider metadata
as the authoritative identity when it is available. A provider is selected as
MetaMask only when its EIP-6963 `name`/`rdns` identifies MetaMask; a Rabby or
other provider that exposes `isMetaMask: true` for compatibility cannot satisfy
that selection. If EIP-6963 is present but no explicit MetaMask provider is
announced, selection fails closed instead of falling through to the injected
compatibility object. Legacy `window.ethereum.isMetaMask` remains only as a
fallback when EIP-6963 discovery is unavailable.

The selected discovery key is now carried from review through validation and
execution in `ReceivingCheckout`. The existing `stableIdentityEqual` and
`brandEqual` provider-change safety check remains active; no check was removed
or bypassed.

## Browser and read-only evidence

The preserved independent Chrome checkout was refreshed and exercised through
review and validation. MetaMask Account 2 remained selected throughout:

`0xbAf228755E5D97112F6EfBf79E03d179eE534fdA`

At `2027-01-01T05:34:02.656Z`, a read-only Base Sepolia RPC snapshot at block
`0x4ba0136` reported:

| Check | Result |
| --- | --- |
| Chain ID | `0x14a34` / Base Sepolia |
| ETH balance | `0.000500` ETH |
| Native USDC balance | `0.059974` USDC |
| USDC allowance to Circle TokenMessenger | `0.000000` USDC / `0` units |
| Pending nonce | `0x1` |
| Native USDC | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| Circle TokenMessenger | `0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA` |

The checkout displayed the same address and balance, the request destination
remained the request-bound G address above, and validation succeeded without a
signature. The first MetaMask prompt was then opened and left pending. It
displayed:

- Account 2
- Base Sepolia Testnet
- exact spending cap `0.050006 USDC`
- spender `0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA` (MetaMask truncates the
  middle of the displayed value; the configured address is the canonical
  value above)
- token `0x036CbD53842c5426634e7929541eC2318f3dCF7e`
- request origin `localhost:3001`

The app progress state says `Authorize the exact 0.050006 USDC allowance on
Base Sepolia.` The prompt is the approval boundary. `Confirm` has not been
clicked, so no approval hash, allowance change or burn exists.

## Deterministic burn plan verified without signing

The application’s current CCTP builder was evaluated locally with the reviewed
values; it did not access a wallet or submit a transaction:

- source domain: `6` (Base)
- destination domain: `27` (Stellar)
- burn function: `depositForBurnWithHook`
- amount: `50006` USDC base units (`0.050006 USDC`)
- maximum CCTP fee: `6` base units (`0.000006 USDC`)
- minimum finality threshold: `1000` (Fast)
- mint recipient and destination caller: Stellar CCTP forwarder bytes32 derived
  from `CA66Q2WFBND6V4UEB7RD4SAXSVIWMD6RA4X3U32ELVFGXV5PJK4T4VSZ`
- hook recipient: the request-bound Stellar destination above
- burn target: the Base Sepolia Circle TokenMessenger above

The burn remains unsubmitted. The next prompt, if the customer confirms the
exact allowance, will be the separate CCTP burn authorization and is outside
this checkpoint.

## Approval finalized and burn boundary — 2027-01-01

The customer authorized the exact approval. Independent Base Sepolia RPC
reconciliation found the finalized transaction
`0xbc2c7f90ae7cfa8c7ca1702231b62640b903437993607fc85cd0d65efd9f7bdc` in
block `0x4ba0939` (`2027-01-01T05:40:53Z`), receipt status `0x1`, with an
Approval event for owner `0xbAf228755E5D97112F6EfBf79E03d179eE534fdA`, the
configured Circle TokenMessenger spender and exactly `50006` raw units. The
receipt used `0x35383` gas at effective price `0x5b8d81`, an actual fee of
`1307922217987 wei` (`0.000001307922217987 ETH`).

At read-only snapshot `2027-01-01T05:49:38.815Z`, the payer had
`0.059974 USDC`, `0.000500 ETH`, and exact allowance `0.050006 USDC`.
Checkout validation was rerun after the chain state finalized; the earlier
zero-allowance error was stale and no second approval was requested.

At `2027-01-01T05:54:08.166Z`, the application and local CCTP builder agreed
on the pending burn: Base domain `6` to Stellar domain `27`,
`depositForBurnWithHook`, amount `50006` (`0.050006 USDC`), max fee `6`
(`0.000006 USDC`), Fast threshold `1000`, forwarder
`CA66Q2WFBND6V4UEB7RD4SAXSVIWMD6RA4X3U32ELVFGXV5PJK4T4VSZ` represented as
both mint recipient and destination caller, and hook recipient
`GDGP7TZ4PS3ANGQ7IN3BFLHOPOI6K2K7YMIEZF2K3WEGD2WSH52YSXTM` bound to request
`receive-909d3dff-f5a7-41d4-80a9-bfc4f3f3f680`. The read-only execution gas
estimate was `0x1e1ab` at `0x5b8d80` wei (`0.000000739842 ETH` before any
Base L1 data-fee component). MetaMask shows this customer prompt as paid by
MetaMask and includes smart-account activation.

At this historical checkpoint, the valid MetaMask burn prompt was open and no
burn had been confirmed. That statement is superseded by the final Receive #1
acceptance record; the later existing burn, arrival and shielding hashes are
listed there.

## Focused verification

The affected tests passed **29/29**:

```text
node --test scripts/wallet-connection-regression.test.mjs \
  scripts/receive-balance-regression.test.mjs \
  scripts/receive-request-regression.test.mjs
```

`npx tsc --noEmit` passed, and `git diff --check` passed. No full regression
suite was rerun. The MetaMask prompt remains open for explicit customer
intervention; the exact requested action is to approve only the displayed
`0.050006 USDC` allowance to the Circle TokenMessenger on Base Sepolia, after
independently confirming the account, network, token and spender. Do not
approve a larger or unlimited amount.

## Burn failure reconciliation and fail-closed correction — 2027-01-01

The customer confirmed the burn prompt, but MetaMask reported failure. The
application showed `The payment checkout could not continue.` No transaction
hash was returned or retained.

Read-only evidence:

- At `2027-01-01T06:06:23.271Z`, Base Sepolia chain `0x14a34` still reported
  payer nonce `0x1`, pending nonce `0x1`, `0.059974 USDC`, `0.000500 ETH`, and
  exact allowance `0.050006 USDC`.
- The payer account code was
  `0xef010063c0c19a282a1b52b07dd5a65b58948a07dae32b`, an EIP-7702 delegation
  to MetaMask Delegator implementation
  `0x63c0c19a282a1b52b07dd5a65b58948a07dae32b`.
- At `2027-01-01T06:10:52.119Z`, a 10,000-block scan found no new
  `DepositForBurn` for the payer and no duplicate approval. There is no burn
  receipt, CCTP message or attestation.
- At `2027-01-01T06:11:17.863Z`, the request-bound Stellar address had zero
  USDC and no payment beyond account/trustline setup. No shielding or Vault
  credit occurred.
- The exact burn calldata returned `0x` under `eth_call` and gas estimation
  succeeded (`0x1e1ab`), so the public CCTP contract does not reproduce a
  revert for the reviewed payload.

This classifies the failure as MetaMask delegated-account/sponsored-execution
rejection before broadcast. The exact raw wallet/RPC message is unavailable
after the old UI reduced the cross-realm provider error to the generic text;
the application correction now preserves structured message, code and hash
details when the provider supplies them.

`ReceivingCheckout.tsx` now detects EIP-7702 delegation during read-only
validation, tells the customer to restore ordinary EOA execution for the same
network, clears validation after authorization failure, and pauses retry until
the unchanged request and allowance are revalidated. The existing approval is
therefore reusable; no second approval is requested. Focused receive/provider/
CCTP checks passed `39/39`, TypeScript passed, and no full regression suite was
rerun. No storage, identity, request, Vault or wallet configuration was
changed by Tacenda.

## EIP-7702 reassessment and Receive execution correction — 2027-01-01

The prior conclusion that delegation made ordinary EOA execution unavailable
was too strong and is superseded. Tacenda did not retain the raw wallet error,
and an `ef0100` code prefix is delegation state, not proof of the rejected
operation's cause.

Fresh state at `2027-01-01T06:41:20.819Z`: Account 2
`0xbAf228755E5D97112F6EfBf79E03d179eE534fdA`; Base Sepolia USDC `59974`
(`0.059974`), ETH `499812319927468` wei, allowance `50006` (`0.050006`),
latest/pending nonce `0x3`, and chain-head code `0x`. Type-4 transaction
`0xfb57036f2d29677958def3d19c6e62d0e50e8485645238b654598b9dc3561044`
cleared the prior delegation and is not a burn. No payer-bound
`DepositForBurn`, Circle message/attestation, Stellar USDC, shielding or Vault
credit exists.

The earlier approval hash is not plain EOA-shaped: its sender is
`0xb01caea8c6c47bbf4f4b4c5080ca642043359c2e`, target is
`0xdb9b1e94b5b69df7e401ddbede43491141047db3`, and its calldata contains the
Account 2 approval. This confirms wallet-side smart-account execution for
that approval, but not that delegation caused the failed burn. Prior evidence
is mixed: Base Receive Client A succeeded through a type-2 wrapper; Arbitrum
Receive Client B succeeded as a type-2 direct hook call; private and Standard
Pay burns succeeded as direct type-0 calls. The hook itself is proven.

The concrete application difference is that Standard CCTP performs
`eth_call` and `eth_estimateGas` through the bound provider immediately before
the burn prompt, while Receive lacked that final simulation. Both use explicit
provider discovery/binding, account/network safeguards, exact allowance checks
and ordinary `eth_sendTransaction` with `{ from, to, data, value: "0x0" }`;
Tacenda invokes no `wallet_sendCalls`, EIP-4337 or sponsorship API. The
correction removes the blanket delegation guard and adds the same final
Receive simulation. Structured wallet/RPC errors and hashes remain visible,
and a real failure still pauses retry until the request, wallet and network
are revalidated.

With Account 2 as `from`, the corrected exact burn passes read-only simulation
at `2027-01-01T06:45:09.192Z`: `eth_call = 0x`, gas `0x1e1ab`, selector
`0x779b432d`, amount `50006`, destination domain `27`, max fee `6`, Fast
threshold `1000`. Focused verification passed `39/39`, TypeScript and diff
checks passed. The existing browser view was visually inspected with the
original request and Account 2 preserved; no wallet change, approval or burn
was made. Next customer action: **Connect wallet and review**, then
**Validate payment without signing**. Stop at the next valid burn prompt; do
not authorize a smart-account upgrade or another approval.
