# Tacenda verified customer journey index

Updated: 2027-01-01. This index counts customer objectives, not component transactions. An approval, CCTP burn, Stellar arrival, SPP deposit, withdrawal or destination mint is not a separate customer journey.

## Count summary

| Customer capability | Complete journeys | Component / partial evidence | Boundary |
| --- | ---: | ---: | --- |
| Pay Privately | **5** | — | P1 `.130000`, historical P2 `.500000`, post-cancellation `.500000`, private-only `.490000` and corrected fragmented `1.200000` settlements completed on Testnet. Historical P2 and the post-cancellation payment are distinct records and are counted separately. |
| Standard Pay | **1** | — | One public fragmented payment delivered exactly `1.000000 USDC`; no SPP or Vault. |
| Receive Privately | **1** | **2** | One complete preserved checkout-to-Vault journey is now verified for Receive #1. Client A and Client B remain separate verified receiving deposit graphs. The direct Receive inline unlock inconsistency is a UX finding, not a missing chain stage in the accepted journey. |
| Portable Vault recovery | **1 accepted milestone** | — | Encrypted-backup reconstruction and a verified withdrawal; this is recovery evidence, not a new payment journey. |
| Customer-funded XLM Gas Station | **1 payment-followed refill + 1 native-refill workflow** | — | The customer authorizes XLM from Stellar; both routes use Stellar-funded LayerZero delivery. Arbitrum refill was followed by Standard Pay; BNB refill was followed by a native transfer. |
| Customer-funded USDC Gas Station | **1** | — | The customer authorizes bounded USDC, a relayer collects it, and the Stellar treasury funds the same LayerZero delivery with XLM. Limited Arbitrum Testnet refill followed by Standard Pay; custodial and non-atomic. |

## Complete Pay journeys

| Objective | Starting condition | Demonstrated flow | Verified outcome | Stellar role | Evidence |
| --- | --- | --- | --- | --- | --- |
| Private single-source payment | Supported USDC on Arbitrum Sepolia | Arbitrum → Circle CCTP → Stellar SPP → payout G → Base | Exact `0.130000 USDC` merchant credit | SPP private settlement and fresh payout exit | [Ledger](SUBMISSION_TRANSACTION_LEDGER.md) · [Base mint](https://sepolia.basescan.org/tx/0x49f44a507d4195b0a1ea01f945b33adbeb5678a9d0dc9262fbc965da48a95370) |
| Historical fragmented private payment P2 | One connected wallet with Base and Arbitrum balances | Base + Arbitrum → Stellar SPP → payout G → Base merchant | Exact `0.500000 USDC` credit; historical strict-cap failure and reused merchant are preserved | CCTP arrivals, SPP deposits, private withdrawal and payout burn | [Ledger P2 record](SUBMISSION_TRANSACTION_LEDGER.md#demo-2--p2-historical-fragmented-private-payment-050000-usdc) · [Base mint](https://sepolia.basescan.org/tx/0x84a4c219236ea27f9ae83753f2d87f8ab4ed9373d03ed9d46b153e5a7b19ba25) |
| Successful post-cancellation private payment | One connected wallet with Base, Arbitrum and a reviewed Vault contribution; payment `1798772061625` | Base + Arbitrum → Stellar SPP → payout G → Arbitrum merchant | Exact `0.500000 USDC` credit to `0xC50E5C1B7f5915F96852e50Eb6Ad52C8880A475A`; reviewed total debit `0.500364 USDC` | Two attested CCTP arrivals, two SPP deposits, private settlement, fresh payout burn and Arbitrum mint | [Independent reconciliation](SUCCESSFUL_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md) · [Arbitrum mint](https://sepolia.arbiscan.io/tx/0xddb8b9371d142de0d26166da38fcf8f02051ae8110bd5f479a478d5b4ee94e4b) |
| Private-only spend | Existing private SPP notes | Vault → private withdrawal → fresh payout G → Base | Exact `0.490000 USDC` credit | SPP private withdrawal and Stellar CCTP exit | [Ledger](SUBMISSION_TRANSACTION_LEDGER.md) · [SPP withdrawal](https://stellar.expert/explorer/testnet/tx/3ab2c316b460dcce15cb326808677f8d8e61b4791b99f13abe338ad16e17d11f) · [Base mint](https://sepolia.basescan.org/tx/0xfaba5d75a3779472451c2b443be221cb90988151f366e6e62f54f92fc8ed27dd) |
| Corrected fragmented private payment | Base + Ethereum Sepolia balances, strict 5% cap | Base + Ethereum → Stellar SPP → Base merchant | Exact `1.200000 USDC`; reviewed debits `0.397090` + `0.803341` matched exactly | Two attested arrivals, two SPP deposits, private settlement and payout exit | [Reconciliation](FRAGMENTED_PRIVATE_1_RECONCILIATION_2026-12-31.md) · [Base mint](https://sepolia.basescan.org/tx/0x1d16ba7a3462b351dd42a7d2d948ba14b6bef9f2b0d02847def4511d67567a98) |
| Standard public payment | Fragmented public balances | Arbitrum/Base CCTP consolidation → exact public transfer | Exact `1.000000 USDC` merchant transfer | Stellar is intentionally not used | [Ledger](SUBMISSION_TRANSACTION_LEDGER.md) · [merchant transfer](https://sepolia.basescan.org/tx/0x33669c70b60499c1666cb23fb0c6b5aaa54890bff9d26002723922b5b55b8a86) |

## Receive evidence

| Objective | Starting condition | Demonstrated flow | Verified outcome | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| Client A receiving deposit | Base Sepolia payer | Base burn → Stellar forward → independent receiving G → SPP deposit | `.200000 USDC` public arrival and deposit; expected `.1999000` private note after pool fee | **Verified component graph; not counted as complete checkout-to-Vault journey** | [Deposit](https://stellar.expert/explorer/testnet/tx/2b053993577f14e83437645c5daf016ebdb08e93a4dca5846359266dd7f893f7) |
| Client B receiving deposit | Arbitrum Sepolia payer | Arbitrum burn → Stellar forward → independent receiving G → SPP deposit | `.300000 USDC` public arrival and deposit; expected `.2999000` private note after pool fee | **Verified component graph; not counted as complete checkout-to-Vault journey** | [Deposit](https://stellar.expert/explorer/testnet/tx/b348656361008721c36b4a08edf36687913820d7216d6ce5468bfcf3274d7239) |
| Receive #1 checkout | Base Sepolia payer, request `receive-909d3dff-f5a7-41d4-80a9-bfc4f3f3f680` | Request-bound burn → Circle attestation → Stellar arrival → SPP shielding | `.0500000 USDC` public arrival; `.0499000 USDC` protected note credit after the `.0001000 USDC` SPP fee; saved request is `complete` | **Complete live acceptance in the preserved Testnet browser**; Vault-first unlock sequence used | [Base burn](https://sepolia.basescan.org/tx/0x868751edaafc0340c5154f625a5446ad018f4aee6fb655a17a43c1ca6718412f) · [Stellar arrival](https://stellar.expert/explorer/testnet/tx/2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117) · [Vault shielding](https://stellar.expert/explorer/testnet/tx/137ed2e6dc923a269b2b319a4dc29c7b46a3b5bececc91514c794d132b904a86) · [acceptance record](RECEIVE_1_ACCEPTANCE_2027-01-01.md) |

## Vault recovery and Gas Station evidence

| Objective | Verified outcome | Evidence |
| --- | --- | --- |
| Portable Vault recovery | Separate Brave context reconstructed the protected identity, `0.0097040 USDC` and ten synchronized notes from encrypted backup; a subsequent withdrawal delivered `0.0000010 USDC`. | [Recovery report](PORTABLE_VAULT_RECOVERY_EVIDENCE_2026-12-31.md) · [withdrawal](https://stellar.expert/explorer/testnet/tx/5008e17edd22ef8bf37942888d889994a46398ccb78e54d3c1a93b41dac66efa) |
| Arbitrum customer-funded XLM refill | Exact `0.000005 ETH` delivered once by consumed GUID; followed by exact `0.250000 USDC` Standard payment. The customer authorized XLM; Stellar funded LayerZero delivery. | [Customer acceptance](GAS_STATION_CUSTOMER_ACCEPTANCE.md) · [Stellar source](https://stellar.expert/explorer/testnet/tx/b0c81188236624c1cc3ad965f1c1cf74afae6ccfbf1d32a9756ff713a7408cc2) · [delivery](https://sepolia.arbiscan.io/tx/0x19050b255dc7e2d769afc176c12a1649fc83a8b253d16cbfec695bee82996b96) · [payment](https://sepolia.arbiscan.io/tx/0x468ee9c02e5eb130a415b348264103999a869474bb271af6581b281d594033ef) |
| BNB customer-funded XLM refill | Exact `0.00001 tBNB` delivered; followed by a customer-authorized native `0.000001 BNB` transfer. The customer authorized XLM; Stellar funded LayerZero delivery. | [Customer acceptance](GAS_STATION_CUSTOMER_ACCEPTANCE.md) · [native transfer](https://testnet.bscscan.com/tx/0xefc62ee831fc45ae983665204318579d03ae255ad5bd731465612a6028f8477e) |
| Arbitrum customer-funded USDC refill | Exact `0.001000 USDC` collection, `0.000005 ETH` delivery and subsequent Standard payment. The relayer collected USDC; the Stellar treasury funded LayerZero with XLM. | [USDC collection](https://sepolia.arbiscan.io/tx/0xa20c0761cf5f7c5c02b1f3945d4ccedb5a5a844183b46a39e9bc70b9deabba43) · [Stellar source](https://stellar.expert/explorer/testnet/tx/8e8764b9461d7b5ed47ec4a355fda11288a47e3b88be396623726b04a8a4e079) · [delivery](https://sepolia.arbiscan.io/tx/0x99afae6629306b0fe6d1ed0a5289818f68c116b452d165f1e4ca0fc5a5c1a328) · [payment](GASLESS_USDC_IMPLEMENTATION_2026-12-30.md) |

## Gas Station customer-language boundary

The customer-facing asset and the delivery infrastructure are deliberately
separate. In the XLM branch, the customer authorizes XLM from a Stellar wallet.
In the USDC branch, the customer authorizes a bounded USDC charge and the
relayer collects it. Both branches converge on Stellar-funded LayerZero
delivery, where the Stellar treasury/source pays XLM to initiate the message.
LayerZero transports the value; native ETH or tBNB is delivered to the
customer. This is why a customer can benefit from Stellar without already
holding XLM or USDC on Stellar in the USDC branch.

## Verification labels

- **Verified end-to-end customer journey:** the objective completed with reconciled Testnet evidence.
- **Verified component graph:** blockchain stages are real and reconciled, but the customer objective has a missing step or integration boundary.
- **Accepted milestone:** a recovery or infrastructure objective passed without being a complete Pay/Receive journey.
- **Implemented/test verified:** source and automated checks pass; no live customer execution is claimed.
- **Partial / pending:** a material stage remains unverified.

For exact source balances, fee accounting, timestamps, contract addresses and limitations, use the [transaction ledger](SUBMISSION_TRANSACTION_LEDGER.md) and the [evidence audit](SUBMISSION_EVIDENCE_AUDIT.md).
