# Tacenda — Two-Way Personal Financial Privacy on Stellar

> **Get Paid Privately + Spend Privately** — Protect freelancers, remote workers, and everyday crypto users from net-worth exposure, "black tax," scammers, and fragmented multi-chain balances without touching centralized banks.

---

## 1. What Tacenda Does & Who It Is For

Public blockchains expose your entire financial life the moment you share a wallet address with a client or pay a merchant. Tacenda solves both sides of personal financial privacy on **Stellar**:

- **Built For:** Freelancers, remote contractors, and everyday crypto earners who receive payments across chains and spend from fragmented stablecoin balances.
- **Side 1 — Get Paid Privately (Muxed `M...` Invoices + Auditor View Keys):**
  - Generate unique Stellar Muxed `M...` payment addresses and shareable `/invoice/[id]` links per client so your main address and total balance are never exposed.
  - Export selective, read-only **Auditor View Keys** (`verify_view_key`) for tax or compliance verification without revealing unrelated transactions.
- **Side 2 — Spend Privately (Auto-Combine + Ephemeral Burner Smart Accounts):**
  - Automatically scans and combines fragmented USD stablecoin balances across EVM testnets, Solana Devnet, and your Stellar Confidential Vault.
  - Executes gas-sponsored **Ephemeral Burner Smart Account** payments (`burner_pay`) so merchants never see your primary wallet, while storing **local encrypted Audit Memos** exclusively in your browser.

---

## 2. Honest Scope & Architecture Transparency

To make evaluation straightforward for judges, here is the exact boundary between live on-chain execution and testnet-scoped simulation:

| Capability | Live on Stellar Testnet / Public RPCs | Testnet-Scoped / Simulated for Demo Speed |
| :--- | :--- | :--- |
| **Soroban `private_shield` Contract** | Live deployed contract handling `burner_pay`, isolated ZK commitment accounting, and `verify_view_key`. | — |
| **Muxed `M...` Invoice Generation** | Real Stellar Muxed address encoding (`M...`) and live `/invoice/[id]` payment pages with `window.ethereum` / `window.solana` signing. | — |
| **Multi-Chain Portfolio Discovery** | Live read-only RPC & Routescan/Blockscout discovery across Ethereum Sepolia, Arbitrum Sepolia, Base Sepolia, X Layer Testnet, OP Sepolia, Polygon Amoy, Solana Devnet, and Stellar Testnet. | — |
| **Stellar Testnet Checkout Settlement** | The checkout submits real hash-only XLM shield and Ephemeral Burner payment transactions through `/api/pay`. | External-chain bridge finality remains abstracted; non-Stellar choices are labeled and linked to their real Stellar Testnet bridge leg, never to fabricated external hashes. |
| **Demo Simulator Mode** | — | Built-in **Demo Simulator** toggle in the header lets judges test the full flow without connecting a funded wallet. |

---

## 3. Verifiable Stellar Testnet Artifacts

| Artifact | Address / ID | Explorer |
| :--- | :--- | :--- |
| **Contract (`private_shield`)** | `CBZAUA6QIWW7LKHBJYV5OFQ5ZVDE6Y2IOHCFQZKB5AZKH2QWRVEUZX3I` | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CBZAUA6QIWW7LKHBJYV5OFQ5ZVDE6Y2IOHCFQZKB5AZKH2QWRVEUZX3I) |
| **Init Transaction** | `4ede39bc51cefdb315becb9b812f007096cf4362362d9373648a2e7fffeebb21` | [Stellar Expert](https://stellar.expert/explorer/testnet/tx/4ede39bc51cefdb315becb9b812f007096cf4362362d9373648a2e7fffeebb21) |
| **Testnet USDC SAC** | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA) |
| **Deployer / Gas Sponsor** | `GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5` | [Stellar Expert](https://stellar.expert/explorer/testnet/account/GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5) |
| **Live Checkout Shield Smoke Tx** | `f5c6b5e565b56ca5cc2cc230ed5a8cccea0448f367f2d9138188564b7722116d` · Ledger `6449364` | [Stellar Expert](https://stellar.expert/explorer/testnet/tx/f5c6b5e565b56ca5cc2cc230ed5a8cccea0448f367f2d9138188564b7722116d) |
| **Live Checkout Burner Smoke Tx** | `feb98651e2bef7c7c7eb05642c230a362e0dfbd64329871b47ce56f936d6ad51` · Ledger `6449365` | [Stellar Expert](https://stellar.expert/explorer/testnet/tx/feb98651e2bef7c7c7eb05642c230a362e0dfbd64329871b47ce56f936d6ad51) |

---

## 4. How to Run Locally

Portfolio discovery and the UI run without secrets. Live checkout additionally requires a Testnet sponsor secret in `.env.local`; it is never committed or sent to the browser.

```bash
git clone https://github.com/dalamaa/Tacenda.git
cd Tacenda/frontend
cp .env.example .env.local   # Optional: all defaults work with zero secret keys
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), connect your wallet (Freighter, OKX Wallet, MetaMask, Phantom, or Passkey), or use **Demo Simulator** mode.

For real checkout transactions, set `STELLAR_SPONSOR_SECRET` in `.env.local` as the raw 56-character Stellar `S...` secret seed. Do not paste a JSON object, public `G...` address, or transaction XDR. The API validates the sponsor, merchant, bridge, private-shield contract, and USDC SAC encodings before creating a burner, and returns an explicit configuration error instead of generating a fake explorer hash when the secret is missing or malformed.

### Additional Checks
```bash
# Soroban contract unit tests
cargo test --offline

# Frontend production build
cd frontend && npm run build
```

---

## 5. Architecture Mapping

| Layer | File / Module | Purpose |
| :--- | :--- | :--- |
| **Soroban Contract** | `contracts/src/muxed_invoice.rs` | Maps unique `u64` Muxed Contract IDs (`M...`) per invoice without exposing the recipient's main Stellar address. |
| **Soroban Contract** | `contracts/src/confidential_vault.rs` | Tracks isolated per-user encrypted balance commitments & verifies selective read-only Auditor View Keys (`verify_view_key`). |
| **Soroban Contract** | `contracts/src/burner_spend.rs` | Requires Smart Account + one-time Ephemeral Burner auth (`burner_pay`) to unshield & pay a merchant atomically. |
| **Portfolio Scanner** | `frontend/src/app/api/portfolio/route.ts` | Keyless multi-chain USD stablecoin discovery (Routescan + Blockscout + direct RPC `balanceOf`) with 30s in-memory caching. |
| **Live Checkout** | `frontend/src/app/api/pay/route.ts` | Creates a real one-time burner, submits hash-only Stellar Testnet shield/burner XLM payments, and returns verified hashes plus ledger numbers. |
| **Inbound Relayer** | `frontend/src/app/api/relayer/inbound/route.ts` | Verifies client Testnet tx and credits the recipient's shielded ZK commitment on `private_shield`. |
| **Outbound Relayer** | `frontend/src/app/api/relayer/outbound/route.ts` | Executes gas-sponsored Ephemeral Burner spend on Stellar Testnet and settles USDC on the vendor's chosen chain. |
| **Client Pay Page** | `frontend/src/app/invoice/[id]/page.tsx` | Shareable universal payment link with direct MetaMask/OKX (`window.ethereum`) & Phantom (`window.solana`) support. |
