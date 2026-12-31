# Tacenda Mobile Compatibility Audit — 2026-12-31

## Scope

This is a final product-polish audit of the existing web application. It does
not add a mobile app, wallet integration or storage architecture. The rendered
checks used the single local Tacenda server at `http://127.0.0.1:3001`, an
isolated temporary Chrome profile and a 900px-tall viewport at 360px, 390px and
430px widths.

The temporary browser was not a physical phone and did not contain a wallet
extension, wallet account, encrypted Vault or customer credentials. No wallet
prompt, signature, Testnet transaction or financial state change occurred.

## Responsive layout result

**REAL AND VERIFIED — isolated rendered browser viewport.** After the narrow
responsive fixes, the document and body scroll widths stayed within the target
viewport at all three widths for Pay, Receive, Vault and Activity. The Pay form
previously measured 454px wide at each target width; the grid item now shrinks
to the available content width. The connected-wallet signer rows received the
same `min-w-0` containment after the simulator pass exposed a 20px overflow at
360px.

| Surface | 360px | 390px | 430px | Evidence |
| --- | --- | --- | --- | --- |
| Pay | PASS | PASS | PASS | [360](screenshots/mobile-render-360-pay-2026-12-31.png), [390](screenshots/mobile-render-390-pay-2026-12-31.png), [430](screenshots/mobile-render-430-pay-2026-12-31.png) |
| Receive | PASS | PASS | PASS | [360](screenshots/mobile-render-360-receive-2026-12-31.png); same viewport measurements at 390/430 |
| Private Vault | PASS | PASS | PASS | [360](screenshots/mobile-render-360-vault-2026-12-31.png); same viewport measurements at 390/430 |
| Activity | PASS | PASS | PASS | [360](screenshots/mobile-render-360-activity-2026-12-31.png); same viewport measurements at 390/430 |
| Wallet picker | PASS | PASS | PASS | [360](screenshots/mobile-render-360-wallet-picker-2026-12-31.png) |
| Gas Station | PASS in isolated Demo Simulator | NOT RUN | NOT RUN | [360 simulator render](screenshots/mobile-render-360-gas-station-simulator-2026-12-31.png) |

The small compatibility changes are limited to header wrapping, shrinkable
Pay/grid items, connected-wallet row containment and a scrollable wallet
picker. The bottom mobile navigation remains present and reachable. The
confirmation modal already has a bounded height and internal scrolling in
`TransactionConfirmationModal`; a populated confirmation modal was not
rendered in this audit.

## MetaMask Mobile assessment

**IMPLEMENTED BUT UNVERIFIED on an actual mobile wallet.** The existing source
supports the standard EIP-1193 boundary and explicit provider binding:

- EIP-6963 announcements are requested and `window.ethereum` / provider-list
  fallbacks are inspected in `evmWalletDiscovery.ts`.
- The selected provider and account are rebound before execution; the source
  uses `eth_accounts`, `eth_requestAccounts`, `wallet_switchEthereumChain` and
  `eth_sendTransaction` for the EVM payment boundary.
- The gasless USDC flow uses `eth_signTypedData_v4`, checks the returned
  signature shape and recovers the signer before collection.

The isolated Chrome profile had no MetaMask Mobile bridge or wallet account, so
these capabilities were not proven in the MetaMask Mobile in-app browser. No
claim is made for Safari/Chrome mobile outside a browser context that actually
injects the selected provider, nor for mobile transaction execution.

## Browser portability and Vault recovery

**IMPLEMENTED BUT UNVERIFIED on a physical mobile device.** The pinned
`stellar-private-payments@0.5.0` path depends on browser WebAssembly, same-origin
worker assets, encrypted OPFS storage and the response headers that enable the
browser proving environment. Tacenda also keeps application identity records in
origin-scoped encrypted storage and keeps smart-account/WebAuthn state in its
own browser-origin layers. There is no mobile-specific fallback or cross-origin
storage migration.

**REAL AND VERIFIED on an isolated desktop browser.** The accepted Brave
reconstruction imported the encrypted SPP identity backup, synchronized
historical Stellar Testnet state and recovered the private balance and notes;
the original Chrome profile remained untouched. That evidence demonstrates
portable recovery to a compatible desktop browser, not physical-device
portability, MetaMask Mobile compatibility or Mainnet readiness.

## Customer and ecosystem benefit

Financial portability means a customer is not permanently tied to one browser
profile or one device for access to the protected Stellar balance: an encrypted
identity backup can support recovery in a compatible browser, while the private
note owner and public payout signer remain separate. This is an ecosystem
opportunity for Stellar-centered applications to preserve customer control
across browser environments without exposing the original wallet relationship.

It is not a claim that Tacenda is mobile-ready, Mainnet-ready, universally
portable, or an anonymity system. Physical-device recovery, mobile wallet
connectivity, mobile typed-data authorization and mobile Testnet execution
remain **NOT TESTED**.
