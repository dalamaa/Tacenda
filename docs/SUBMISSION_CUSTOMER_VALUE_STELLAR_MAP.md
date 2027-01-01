# Tacenda customer value map — where Stellar matters

This is the short customer-facing explanation of Tacenda's Stellar dependency.
It separates Stellar-dependent capabilities from useful functionality that does
not require Stellar, and links each claim to the evidence that supports it.

## Central proposition

> **Your money doesn't have to be on Stellar to benefit from Stellar.**

Tacenda brings Stellar-powered privacy and gas delivery to stablecoin users
across supported blockchains. In the demonstrated USDC-funded Gas Station
workflow and payer-side Receive checkout, the customer uses a supported EVM
wallet and does not need to hold XLM or USDC on Stellar. Direct-XLM Gas Station
funding is different: the customer explicitly authorizes XLM from a Stellar
wallet. Private Pay, Receive and Vault retain their route-specific identity and
signer requirements.

The customer benefits are concrete: pay without making the primary wallet the
merchant-facing signer, receive through an identity that does not disclose the
primary wallet relationship, combine supported USDC fragments without manual
consolidation, choose which balances and amounts to spend, and explicitly
authorize supported USDC or XLM for a Stellar-powered gas refill.

The ecosystem impact beyond the demonstrated routes is potential, not measured:
Tacenda could lower the barrier to trying Stellar-powered services and create a
future path for stablecoin users to become Stellar users. No adoption, revenue,
volume, liquidity-growth or acquisition result is claimed.

## Private Pay

| Question | Answer |
| --- | --- |
| Everyday problem | A customer has stablecoins on more than one network and wants to pay one merchant without exposing the primary holdings relationship unnecessarily. |
| Why it is frustrating or risky | Manual consolidation takes extra steps, while a direct public payment exposes the funding wallet, amount and timing to the counterparty and public observers. |
| What Tacenda does | Tacenda plans exact source fragments from one connected wallet, transports supported USDC through Circle CCTP, and lets the customer choose Standard public settlement or Private settlement. |
| What Stellar makes possible | Stellar is the settlement layer where the selected Private route reaches SPP private notes, performs the private withdrawal and uses a fresh payout G for the public exit. CCTP is transport; it is not the privacy layer. |
| What the customer gains | The merchant receives the requested USDC, while the primary note owner is not reused as the merchant-facing payout signer. This reduces one deterministic signer edge; it does not promise anonymity or unlinkability. |
| Verified evidence | [`SUBMISSION_JOURNEY_INDEX.md`](SUBMISSION_JOURNEY_INDEX.md), [`SUBMISSION_TRANSACTION_LEDGER.md`](SUBMISSION_TRANSACTION_LEDGER.md), the `.130000`, historical P2 `.500000`, distinct post-cancellation `.500000`, `.490000` and corrected `1.200000` Testnet reconciliations, and the [Stellar attribution matrix](SUBMISSION_STELLAR_ATTRIBUTION.md). |

## Private Receive

| Question | Answer |
| --- | --- |
| Everyday problem | A customer wants to receive stablecoins without handing a payer the primary wallet or Vault identity. |
| Why it is frustrating or risky | Reusing a primary receiving address creates a direct public relationship between the payer and the customer's protected holdings. |
| What Tacenda does | Tacenda creates a request-bound receiving G and independent payer checkout, verifies the payer's authenticated CCTP burn and attestation, and routes the Stellar arrival toward a protected deposit. |
| What Stellar makes possible | Stellar SPP supports the delegated boundary where the receiving G signs the public deposit while the primary note owner remains the protected note recipient. |
| What the customer gains | The payer can use a supported EVM wallet without receiving the customer's primary wallet relationship; the customer gets a receiving identity designed for shielding into protected state. |
| Verified evidence | Client A and Client B are reconciled receiving deposit graphs. Receive #1 is a complete preserved checkout-to-Vault journey: Base burn, `0.050000 USDC` Stellar arrival and shielding transaction encoding a `0.0499000 USDC` protected credit. See [`SUBMISSION_JOURNEY_INDEX.md`](SUBMISSION_JOURNEY_INDEX.md) and [`RECEIVE_1_ACCEPTANCE_2027-01-01.md`](RECEIVE_1_ACCEPTANCE_2027-01-01.md). |

## Private Vault

| Question | Answer |
| --- | --- |
| Everyday problem | A customer needs protected balances that can be synchronized, spent, withdrawn and recovered without placing note secrets in the repository or relying on a public balance alone. |
| Why it is frustrating or risky | Browser state can be interrupted, and a public address or an unverified local balance is not portable recovery evidence. |
| What Tacenda does | Tacenda stores encrypted identity material locally, synchronizes SPP notes, validates the recovered identity/address and exposes spending and withdrawal through the existing payment lifecycle. |
| What Stellar makes possible | Stellar Soroban state, SPP notes and the confidential-token foundation provide the protected balance and private withdrawal state that the Vault reconstructs and uses. |
| What the customer gains | The customer can inspect protected holdings, spend a selected private amount through a fresh payout identity and restore a verified browser-local state when the encrypted backup is available. |
| Verified evidence | [`PORTABLE_VAULT_RECOVERY_EVIDENCE_2026-12-31.md`](PORTABLE_VAULT_RECOVERY_EVIDENCE_2026-12-31.md), [`SUBMISSION_JOURNEY_INDEX.md`](SUBMISSION_JOURNEY_INDEX.md) and the verified `0.0000010 USDC` withdrawal. Seed-only recovery and universal browser compatibility are not claimed. |

## Gas Station

| Question | Answer |
| --- | --- |
| Everyday problem | A customer has stablecoins on a destination chain but no native ETH or tBNB to submit the transaction that spends them. |
| Why it is frustrating or risky | The customer can have enough USDC and still be unable to move it; a retry or unclear refill boundary can also double-credit the destination. |
| What Tacenda does | Tacenda accepts one of two customer funding choices, binds the reviewed recipient and native amount, sends one value-bearing refill and reconciles the recipient delta, receiver event and consumed GUID before returning to Pay. |
| What Stellar makes possible | In both choices, Stellar is the funding infrastructure: the customer either authorizes XLM directly from a Stellar wallet, or authorizes a bounded USDC charge that a relayer collects while the Stellar treasury funds the cross-chain delivery with XLM. LayerZero is the transport; ETH or tBNB is what arrives. |
| What the customer gains | A customer does not need to hold XLM or already hold USDC on Stellar to benefit from the USDC-funded path. They can pay with supported USDC or XLM and receive the native gas needed to continue on Arbitrum or BNB Testnet. |
| Verified evidence | [`GAS_STATION_CUSTOMER_ACCEPTANCE.md`](GAS_STATION_CUSTOMER_ACCEPTANCE.md) documents XLM-funded Arbitrum and BNB acceptance; [`GASLESS_USDC_IMPLEMENTATION_2026-12-30.md`](GASLESS_USDC_IMPLEMENTATION_2026-12-30.md) documents bounded USDC collection, Stellar treasury expenditure, LayerZero delivery and the subsequent Standard payment. |

These are explicit customer-authorized refills, not automatic top-ups. Stellar
fee bumps, smart-account sponsorship and reserve mechanisms apply only to
Stellar-side operations where implemented; the external-chain native gas in
this workflow is funded by the Stellar source/treasury with XLM and transported
by LayerZero.

## Fragmented Standard payment and allocation

| Question | Answer |
| --- | --- |
| Everyday problem | A customer has supported USDC fragments across chains and wants one exact payment without manually consolidating every balance. |
| Why it is frustrating or risky | Decimal arithmetic, fee changes and source ceilings can produce an incorrect debit or a plan that cannot execute. |
| What Tacenda does | Tacenda discovers genuine balances, allocates raw integer units, shows exact fees and uses Circle CCTP or a direct transfer according to the selected route. |
| What Stellar makes possible | Nothing in the Standard planner or public transfer is attributed to Stellar. Stellar matters only when the customer selects the Private settlement path; CCTP remains the external transport for the approved cross-chain routes. |
| What the customer gains | One reviewed public payment can use real fragments with explicit accounting, while the product makes the privacy tradeoff honest instead of implying every payment is Stellar-private. |
| Verified evidence | The Standard `1.000000 USDC` historical settlement and [`SUBMISSION_ENGINEERING_DECISIONS.md`](SUBMISSION_ENGINEERING_DECISIONS.md). |

## Ecosystem contribution

Tacenda extends the usefulness of Stellar to customers whose stablecoins are
still on other supported networks. The customer does not have to pre-position
USDC on Stellar, and the USDC-funded Gas Station path does not require the
customer to hold XLM: Stellar supplies the protected settlement or treasury
delivery infrastructure after the customer chooses a supported route. That is
the product contribution; it is not a claim that Tacenda invented SPP, CCTP,
Confidential Tokens, Soroban or LayerZero.
