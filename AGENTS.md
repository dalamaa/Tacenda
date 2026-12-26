# Tacenda agent instructions

## Before working

Read these files in order:

1. `rules.md` — the product constitution and non-negotiable guardrails.
2. `STATUS.md` — the current implementation checkpoint and authorized task.
3. `README.md` — public product scope, evidence and setup.

Then inspect the relevant source and tests. Treat the repository as a testnet-only project with a $0 budget and limited public-RPC quota.

## Product scope

Tacenda is a cross-chain privacy application with three pillars:

1. **Receive Privately** — accept a real invoice payment where Stellar muxed contract addresses are supported, route supported value into the user's Stellar confidential vault, and protect the user's primary wallet relationship.
2. **Pay Privately** — use genuine external-wallet balances, fund the exact requested amount through verified routes, settle through Stellar confidential state, and deliver to the merchant's requested supported chain/address.
3. **Prove When Needed** — disclose evidence for a specific transaction or payment when requested, without claiming a global auditor or anonymity guarantee.

Stellar remains the settlement and privacy core. The current approved testnet route set is Base Sepolia and Arbitrum Sepolia through official Circle CCTP into Stellar Testnet, followed by the pinned OpenZeppelin confidential-token flow. Solana remains conditional until Tacenda has a concrete, tested testnet route; BNB, Tron and USDT are unsupported until their exact zero-cost route and reconciliation are implemented. External merchant settlement is part of the product goal, not a reason to bypass Stellar confidential settlement.

Before calling a route live, trace the complete graph: source funding, CCTP burn and mint, Stellar arrival, confidential deposit/transfer/withdrawal, smart-account authorization or fee sponsorship, merchant settlement, timing and amount correlation, and invoice reuse. Classify exposure as direct, deterministic or probabilistic. Confidential balances and burner addresses alone do not establish unlinkability; do not make anonymity claims.

## Working rules

- Work only on the task the user has authorized in the current request.
- Preserve existing working functionality and unrelated user changes.
- Work only within the three Tacenda pillars and the approved route set above. The user has explicitly approved this cross-chain scope correction; do not add other chains, bridges or financial products without fresh approval.
- Prefer the smallest change that can be verified end to end; avoid unnecessary refactors, dependencies and RPC calls.
- Verify each affected component before moving to the next component.
- Never invent implementation status, deployment status, transaction evidence, privacy guarantees or test results.
- Keep `STATUS.md` current after every material milestone.
- Protect seeds, private keys, credentials and sensitive environment values. Never print them or commit them.
- Never use mainnet funds or perform an unapproved financial transaction. Testnet transactions require explicit authorization in the task.
- Live financial paths must fail closed. Do not silently fall back to fabricated hashes, local balance changes or simulation after a live failure.
- A Demo Simulator is allowed only as an explicit, isolated dry-run. Its balances, receipts and history must never be presented as blockchain evidence or mixed with Live Testnet state.
- Do not call a random keypair a passkey smart account, a hash comparison a zero-knowledge proof, or a synthetic string a valid Stellar address.
- Validate Stellar `G...`, `M...`, `W...` and `C...` values with the appropriate SDK type before transaction construction. Never truncate malformed values or substitute an unrelated address.
- Update documentation when verified behavior changes, and label claims as verified, implemented-but-unverified, simulated, unsupported or unknown.
- Keep user-facing route states honest: a route is executable only when its exact token, chain, fee, authorization, attestation, settlement and reconciliation path are present. A planned destination or a scanned balance is not an executable route.
- Reuse the existing smallest-fragment-first allocator and Dust-Sweep controls when wiring fragmented funding. Never deduct principal locally in live mode, never sponsor principal, show exact fees, and stop on partial execution with recoverable stage information.
- Keep advanced protocol details collapsed in the UI, while exposing destination chain/address, amount, sources, fees, authorization, progress and privacy limits in the primary Pay flow.

## Scope approval

Get explicit user approval before changing the product constitution, adding a bridge or chain, changing the primary settlement asset, introducing custom cryptography, redesigning the application, deploying contracts, or executing financial transactions. Do not commit or push unless the user asks for it.
