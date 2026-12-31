# Portable Vault reconstruction evidence — 2026-12-31

Status: **ISOLATED PATH A RECONSTRUCTION AND AUTHORIZED TESTNET WITHDRAWAL
VERIFIED IN BRAVE — ORIGINAL CHROME PRESERVED**.

The reconstruction portion of this milestone was completed in Brave on
`http://localhost:3001`, separate from the preserved original Chrome profile.
The original Chrome OPFS database was not opened, copied, renamed, migrated,
deleted or overwritten. No identity was replaced and no passphrase was
changed. The later authorized withdrawal is documented separately below.

## Recovered public identity

The encrypted backup at
`~/Downloads/tacenda-spp-identities.encrypted (1).json` was used through the
application UI. Only public identity values were compared:

| Role | Full public address | Verification |
| --- | --- | --- |
| Protected SPP note owner / funding identity | `GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX` | Matches the backup and the documented protected identity |
| Withdrawal signer / payout identity | `GDJG6RFOYMTV7FNVSS4P66WLUFS4HPDNO67WDAQ4DT5AJKSV7E525N6V` | Matches the recovered Brave metadata and the displayed signer |

The roles remain distinct. No encrypted payload, private key, seed, passphrase
or note ciphertext was emitted or inspected.

## Brave storage and reconstruction boundary

The active Brave Profile 1 origin metadata maps `http_localhost_3001` to the
Chromium File System container `005`. The recovered SPP container under
`Profile 1/File System/005/t/00` was created at `07:26:55 -0600` on
2026-12-31; its largest opaque payload is 462,848 bytes and was last modified
at `07:27:03 -0600`. The container and its sidecars were created together at
the reconstruction time. No older Profile 1 SPP container was found.

This is strong physical evidence that Brave had a fresh SPP store before
reconstruction. There was no before-run filesystem snapshot, so the claim is
reported as strong evidence rather than an independently proven historical
before-state. The logical pinned-SDK filename is `spp.encrypted.db`; Chromium's
physical filenames remain opaque and were not opened.

Reconstruction succeeded from the encrypted identity backup and the configured
public Stellar Testnet RPC. It did not copy or depend on the original Chrome
database. No `NEXT_PUBLIC_SPP_BOOTNODE_URL` is configured, and the recovered
run completed without an application-configured bootnode. Public RPC evidence
also returned pool events beginning at ledger `6,492,267` (latest observed
ledger `6,539,861`), including the documented Client A/B ledgers `6,492,267`
and `6,493,810`.

## Recovered Vault result

The Brave UI displayed:

- Available private balance: `0.0097040 USDC` (`97,040` seven-decimal units).
- Synchronized notes: `10`.
- Owner suffix: `GBWRLUZ3…CNSPXAFX`.
- Withdrawal signer suffix: `GDJG6RF0…7E525N6V`.

Screenshot evidence: [`portable-vault-brave-recovered-2026-12-31.png`](screenshots/portable-vault-brave-recovered-2026-12-31.png).

The expanded disclosure is preserved at
[`portable-vault-brave-notes-2026-12-31.png`](screenshots/portable-vault-brave-notes-2026-12-31.png).
It shows all ten rendered rows; the SDK exposes status but no source
transaction/change-note field, so historical rows remain labeled
`historical / source not exposed`.

| Row | Origin evidence | Amount | Status | Created ledger | Leaf |
| ---: | --- | ---: | --- | ---: | ---: |
| 1 | historical / source not exposed | `0.0097000` | unspent | `6499985` | `18` |
| 2 | Client B | `0.2999000` | spent | `6493810` | `16` |
| 3 | Client A | `0.1999000` | spent | `6492267` | `14` |
| 4 | historical / source not exposed | `0.0000020` | unspent | `6476255` | `12` |
| 5 | historical / source not exposed | `0.0602680` | spent | `6476253` | `10` |
| 6 | historical / source not exposed | `0.4398340` | spent | `6476245` | `8` |
| 7 | historical / source not exposed | `0.0000020` | unspent | `6472789` | `6` |
| 8 | historical / source not exposed | `0.1301010` | spent | `6472787` | `4` |
| 9 | historical / source not exposed | `0.0000010` | spent | `6468808` | `2` |
| 10 | historical / source not exposed | `0.1301010` | spent | `6467318` | `0` |

The three unspent rows total `0.0097040 USDC`; the seven spent rows total
`1.2601050 USDC`; pending rows: `0`.

## Exact reconciliation

The recovered balance matches the previously verified private-only settlement:

```text
previous reported private balance       0.4998040 USDC
less verified private withdrawal        0.4900000 USDC
less verified SPP pool fee              0.0001000 USDC
                                         -----------
expected recovered balance              0.0097040 USDC
```

Historical references remain unchanged:

- SPP withdrawal: [`3ab2c316…7d11f`](https://stellar.expert/explorer/testnet/tx/3ab2c316b460dcce15cb326808677f8d8e61b4791b99f13abe338ad16e17d11f)
- SAC allowance: [`a870558a…9bfd`](https://stellar.expert/explorer/testnet/tx/a870558a4df7f95558a38f4cd031560a88469cb12cdb81c93b06f11e1c589bfd)
- Stellar outbound burn: [`55f9f1d3…ba31`](https://stellar.expert/explorer/testnet/tx/55f9f1d39ac8b21a6ade2a1cba3f85f4e7af8aba5ed133905acf98fe701eba31)
- Base destination mint: [`0xfaba5d75…27dd`](https://sepolia.basescan.org/tx/0xfaba5d75a3779472451c2b443be221cb90988151f366e6e62f54f92fc8ed27dd)

These are historical references only; no new transaction was created during
reconstruction.

## Smallest safe spending proof

The deployed Testnet configuration records a pool fee of `1,000` base units
(`0.0001000 USDC`) per pool transaction and a deposit minimum of `100,000`
base units (`0.0100000 USDC`). The recovered balance is below the deposit
minimum, so no deposit should be attempted. The deposit minimum is not a
withdrawal minimum.

The smallest positive amount accepted by Tacenda's six-decimal customer input
is `0.000001 USDC`; the SDK's `checkTransact`, `estimate` and note-selection
checks remain authoritative for whether that amount can be proved from the
current ten-note inventory. A conservative one-step balance bound is
`0.0096040 USDC` after reserving the `0.0001000 USDC` pool fee, but this is not
an SDK `maxSpend()` result and must not be presented as an executable quote.

Both recovered public accounts already have Testnet native balance from
read-only Horizon checks:

- Owner: `9,997.7455151 XLM`.
- Withdrawal signer: `9,999.5771998 XLM`.

No additional Testnet funding is indicated. The recovered Brave runtime
completed a no-submit SDK preflight for the existing payout signer
`GDJG6RFOYMTV7FNVSS4P66WLUFS4HPDNO67WDAQ4DT5AJKSV7E525N6V`. Read-only Horizon
confirmed its official USDC trustline (issuer
`GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`) and current
public USDC balance `0.0000000`.

The preflight requested `0.0000010 USDC` and passed the pinned SDK's
`checkTransact`. `estimate` returned one pool transaction and `0.0001000 USDC`
of pool fees. The runtime observed 3 spendable notes, 0 pending notes, SDK
`maxSpend()` `0.0096020 USDC`, selected the `0.0097000` note at ledger `6499985`
leaf `18`, expected `0.0095990` change and `0.0096030` remaining balance. The
pool deposit minimum is `0.0100000 USDC` and deposits are open; that minimum
does not apply to this withdrawal.

Preflight evidence: [`portable-vault-brave-preflight-2026-12-31.png`](screenshots/portable-vault-brave-preflight-2026-12-31.png).
Before authorization, no proof, signature, transaction envelope or submission
had been created. The exact Soroban XLM resource fee was not exposed because
the pinned SDK's public `estimate` returns only pool transaction count and
USDC pool fees; the supported withdrawal path determines the exact fee during
standard SDK execution.

The recovered Brave Vault was then locked through the visible application Lock
control without changing browser storage or credentials. The locked-state
screenshot is preserved at
[`portable-vault-brave-locked-2026-12-31.png`](screenshots/portable-vault-brave-locked-2026-12-31.png).
The customer subsequently unlocked the same Brave origin with the existing
recovery passphrase. The reopened UI again displayed `0.0097040 USDC`, `10`
synchronized notes, the same owner/signer suffixes and the same successful
preflight. The post-reopen screenshot is preserved at
[`portable-vault-brave-unlocked-reopened-2026-12-31.png`](screenshots/portable-vault-brave-unlocked-reopened-2026-12-31.png).
The original Chrome profile was not involved.

## Authorized withdrawal and independent reconciliation

The customer explicitly authorized one withdrawal of `0.0000010 USDC` to the
existing controlled payout signer
`GDJG6RFOYMTV7FNVSS4P66WLUFS4HPDNO67WDAQ4DT5AJKSV7E525N6V`, acknowledging the
`0.0001000 USDC` pool fee and the Testnet XLM fee determined inside SDK
execution. The application used the pinned SDK's standard `withdraw` path;
it did not construct a custom transaction, use the original external funding
wallet or modify the original Chrome storage.

The transaction was independently read from Stellar Testnet Horizon and
Soroban RPC:

| Field | Verified result |
| --- | --- |
| Transaction hash | [`5008e17edd22ef8bf37942888d889994a46398ccb78e54d3c1a93b41dac66efa`](https://stellar.expert/explorer/testnet/tx/5008e17edd22ef8bf37942888d889994a46398ccb78e54d3c1a93b41dac66efa) |
| Ledger / status | `6,541,060` / Horizon `successful`, Soroban `SUCCESS` |
| Recipient | `GDJG6RFOYMTV7FNVSS4P66WLUFS4HPDNO67WDAQ4DT5AJKSV7E525N6V` |
| Recipient public credit | `0.0000010 USDC`; official USDC trustline present |
| Horizon fee | `9,813,235` stroops = `0.9813235 XLM` |
| Payout signer XLM | `9,999.5771998` before → `9,998.5958763` after; delta exactly `0.9813235 XLM` |

The private note accounting independently reconciles the before and after
Vault states:

| State | Private balance | Notes | Spendable | Pending |
| --- | ---: | ---: | ---: | ---: |
| Before authorized withdrawal | `0.0097040 USDC` | `10` | `3` | `0` |
| After confirmed withdrawal | `0.0096030 USDC` | `11` | `2` | `0` |

The submitted preflight selected the `0.0097000 USDC` note. The exact private
accounting is:

```text
submitted input                         0.0097000 USDC
withdrawal                              0.0000010 USDC
pool fee                                0.0001000 USDC
new change note                         0.0095990 USDC
remaining spendable notes               0.0095990 + 0.0000020 + 0.0000020
                                         = 0.0096030 USDC
```

The consumed `0.0097000` note is now spent; the new `0.0095990` change note is
unspent; the two pre-existing `0.0000020` notes remain unspent; and there are
no pending notes. The after-submit UI immediately recalculated a new
no-submit preview using `0.0096010` input and `0.0095020` expected remaining;
that later preview is not part of the submitted transaction. The confirmed
runtime capture is
[`portable-vault-brave-withdrawal-confirmed-2026-12-31.png`](screenshots/portable-vault-brave-withdrawal-confirmed-2026-12-31.png).

The original Chrome database and browser storage remain preserved. No
additional funding or transaction was used. The earlier lock/reopen
persistence acceptance was verified before spending; post-spend lock/reopen
was not repeated.

## Final pre-authorization balance snapshot

Read-only Horizon Testnet checks immediately before authorization preparation
returned:

| Account | XLM | public USDC | USDC trustline |
| --- | ---: | ---: | --- |
| Protected owner `GBWR…XAFX` | `9,997.7455151` | `0.0000000` | present |
| Withdrawal signer `GDJG…N6V` | `9,999.5771998` | `0.0000000` | present |

These are public-account balances only; the recovered private balance remains
`0.0097040 USDC` in the synchronized SPP notes. No external funding wallet is
required for the direct withdrawal candidate.

## Standard SDK execution safety

The pinned `stellar-private-payments@0.5.0` withdrawal path is the supported
execution boundary. Its normal `withdraw` flow proves the next step, simulates
the prepared Soroban transaction, applies the RPC-reported resource fee, checks
the simulated authorization, signs only after simulation succeeds, submits, and
waits for confirmation. The raw transaction source and signer are the saved
withdrawal signer, so that G account pays the exact Testnet XLM network fee.
Tacenda calls this path through `sppWithdrawToPayout`; it does not construct a
custom transaction or add a second fee estimator. The no-submit `estimate`
display remains intentionally limited: it does not predict the exact XLM fee,
which is determined inside the standard SDK execution path.

Official pinned SDK references: [`PrivatePool::withdraw`](https://nethermindeth.github.io/stellar-private-payments/docs/api/src/stellar_private_payments/pool.rs.html), [`Soroban transaction preparation`](https://nethermindeth.github.io/stellar-private-payments/docs/api/src/stellar_private_payments/chain/tx_prepare.rs.html), and [`SDK architecture`](https://nethermindeth.github.io/stellar-private-payments/docs/architecture.html).

## Verification performed

- `npm run test:spp-recovery` — **4/4**.
- `npm run test:spp-storage` — **6/6**.
- `npm run test:spp` — **7/7** after adding the no-submit SDK preflight guard.
- Brave rendered recovery screenshot captured without passphrase or note
  contents.
- Brave expanded-note and runtime preflight screenshots captured without
  passphrase, keys, ciphertext or note contents.
- Brave Lock completed, followed by customer-controlled unlock and persistence
  verification on the same isolated Brave origin.
- Original Chrome storage remained preserved and untouched.
