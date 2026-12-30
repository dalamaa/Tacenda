# Gas Station integration checkpoint

Date: 2026-12-29

Status: Arbitrum baseline plus BNB native route implemented locally after
contract-level Testnet verification; ordinary Freighter/browser acceptance
remains pending.

## BNB native route extension — 2026-12-30

The shared registry and adapter now support the verified Stellar Testnet → BNB
Testnet native route alongside Arbitrum. BNB uses its own EID, receiver,
destination RPC/explorer, native asset label and Testnet presets; quotes and
delivery reconciliation bind the selected route and use its receiver. The BNB
receiver has trusted-peer, exact-value, GUID-consumption and atomic-forwarding
evidence from a fresh zero-balance recipient. BNB stablecoin Pay/Receive was
not enabled.

This checkpoint records the application boundary for the Gas Station integration before the customer-workflow UI correction:

- Gas Station uses a customer-controlled Freighter Stellar G-account for signing and funding. It rejects the protected SPP note-owner identity and has no development-wallet funding fallback.
- The destination is the connected customer EVM wallet on Arbitrum Sepolia. The revised native-value `lzReceive` path is used exclusively; the rejected native-drop path is not used.
- Quotes and Soroban simulations are fresh and bound to source, destination, amount, payload, options and ledger. The UI shows expected and maximum XLM expenditure and stops before authorization when reserve, restoration, route or delivery evidence is unsafe.
- Delivery reconciliation requires the source GUID, destination execution evidence, one-time receiver event and exact native balance credit. Receipts and active recovery state persist across refresh; duplicate submissions are rejected or resumed from the saved checkpoint.
- The application preflights native EVM gas for both Standard and Private payment funding legs and invalidates the result when the reviewed payment changes.

Evidence preserved in the repository includes the Gas Station `6/6` and gas-preflight `6/6` regressions, the isolated LayerZero PoC preflight/receiver evidence, and the existing Testnet deployment records. No transaction or deployment is performed by this UI checkpoint.

Browser acceptance is not claimed here: the preserved browser profile was not available to this session. The required origin is `http://localhost:3001`; manual verification must preserve that origin and all existing browser storage.
