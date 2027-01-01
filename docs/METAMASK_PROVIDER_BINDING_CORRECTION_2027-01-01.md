# MetaMask Account 2 provider-binding correction — 2027-01-01

Status: **LOCALLY VERIFIED THROUGH THE FIRST METAMASK TRANSACTION PROMPT;
NO APPROVAL OR BURN SUBMITTED**.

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
