# Post-cancellation private payment reconciliation — 2026-12-31

Status: **LIVE TESTNET PAYMENT RECONCILED; CUSTOMER ACCEPTANCE RECORDED;
HISTORICAL VAULT-SELECTION DEFECT CORRECTED IN PUBLISHED SOURCE**.

This document preserves the successful customer journey observed in the
dedicated Brave profile after historical Payment #2 was cancelled. All chain
checks below were read-only. No additional transaction, approval, revocation,
identity replacement or storage reset was performed during reconciliation.

## Customer journey and local evidence

- Historical Payment #2: `1798760188181`; the preserved profile contains its
  `cancelled-history` Activity record and did not reactivate it.
- New payment identifier: `1798772061625`.
- Merchant: `0xC50E5C1B7f5915F96852e50Eb6Ad52C8880A475A`.
- Destination: Arbitrum Sepolia.
- Settlement: Private Pay through Stellar SPP.
- Merchant amount: `0.500000 USDC`.
- Fresh payout identity: `GAPNV5XLMV3U2BVV4PFMS6H2GOL23CC6RKY6ZDPHZAASEISEX37M553V`.
- Funding identity: `GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX`.
- Preserved Activity receipt state: `settled`, destination receipt confirmed,
  completed at local timestamp `1798772190377`.

The preserved reviewed plan was mixed, not Base/Arbitrum-only:

| Source | Reviewed contribution | Gross debit | Result |
| --- | ---: | ---: | --- |
| Private Vault | `0.000480 USDC` | `0.000480 USDC` | Included by the historical plan |
| Base Sepolia | `0.377235 USDC` | `0.377235 USDC` | Burned and delivered to Stellar |
| Arbitrum Sepolia | `0.122649 USDC` | `0.122649 USDC` | Burned and delivered to Stellar |
| **Total** | — | **`0.500364 USDC`** | `0.500000 USDC` merchant settlement |

Funding preference was smallest-first, strict five-percent utilization,
adaptive increase off, and Ethereum funding excluded. The Vault contribution
is a preserved application receipt fact; it is not a new on-chain external
funding leg. This is the exact behavior the follow-up selection correction
must prevent unless the customer explicitly selects the Vault.

This receipt preserves the historical behavior and is not retroactively
changed. Published commit `f3c594289564a56a92ca34cb500f50310672fa71` now
starts a new Pay draft with the Stellar Vault source disabled until the
customer explicitly selects it, persists that selection in the reviewed plan
and covers the boundary with the payment-persistence regression. No corrected
live replay is claimed in this reconciliation document.

## Reconciled transaction graph

| Stage | Evidence | Read-only result |
| --- | --- | --- |
| Base approval | [`0x99b5c1e5…1877a`](https://sepolia.basescan.org/tx/0x99b5c1e50c60e733a66ecbc18b7a7cd5d39c81cae8d35827ba1e773e4471877a) | Successful exact `377235` raw-unit approval |
| Base CCTP burn | [`0xa2d9b1e0…8b67`](https://sepolia.basescan.org/tx/0xa2d9b1e0b0b55e394a54b3b5a252b710d8a8637035be8dbebc9642e6e0838b67) | Successful `377235` raw units; Circle fee `49` raw units; net `0.377186` USDC |
| Base Stellar arrival | [`69075c8b…3454`](https://stellar.expert/explorer/testnet/tx/69075c8b426a7cb73bdc23f0d1d51fad1b2df9600bfdb3d22427e9ffd5fa3454) | Successful; `0.3771860` USDC arrived at the funding identity |
| Base SPP deposit | [`e8111920…9f0c`](https://stellar.expert/explorer/testnet/tx/e81119206917f5cb7898006442cd0db305b3d3ce0029a4338c48e25ae7d59f0c) | Successful; public input `0.3771860` USDC; SPP fee `0.0001000` USDC |
| Arbitrum CCTP burn | [`0x944a2e92…b706`](https://sepolia.arbiscan.io/tx/0x944a2e9279ab7a87f35884065de436a94e1d8081cee346ace4c01c01d978b706) | Successful `122649` raw units; Circle fee `15` raw units; net `0.122634` USDC |
| Arbitrum Stellar arrival | [`c9138523…6b0a`](https://stellar.expert/explorer/testnet/tx/c91385237fa293b7324824cff97a8b1871ced15aadfd28a899fc4fe940a46b0a) | Successful; `0.1226340` USDC arrived at the funding identity |
| Arbitrum SPP deposit | [`27f3e80e…13ac`](https://stellar.expert/explorer/testnet/tx/27f3e80ee1ed51ddabf9ec839bf653d1adcc07c27f2ea8a13584c369c8913ac9) | Successful; public input `0.1226340` USDC; SPP fee `0.0001000` USDC |
| Private settlement / outbound burn | [`69c6256b…6d5c`](https://stellar.expert/explorer/testnet/tx/69c6256b0f7362b34b801c709a5e441168187ea56f470aafce90228fe7096d5c) | Successful `0.5000000` USDC burn from the fresh payout G; Stellar fee `14,235` stroops |
| Arbitrum destination mint | [`0xddb8b937…4e4b`](https://sepolia.arbiscan.io/tx/0xddb8b9371d142de0d26166da38fcf8f02051ae8110bd5f479a478d5b4ee94e4b) | Successful CCTP `receiveMessage`; exact `0.500000 USDC` credited to the merchant |

Circle Iris returned `status=complete` for the Base inbound message, Arbitrum
inbound message and Stellar outbound message. The decoded message bodies were
respectively `377235`, `122649` and `500000` raw USDC units, with executed
Circle fees `49`, `15` and `0` raw units. The final Arbitrum mint was submitted
by Circle's relayer and is not a customer wallet authorization.

## Accounting and balances

```text
Base gross debit                    0.377235 USDC
Arbitrum gross debit                0.122649 USDC
Private Vault contribution          0.000480 USDC
Total reviewed source debit         0.500364 USDC
- Circle inbound fees               0.000064 USDC
- two SPP deposit fees              0.000200 USDC
- SPP withdrawal fee                0.000100 USDC
= exact merchant delivery           0.500000 USDC
Unused fee reserve                  0.000000 USDC
```

The public payer balances after settlement are Base `7.167480 USDC` and
Arbitrum `18.423317 USDC`. Base TokenMessenger allowance is `0`; Arbitrum
allowance is `495265` raw units (`0.495265 USDC`), the prior standing
allowance reduced by the `0.122649` burn rather than a new approval for this
payment. Latest and pending payer nonces are equal on both source chains
(Base `13/13`, Arbitrum `14/14`). The intended merchant balance is exactly
`0.500000 USDC`.

Confirmed EVM execution fees visible in the public receipts were:

- Base approval: `343,709,400,000` wei.
- Base CCTP burn: `700,302,400,000` wei.
- Arbitrum CCTP burn execution component: `2,632,082,112,000` wei.
- Arbitrum destination mint relayer execution component:
  `3,595,565,520,000` wei.

The Arbitrum public receipt exposes the L2 execution component and
`gasUsedForL1`, but not a separately materialized L1 data-fee field. The
report therefore does not claim an L1-inclusive Arbitrum total. Stellar
transaction fees were `60,136` and `60,136` stroops for the two inbound
arrivals, `10,413,010` and `10,417,154` stroops for the SPP deposits, and
`14,235` stroops for the outbound burn.

## Duplicate, identity and persistence checks

- One matching Base burn, one matching Arbitrum burn, two SPP deposits, one
  outbound CCTP burn and one destination mint were found for this payment.
- No duplicate burn, deposit, withdrawal or merchant mint was found in the
  reviewed graph.
- The payout G is distinct from the EVM funding wallet and the SPP funding G.
- The preserved receipt has a fresh payout identity for this payment; no
  replacement identity was created during reconciliation.
- Payment #2 remains in cancelled history with no submitted transaction hash;
  payment `1798772061625` is the only matching completed record for this
  merchant/amount/destination combination in the preserved profile.
- Encrypted recovery records and the customer Vault identity were not deleted,
  reset or replaced. The current application still displays the Vault as
  locked until the customer unlocks it; a live Vault balance read was not
  performed in this read-only chain pass.

## Checkpoint references

- Application checkpoint before the evidence-only commit: `e1a957e`
  (`Implement read-only payment recovery cancellation`).
- Evidence commit: the commit containing this document and the corresponding
  checkpoint updates.
- Rollback reference for subsequent UX corrections: evidence commit first,
  then `e1a957e` if a correction must be isolated.

This record is evidence of one successful customer Pay journey on Testnet. It
does not claim anonymity, universal unlinkability, three-run category
completion or production readiness.
