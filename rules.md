# Tacenda project constitution

This file is permanent product policy. It changes only when the user explicitly approves a constitution change. Implementation status belongs in `STATUS.md`, not here.

## 1. Product identity and three pillars

Tacenda is a cross-chain personal financial privacy product for freelancers, remote workers and everyday crypto users. Stellar is the indispensable settlement and privacy core; supported external wallets and merchant chains are connected to that core through verified routes. Its promise is:

1. **Receive Privately (product goal; partially implemented):** use a request-bound receiving identity, accept supported USDC, shield the verified arrival into the protected settlement path and avoid exposing the user’s primary wallet relationship. The current implementation is manual and request-bound; a genuine Stellar muxed invoice or muxed contract-address flow is not an implemented capability.
2. **Pay Privately (supported Testnet path; evidence-scoped):** discover real supported stablecoin balances from one connected wallet, allocate the smallest fragments first, move only the required value through Stellar's confidential-token infrastructure, and settle a merchant through the supported connected Stellar signer path. This remains Testnet-only and is not a production-readiness claim.
3. **Prove When Needed (protocol goal; not a completed product feature):** preserve transaction evidence and expose only the disclosure semantics the selected official mechanism actually supports. The current product must not claim cryptographic auditor access, transaction-scoped selective disclosure or a global auditor guarantee without matching implementation and evidence.

The UI may demonstrate an experience before all three pillars are implemented, but public documentation and demo claims must say which parts are real.

## 2. Stellar-centered cross-chain architecture

- Stellar is the indispensable core. Confidential financial state and financial enforcement belong on Soroban and official Stellar privacy infrastructure where feasible.
- External networks may be funding sources or merchant destinations, but every v1 path must pass through Stellar confidential settlement. Removing an external chain removes one route option; removing Stellar breaks Tacenda’s core product.
- Circle CCTP is the only approved external funding protocol for v1. Initial external funding scope is Base Sepolia and Arbitrum Sepolia into Stellar Testnet.
- Base Sepolia and Arbitrum Sepolia are the current executable destination candidates for CCTP settlement. Solana is conditional on an exact, tested official Testnet route; BNB, Tron and USDT are unsupported until a real zero-cost route exists.
- Stellar-native USDC receiving and spending must work without an external bridge.
- USDC is the primary v1 settlement asset. A discovered token is not spendable until its exact token contract, authorization flow, fees, destination and reconciliation path are implemented and verified.
- XLM may pay fees and account/rent reserves. It must never silently replace a requested USDC principal.
- Use the official OpenZeppelin/Stellar Confidential Tokens architecture and pinned audited on-chain components where feasible. Do not invent custom cryptography as a substitute.
- The active Confidential USDC participation path is permissionless: its compliance policy is `None` and `sac_passthrough` remains enabled. Do not reintroduce per-customer allowlist admission, administrator-secret onboarding or an admission relayer without explicit approval.

## 3. Hackathon alignment

The target event is Stellar Hacks — Full Orbit. The relevant organizer references are:

- [Hackathon details](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail)
- [Ideas](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/ideas)
- [Resources](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/resources)

The rubric prioritizes independently verifiable working product evidence. Suggested ideas are not automatically mandatory. A claim that judges cannot independently verify is not complete evidence.

## 4. Anti-drift restrictions

Do not add any of the following without explicit approval:

- generic mixers, shielded pools or shared user funds;
- fiat, bank, MoneyGram, exchange, KYC or KYB integrations;
- LayerZero, Axelar or another bridge in v1;
- DEX aggregators, unrelated swaps, lending, yield, bots or autonomous agents;
- additional chain expansion beyond the approved v1 routes;
- unrelated merchant payout networks or a major UI redesign;
- custom cryptography in place of the official confidential-token protocol.

## 5. Live Testnet and Demo Simulator policy

Live Testnet Mode is the intended default for financial functionality. It must fail closed when execution, proof verification or state reconciliation cannot be confirmed.

Live mode must not:

- simulate asset movement or deduct balances in `localStorage`;
- fabricate hashes, explorer links, bridge receipts or proofs;
- disguise sponsor-funded principal as user funding;
- substitute XLM for USDC;
- display unsupported funding routes as executable;
- report settlement before the destination and amount are verified;
- silently switch to simulation after a live failure.

The Demo Simulator may remain as an explicit opt-in dry run. It must have a persistent mode indicator, fictional isolated balances and history, no network execution, no fabricated blockchain evidence, and no shared state with live wallet balances or receipts. Simulator output is never technical evidence.



## 6. Privacy graph, guarantees and address standards

- Model the full public graph before calling a workflow private: source wallet funding, burn and mint records, Stellar arrival, confidential deposit/transfer/withdrawal, smart-account deployment and funding, fee sponsorship, merchant settlement, timing, amounts and invoice reuse.
- Classify each link as direct exposure, deterministic correlation or probabilistic correlation. Confidential balances hide committed amounts inside the wrapper; they do not hide addresses, timing, operation types, deposits, withdrawals or cross-chain metadata.
- Tacenda provides graph reduction and confidential balance/transfer protection where the selected protocol verifies it. It does not provide anonymity, universal unlinkability or a global auditor guarantee.
- A source burner, a fresh destination address or CCTP alone is not a privacy proof. Use independent settlement addresses where possible, avoid invoice reuse, and disclose residual correlation risks.
- Prove only what the selected official mechanism supports: account-scoped auditor access is not transaction-scoped disclosure, and transaction-scoped disclosure must bind to the specific event/payment rather than the whole account.

- Ordinary muxed account addresses are an accounting abstraction over a base account; they do not guarantee anonymity or unlinkability.
- Distinguish Stellar `M...` muxed accounts from the protocol’s muxed contract address type and validate the exact type with the SDK. Never construct an address from a prefix and random characters.
- A hash of an application string is not a zero-knowledge proof.
- A browser access credential or plaintext application view key is not automatically a cryptographic auditor/view key.
- Document what remains public: addresses, timing, operation type, deposits/withdrawals and any metadata or graph correlation allowed by the selected protocol.
- Use official confidential-token auditing and selective-disclosure semantics. Do not claim transaction-scoped disclosure when the mechanism grants account-wide auditor visibility.

## 7. Security and engineering standards

- Never expose or commit private keys, seeds or sensitive environment values.
- Never use mainnet funds. This project is $0-budget and Testnet-only for the current milestone.
- Validate all addresses, seeds, contract IDs, assets, amounts, chain IDs and transaction receipts before construction or state changes.
- Require user authorization for user-owned funds. Server-side sponsors may pay fees and reserves but may not fund principal without an explicit simulator label.
- Make payment retries idempotent and distinguish no execution, partial execution and finalized settlement. Add recovery for any partial state before calling a payment complete.
- Refresh balances from chain state after successful settlement; local display deductions may exist only in the isolated simulator.
- Keep Soroban Rust modular and tested, and keep TypeScript paths typed and fail-closed.
- Conserve public RPC/API quota and verify one component at a time.
- Pay Privately must fail closed for incomplete or invalid amounts: do not quote, allocate or authorize from an invalid string, clear stale plans/fees, and keep Review disabled until the positive six-decimal amount is valid.
- Preserve payment drafts as non-secret browser state across Vault preparation, keep preparation separate from customer funding, and reuse the existing encrypted identity, backup and recovery architecture. Local integrity verification may gate readiness, but backup export/restore must remain available for disaster recovery.
- Keep payment lifecycle views mutually exclusive. Active progress must belong only to the current unresolved payment; completed receipts use an immutable executed snapshot, history is exact-once and persistent, and unresolved recovery records are never hidden or replaced by a new draft.
- Operate Tacenda with one Next.js server at `http://localhost:3001`. Gracefully stop `next dev` before `next build`; do not share `frontend/.next` between concurrent processes. On a confirmed generated-artifact collision, clear only `frontend/.next` and restart via `frontend/scripts/dev-single.sh`. Never clear browser storage, cookies, OPFS, encrypted identities, payment records or wallet credentials as a server repair.
- A passing build, HTTP asset probe or source assertion is not rendered browser verification. Keep visual and interaction claims limited to the browser viewports and session actually inspected.

## Usage conservation and workflow-first development

- Minimize token consumption, tool calls and redundant testing.
- Configuration-only changes require no regression suite or production build.
- Bug fixes require only directly relevant verification; do not rerun previously passing unrelated tests.
- Preserve necessary authorization, financial safety and transaction verification.
- Prioritize actual end-to-end workflow execution over infrastructure refinement.
- Do not expand scope, refactor unrelated code or add speculative features.
- Reserve full regression testing for major integration checkpoints and final submission.
- Keep reports concise: result, evidence, blocker, next action.

## Product-first architecture discipline

- Follow the user's stated product requirements and the hackathon rubric. Do not invent mandatory requirements for a comprehensive financial platform when the requested product does not need them.
- Use the minimum necessary architecture and verification to deliver a genuinely working product. Reuse official interfaces and existing verified infrastructure before adding components.
- Investigate only the integration boundary needed for the next workflow step. Do not begin another broad architecture investigation when implementation is feasible with the existing stack.
- Customers spending their own uncommitted funds is not a problem Tacenda must govern. Preserve ordinary protocol authorization, duplicate-payment prevention and recovery, but do not introduce persistent application-level spending limits, mandatory delegated policies, revocation systems or custom payment-intent controllers unless explicitly required.
- Every new component must be required by the user or rubric, directly improve completion of a requested workflow, or be indispensable to safe execution. Otherwise, do not build it.

## 8. Scope and evidence control

Every material finding must be labeled one of:

- **REAL AND VERIFIED** — observed from source plus a passing test or independently verifiable Testnet evidence;
- **IMPLEMENTED BUT UNVERIFIED** — code exists, but the required end-to-end or on-chain proof was not run;
- **SIMULATED** — local or deterministic behavior with no corresponding asset movement;
- **UNSUPPORTED** — the current repository has no implementation for the required behavior;
- **UNKNOWN** — available evidence is insufficient.

## Repeatability and End-to-End Evidence Standard

A single successful transaction is insufficient to establish workflow reliability.

Every completed core financial workflow must demonstrate at least three independent successful end-to-end executions, with four preferred where testnet funding and time permit.

Vary relevant conditions, including:

- Transaction amounts.
- Payers and recipients.
- Invoice identifiers.
- Merchant identities.
- Funding sources.
- Funding priorities.
- Balance utilization preferences.
- Adaptive percentage adjustments.

Each execution must record:

- Workflow and scenario ID.
- Initial verified balances.
- Expected result.
- Actual result.
- Relevant contract IDs.
- Actual transaction hashes and ledger numbers.
- Final verified balances.
- Proof verification results where applicable.
- Pass or fail status.

Additionally, test relevant failure scenarios, including invalid proofs, insufficient funds, unauthorized execution, duplicate requests, strict utilization limits and partial cross-chain funding failures.

Multiple transaction hashes belonging to one execution do not count as multiple independent workflow executions.

Local tests and simulator results do not substitute for genuine Testnet execution.

For Adaptive Dust-Sweep, explicitly demonstrate automatic 5-percentage-point utilization increases, custom funding priority, strict limits and persistence of confirmed preferences.

Use small Testnet transaction amounts to conserve available assets.

Record all results in a dedicated TESTING.md evidence matrix and summarize verified capabilities in README.md.

Do not mark a workflow fully verified until its repeatability and failure-handling requirements are satisfied.


Agents must read `AGENTS.md`, `STATUS.md` and `README.md` before work, preserve unrelated changes, update `STATUS.md` after milestones, and obtain approval before changing product scope, deploying contracts, executing transactions, adding dependencies or committing/pushing.
