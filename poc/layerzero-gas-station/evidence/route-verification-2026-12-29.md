# LayerZero XLM gas-station route verification

Date: 2026-12-29 (America/Chicago)

Status: **PASS for Test A — native ETH delivery independently verified; Test B
pending**.

## Authorized execution checkpoint — stopped before payment

The authorized run generated a disposable recipient locally and then stopped
before any paid transaction because the required signer for the existing funded
Arbitrum wallet was unavailable in this session. The only local EVM key is the
separate CCTP destination-relayer key; it derives to
`0xfEDAa7982C5F42095CD0599A6EB62df4349e0d91`, not the approved payer
`0x532647B5E7a59F53f531e0e2ae793db96C2aff98`, and it had zero ETH and zero
USDC. It was not used or exposed.

Recipient wallet:

- Public address: `0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50`
- Key file: `.wallet/arbitrum-recipient.json` (Git-ignored, directory mode
  `0700`, file mode `0600`); the private key is not recorded in this evidence.
- Arbitrum Sepolia read-only block: `0x14663728`
- Initial ETH: exactly `0 wei` (`0 ETH`)
- Initial native USDC: exactly `0` raw units (`0.000000 USDC`)

Approved payer read-only state at the same check:

- ETH: `9983216135771500 wei` (`0.0099832161357715 ETH`)
- Native USDC: `18797066` raw units (`18.797066 USDC`)

No preparatory USDC transfer, re-quote for this fresh recipient, Stellar send,
LayerZero message, native drop, or final USDC transfer was submitted. Because
the stop condition was reached before execution, there is no transaction hash,
GUID, destination execution hash, actual XLM debit, or final balance to report.

## Resumed-run checkpoint — stopped on recipient funding mismatch

The user reported a manual `0.001000 USDC` transfer to the recipient. The
independent read-only check at approximately `2026-12-29T18:30:34Z` did not
observe it:

- Native USDC contract checked: `0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d`
- PublicNode head: `0x14663ee3`; recipient ETH: exactly `0 wei`; recipient
  USDC: exactly `0` raw units
- Arbitrum official RPC head: `0x14664130`; recipient ETH: exactly `0 wei`;
  recipient USDC: exactly `0` raw units
- Native USDC `Transfer` logs to the recipient: none found while scanning the
  recent 500,000-block window on the PublicNode RPC
- Approved payer USDC remained `18797066` raw units (`18.797066 USDC`)

The intended return call used the exact amount `1000` raw units and the
approved payer as recipient. `eth_estimateGas` did not produce a gas estimate;
it reverted first with `ERC20: transfer amount exceeds balance`. The recipient
also had exactly zero native ETH, so it could not pay any return gas. No failed
transaction was signed or submitted.

The separate Stellar gas account authorization was verified without spending:
the local `deployer` alias resolves to
`GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5`, and an offline
signature probe over a built read-only envelope succeeded (envelope hash
`395c0bf272048e0846b1f55e5d72e5e84d402ba550379ba237f902dd13f0dabb`). This
was not submitted.

The stop condition was reached before obtaining a fresh execution quote or
spending XLM. The earlier read-only reference quote remains `10.1852689 XLM`
for `0.0005 ETH`; it is not a fresh quote for an execution that did not pass
the recipient-funding gate.

## Live deployment registry

Fetched from `https://metadata.layerzero-api.com/v1/metadata/deployments`.

| Network | LayerZero EID | Endpoint V2 | ULN / Executor | Active DVN observed |
|---|---:|---|---|---|
| Stellar Testnet | `40600` | `CALTBA5S6GRJEHAXFP45LGGLKWWAF7HTZCPNUBUJF2HWWRRLQNV35AIV` | ULN `CCMLPCAWCPIIMXOHJJKU3NZLOFTT2O6QTB2UUFPN6SEHLK35QRHVKKMB`; Executor `CCAVZ7ESAV3PDJ6PISRCXVZCXFFH4NGI7K7MVMZZDR33LC5AD3UPZATT` | LayerZero Labs `0x7e4b19f130f71d887a1a308add8e214686d426094b05958465cb64952861c1fc` |
| Arbitrum Sepolia | `40231` | `0x6edce65403992e310a62460808c4b910d972f10f` | Executor `0x5df3a1cebbd9c8ba7f8df51fd632a9aef8308897`; Receive ULN `0x75db67cdab2824970131d5aa9cecfc9f69c69636`; Send ULN `0x4f7cd4da19abb31b0ec98b9066b9e857b1bf9c0e` | LayerZero Labs `0x53f488e93b4f1b60e8e83aa374dbe1780a1ee8a8` |
| Base Sepolia | `40245` | `0x6edce65403992e310a62460808c4b910d972f10f` | Executor `0x8a3d588d9f6ac041476b094f97ff94ec30169d3d`; Receive ULN `0x12523de19dc41c91f7d2093e0cfbb76b17012c8d`; Send ULN `0xc1868e054425d378095a003ecba3823a5d0135c9` | LayerZero Labs `0xe1a12515f9ab2764b887bf60b923ca494ebbb2d6` |

## Read-only quote

## Candidate source gas identity

The protected SPP note-owner identity is explicitly excluded. The existing
public Stellar CLI alias `deployer` is a separate public address,
`GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5`; read-only
Horizon balance was `19,987.3378409 XLM` on this checkpoint. It is also an
existing protocol deployment identity; its local signing key was verified, but
no use of it has been submitted for this PoC.

The public upstream demo OApp was used only as a quote target:

- Stellar OApp: `CCGXQ2GUT4K5C4FZGIB3X4H6ZFUSFR32E3SR36T7CFVGCSSS24RTINWQ`
- Arbitrum destination OApp: `0xf06c1948d85e7539c6e4b424d620831581c908be`
- Public demo deployer used as the quote's receiver bytes32: `0xa7f6E56fa9FD580E51a8E48514d1001b44DBAc85`
- Payload: `native-drop-read-only`
- Native drop requested: `500000000000000` wei = `0.0005 ETH`
- `lzReceive` gas option: `500000`
- XLM quote: `101852689` stroops = `10.1852689 XLM`
- `zro_fee`: `0`

The successful command was:

```sh
stellar contract invoke \
  --contract-id CCGXQ2GUT4K5C4FZGIB3X4H6ZFUSFR32E3SR36T7CFVGCSSS24RTINWQ \
  --source-account GAD6SUCGUTTLNZC3KQZXCV5KRHKHZI3TZMNOQD6J3YWI3S46YMVSGKPA \
  --network testnet --send=no -- quote_postcard \
  --dst_eid 40231 \
  --text 6e61746976652d64726f702d726561642d6f6e6c79 \
  --options 00030100310200000000000000000001c6bf52634000000000000000000000000000a7f6e56fa9fd580e51a8e48514d1001b44dbac85 \
  --pay_in_zro false
```

The same OApp with only an ordinary `lzReceive` option quoted successfully at
`5155361` stroops. A malformed native-drop option length failed with contract
error `#1000`; the corrected Type-3 native-drop option succeeded. This is
source-side option parsing and fee estimation only, not delivery evidence.

## Upstream pins and attribution

- Demo scaffold: `kaankacar/stellar-layerzero-demos`, commit
  `d260024f5182a56b0234b91f90a2315182382186`, MIT licensed.
- LayerZero Stellar crates used by that scaffold: `LayerZero-Labs/monorepo-external`,
  pinned by the upstream build recipe to `b013ffef` (`Sync packages from
  monorepo: 1.2.53`), with Soroban SDK `25.1.1` and Rust toolchain `1.90.0`.
- The local source and destination contracts are deliberately reduced from the
  upstream Postcard OApp and retain the LayerZero OApp interface shape.

## Still unverified

1. The reported `0.001000 USDC` is visible at the recipient through the
   configured native-USDC contract and has an independently observable incoming
   transaction.
2. A future quote and source OApp send can remain within the approved total
   `20 XLM` cap.
3. A paid LayerZero source message is submitted using the verified peer and
   current registry configuration.
4. LayerZero delivery executes the destination OApp and transfers the exact
   requested native ETH from the intended Executor.
5. The recipient uses only that received ETH to submit a small USDC transfer;
   total economics, final balances and public address/timing correlation are
   reconciled.

## Test A cap-gated execution — stopped before broadcast — 2026-12-29

The user removed preparatory USDC funding as a prerequisite and authorized the
native-drop test independently. The final read-only Arbitrum Sepolia check at
block `0x14664b9f` returned exactly `0 wei` (`0 ETH`) for the dedicated
recipient `0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50`.

The current route configuration was verified before quoting:

- Stellar OApp peer for destination EID `40231`: EVM OApp
  `0xf06c1948d85e7539c6e4b424d620831581c908be`.
- EVM OApp `peers(40600)`: bytes32 peer decoding exactly to Stellar OApp
  `CCGXQ2GUT4K5C4FZGIB3X4H6ZFUSFR32E3SR36T7CFVGCSSS24RTINWQ`.
- Arbitrum Sepolia Endpoint V2: `0x6EDCE65403992e310A62460808c4b910D972f10f`.
- Current receive library: `0x75db67cdab2824970131d5aa9cecfc9f69c69636`.
- Destination receive config: one required LayerZero Labs DVN,
  `0x53f488E93b4f1b60E8E83aa374dBe1780A1EE8a8`, with no optional DVNs.
- Registry executor: `0x5df3a1cebbd9c8ba7f8df51fd632a9aef8308897`.
- The source simulation identified the configured Stellar executor as
  `CCAVZ7ESAV3PDJ6PISRCXVZCXFFH4NGI7K7MVMZZDR33LC5AD3UPZATT` and the
  Soroban DVN fee recipient as
  `CB7EWGPRGD3R3CD2DIYIVXMOEFDINVBGBFFQLFMEMXFWJFJIMHA7ZLSA`.

A fresh `quote_postcard` for the exact recipient and Type-3
`lzReceive`/`lzNativeDrop` option returned:

- Requested native drop: `500000000000000` wei (`0.0005 ETH`).
- `native_fee`: `103378424` stroops (`10.3378424 XLM`).
- `zro_fee`: `0`.
- Simulated executor fee event: `102503046` stroops.
- Simulated DVN fee event: `875378` stroops.

The exact `send_postcard` envelope was then simulated without broadcasting.
Its fee fields were `resource_fee = 157678428` stroops and inclusion fee
`100` stroops, for a simulated Stellar transaction fee of
`157678528` stroops (`15.7678528 XLM`). The required total source expenditure
would therefore be:

`10.3378424 XLM` LayerZero native fee + `15.7678528 XLM` Stellar transaction
fee = **`26.1056952 XLM`**, above the approved **`20 XLM`** maximum.

Per the authorized fee stop condition, the transaction was not signed or
broadcast. Actual expenditure is `0 XLM`. Consequently there is no actual
Stellar transaction hash, LayerZero GUID, destination execution transaction,
native ETH delivery, or destination gas expenditure. The simulator returned
`b4aa2ce74855ab895bc49f9a1719131e5c1a514553039cdd0a1834c81318ca8c` as a
simulation-only packet identifier; it is not an on-chain GUID and must not be
used as delivery evidence.

Test A result: **PARTIAL — not executed because the exact paid path exceeded
the approved cap**. This is a fee-cap stop, not evidence that LayerZero native
delivery failed.

Test B result: **PENDING**. The separate USDC spending test remains outside
this run and was not required or attempted.

Address/configuration explorers: [recipient on Arbitrum Sepolia](https://sepolia.arbiscan.io/address/0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50),
[destination OApp](https://sepolia.arbiscan.io/address/0xf06c1948d85e7539c6e4b424d620831581c908be),
and [source OApp on Stellar Testnet](https://stellar.expert/explorer/testnet/contract/CCGXQ2GUT4K5C4FZGIB3X4H6ZFUSFR32E3SR36T7CFVGCSSS24RTINWQ).
No transaction explorer link exists because no transaction was broadcast.

## Test A executed — native ETH delivery verified — 2026-12-29

The approved cap was increased to `50 XLM`. The final pre-broadcast recipient
read at Arbitrum Sepolia block `0x1466537e` was exactly `0 wei`. The fresh
quote and exact-envelope simulation passed the new cap:

- LayerZero `native_fee`: `103378424` stroops = `10.3378424 XLM`.
- `zro_fee`: `0`.
- Proposed Stellar fee: `158809979` stroops = `15.8809979 XLM`, consisting of
  proposed resource fee `158809879` and inclusion fee `100` stroops.
- Simulated total: `26.2188395 XLM` including the LayerZero native fee.

The single authorized transaction was signed by the existing `deployer` alias
and succeeded on Stellar Testnet ledger `6509370` at
`2026-12-29T18:55:11Z`:

- Stellar transaction:
  [`21c4dc885144dd91f8e394d80d3dd42ac12ca355794edf14b8437488f89a6a94`](https://stellar.expert/explorer/testnet/tx/21c4dc885144dd91f8e394d80d3dd42ac12ca355794edf14b8437488f89a6a94)
- Actual Stellar charged fee: `138099724` stroops = `13.8099724 XLM`.
- Actual inclusion fee: `100` stroops = `0.0000100 XLM`.
- Actual resource fee: `138099624` stroops = `13.8099624 XLM`.
- Non-refundable resource fee: `64113` stroops = `0.0064113 XLM`.
- Refundable resource fee: `138035511` stroops = `13.8035511 XLM`.
- Unused/refunded fee allocation: `20710255` stroops = `2.0710255 XLM`
  (`15.8809979 - 13.8099724`).
- LayerZero native fee actually transferred: `10.3378424 XLM`, split as
  Executor `10.2503046 XLM` and DVN `0.0875378 XLM`.
- Actual total source expenditure: **`24.1478148 XLM`**.

The on-chain LayerZero GUID is
`b4aa2ce74855ab895bc49f9a1719131e5c1a514553039cdd0a1834c81318ca8c`.
LayerZero Testnet tracking reports source `SUCCEEDED`, destination OApp
execution `SUCCEEDED`, and native drop `SUCCEEDED` for the exact recipient and
amount. The two destination receipts are:

- OApp execution:
  [`0x28195695586b18f5174e6eb8fa5260af67010447c207aea38e3ff7fb745f875d`](https://sepolia.arbiscan.io/tx/0x28195695586b18f5174e6eb8fa5260af67010447c207aea38e3ff7fb745f875d),
  block `342250744`, status `1`.
- Native-drop settlement:
  [`0xc4d64ece171d710c65da46ebc948ac953b073c1ede0f98cb714cfa341e1c24c2`](https://sepolia.arbiscan.io/tx/0xc4d64ece171d710c65da46ebc948ac953b073c1ede0f98cb714cfa341e1c24c2),
  block `342250753`, status `1`, applied native drop
  `500000000000000 wei` to the requested recipient.

Independent reads from the official Arbitrum Sepolia RPC show:

- Recipient balance at block `0x14665500` immediately before the drop:
  `0 wei`.
- Recipient balance at block `0x14665501` containing the drop:
  `500000000000000 wei` = `0.0005 ETH`.
- Latest recipient balance: `500000000000000 wei` = `0.0005 ETH`.
- Exact balance increase: `500000000000000 wei` = `0.0005 ETH`.
- Native-drop receipt gas: `1775784000000 wei`.
- OApp execution receipt gas: `4415458104000 wei`.

The source deployer balance reconciles from `19987.3378409 XLM` before the
transaction to `19963.1900261 XLM` after it, matching the actual
`24.1478148 XLM` debit. No paid message was resent.

Test A result: **PASS** — the requested native ETH genuinely arrived through
the LayerZero native-drop executor path.

Test B result: **PENDING** — no preparatory USDC funding or return transfer was
required or attempted for this independent native-delivery test.

LayerZero tracker API evidence:
[`message status by Stellar transaction`](https://scan-testnet.layerzero-api.com/v1/messages/tx/21c4dc885144dd91f8e394d80d3dd42ac12ca355794edf14b8437488f89a6a94).
