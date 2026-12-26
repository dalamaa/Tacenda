# Tacenda — Two-Way Personal Financial Privacy on Stellar

> **Get Paid Privately + Spend Privately** — Protect everyday earners from net-worth exposure, "black tax," scammers, and fragmented multi-chain balances without touching centralized banks.

## Live Stellar Testnet Deployment
- **Contract (`private_shield`)**: [`CBZAUA6QIWW7LKHBJYV5OFQ5ZVDE6Y2IOHCFQZKB5AZKH2QWRVEUZX3I`](https://stellar.expert/explorer/testnet/contract/CBZAUA6QIWW7LKHBJYV5OFQ5ZVDE6Y2IOHCFQZKB5AZKH2QWRVEUZX3I)
- **Init Transaction Hash**: [`4ede39bc51cefdb315becb9b812f007096cf4362362d9373648a2e7fffeebb21`](https://stellar.expert/explorer/testnet/tx/4ede39bc51cefdb315becb9b812f007096cf4362362d9373648a2e7fffeebb21)
- **Testnet USDC SAC**: [`CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`](https://stellar.expert/explorer/testnet/contract/CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA)
- **Deployer / Gas Sponsor**: [`GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5`](https://stellar.expert/explorer/testnet/account/GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5)
- **Zero External Project IDs Required**: Works 100% independently using **Freighter (Varial)**, **Smart Accounts / Delegated Auth**, and direct browser wallets (`window.ethereum` & `window.solana`).

---

## Core Tech & Hackathon Track Alignment
- **Freighter (Varial) Native Integration (`@stellar/freighter-api`)**: Primary Stellar wallet connection (`isConnected`, `requestAccess`, `getAddress`, `signTransaction`) with `localStorage` persistence and Passkey Smart Account fallback.
- **Smart Accounts / Delegated Auth**: Gas-sponsored Ephemeral Burner Smart Account payments (`burner_pay`) unlink the payer's main vault from merchant addresses.
- **Confidential Vault ZK Proofs**: Isolated per-user encrypted balance commitments (no shared mixer pool) + selective read-only Auditor View Key proofs (`verify_view_key`).
- **Circle CCTP Cross-Chain Settlement**: Payers settle from Solana Devnet, Base Sepolia, Arbitrum Sepolia, BNB Testnet, or Stellar Testnet directly into the recipient's shielded Stellar vault.

---

## Architecture Mapping

| Layer | File / Module | Purpose |
| :--- | :--- | :--- |
| **Soroban Contract** | `contracts/src/muxed_invoice.rs` | Maps unique `u64` Muxed Contract IDs (`M...`) per invoice without exposing the recipient's main Stellar address. |
| **Soroban Contract** | `contracts/src/confidential_vault.rs` | Tracks isolated per-user encrypted balance commitments & verifies selective read-only Auditor View Keys (`verify_view_key`). |
| **Soroban Contract** | `contracts/src/burner_spend.rs` | Requires Smart Account + one-time Ephemeral Burner auth (`burner_pay`) to unshield & pay a merchant atomically. |
| **Inbound Relayer** | `frontend/src/app/api/relayer/inbound/route.ts` | Verifies client Testnet tx on Solana Devnet / Base Sepolia / Arbitrum Sepolia / BNB Testnet / Stellar Testnet and credits the recipient's shielded ZK commitment on `private_shield`. |
| **Outbound Relayer** | `frontend/src/app/api/relayer/outbound/route.ts` | Executes gas-sponsored Ephemeral Burner spend on Stellar Testnet and settles USDC on the vendor's chosen chain. |
| **Client Pay Page** | `frontend/src/app/invoice/[id]/page.tsx` | Shareable universal payment link with direct MetaMask/OKX (`window.ethereum`) & Phantom (`window.solana`) support — zero Stellar/XLM required. |

---

## 2-Minute Live Testnet Demo Script
1. **Header & Freighter (Varial) Vault (0:00 – 0:20):** Connect via **Freighter (Varial)** (or Passkey Smart Account fallback), inspect the masked Vault pill (`••••••`), and click to locally decrypt.
2. **Side 1 — Get Paid Privately (0:20 – 1:00):** Enter `10.00` USDC and memo `"UI Design Milestone"`, generate an `M...` invoice + `/invoice/[id]` link, settle from Base Sepolia or Solana Devnet, and click **Export Auditor View Key** on the paid invoice.
3. **Side 2 — Spend Privately with Identity Separation (1:00 – 2:00):** Fill realistic order details held by the merchant, select the merchant's destination chain, click **Auto-Fill Exact Amount**, pay via Ephemeral Burner, and inspect the **Privacy Audit Receipt**.

---

## Local Verification
```bash
# 1. Soroban Contract Unit Tests (4/4 passing)
cargo test --offline

# 2. Frontend Production Build
cd frontend && npm install && npm run build
```
