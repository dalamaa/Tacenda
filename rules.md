# PROJECT CONSTITUTION & GUARDRAILS (STRICTLY ENFORCED)

## 1. Core Identity & Goal
- **Product:** Two-Way Personal Financial Shield on Stellar ("Get Paid Privately + Spend Privately").
- **Problem Solved:** Protects everyday earners and crypto users from net-worth exposure, "black tax," scammers, and fragmented L2 balances without touching centralized banks.
- **Homeland Rule:** 100% of core logic (Muxed Invoices, Confidential Token vault, Burner Smart Account spend, View Keys) MUST live natively on Stellar (Soroban).

## 2. Connected Hackathon Tracks (DO NOT DRIFT)
1. **Privacy:** Audited Stellar Confidential Tokens library + client-side ZK proofs + Auditor/Receipt View Keys.
2. **Protocol Upgrades & Smart Accounts:** Muxed Contract Addresses (`M...` unique deposit addresses on one contract) + Passkey Smart Account Kit (gas-sponsored ephemeral burner payments).
3. **Interoperability (Secondary/Checkout Only):** Circle CCTP for just-in-time fractional USDC pulls from Base Sepolia & Arbitrum Sepolia -> Stellar.

## 3. STRICT "DO NOT BUILD" LIST (Anti-Drift)
- **NO Shielded Pools or Mixers:** Never mix funds across multiple users in a shared pool. Every user has an isolated encrypted balance and disposable muxed/burner addresses.
- **NO Fiat / Bank / MoneyGram APIs:** Keep everything 100% non-custodial on-chain (Testnet). No KYC/KYB flows.
- **NO Multi-Bridge / DEX Bloat:** Only support **USDC via Circle CCTP** (Base Sepolia + Arbitrum Sepolia -> Stellar Testnet). Do NOT add LayerZero, Axelar, or token swaps in v1.
- **NO Autonomous Trading Bots:** Fragmented pulls happen strictly on-demand when the user clicks "Pay" (just-in-time).

## 4. Coding & Demo Standards (Rubric Alignment)
- **Working Product (30 pts):** Every feature in `README.md` must compile, deploy to Stellar Testnet, and run end-to-end.
- **Code Quality (20 pts):** Modular Soroban Rust contracts with unit tests (`cargo test`), clean TypeScript frontend, zero hardcoded private keys.
- **Quota Conservation:** Work step-by-step. Verify each contract or component builds before moving to the next file.
