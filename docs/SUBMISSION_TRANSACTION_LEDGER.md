# Tacenda transaction ledger and evidence reconciliation

All links below are Testnet explorers or Circle Iris. The ledger records historical executions; it does not imply that the current Vercel deployment was exercised in the same browser session. No transaction was submitted while preparing this document.

The independent reconciliation of the successful `0.500000 USDC` private
payment is recorded in
[`SUCCESSFUL_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md`](SUCCESSFUL_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md).
The latest read-only reconciliation of the preserved customer payment and the
Pay workspace correction verification are also recorded separately in
[`POST_CANCELLATION_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md`](POST_CANCELLATION_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md)
and [`PAY_WORKSPACE_CORRECTIONS_2026-12-31.md`](PAY_WORKSPACE_CORRECTIONS_2026-12-31.md).
Those records do not add a transaction count or change any historical receipt.

## Common configuration

| Component | Identifier |
| --- | --- |
| Base Sepolia native USDC | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| Arbitrum Sepolia native USDC | `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d` |
| EVM CCTP TokenMessenger | `0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA` |
| EVM CCTP MessageTransmitter | `0xE737e5cebeeba77EFE34d4AA090756590b1CE275` |
| Stellar CCTP domain | `27` |
| Stellar USDC issuer | `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` |
| Stellar USDC SAC | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` |
| SPP USDC pool | `CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX` |
| Connected EVM funding wallet in the reconciled P1/P2/Standard records | `0x532647B5E7a59F53f531e0e2ae793db96C2aff98` |

## Demo 1 — P1 historical single-source private payment, `.130000 USDC`

Customer journey: Arbitrum Sepolia → Circle CCTP → Stellar mint/forward → SPP deposit → private withdrawal to fresh payout identity → Stellar CCTP → Base Sepolia merchant.

| Stage | Source / destination | Amount and result | Evidence |
| --- | --- | --- | --- |
| EVM approval | Funding wallet → Arbitrum TokenMessenger | `0.150000 USDC` allowance | [`0xadda9248…20b6`](https://sepolia.arbiscan.io/tx/0xadda9248249729ef92b4700735287ea11daa4f2bef4e448aa5375e81c17b20b6) |
| Inbound burn | Arbitrum Sepolia, connected wallet `0x532647…ff98` → Stellar domain 27 | `0.130217` gross; `0.000016` Circle fee; `0.130201` net | [`0x891acb89…bb23`](https://sepolia.arbiscan.io/tx/0x891acb89a8de77e16fe59f7188dbf832f54da445b8d72e91fe3240044a42bb23) |
| Stellar mint/forward | Stellar CCTP forwarder → SPP funding G | `0.1302010` Stellar USDC | [`6bad974c…ce9d`](https://stellar.expert/explorer/testnet/tx/6bad974cf5024e4e383e48cb46ccaf5063fd788a25e03c179b1a8a4ec468ce9d) |
| SPP deposit | Funding G → SPP pool | `0.1302010` public input; `0.0001000` pool fee; expected private note value `0.1301010` | [`d5d5cac1…d9f8`](https://stellar.expert/explorer/testnet/tx/d5d5cac19a114381acb09201ed033b732e7bbe81e59dbc915fd5901289f4d9f8) |
| SPP withdrawal | SPP pool → fresh payout G | Private withdrawal for the `.130000` settlement; pool withdrawal fee accounted by the historical record | [`b0984a74…508a`](https://stellar.expert/explorer/testnet/tx/b0984a74be0d9cbb3851e91b2368368e7051a35c7ed89a63490f54ffdf9508a4) |
| Outbound burn | Fresh payout G → Stellar CCTP | Successful outbound burn | [`04fea03c…adfc`](https://stellar.expert/explorer/testnet/tx/04fea03cd3bb0ca31e46c9a23119416030af6b6ac78220b0b0c53dc7a495adfc) |
| Final mint | Stellar domain 27 → Base Sepolia merchant `0xbAf228755E5D97112F6EfBf79E03d179eE534fdA` | Exact `0.130000 USDC`; CCTP nonce consumed | [`0x49f44a…5370`](https://sepolia.basescan.org/tx/0x49f44a507d4195b0a1ea01f945b33adbeb5678a9d0dc9262fbc965da48a95370) |

Verdict: **LIVE VERIFIED for one historical execution**. This is the earliest complete private route and demonstrates the original signer-separation design as recorded at that checkpoint. It does not demonstrate repeatability or current-deployment browser behavior.

## Demo 2 — P2 historical fragmented private payment, `.500000 USDC`

Customer journey: Base Sepolia + Arbitrum Sepolia balances from one connected EVM wallet → Circle CCTP → Stellar SPP → payout G → Base Sepolia.

| Stage | Source / destination | Amount and result | Evidence |
| --- | --- | --- | --- |
| Base source burn | Connected wallet `0x532647…ff98` on Base Sepolia → Stellar domain 27 | `0.439991` gross; `0.000057` Circle fee; `0.439934` net | [`0x92f3402f…d6b0a`](https://sepolia.basescan.org/tx/0x92f3402f0826d58358febead83f21d7601db317d84832bfd372a34f2facd6b0a) |
| Arbitrum source burn | The same connected wallet `0x532647…ff98` on Arbitrum Sepolia → Stellar domain 27 | `0.060375` gross; `0.000007` Circle fee; `0.060368` net | [`0x7a28c8c7…d70e8`](https://sepolia.arbiscan.io/tx/0x7a28c8c7690aa64137f71174085775bb3d67a3c5c04407d548a8449b3a6d70e8) |
| Stellar forwards | CCTP forwarder → SPP funding identity | `0.439934` and `0.060368` net arrivals | [`4a2f44ae…b417`](https://stellar.expert/explorer/testnet/tx/4a2f44ae79afb3803345f773a92206c93b3fde9c4c276defa56417854babd417) and [`3064bc…c48b`](https://stellar.expert/explorer/testnet/tx/3064bc017fcad4ae81f9881110aa2d174c6a195fc32f67ac090826ddaa3ec48b). |
| SPP deposits | Funding identity → SPP pool | Two deposits, pool fee accounted in the route | [`ccb3d062…18fc`](https://stellar.expert/explorer/testnet/tx/ccb3d0623ae7964eb9e266bff809b05fd62357209aaa5c003fbc0256c44818fc) and [`fb004811…25e1`](https://stellar.expert/explorer/testnet/tx/fb004811d2ab503c8f439daa1b554fa4964de52205fa62d5fe51f7aac28425e1) |
| SPP withdrawal | SPP pool → fresh payout G `GDJG6RFO…25N6V` | `0.5000000 USDC` private withdrawal | [`b9be3240…c380`](https://stellar.expert/explorer/testnet/tx/b9be324054e11da8beddb90e99b4fd5056dbc089dda0daa21a086c570bd2c380) |
| Payout allowance | Payout G → confidential USDC SAC | Allowance before outbound burn | [`c59019f5…419c`](https://stellar.expert/explorer/testnet/tx/c59019f52e71254537475755841134c8052c68278ae162416d32c74c63a4419c) |
| Outbound Stellar burn | Fresh payout G → Base domain 6 | Successful CCTP burn | [`6087d46e…9f15`](https://stellar.expert/explorer/testnet/tx/6087d46ea8fd00ab2e921227df43c77b5d3f0f9c16924eda4385c99c51945f15) |
| Final destination mint | Relayer → Base MessageTransmitter | Successful `receiveMessage`; exactly `0.500000 USDC` | [`0x84a4c219…ba25`](https://sepolia.basescan.org/tx/0x84a4c219236ea27f9ae83753f2d87f8ab4ed9373d03ed9d46b153e5a7b19ba25) |

### P2 reconciliation corrections

- Read-only Base and Arbitrum receipts both report `from = 0x532647B5e7a59F53f531e0e2ae793db96c2aff98`. This is one connected wallet with balances on two networks, not two source wallets.
- The final Base receipt is a `MessageTransmitter.receiveMessage` call submitted by the relayer `0xfedaa7982c5f42095cd0599a6eb62df4349e0d91`. Its USDC transfer event credits `0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4` for `500000` raw units.
- That recipient is the same merchant used by the Standard `.1.000000` payment. The historical P2 recipient is therefore not fresh. The private settlement remains valid, but recipient-history separation is not proven.
- Historical gross source debit is `0.500366`; Circle fees total `0.000064`; net Stellar arrival is `0.500302`. The route’s `.500000` private withdrawal and exact destination credit are valid evidence independent of the strict-utilization issue.
- Strict five-percent Base utilization is a historical **FAIL**: the exact floor cap was `0.439989`, while reviewed debit was `0.439990` and confirmed burn was `0.439991`. The later integer/raw-unit correction and `test:dust` evidence do not retroactively change this transaction or prove a corrected live route.

Verdict: **LIVE VERIFIED for one historical private execution; strict-cap compliance FAIL; fresh-recipient claim REJECTED; current-deployment interaction unverified**.

## Demo 3 — Successful post-cancellation private payment, `.500000 USDC`

This is a distinct customer journey from the historical P2 execution above. It
has a different preserved payment record, source burns, Stellar funding
identity, payout identity, destination transaction and merchant address. It is
not a corrected replay of P2 and the P2 cap failure does not transfer to it.
The cancelled local record `1798760188181` must not be mapped onto the P2 hash
set above: the post-cancellation reconciliation found no submitted transaction
for that cancelled record. The P2 chain graph is retained as its own historical
evidence record, identified by its Base-ending transaction set.

| Identity / stage | Historical P2 | Post-cancellation payment |
| --- | --- | --- |
| Preserved application record | Historical P2 evidence record; its P2 chain graph is the Base-ending execution above | Payment `1798772061625`; historical cancelled record `1798760188181` is separate and has no matching submitted hash |
| Source burns | Base [`0x92f3402f…d6b0a`](https://sepolia.basescan.org/tx/0x92f3402f0826d58358febead83f21d7601db317d84832bfd372a34f2facd6b0a) + Arbitrum [`0x7a28c8c7…d70e8`](https://sepolia.arbiscan.io/tx/0x7a28c8c7690aa64137f71174085775bb3d67a3c5c04407d548a8449b3a6d70e8) | Base [`0xa2d9b1e0…8b67`](https://sepolia.basescan.org/tx/0xa2d9b1e0b0b55e394a54b3b5a252b710d8a8637035be8dbebc9642e6e0838b67) + Arbitrum [`0x944a2e92…b706`](https://sepolia.arbiscan.io/tx/0x944a2e9279ab7a87f35884065de436a94e1d8081cee346ace4c01c01d978b706) |
| Funding allocation | Base `0.439991` + Arbitrum `0.060375`; gross `0.500366 USDC` | Base `0.377235` + Arbitrum `0.122649` + Vault `0.000480`; reviewed debit `0.500364 USDC` |
| Stellar funding / payout identities | P2 funding identity and payout `GDJG6RFO…N6V` | Funding identity `GBWRLUZ3…XAFX`; payout `GAPNV5XL…M553V` |
| Destination | Base `receiveMessage` [`0x84a4c219…ba25`](https://sepolia.basescan.org/tx/0x84a4c219236ea27f9ae83753f2d87f8ab4ed9373d03ed9d46b153e5a7b19ba25); recipient `0xcF2648…265B4`, reused by Standard | Arbitrum `receiveMessage` [`0xddb8b937…4e4b`](https://sepolia.arbiscan.io/tx/0xddb8b9371d142de0d26166da38fcf8f02051ae8110bd5f479a478d5b4ee94e4b); merchant `0xC50E5C1B…475A` |
| Outcome | Exact `.500000 USDC` private settlement; historical strict-cap FAIL and reused recipient | Exact `.500000 USDC` private settlement; public graph reconciled, Vault note debit application-confirmed and accounting-consistent |

The complete post-cancellation graph, balances and fee reconciliation are in
[`SUCCESSFUL_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md`](SUCCESSFUL_PRIVATE_PAYMENT_RECONCILIATION_2026-12-31.md).

Verdict: **LIVE VERIFIED for one distinct post-cancellation private execution; current-deployment interaction unverified**.

## Demo 4 — Standard fragmented payment, `1.000000 USDC`

Customer journey: one connected wallet with Base and Arbitrum balances → Arbitrum CCTP consolidation into the wallet on Base → one exact Standard merchant transfer. No SPP, confidential note or Vault.

| Stage | Source / destination | Amount and result | Evidence |
| --- | --- | --- | --- |
| Existing approval | Connected wallet → Arbitrum TokenMessenger | `1.200000 USDC` allowance; reused, no new approval in this execution | [`0xfcf40e74…2e3`](https://sepolia.arbiscan.io/tx/0xfcf40e74501f69a5642e38ff12600f849dab2db57833e864cfda25d1661fa2e3) |
| Arbitrum CCTP burn | Connected wallet `0x532647…ff98` → Base domain 6 | `0.582086` gross; `0.000075` Circle fee; `0.582011` net | [`0x6139bc59…2d1a`](https://sepolia.arbiscan.io/tx/0x6139bc597234c91c94125203f2cbd654e25e239808f7607b28c56894f7b02d1a) |
| Base destination mint | MessageTransmitter → connected wallet | `0.582011 USDC` | [`0x856203a0…0e35`](https://sepolia.basescan.org/tx/0x856203a097909f55e623f25ed150607dbda32f1c6fe187dcd082c72350340e35) |
| Same-chain contribution | Connected wallet on Base | `0.417989 USDC`, reconciled from the reviewed plan and wallet-balance equation, not a separate fabricated bridge transaction | [`STATUS.md`](../STATUS.md) and [`HANDOFF.md`](../HANDOFF.md) |
| Merchant settlement | Connected wallet → `0xcF2648DC3Be8D5e01dE71E3b552A0f895E8265B4` | One exact transfer of `1.000000 USDC` | [`0x33669c70…8a86`](https://sepolia.basescan.org/tx/0x33669c70b60499c1666cb23fb0c6b5aaa54890bff9d26002723922b5b55b8a86) |

Accounting: `0.417989 + 0.582086 = 1.000075` gross source debit; less `0.000075` Circle fee = exact `1.000000` merchant credit. This is a public Standard payment, not a privacy proof.

Verdict: **LIVE VERIFIED for one historical execution; current-deployment interaction unverified**.

## Demo 5 — private-only spend, `.490000 USDC`

Customer journey: existing browser-local private balance → SPP private withdrawal → fresh payout G → Stellar CCTP → Base merchant/recipient.

| Stage | Source / destination | Amount and result | Evidence |
| --- | --- | --- | --- |
| Starting state | Browser-local Vault | Reported `.4998040 USDC`, nine-note snapshot. This state was not read or modified by the audit. | Local browser evidence recorded in `STATUS.md`; not reproducible from the repository alone. |
| SPP withdrawal | SPP pool → fresh payout identity `GBX7A57…NL6U` | `.4900000 USDC` private withdrawal; `.0001000 USDC` SPP withdrawal fee | [`3ab2c316…7d11f`](https://stellar.expert/explorer/testnet/tx/3ab2c316b460dcce15cb326808677f8d8e61b4791b99f13abe338ad16e17d11f) |
| SAC allowance | Fresh payout G → confidential USDC SAC | Successful exact allowance | [`a870558a…9bfd`](https://stellar.expert/explorer/testnet/tx/a870558a4df7f95558a38f4cd031560a88469cb12cdb81c93b06f11e1c589bfd) |
| Stellar outbound burn | Fresh payout G → Base domain 6 | Successful burn; payout identity is the transaction source | [`55f9f1d3…ba31`](https://stellar.expert/explorer/testnet/tx/55f9f1d39ac8b21a6ade2a1cba3f85f4e7af8aba5ed133905acf98fe701eba31) |
| Circle attestation | Stellar domain 27 → Base domain 6 | Complete; `amount=490000`; `feeExecuted=0` | [Circle Iris](https://iris-api-sandbox.circle.com/v2/messages/27?transactionHash=55f9f1d39ac8b21a6ade2a1cba3f85f4e7af8aba5ed133905acf98fe701eba31) |
| Base destination mint | MessageTransmitter → `0x9AF1473a4364E4BcA96bF8E4cAA7a1506100dB3f` | Exact `.490000 USDC`; no second merchant transfer | [`0xfaba5d75…27dd`](https://sepolia.basescan.org/tx/0xfaba5d75a3779472451c2b443be221cb90988151f366e6e62f54f92fc8ed27dd) |

Accounting: `.4901000` reviewed source debit = `.4900000` withdrawal/recipient credit + `.0001000` SPP fee; outbound CCTP fee was zero; expected remaining private balance was `.0097040` if the reported starting snapshot is accepted.

Verdict: **LIVE VERIFIED for one historical private-only settlement**. It proves private-only spending and fresh payout signing, but not that specific Client A/B notes funded the withdrawal.

## Demo 6 — Fragmented Private #1, `1.200000 USDC`

Customer journey: one connected wallet with Base Sepolia and Ethereum Sepolia
balances → Circle CCTP → Stellar CCTP arrivals → two SPP deposits → private
withdrawal → Stellar CCTP → Base Sepolia merchant. This is the first corrected
fragmented-cap execution and the first live Ethereum Sepolia customer route
execution. Full reconciliation, including approval residuals and native fees,
is in [`FRAGMENTED_PRIVATE_1_RECONCILIATION_2026-12-31.md`](FRAGMENTED_PRIVATE_1_RECONCILIATION_2026-12-31.md).

| Stage | Result | Evidence |
| --- | --- | --- |
| Base approval | Exact `0.397090 USDC` approval to TokenMessenger; fully consumed | [`0x294e601d…057706`](https://sepolia.basescan.org/tx/0x294e601db91863bd3d4faad0e716b2ee4c69f9295a2bcd4874d51eaefa057706) |
| Ethereum approval | Customer manually granted `1.300000 USDC`; `0.803341` consumed and `0.496659` remains | [`0xed7e0c09…1e5eb`](https://sepolia.etherscan.io/tx/0xed7e0c096788283033c943898908bb5b345f4e7abe1a68bc6bc00162d5d1e5eb) |
| Base source burn | `0.397090` gross; `0.000051` Circle fee; `0.397039` net | [`0xdcf42532…673fb`](https://sepolia.basescan.org/tx/0xdcf42532fff97fa860906122e2baa33420bad844552da9852ec8c0f511c673fb) |
| Ethereum source burn | `0.803341` gross; `0.000080` Circle fee; `0.803261` net | [`0x3a46f2d4…39fd8`](https://sepolia.etherscan.io/tx/0x3a46f2d4a0e538cff2c9277fd07038290d51fddb4a53ca48266adbf148f39fd8) |
| Stellar arrivals | `0.3970390` and `0.8032610` credited to the funding G | [`6b3d7fee…120f4`](https://stellar.expert/explorer/testnet/tx/6b3d7feed4820e61209c31530fb707f604d61d49a9818a8ada8599a4718120f4), [`74f8aa29…9c98`](https://stellar.expert/explorer/testnet/tx/74f8aa290c161d54538a657f17096de08558d793201583d23b457f431f439c98) |
| SPP deposits | Two successful deposits; each incurs the deployed `0.0001000 USDC` pool fee | [`2f4ab538…a677`](https://stellar.expert/explorer/testnet/tx/2f4ab538f07bbc4d4543cc883ace0b0603b600dba5a5c9515713ffc6516ea677), [`c31336b1…866d`](https://stellar.expert/explorer/testnet/tx/c31336b1876fd8c86c524a6a9986b94f42743067b95e7a1d87bd755f14d2866d) |
| Private withdrawal / outbound burn | One successful `1.200000 USDC` burn from payout G; outbound Circle fee `0` | [`f519c973…a29ed`](https://stellar.expert/explorer/testnet/tx/f519c9736365a300aa1e1a9ec2e254a75cc1d700bb523832782bacb42faa29ed), [Circle Iris](https://iris-api-sandbox.circle.com/v2/messages/27?transactionHash=f519c9736365a300aa1e1a9ec2e254a75cc1d700bb523832782bacb42faa29ed) |
| Final merchant credit | Exact `1.200000 USDC` to `0xd14f8675…ee71b`; one successful receiveMessage | [`0x1d16ba7a…67a98`](https://sepolia.basescan.org/tx/0x1d16ba7a3462b351dd42a7d2d948ba14b6bef9f2b0d02847def4511d67567a98) |

Accounting: `0.397090 + 0.803341 = 1.200431` gross. Circle inbound fees
total `0.000131`; two SPP deposit fees total `0.000200`; the SPP withdrawal
fee is `0.000100`; the outbound Circle fee is zero. The complete fee total is
therefore `0.000431`, leaving an exact `1.200000` merchant credit. The same
payout G appears in the earlier P2 record, so this run proves separate payout
signing but does not prove per-payment identity freshness.

Verdict: **LIVE VERIFIED for one corrected-cap fragmented private execution
and one Ethereum Sepolia customer route execution**. This run qualifies under
Pay Privately and corrected fragmented payments. It does not complete either
three-run category by itself.

## Demo 7 — Receive #1 independent checkout-to-Vault, `.050000 USDC`

Customer journey: a Base Sepolia payer uses the preserved request-bound
checkout → Circle CCTP → Stellar mint/forward → independent receiving G → SPP
shielding into the protected note owner. This is one complete Receive journey;
it is distinct from the earlier Client A and Client B receiving deposit graphs.

| Stage | Source / destination | Amount and result | Evidence |
| --- | --- | --- | --- |
| Base source burn | Preserved Receive #1 payer → Stellar domain 27 | `0.050006 USDC` gross; `0.000006 USDC` CCTP reserve; `0.050000 USDC` net arrival | [`0x868751…412f`](https://sepolia.basescan.org/tx/0x868751edaafc0340c5154f625a5446ad018f4aee6fb655a17a43c1ca6718412f) |
| Stellar mint/forward | CCTP forwarder → request-bound receiving G `GDGP7TZ4…YSXTM` | Successful `mint_and_forward`; `0.0500000 USDC` public arrival; Horizon fee `58536` stroops | [`2d9fb760…f117`](https://stellar.expert/explorer/testnet/tx/2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117) |
| SPP shielding | Receiving G → SPP USDC pool | Successful `transact`; `ext_amount=0.0500000 USDC`, `public_amount=499000` seven-decimal units = `0.0499000 USDC`; `0.0001000 USDC` pool fee; Horizon fee `9986372` stroops | [`137ed2e6…4a86`](https://stellar.expert/explorer/testnet/tx/137ed2e6dc923a269b2b319a4dc29c7b46a3b5bececc91514c794d132b904a86) |
| Final public balance | Receiving G | `0.0000000 USDC` remains after shielding; no second shielding transaction appears in the account history | [Receiving G account](https://stellar.expert/explorer/testnet/account/GDGP7TZ4PS3ANGQ7IN3BFLHOPOI6K2K7YMIEZF2K3WEGD2WSH52YSXTM) |

The saved browser request is `complete` and stores the source burn, Stellar
arrival and SPP settlement hashes. The settlement recovery checkpoint binds
the same three hashes and reuses the saved deposit hash on a resume, so the
existing evidence is exact-once. The customer completed this accepted journey
by unlocking Vault first, returning to Receive and authorizing shielding of
the existing arrival. The direct Receive inline unlock's signer-discovery
inconsistency remains a UX finding; no replacement signer was created.

Verdict: **LIVE VERIFIED for one preserved independent checkout-to-Vault
journey**. This is a historical/local Testnet acceptance, not a claim that the
public Vercel deployment has just repeated the wallet-connected flow. Full
reconciliation details are in [`RECEIVE_1_ACCEPTANCE_2027-01-01.md`](RECEIVE_1_ACCEPTANCE_2027-01-01.md).

## Recovery evidence — isolated Brave Path A, no new transaction

On 2026-12-31, the encrypted identity backup was imported into a separate
Brave `localhost:3001` profile. The reconstructed Vault displayed the exact
post-withdrawal balance `0.0097040 USDC`, `10` synchronized notes, the
documented protected owner and the separate withdrawal signer. Physical Brave
storage was newly created for the run; the original Chrome OPFS database was
not accessed or modified, and no bootnode URL was configured.

The balance reconciles to the historical ledger above:
`0.4998040 - 0.4900000 - 0.0001000 = 0.0097040 USDC`. The screenshot and
storage/identity evidence are in
[`PORTABLE_VAULT_RECOVERY_EVIDENCE_2026-12-31.md`](PORTABLE_VAULT_RECOVERY_EVIDENCE_2026-12-31.md).
The screenshot confirms the aggregate count and balance, but the expanded
ten-row note table was not captured; individual amount/ledger/leaf/spent/
pending values remain an explicitly open evidence item. This recovery produced
no transaction hash.

## Receiving evidence — separate from the four payment demos

The receiving records are genuine historical Testnet evidence, but not a complete integrated two-client-to-private-spend proof. Client A and Client B use independent receiving G identities and the same primary note owner. Client B is explicitly Arbitrum Sepolia.

### Client A — Base Sepolia → independent receiving G → SPP deposit

| Stage | Result | Evidence |
| --- | --- | --- |
| Source burn | Base Sepolia, sender `0xc066ac5d385419b1a8c43a0e146fa439837a8b8c`; `0.200026` gross; `.000026` Circle fee; `.200000` net to Stellar | [`0xbdf133c7…d602`](https://sepolia.basescan.org/tx/0xbdf133c75c5fa2caf25e2ae445b65a336e5c28d08942d91ef6740c270493d602) |
| Receiving identity | `GCQTZTPEF5CMWZ65SEQMWUZKT4QJANFMTFGWKMPJBHIYXA637Q3TMXR7` | CCTP hook and Stellar receiving-account history |
| Stellar mint/forward | Successful at ledger `6492265`; `.2000000 USDC` forwarded to the receiving G | [`61a04f0b…6f8a`](https://stellar.expert/explorer/testnet/tx/61a04f0b56a338eecf10ceacadfcef2f675d576f0fc8e50326f21b21e4466f8a) |
| SPP deposit | Receiving G → pool; `.2000000` public input; expected `.1999000` private note after `.0001000` pool fee | [`2b053993…93f7`](https://stellar.expert/explorer/testnet/tx/2b053993577f14e83437645c5daf016ebdb08e93a4dca5846359266dd7f893f7) |

### Client B — Arbitrum Sepolia → independent receiving G → SPP deposit

| Stage | Result | Evidence |
| --- | --- | --- |
| Source burn | **Arbitrum Sepolia**, sender `0x532647B5e7a59F53f531e0e2ae793db96c2aff98`; `.300039` gross; `.000039` Circle fee; `.300000` net to Stellar | [`0x641c2f5a…c8c4`](https://sepolia.arbiscan.io/tx/0x641c2f5a48c98f1cde9c2440d399381be2d7122dc1365bba7d71c61767dcc8c4) |
| Receiving identity | `GD2XLL2YIEJSX4A3VHA7W7YRIYWENIK7FNISQK7DX4U3E6CVE2KU74EB` | CCTP hook and Stellar receiving-account history |
| Stellar mint/forward | Successful at ledger `6493807`; `.3000000 USDC` forwarded to the receiving G | [`d41f5668…5b99`](https://stellar.expert/explorer/testnet/tx/d41f566885616efb107747ded43d04e300e47fc2133c58a264b98e2f2e445b99) |
| SPP deposit | Receiving G → pool; `.3000000` public input; expected `.2999000` private note after `.0001000` pool fee | [`b3486563…7239`](https://stellar.expert/explorer/testnet/tx/b348656361008721c36b4a08edf36687913820d7216d6ce5468bfcf3274d7239) |

### Receiving reconciliation

- Expected new private-note accumulation from the two deposits: `.1999000 + .2999000 = .4998000 USDC`.
- Later reported Vault snapshot: `.4998040 USDC` across nine notes.
- Difference: `.0000040 USDC`. The repository evidence does not prove whether this is pre-existing private dust, an additional note, rounding/state timing or another browser-local state difference.
- The later `.490000` private-only settlement is successful, but no exported note ID, commitment lineage or equivalent evidence ties that exact withdrawal to the two Client A/B notes. Treat the deposits and the private spend as separately verified, not as a fully proven integrated journey.

## Historical implementation relationship

The six payment demos were produced at different milestone commits and through subsequent fixes. Their chain receipts remain valid historical evidence of what settled on Testnet. Later corrections improve source validation, raw-unit allocation, recovery, signer separation and UI state, but they do not retroactively prove that the corrected implementation was exercised in the current public browser deployment. The current deployment must be verified separately if the submission requires a current-browser claim.
