# Gas-awareness audit

Audit method: source inspection and read-only evidence only. No wallet authorization, transaction, deployment or balance change was performed.

## Verdict

**Overall: PARTIAL.** Tacenda estimates some required gas and explicitly checks the destination relayer’s native balance, but the current customer-paid path does not perform one aggregate native-gas sufficiency check for every required transaction before the first irreversible payment step. Stellar fee/reserve sufficiency is also read or delegated in places, but not enforced as a complete preflight for the whole route.

This is a safety/documentation finding, not a claim that the historical transactions failed for gas. Historical records show some gas was sufficient at the time of execution. The issue is that the current implementation does not guarantee an early, route-wide answer for a future customer.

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

For judging, describe gas handling as: “Tacenda estimates and simulates several transaction stages, explicitly checks the application destination relayer, and preserves recoverable state; a complete customer native-gas preflight across every multi-stage route remains a known limitation.” Do not say that every route checks gas sufficiency before payment begins.
