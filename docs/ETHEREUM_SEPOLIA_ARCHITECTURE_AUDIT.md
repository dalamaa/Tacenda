# Ethereum Sepolia architecture audit — 2026-12-29

Status: **PARTIAL — implementation and bounded read-only compatibility checks pass; live customer execution and browser acceptance remain pending.**

This milestone adds Ethereum Sepolia as a customer-controlled USDC source,
Standard/private EVM destination and locally wired private-receiving source in
the existing architecture. It does not add a Gas Station route, deploy
contracts, request wallet authorization, or broadcast a transaction.

## Compatibility evidence

The route is based on Circle's official [supported blockchains and domains](https://developers.circle.com/crosschain-transfers/supported-blockchains)
and [Ethereum-to-Arc CCTP quickstart](https://developers.circle.com/cctp/quickstarts/transfer-usdc-ethereum-to-arc).
Circle lists Ethereum domain `0`, Stellar domain `27`, Standard CCTP on both,
and Ethereum Sepolia testnet support. The exact Ethereum Sepolia contracts are:

| Item | Value |
| --- | --- |
| Chain ID / CCTP domain | `11155111` / `0` |
| Native Circle USDC | `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` |
| TokenMessengerV2 | `0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA` |
| MessageTransmitterV2 | `0xE737e5cebeeba77EFE34d4AA090756590b1CE275` |
| RPC / explorer | `https://ethereum-sepolia-rpc.publicnode.com` / `https://sepolia.etherscan.io/tx/` |

Bounded read-only RPC checks found chain ID `0xaa36a7`, deployed code at all
three Circle contracts, USDC `symbol() = USDC`, `decimals() = 6`, and
`localMessageTransmitter()` equal to the configured transmitter. The
TokenMessenger `remoteTokenMessengers(27)` value matched the Stellar Testnet
TokenMessengerMinter contract bytes32. A documented public payer was read only:
`20.000000 USDC`, `0.30249584907368865 ETH`, and zero TokenMessenger allowance.
No signer or private key was used.

## Architecture boundary

`frontend/src/lib/networkRegistry.ts` is the shared typed capability registry.
It deliberately separates:

1. discovery — the portfolio scanner may report assets from several testnets;
2. supported funding — only exact native Circle USDC contracts on executable
   CCTP routes are spendable by Pay; and
3. eligibility — the selected source still needs reviewed balance, provider,
   chain, allowance and native-gas checks.

Pay, CCTP runtime preparation/recovery, gas preflight, wallet chain switching,
receipt accounting and the destination relayer now accept the typed
`eth-sepolia` route. Fragmented funding is still planned by the existing
smallest-fragment-first allocator. Unsupported discovered assets remain
read-only and are not silently treated as funding sources.

Intentional boundaries:

- Gas Station remains Stellar Testnet → Arbitrum Sepolia only; no Ethereum
  refuel route was added.
- Receive now exposes Base, Arbitrum and Ethereum Sepolia through the shared
  capability registry. Base/Arbitrum are verified receiving evidence; Ethereum
  is implemented locally and bounded read-only compatible, but live receiving
  execution and browser acceptance remain unverified.
- The disabled legacy `/api/pay` handler and `/receive-test` harness retain
  their historical Base/Arbitrum-only examples and are not executable Pay
  paths.
- BNB, Solana, Tron, Polygon and other discovered networks remain unsupported;
  no speculative adapter or bridge was added.

No actual authorization blocker was found for the deployed CCTP path. The
ordinary customer still authorizes their own EVM approval/burn or same-network
USDC transfer through the captured injected provider. The destination relayer
is only used for permissionless CCTP destination minting when that route is
selected; it does not fund the customer's source wallet or substitute for
customer authorization.

## Private receiving integration boundary

The main Receive tab now creates a request-bound fresh Stellar `G...` receiving
identity, preserves the protected SPP primary note owner separately, and calls
the existing `executeEvmToSppReceiving` runtime for Base, Arbitrum or Ethereum
Sepolia. The runtime binds the payer account, exact native USDC contract,
source chain and CCTP gross debit before any wallet authorization; the hook
recipient is the fresh receiving G, and SPP deposits `arrived - 0.0001000`
USDC into the primary owner's private notes. Request status and public receipt
hashes survive refresh in `tacenda:receiving:requests:v1`; passphrases,
providers and private keys are not persisted there.

Ethereum's exact route compatibility is established by the read-only checks
above and the existing CCTP runtime encoding. It is not a live end-to-end
receipt claim until a customer-controlled payer and Stellar account are
manually selected and the customer explicitly authorizes the test.

## Customer acceptance preparation

The smallest isolating scenario is a **Standard, same-network Arbitrum Sepolia
USDC transfer** after Gas Station delivery:

| Field | Preparation value / requirement |
| --- | --- |
| Stellar funding account | A separate customer-controlled `G...` Testnet account connected through Freighter. The existing `GAWZ...W77D5` reference has `19,947.4812648 XLM` and `19,946.4812648 XLM` above reserve, but it is the deployer and is not an acceptable customer account. No ordinary customer account is currently selected. |
| Arbitrum customer wallet | Fresh MetaMask/OKX account on Arbitrum Sepolia; do not use the existing `0x5326...ff98` payer for the zero-ETH scenario because it currently has `0.0099832161357715 ETH` and `18.797066 USDC`. |
| Initial balances | Fresh wallet: exactly `0 ETH` and manually funded `0.250000 USDC`. |
| Native USDC contract | `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d` on chain `421614`. |
| Fresh merchant | A new customer-supplied Arbitrum Sepolia `0x...` address. No funds are required at the recipient. |
| Intended payment | `0.250000 USDC`, Standard, same-network Arbitrum transfer. |
| Read-only gas estimate | Current reference estimate: `62,989` gas at `0.02035 gwei` = `0.00000128182615 ETH`; with the app's 20% reserve: `0.00000153819138 ETH`. |
| Recommended refill | `0.000005 ETH` Emergency preset. It exceeds the buffered estimate by more than 3× and leaves no unnecessary larger refill. |
| Gas Station XLM reference | Latest recorded read-only quote for `0.000005 ETH`: expected `0.4643426 XLM`, maximum `0.4643426 XLM`, at Soroban ledger `6513818`. Re-quote with the actual customer G-account and merchant recipient immediately before any approval. |

Manual funding, when explicitly approved by the customer, is:

1. Create/select the fresh Arbitrum Sepolia account and copy only its public
   address; never share or record its seed/private key.
2. From a separately funded Testnet account, transfer exactly `0.250000 USDC`
   using the native Circle contract above. Leave the new wallet's native ETH at
   zero. The sender must supply its own transfer gas.
3. Create/select a fresh merchant address and enter it in Pay.
4. Connect the separate customer Stellar G-account through Freighter, open Gas
   Station, select `0.000005 ETH`, and stop at the review screen until the
   current quote, maximum XLM, recipient and source account are confirmed.
5. After the refill is independently verified, return to the preserved Pay
   draft and authorize only the reviewed same-network `0.250000 USDC` transfer.

The wallet address and funding transaction are intentionally still manual
prerequisites. No live acceptance transaction was submitted in this audit.

## Verification result

Focused CCTP, gas-preflight, Pay, UI workflow, external-wallet and SPP tests
pass `40/40`; TypeScript passes. Existing Gas Station `6/6`, gas preflight
`6/6`, Pay `6/6`, LayerZero preflight `21/21` and receiver `7/7` evidence is
preserved. Rendered browser inspection, wallet prompts and live Ethereum
execution remain pending.
