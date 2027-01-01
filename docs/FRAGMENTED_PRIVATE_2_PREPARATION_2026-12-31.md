# Fragmented Private Payment #2 — Read-only Preparation

Date: 2026-12-31
Status: Prepared only. No wallet authorization, signature, broadcast, approval, burn, deposit or withdrawal was submitted during this preparation.

## Customer workflow

- Environment: Live Testnet
- Settlement: Private through the existing Stellar confidential flow
- Customer amount: `0.500000 USDC`
- Destination: Arbitrum Sepolia
- Proposed merchant: `0xC50E5C1B7f5915F96852e50Eb6Ad52C8880A475A`
- Merchant control: fresh local EVM test wallet in the Git-ignored `poc/layerzero-gas-station/.wallet/custom-oapp-recipient.json` file. No browser wallet profile was involved or verified for this address, and no key material is recorded here.
- Funding wallet: `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`
- Funding sources: Base Sepolia and Arbitrum Sepolia only
- Excluded sources: Ethereum Sepolia and the existing Private Vault balance
- Funding policy: smallest balance first, strict 5% per-source ceiling, adaptive increase disabled

The proposed merchant is distinct from the funding wallet and the documented private-payment recipients. It is an EOA with zero Arbitrum Sepolia USDC at the read-only check and no deployed contract code.

## Read-only network state

| Source | USDC balance | Native balance | Existing Circle allowance | 5% gross ceiling |
| --- | ---: | ---: | ---: | ---: |
| Base Sepolia | `7.544715 USDC` | `0.008995306382712954 ETH` | `0 USDC` | `0.377235 USDC` |
| Arbitrum Sepolia | `18.545966 USDC` | `0.009879203982587000 ETH` | `0.617914 USDC` | `0.927298 USDC` |

Current Circle Fast inbound quote: `1.3 bps` for both Base Sepolia and Arbitrum Sepolia to Stellar. The private outbound quote to Arbitrum Sepolia is `0 bps` on the current Standard-finality quote.

## Exact integer-unit plan

The existing smallest-fragment-first planner requires `500100` confidential USDC units: `500000` for the customer amount plus `100` for the SPP withdrawal fee reserve.

| Source | Gross debit | Circle fee | Net contribution after deposit reserve | 5% check |
| --- | ---: | ---: | ---: | --- |
| Base Sepolia | `377235` (`0.377235 USDC`) | `49` | `377086` | exactly at the `377235` cap |
| Arbitrum Sepolia | `123130` (`0.123130 USDC`) | `16` | `123014` | below the `927298` cap |
| Total | `500365` (`0.500365 USDC`) | `65` (`0.000065 USDC`) | `500100` | within both source caps |

Additional SPP reserves are `100` units (`0.000100 USDC`) for each source deposit and `100` units (`0.000100 USDC`) for the private withdrawal. Total protocol-fee reserve is `365` units (`0.000365 USDC`), including the Circle source fees. The planned private withdrawal therefore delivers exactly `0.500000 USDC` to the Arbitrum merchant.

## Allowances and gas

- Base requires one exact approval for `377235` USDC units to Circle TokenMessenger `0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA`. The read-only approval gas estimate was `56240` at `6000000 wei`, or `337440000000 wei` (`0.00000033744 ETH`). The Base burn estimate is intentionally deferred because the current zero allowance makes pre-approval `eth_estimateGas` revert. It must be freshly estimated only after the approval is confirmed and the allowance is re-read on-chain.
- Arbitrum allowance `617914` units is already greater than the required `123130` units, so no approval should be requested. The corrected read-only burn estimate was `123039` gas at `20000000 wei`, or `2460780000000 wei` (`0.00000246078 ETH`). It must still be refreshed in the live review before authorization.
- Native balances are sufficient for the displayed read-only estimates. Final gas and quote freshness must be checked again immediately before each authorization.

Expected EVM wallet stages are one Base approval followed by one Base burn, and one Arbitrum burn. Tacenda's existing Stellar/SPP authorization stages remain part of the private flow; their exact prompts must be followed from the live review rather than inferred from this preparation note.

## Ethereum residual allowance revocation

Ethereum Sepolia still has exactly `0.496659 USDC` allowance from the funding wallet to Circle TokenMessenger:

- Token: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`
- Owner: `0x532647B5E7a59F53f531e0e2ae793db96C2aff98`
- Spender: `0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA`
- Prepared method: `approve(spender, 0)`
- Read-only gas estimate: `40036`
- Read-only native fee estimate: `14893392 wei`

The zero-allowance transaction is prepared for separate explicit authorization only. It was not signed or submitted and is not part of Payment #2.

## UI and verification status

The focused density correction covers Pay, Receive, Vault, Activity, Gas Station and wallet-asset/header surfaces. It uses compact component dimensions at desktop breakpoints while retaining larger mobile controls, viewport-bounded scrollable review dialogs, and persistent action areas. The UI workflow source assertion was updated to cover the new `100dvh - 24px` mobile and `100dvh - 32px` desktop bounds.

Passed focused checks:

- `npx tsc --noEmit --incremental false`
- `npm run test:payment-ux` — 3/3
- `npm run test:pay` — 6/6
- `npm run test:ui-workflow` — 11/11
- `npm run test:gas-preflight` — 10/10
- `npm run test:receipt` — 2/2
- `git diff --check`

Rendered 100% browser inspection of the new edits remains pending because the available headless Brave screenshot path previously failed at the macOS compositor layer. No browser screenshot is claimed as proof for these latest edits; the live page should be inspected at 1440×900 and 100% zoom before final visual acceptance.

## Next authorized action

Open the existing local app, configure the stated Payment #2 values, and review the live plan. Do not start payment until the refreshed review shows the same merchant, sources, exact allocations, approval requirement, allowance state, fees and gas checks. Any approval, burn or Stellar authorization still requires separate explicit authorization.
