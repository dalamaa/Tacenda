# Gas-awareness audit

Audit method: source inspection and read-only evidence only. No wallet authorization, transaction, deployment or balance change was performed.

## Current verdict — 2026-12-31

**EVM customer-gas preflight: PASS locally and read-only-live-probed. Stellar classic-reserve discovery: PASS; Stellar operation readiness: PARTIAL. Browser verification: PENDING.**

Tacenda now has a read-only, reviewed-plan-bound EVM gas gate for the configured Ethereum Sepolia, Base Sepolia and Arbitrum Sepolia customer-paid legs. It aggregates the exact approval, CCTP burn and Standard merchant-transfer legs, applies the 20% reserve buffer, fails closed on unknown RPC reads, excludes blocked EVM sources before allocation, and rechecks before authorization and execution.

Base adds the OP Stack `GasPriceOracle.getL1Fee(bytes)` result to each leg. Arbitrum uses the documented `eth_estimateGas × gasPrice` result without adding a second L1 fee, because Nitro's estimate includes the L1 posting component. See the [Arbitrum gas estimation documentation](https://docs.arbitrum.io/build-decentralized-apps/how-to-estimate-gas) and [Base L1 fee documentation](https://docs.base.org/learn/blockchain/estimating-gas).

The Stellar side remains explicit rather than overstated: the portfolio now reads Horizon account balance, base reserve and subentry sponsorship metadata to show classic XLM available above reserve. It does not yet compute a complete Soroban resource-fee, USDC trustline/future-trustline, SPP deposit/withdrawal, fresh payout setup or outbound-CCTP quote for every remaining private route leg.

### Current implementation evidence

- `frontend/src/app/api/portfolio/route.ts` returns Ethereum/Base/Arbitrum ETH balances with explicit `available`/`unknown` statuses; ETH is not counted as USDC.
- The same portfolio route reads Stellar Horizon classic reserve metadata. The verified payer account showed `9,997.7455151 XLM` total, one subentry, `1.5000000 XLM` classic reserve and `9,996.2455151 XLM` above reserve at Horizon account ledger `6476253`; the related Soroban latest ledger was `6507567`.
- `frontend/src/lib/gasPreflight.ts` estimates each exact leg, aggregates by chain, includes Base L1 data fees, and applies a `12000` bps reserve buffer.
- `filterGasEligibleSources` removes `insufficient` and `unknown` EVM chains before allocation. It never increases the requested amount or silently deducts principal.
- Review blocks non-ready gas status; execution rechecks immediately before wallet submission; runtime paths repeat the check before customer-paid EVM submissions.
- `npm run test:gas-preflight` is **6/6** and `npm run test:dust` is **9/9**. Focused Pay, confidential, CCTP, receipt, SPP, receive, wallet-connection and smart-account suites, TypeScript, `git diff --check` and the guarded production build pass. The preserved staged external-wallet test still contains an older UI-string assertion and was not changed for this checkpoint.
- No browser session was inspected, no sponsor secret was read, and no transaction was authorized or submitted. The bounded live probe read Base block `78198113` and Arbitrum block `342218528`; Base's current zero allowance made its burn-only estimate revert, while its approval estimate and Base L1 fee were read successfully. Arbitrum's current `0.617914 USDC` allowance covered the reviewed `0.582086 USDC` burn estimate.

### Bounded Stellar sponsorship feasibility

The answer is **technically feasible for a narrow G-account path, but not a drop-in extension of the current SPP adapter**. Stellar fee bumps can let a sponsor pay the inclusion fee for a customer-signed inner transaction, while Soroban resource fees and limits still need to be simulated and signed in the inner transaction. See the official [fee-bump transaction guide](https://developers.stellar.org/docs/build/guides/transactions/fee-bump-transactions) and [fees/resource limits guide](https://developers.stellar.org/docs/learn/fundamentals/fees-resource-limits-metering).

Tacenda's SPP `WalletSigner` currently exposes `signTransaction`, `signAuthEntry` and `signMessage`; it does not return a prepared inner transaction to a sponsor service or accept a fee-bumped envelope. The existing smart-account relayer is a separate allowlisted host-function path and requires `STELLAR_SPONSOR_SECRET`; it does not sponsor arbitrary SPP G-account calls.

The minimal future boundary is an opt-in `sponsoredSubmit` adapter that receives a prepared/simulated inner XDR plus customer signatures/auth entries, validates the supported SPP target/method, builds and signs a fee bump with a Testnet sponsor key, submits it, and returns inner/sponsor evidence. It must preserve the inner source sequence/resource fee, never receive customer private keys or principal authority, and be tested for target allowlisting, sponsor insufficiency, fee correctness, duplicate recovery and hash reconciliation. This is a proposal only; it was not implemented or exercised.

CAP-0033 is a separate, bounded feasibility result: Stellar sponsored reserves can cover a new G-account's two base reserves and subentries such as a USDC trustline by sandwiching the account-creation or `CHANGE_TRUST` operation between Begin/End Sponsoring Future Reserves. That does not pay transaction fees, Soroban resource fees or SPP pool fees. A future independent-receiving flow can therefore sponsor account/trustline reserves independently of SPP fee sponsorship, but it still needs a fee-bump/resource-fee design and exact sponsor balance checks. See the official [sponsored-reserves guide](https://developers.stellar.org/docs/build/guides/transactions/sponsored-reserves) and [Lumens/minimum-balance guide](https://developers.stellar.org/docs/learn/fundamentals/lumens).

The remaining sections below preserve the original frozen pre-implementation audit for historical comparison.

## Frozen pre-implementation findings (superseded)

This historical finding is retained for comparison and is not the current implementation verdict. It was not a claim that historical transactions failed for gas.

## Source evidence by stage

| Stage | Finding | Classification | Source evidence |
| --- | --- | --- | --- |
| EVM customer-paid approval | Approval is submitted through `sendEvmTransaction`; the transaction has `value: "0x0"`, but the helper captures nonce/block context only. There is no `eth_estimateGas` + `eth_getBalance` comparison before this first irreversible approval. | **FAIL** for preflight | `frontend/src/lib/cctp-runtime.ts`: `sendEvmTransaction`, `captureEvmSubmissionContext`; `executeStandardEvmCctp` approval branch around the approval `sendEvmTransaction` call. |
| EVM customer-paid CCTP burn | The burn uses `simulateEvmTransaction`, which performs `eth_call` and `eth_estimateGas`, but it does not read native balance or gas price and runs after a possible approval. | **PARTIAL** | `cctp-runtime.ts` `simulateEvmTransaction`; `executeStandardEvmCctp` and `executeEvmToConfidentialVault` call it for burn simulation. |
| Multiple source legs on the same chain | Source legs execute sequentially and each wallet transaction can be estimated at its own stage. There is no aggregate native-gas reserve check across approval + burn for all selected sources before the first approval. | **FAIL** | `cctp-runtime.ts` source execution functions and `SpendPrivatelyTab.tsx` sequential route orchestration; no route-wide `eth_getBalance`/gas aggregation helper exists. |
| Standard destination merchant transfer | The direct USDC transfer checks token balance and reviewed account/chain, but no native-gas balance or transaction gas estimate is performed before `sendEvmTransaction`. | **FAIL** | `cctp-runtime.ts` `executeStandardEvmPayment`: live USDC balance check, `buildEvmUsdcTransferData`, then `sendEvmTransaction`; `simulateEvmTransaction` is not called for the transfer. |
| Permissionless destination mint relayer | The server simulates `receiveMessage`, estimates gas, reads gas price and relayer native balance, and rejects when balance is below `gas × gasPrice`. | **PASS** for the checked relayer step | `frontend/src/app/api/relayer/cctp-destination/route.ts`: `publicClient.call`, `estimateGas`, `getGasPrice`, `getBalance`, then `sendTransaction`. This does not preflight customer-paid source or merchant gas. |
| Stellar SPP/private withdrawal and outbound CCTP | The route checks USDC/private-note sufficiency and uses Soroban/Stellar transactions, but does not enforce a customer XLM fee/reserve comparison for all signed operations before the first private state change. | **PARTIAL / FAIL** for complete route preflight | `cctp-runtime.ts` `executeConfidentialToEvm`, `executeSppToEvm`, `executePayoutIdentityToEvm`; `spp.ts` pool operations; no route-wide native XLM reserve gate. |
| Stellar payout account | `readManagedIdentityAccount` returns `nativeXlm`, USDC and trustline state, but callers use the USDC/trustline state and do not reject on a computed XLM fee/reserve shortfall. | **PARTIAL** | `frontend/src/lib/payoutIdentity.ts` `readPayoutAccount` / `readManagedIdentityAccount`; transaction builders use `BASE_FEE`. |
| Smart-account sponsorship | The sponsor route requires a secret, reads the sponsor account and prepares the transaction, but it does not explicitly compare sponsor native balance to the prepared fee before submission. | **PARTIAL** | `frontend/src/app/api/relayer/smart-account/route.ts`; `TransactionBuilder({ fee: "100000" })`, `server.getAccount`, `prepareTransaction`, `sendTransaction`. |
| Recovery after partial execution | Hashes and stages are persisted, replacement receipts are observed and consumed CCTP nonces prevent duplicate destination mints. Recovery can resume a confirmed stage, but it does not revalidate the complete remaining native-gas budget before continuing. | **PASS for stage safety; PARTIAL for gas safety** | `cctp-runtime.ts` `persistEvmTransactionRecovery`, replacement search, `destinationNonceUsed`; persisted payment/recovery state. |

## What already works

- EVM wallet execution uses exact reviewed provider/account/network bindings.
- Token balances, allowances, fees and gross debits are checked before source execution.
- Burn simulation catches many contract/calldata failures before the burn prompt.
- Destination relaying has an explicit relayer-gas sufficiency check.
- Historical status records include native balances for several failed/verified testnet checks; these are evidence snapshots, not a current preflight guarantee.
- Partial execution is recoverable by stage and hash; Tacenda does not silently fabricate a receipt or local balance.

## Smallest safe correction

Add a read-only `gasPreflight` boundary before the first irreversible step:

1. For every customer-paid EVM transaction, estimate gas with the exact calldata, read current gas price and native balance, and compute required native gas with a bounded safety margin.
2. Aggregate approval + burn requirements for each source chain, including multiple selected fragments on the same chain.
3. Include the Standard destination merchant transfer in the destination-chain customer budget when it is customer-paid.
4. For Stellar customer-signed transactions, simulate/prepare each operation, read XLM balance and minimum reserve, and distinguish customer-paid, sponsor-paid and relayer-paid steps.
5. Persist the preflight snapshot for display and revalidate immediately before the first irreversible transaction. If it changed, stop before approval/burn/deposit and tell the customer exactly which native-gas reserve is missing.
6. Keep the existing stage/hash recovery path; gas preflight must not auto-retry or deduct principal.

Estimated scope: approximately 0.5–1 engineering day for the narrow supported routes, plus 6–10 targeted regression cases for approval shortfall, burn shortfall, same-chain multi-leg aggregation, Standard transfer, Stellar reserve, sponsor balance and stale-preflight revalidation. This is a recommendation only; it was not implemented during the frozen audit.

## Submission disclosure

For judging, describe gas handling as: “Tacenda has a locally tested, read-only EVM gas preflight for the configured Ethereum Sepolia, Base Sepolia and Arbitrum Sepolia customer-paid legs, including Base L1 data fees and fail-closed planner integration. Stellar XLM/resource-fee preflight and generic SPP fee sponsorship remain unverified/partial.” Do not claim universal route-wide gas sufficiency, live browser verification or generic Stellar sponsorship.
