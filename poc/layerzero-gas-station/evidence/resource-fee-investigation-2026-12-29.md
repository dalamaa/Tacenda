# LayerZero Gas Station resource-fee investigation — 2026-12-29

This investigation is read-only. It does not repeat Test A, submit a LayerZero
message, deploy either OApp, or touch Test B.

## Result

The `13.8099624 XLM` resource fee on Test A was interpreted correctly. The
582-fold discrepancy is primarily a Soroban rent/TTL event on the first
execution of this route, not a 13.8-XLM CPU fee and not an unexplained Stellar
debit.

The successful transaction's Soroban metadata reports:

| Field | Stroops | XLM |
|---|---:|---:|
| Non-refundable resource fee charged | `64,113` | `0.0064113` |
| Refundable resource fee charged | `138,035,511` | `13.8035511` |
| Of which rent fee charged | `138,031,028` | `13.8031028` |
| Total resource fee charged | `138,099,624` | `13.8099624` |
| Inclusion fee charged | `100` | `0.0000100` |
| Total transaction fee charged | `138,099,724` | `13.8099724` |

The remaining refundable resource component after rent was only `4,483`
stroops. The envelope proposed `158,809,879` stroops of resource fee plus
`100` stroops inclusion, so `20,710,255` stroops (`2.0710255 XLM`) was unused
and refunded.

## Exact envelope and Soroban metadata

Successful Stellar transaction:

[`21c4dc885144dd91f8e394d80d3dd42ac12ca355794edf14b8437488f89a6a94`](https://stellar.expert/explorer/testnet/tx/21c4dc885144dd91f8e394d80d3dd42ac12ca355794edf14b8437488f89a6a94)

The decoded envelope contains:

- source account `GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5`;
- `send_postcard` to EID `40231` through the upstream Stellar OApp;
- payload `tacenda-gas-station`;
- full Type-3 options: `500,000` `lzReceive` gas plus a `0.0005 ETH`
  `lzNativeDrop` to `0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50`;
- LayerZero `native_fee = 103,378,424` stroops and `zro_fee = 0`;
- proposed resource fee `158,809,879` stroops;
- resource declaration: `17,811,541` instructions, `50,272` disk-read bytes,
  and `50,496` write bytes;
- diagnostic metrics: `16,687,830` CPU instructions, `9,825,168` memory bytes,
  `39` read entries, `9` write entries and `7` emitted events.

The envelope explicitly listed archived Soroban footprint entries
`[2, 3, 4, 5, 6, 8]`. The v4 transaction metadata reports
`rent_fee_charged = 138,031,028` stroops and records six restored TTL entries
that moved from ledger `6,630,329` to `7,027,770`, plus four already-live
entries moved from `6,997,394` to `7,027,770`. The same metadata records the
OApp `Sent` counter changing from `3` to `4`, the outbound nonce changing, and
the enforced-options/peer state being touched.

This is consistent with a first-use or state-refresh rent charge. The large
amount was refundable resource fee accounting for storage rent/TTL extension,
not a permanently required non-refundable allocation. The non-refundable
charge was only `0.0064113 XLM`, and there is no evidence that the builder
overallocated a non-refundable resource category.

## Why the current simulation is much lower

Two read-only comparisons were made:

1. Re-simulating the exact historical envelope against the current Testnet
   state returned `31,138` stroops (`0.0031138 XLM`) minimum resource fee.
2. Fresh drop-only simulations for the five refill sizes below returned
   `30,958` stroops (`0.0030958 XLM`) minimum resource fee each.

The successful transaction already extended the relevant TTLs to ledger
`7,027,770`. A later simulation therefore does not reproduce the historical
rent event. The earlier `0.0237408 XLM` value was also a current simulation
floor, not a replay of the pre-rent state; it used a different newly-built
transaction and still excluded the historical one-time rent. Current lower
floors are realistically achievable while these entries remain warm, but they
are not a safe first-use or post-expiry forecast.

Stellar's fee model documents separate non-refundable and refundable resource
fees, including storage rent and TTL effects:
[resource limits, metering and fees](https://developers.stellar.org/docs/learn/fundamentals/fees-resource-limits-metering).

## Read-only refill quote and simulation matrix

These rows use the verified upstream OApp, the dedicated recipient, EID
`40231`, the enforced `500,000` `lzReceive` gas, and a caller-supplied
drop-only Type-3 option. They were quoted and simulated at ledgers
`6,510,479` through `6,510,488`. No transaction was signed or broadcast.

| Native drop | Native drop wei | LayerZero quote | Soroban minimum resource fee | Quote + simulated minimum + 100-stroop inclusion |
|---:|---:|---:|---:|---:|
| `0.000005 ETH` | `5,000,000,000,000` | `0.4611647 XLM` | `0.0030958 XLM` | `0.4642705 XLM` |
| `0.000010 ETH` | `10,000,000,000,000` | `0.5593879 XLM` | `0.0030958 XLM` | `0.5724937 XLM` |
| `0.000025 ETH` | `25,000,000,000,000` | `0.8540575 XLM` | `0.0030958 XLM` | `0.8571633 XLM` |
| `0.000050 ETH` | `50,000,000,000,000` | `1.3451734 XLM` | `0.0030958 XLM` | `1.3482792 XLM` |
| `0.000100 ETH` | `100,000,000,000,000` | `2.3274053 XLM` | `0.0030958 XLM` | `2.3305111 XLM` |

The quote accepted all five requested positive amounts. Additional read-only
quotes accepted `1 wei`, `1,000,000,000 wei`, and `100,000,000,000 wei`; the
quote path also accepted a zero-value option, which is not a native-delivery
test. Therefore no positive executor minimum was observed in the quote path.
The executor configuration exposed by the successful simulation has a native
cap of `2.6 ETH`; that cap is not a minimum. The smallest *practical* tested
refill is `0.000005 ETH`, not `1 wei`, because the recipient must have enough
gas for a useful operation.

These are current simulation floors. The successful Test A proves that a
first-use state can add a large rent charge, so production quoting must
preflight the actual footprint/TTL state and retain a conservative resource
buffer rather than adding `0.0030958 XLM` as a universal fixed fee.

## Destination gas capacity estimate

The previous Arbitrum Sepolia read-only estimates measured:

- a plain USDC transfer at `62,977` gas;
- approval at `38,693` gas;
- CCTP burn at `119,121` gas;
- gas price `20,000,000 wei`.

With the project's reasonable `20%` gas safety margin, one USDC transfer is
budgeted at `0.000001511448 ETH`; approval plus burn is budgeted at
`0.000003787536 ETH`. The following counts are floors, not executed receipts:

| Drop | Safe direct USDC transfers | Safe approval + CCTP-burn sequences |
|---:|---:|---:|
| `0.000005 ETH` | `3` | `1` |
| `0.000010 ETH` | `6` | `2` |
| `0.000025 ETH` | `16` | `6` |
| `0.000050 ETH` | `33` | `13` |
| `0.000100 ETH` | `66` | `26` |

`0.000005 ETH` is an emergency refill: enough for one approval/burn-sized
sequence under the measured gas price, but with little volatility headroom.
`0.000025 ETH` is the recommended small reserve for repeated ordinary
transfers. `0.000050` to `0.000100 ETH` is a longer reserve when several
operations must be possible without another refill. CCTP attestation time and
protocol fees are not included in these destination-gas counts.

## Manual XLM-to-Arbitrum ETH benchmark

The public ChangeNOW API catalog currently identifies XLM as network `xlm` and
ETH on Arbitrum as network `arbitrum`. Its live, read-only minimum endpoint
returned:

`minAmount = 1.6968831 XLM`

for standard `xlm/xlm → eth/arbitrum` conversion. The public amount-specific
estimate endpoint returned `401 Unauthorized` without a partner API key, so no
locked ETH output, spread, withdrawal fee, or amount-specific quote was
invented. ChangeNOW's public pair page confirms the XLM/Arbitrum route and its
help page says minimums are dynamic:
[XLM → Arbitrum](https://changenow.io/currencies/stellar/arbitrum),
[minimum-amount policy](https://support.changenow.io/hc/en-us/articles/360011603379-Does-ChangeNOW-have-limits-on-minimal-amounts),
[API reference](https://documenter.getpostman.com/view/8180765/SVfTPnM8?version=latest).

SimpleSwap's public XLM→ETH page lists an Arbitrum route, but its live ranges
and estimates endpoints returned `401 Wrong API key`; no exchange was created.
Its API documentation confirms those endpoints require the partner API key:
[public XLM→ETH page](https://simpleswap.io/crypto-to-crypto/xlm-eth),
[SimpleSwap API guide](https://simpleswap.io/en/affiliate-program/help-center/article/public-api-guide).

Kraken's official documentation confirms ETH withdrawals on Arbitrum One, but
does not provide a public XLM→Arbitrum-ETH conversion quote or withdrawal
minimum in this run:
[Kraken network support](https://support.kraken.com/articles/multiple-networks-and-methods-on-kraken).

Benchmark result: **partial evidence**. A self-funded conversion route is
available in principle, and the ChangeNOW live minimum is recorded, but an
amount-specific output/fee benchmark requires an authenticated quote or a
manual exchange form. No customer funds were sent and no third-party-funded
ETH was treated as a conversion benchmark.

## Custom OApp build

- Isolated Stellar OApp: **COMPILED**.
- Toolchain used: official rustup `1.101.0` with installed target
  `wasm32v1-none`. The project's pinned default `1.90.0` remains unchanged;
  its local installation is incomplete, so `1.101.0` was used only after
  compatibility was verified by a successful release build.
- WASM: the produced file is `46,125` bytes.
- SHA-256:
  `59325cbba40c3f209efb34e3ca4e47c2f8b087f662f1d497cfc1a7d3ed38bac9`.
- Build warnings: two existing Soroban SDK deprecation warnings for
  `Events::publish`; no compile errors.
- EVM OApp: **COMPILED** with the isolated script using `solc 0.8.36`;
  `GasStationReceiver` artifact bytecode is `5,282` bytes.
- No contract was deployed or configured.

The build helper now resolves the selected rustup toolchain's absolute
`cargo`/`rustc` binaries and uses a portable SHA-256 fallback. It still
defaults to the pinned `1.90.0`; no pinned LayerZero revision or application
configuration was changed.

## Deployment/configuration plan — not executed

1. Obtain explicit deployment approval for the isolated Testnet contracts.
2. Deploy the compiled Stellar WASM and EVM receiver to Testnet only.
3. Initialize owner, Endpoint V2, delegate, peer bytes32 values, enforced
   options, executor/DVN configuration and destination authorization.
4. Verify every address and peer read-only against the deployed code and the
   LayerZero registry.
5. Add a state-aware resource/rent preflight and fail closed when the actual
   resource budget cannot be bounded.
6. Simulate the exact message, approve one bounded send, and independently
   verify destination execution and native balance increase.

No deployment or new paid message is part of this checkpoint.

## Reproduction commands

```sh
# Compile the isolated OApps; this uses the verified compatible rustup fallback.
RUSTUP_TOOLCHAIN=1.101.0 bash poc/layerzero-gas-station/scripts/build-stellar.sh
npm run compile:evm --prefix poc/layerzero-gas-station

# Encode the caller-supplied drop-only option for a requested amount.
node poc/layerzero-gas-station/scripts/encode-native-drop.mjs \
  --amount-wei 5000000000000 \
  --receiver 0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50 \
  --gas 500000

# Quote without signing or submitting.
stellar contract invoke \
  --contract-id CCGXQ2GUT4K5C4FZGIB3X4H6ZFUSFR32E3SR36T7CFVGCSSS24RTINWQ \
  --source-account GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5 \
  --network testnet --send=no -- quote_postcard \
  --dst_eid 40231 --text 6e61746976652d726566696c6c2d62656e6368 \
  --options 00030100310200000000000000000000048c273950000000000000000000000000009e6b122af031d0ea01c0e9e3b6d40517d778cb50 \
  --pay_in_zro false
```

For the fee reconciliation, fetch the Testnet RPC `getTransaction` record for
the successful hash and decode `envelopeXdr`, `resultXdr`, and `resultMetaXdr`
as `TransactionEnvelope`, `TransactionResult`, and `TransactionMeta` with the
Stellar CLI. The exact hash and all decoded values are recorded above; no
secret key is required.

## Integration decision

**NO-GO for frontend integration.** Test A's native-delivery mechanism remains
technically proven, but the resource estimator needs state-aware rent/TTL
handling and a conservative first-use/expiry policy. The manual conversion
benchmark also lacks an amount-specific public exchange quote, and the custom
OApp is compiled but not deployed. Test B remains **PENDING** until the
recipient receives USDC manually; it does not block this investigation.
