# LayerZero gas-station feasibility benchmark

Date: 2026-12-29 (America/Chicago)

Overall result: **PARTIAL**. Test A remains **PASS** from the already recorded
on-chain execution. Test B is **PENDING** because the recipient still has no
native Arbitrum Sepolia USDC. No paid LayerZero message was repeated.

## Current recipient state

Read-only source: official Arbitrum Sepolia RPC,
`https://sepolia-rollup.arbitrum.io/rpc`.

- Recipient: `0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50`
- Read block: `0x14666ae2`
- Native ETH: exactly `500000000000000 wei` (`0.0005 ETH`)
- Native USDC contract: `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d`
- Native USDC: exactly `0` raw units (`0.000000 USDC`)
- Recipient transaction count: `0`
- Approved payer ETH: `0.0099832161357715 ETH`
- Approved payer native USDC: `18.797066 USDC`

The intended recipient-to-payer USDC transfer was simulated read-only and
reverted with `ERC20: transfer amount exceeds balance`. No failed transaction
was signed or submitted.

To make Test B executable, the owner of the original funded Arbitrum wallet
must send exactly `0.001000 USDC` on **Arbitrum Sepolia** to the recipient,
using the native-USDC contract above. The wallet owner must confirm the
transaction on `https://sepolia.arbiscan.io` before the stored recipient signer
is used. No original payer private key was accessed.

## Test A evidence retained

The successful execution is recorded in
[`route-verification-2026-12-29.md`](route-verification-2026-12-29.md).

- Stellar transaction: `21c4dc885144dd91f8e394d80d3dd42ac12ca355794edf14b8437488f89a6a94`
- LayerZero GUID: `b4aa2ce74855ab895bc49f9a1719131e5c1a514553039cdd0a1834c81318ca8c`
- Destination OApp execution: `0x28195695586b18f5174e6eb8fa5260af67010447c207aea38e3ff7fb745f875d`
- Native-drop settlement: `0xc4d64ece171d710c65da46ebc948ac953b073c1ede0f98cb714cfa341e1c24c2`
- Exact ETH balance increase: `0.0005 ETH`
- Actual Stellar debit: `24.1478148 XLM`
- Actual charged Stellar resource fee: `13.8099624 XLM`
- Actual inclusion fee: `0.0000100 XLM`
- Unused/refunded allocation: `2.0710255 XLM`

## Direct Arbitrum benchmark

Read-only Arbitrum Sepolia values at the benchmark block:

- `eth_gasPrice`: `20,000,000 wei`
- Plain ETH transfer estimate: `21,166` gas
- Plain ETH transfer execution estimate: `0.00000042332 ETH`
- Native-USDC transfer estimate: `62,977` gas = `0.00000125954 ETH`
- USDC approval estimate: `38,693` gas = `0.00000077386 ETH`
- CCTP `depositForBurn` estimate: `119,121` gas = `0.00000238242 ETH`

| ETH delivered | Sender total including direct-transfer gas |
|---:|---:|
| `0.0001` | `0.00010042332 ETH` |
| `0.0005` | `0.00050042332 ETH` |
| `0.001` | `0.00100042332 ETH` |
| `0.005` | `0.00500042332 ETH` |

The direct ETH estimates exclude any exchange, bridge, withdrawal, or account
funding cost. They are the cheapest self-funded case: a sender already has
Arbitrum ETH.

For a separate stablecoin workload, linearly repeating the observed native
USDC transfer estimate gives:

| Separate USDC transfers | Gas | ETH fee |
|---:|---:|---:|
| 1 | `62,977` | `0.00000125954` |
| 5 | `314,885` | `0.00000629770` |
| 10 | `629,770` | `0.00001259540` |
| 20 | `1,259,540` | `0.00002519080` |

These are read-only estimates, not executed receipts. The approval and CCTP
burn are separate estimates; they do not include Circle attestation or route
fees.

## Stellar-to-Arbitrum quote curve

All rows use the verified upstream Stellar OApp pair, destination EID `40231`,
the dedicated recipient, and the full Type-3 `lzReceive + lzNativeDrop`
option. The quote and Soroban simulation were read-only.

| Native ETH drop | LayerZero native fee | Soroban RPC minimum resource fee |
|---:|---:|---:|
| `0.0001` | `2.4799746 XLM` | `0.0237408 XLM` |
| `0.0005` | `10.3378298 XLM` | `0.0237408 XLM` |
| `0.001` | `20.1601487 XLM` | `0.0237408 XLM` |
| `0.005` | `98.7387002 XLM` | `0.0237408 XLM` |

The minimum resource value is a simulation floor, not a reliable forecast of
the charged execution fee. The already executed `0.0005 ETH` transaction
charged `13.8099624 XLM` of resource fee after a `15.8809879 XLM` proposed
resource allocation and refunded `2.0710255 XLM`. The gap is material and is
tracked as an economic-estimator blocker.

The same `0.0005 ETH` quote with **drop-only** caller options was:

- LayerZero native fee: `10.1852521 XLM`
- Soroban minimum resource fee: `0.0237235 XLM`
- Option size: `54` bytes instead of `74` bytes

The drop-only option relies on the already verified enforced `500,000`
`lzReceive` gas. The full option redundantly adds another `500,000` gas, and
the LayerZero API parsed the executed full option as `1,000,000` `lzReceive`
gas. The drop-only result is a read-only optimization candidate, not a new
delivery proof.

Stellar resource fees are not fixed. Stellar documents that resource fees
depend on CPU, ledger entries, bytes, events, return values, and rent; the
refundable portion is reconciled against actual execution and TTL changes.
The exact executed transaction's refund and the current simulation floor are
therefore both preserved rather than collapsed into one invented forecast.

## Consistent indicative price comparison

For a same-time indicative conversion only, the report used Coinbase's
displayed `XLM = $0.1112` and `ETH = $1,545.06` observations. Testnet XLM has
no real-money value; these numbers must not be interpreted as a mainnet quote.

- Direct self-funded `0.0005 ETH` sender outflow: about `$0.77318`
- 10% convenience-premium ceiling over that direct case: about `$0.85050`
- Recorded Test A source debit, `24.1478148 XLM`: about `$2.68524`
- Recorded Test A source debit divided by direct sender outflow: about `3.47x`

This does not establish a mainnet price claim. It does establish that the
observed Testnet execution is not within a 10% premium of the cheapest
self-funded direct transfer.

## Manual XLM conversion routes

ChangeNOW publicly lists an XLM to ETH route with an **Arbitrum One** network
variant. Its public page did not expose a locked amount-specific quote,
minimum, spread, or withdrawal fee without starting an exchange; no exchange
was started and no funds were spent. Kraken and Coinbase publish
network-specific asset transfer support, but the public pages do not prove a
single XLM-to-Arbitrum-ETH execution path with exact fees. This category is
therefore **available in principle, exact economics unverified**.

The Stellar Testnet Horizon order books for the configured USDC issuer were
non-empty in both directions, but the top levels were thin and widely spaced.
The read-only order books returned 26 asks / 39 bids for USDC-to-XLM and 39
asks / 26 bids for XLM-to-USDC. This is a Stellar USDC conversion, not a
direct Arbitrum ETH refill, and no order was submitted.

## Other network coverage

Official LayerZero deployment metadata currently lists active Endpoint V2
deployments for Stellar mainnet EID `30600`, Arbitrum mainnet EID `30110`,
Base `30184`, BNB Chain `30102`, Optimism `30111`, Solana `30168`, and Tron
`30420`. The same metadata lists the corresponding testnet endpoints for the
named networks.

That metadata proves protocol endpoint availability only. This repository has
no verified mainnet source OApp, destination OApp peer, executor authorization,
or mainnet quote for those routes. No mainnet quote was fabricated and no
mainnet transaction was attempted. The additional chains remain **not
executable in Tacenda** until their exact OApp pair, peers, options, native
asset delivery, and fee path are verified.

## Custom OApp build checkpoint

The isolated command
`bash poc/layerzero-gas-station/scripts/build-stellar.sh` was attempted with
the pinned LayerZero revision. Dependency preparation succeeded, but the
build stopped because the pinned Rust `1.90.0` toolchain is locally incomplete:
`wasm32v1-none` is missing and rustup reported a missing toolchain manifest.
Two bounded `rustup toolchain install 1.90.0 --profile minimal` repair attempts
stalled during component download and were stopped. No application code,
contract deployment, or network state was changed.

Custom OApp status: **not compiled; deployment plan only**. The next safe
deployment sequence remains: repair/install the pinned toolchain and target,
compile and hash the isolated WASM, verify current mainnet/testnet metadata,
deploy only to an explicitly approved testnet, configure peers and executor
authorization, then re-simulate and independently reconcile delivery. No step
in that plan was deployed here.

## Reproduction commands

```sh
# Direct Arbitrum reads and estimates use:
# https://sepolia-rollup.arbitrum.io/rpc

# LayerZero quote option generator:
node poc/layerzero-gas-station/scripts/encode-native-drop.mjs \
  --amount-wei 500000000000000 \
  --receiver 0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50 \
  --gas 500000

# Isolated custom OApp build (currently blocked by the local pinned toolchain):
bash poc/layerzero-gas-station/scripts/build-stellar.sh
```
