# Portable Vault reconstruction evidence — 2026-12-31

Status: **ISOLATED PATH A RECONSTRUCTION SUCCESSFUL IN BRAVE — NO NEW
TRANSACTION**.

This milestone was completed in Brave on `http://localhost:3001`, separate from
the preserved original Chrome profile. The original Chrome OPFS database was
not opened, copied, renamed, migrated, deleted or overwritten. No identity was
replaced, no passphrase was changed, and no transaction was signed or
submitted.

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

The screenshot keeps the note-evidence disclosure collapsed. Therefore the
aggregate count, balance and public addresses are browser-verified, but the
ten individual rows (amount, creation ledger, leaf index, spent and pending)
are not yet independently recorded in this repository. The UI's table is the
correct source for those fields; a safe expanded-table capture or equivalent
redacted runtime export is still required before claiming row-level
verification. No note contents or ciphertext should be captured.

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

No additional Testnet funding is indicated. The next proof should be a
non-broadcast SDK preflight for a customer-approved recipient and amount,
followed by a separate authorization decision. Do not build, sign or submit
the transaction merely to test the recovered balance.

## Verification performed

- `npm run test:spp-recovery` — **4/4**.
- `npm run test:spp-storage` — **6/6**.
- `npm run test:spp` — **6/6**.
- Brave rendered recovery screenshot captured without passphrase or note
  contents.
- Original Chrome storage remained preserved and untouched.
