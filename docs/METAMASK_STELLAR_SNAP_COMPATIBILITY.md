# MetaMask Stellar Snap Compatibility Audit

Checkpoint: 2026-12-30
Classification: **BLOCKED — both reviewed candidates fail published-bundle integrity validation**

## Published artifacts

- Snap ID: `npm:@cosmosapp/stellar-snap`
- Published Snap version: `0.2.0` (the npm `latest` tag)
- Adapter: `@cosmosapp/stellar-metamask-adapter@0.1.0`
- npm metadata `gitHead`: `1139b0e3c694751eb1e2268eed5292bc9a81528e`
- Repository: [`CosmosPay/Stellar-Snap`](https://github.com/CosmosPay/Stellar-Snap)
- Registry records: [`stellar-snap@0.2.0`](https://registry.npmjs.org/@cosmosapp%2fstellar-snap/0.2.0), [`stellar-metamask-adapter@0.1.0`](https://registry.npmjs.org/@cosmosapp/stellar-metamask-adapter/0.1.0)

The published package contains `package/dist/bundle.js`, and the manifest points
to that exact file. The npm tarball itself is intact: the registry SRI and the
SHA-512 recomputation both equal
`sha512-b8Eupgmxtgtp2IqVjBdqhYvb1XYkBXPq5UH+krBP1pkuocSgc+I/zMCqtW1gPQhGrB0T82YEPp6Dh7v8qwtpJw==`.

## Independent source-hash verification

MetaMask's Snap specification requires SHA-256 over the raw file at
`.source.location.npm.filePath`, encoded as padded Base64. Its documented
equivalent command is:

```sh
shasum -a 256 dist/bundle.js | cut -d ' ' -f 1 | xxd -r -p | base64
```

The published `snap.manifest.json` declares:

```text
source.location.npm.filePath = dist/bundle.js
source.shasum = i59e56+YEfpPvEC2H3zVHONe5tU+cMnV1Acz7M7GMjY=
```

Recomputing SHA-256 over the exact extracted npm bytes (722,690 bytes) produces:

```text
10e7f06f834e1b21021e4d38aa05a6248f512363123ebd3fbdd1d439bb8d1316
EOfwb4NOGyECHk04qgWmJI9RI2MSPr0/vdHUObuNExY=
```

The values do not match. This is a package/manifest integrity failure, not a
tarball transport failure. The manifest must not be manually edited and the
bundle must not be installed through developer-mode or another integrity
bypass.

## Functionality and release comparison

The published source at the recorded commit and the current upstream source
contain the required Testnet/Soroban paths: Stellar Testnet Horizon,
`soroban-testnet.stellar.org`, Friendbot, `stellar_signTransaction`, XDR
network-passphrase validation and local signing. The adapter routes Testnet to
the Snap and exposes the SEP-43 address, network, transaction, auth-entry and
message methods.

There is no alternate maintained published release to use. npm exposes only
`0.0.0-stage` and `0.2.0`; the current repository still reports version
`0.2.0`, has only the `@cosmosapp/stellar-snap@0.2.0` tag, and does not track a
replacement `packages/snap/dist/bundle.js`. Its current manifest has a different
unreleased hash, so it is not an independently installable verified artifact.

The independent source review found no signing path that exports a private key:
the Snap derives the Stellar key through `snap_getBip32Entropy`, signs locally,
and returns signed XDR. This is not a formal security audit. The manifest also
requests unrestricted network access, so source behavior cannot waive the
published-bundle integrity requirement.

## Decision and preservation

Snap integration is **BLOCKED** for both reviewed candidates. No Snap, package,
browser profile, wallet, recovery phrase, transaction, or Tacenda signer code
was changed. Existing Varial/Freighter and EVM customer acceptance remains the
active path.

## Independent second candidate: Stellar Wallet / MetaStellar

The MetaMask directory lists a separate package from Cosmos Pay:

- Snap ID: `npm:stellar-snap`
- Published version: `1.0.9`
- Directory developer and npm maintainer: Paul Fears / `howardandgoldstein`
- npm `gitHead`: `91b17853709fc8d68306636f2b6e56f33b12196e6`
- Repository: [`paulfears/StellarSnap`](https://github.com/paulfears/StellarSnap)
- Documentation: [`stellar-wallet-demo.vercel.app/docs`](https://stellar-wallet-demo.vercel.app/docs)

This is not the Cosmos Pay package (`npm:@cosmosapp/stellar-snap`). The
published 1.0.9 tarball passes its npm SHA-512 SRI check, but MetaMask's own
source checksum does not match:

```text
manifest file:         dist/bundle.js
manifest source.shasum: ZBO5amqeB4r5rjui+CDr3mpSE33h9KmOvkav6GM9w+k=
computed SHA-256:       QSLLw6EgN1WC4oPSCp6hYIdR8XjdpT/KFcN/XNRQcro=
```

The comparison uses SHA-256 over the raw manifest-selected bundle and padded
Base64, as required by [MetaMask SIP-9](https://github.com/MetaMask/SIPs/blob/main/SIPS/sip-9.md).
Recent published versions 1.0.6 through 1.0.8 also had mismatched manifest
hashes; no matching maintained release was found in the checked range.

The documented website adapter uses `wallet_requestSnaps` and
`wallet_invokeSnap` with `getAddress`, `getDataPacket`, `listAccounts`,
`createAccount` and `setCurrentAccount`. It exposes a custom current-account
model rather than a verified SEP-43 integration, and no EVM-to-Stellar account
association is documented. Its public API also includes `dispPrivateKey`, so it
does not meet Tacenda's restricted signer boundary as published.

The documented `signTransaction({ transaction: xdr, testnet: true })` accepts
generic Stellar XDR. The published source parses XDR with the Testnet
passphrase, recognizes `invokeHostFunction` for review, signs locally and
returns XDR. That is a plausible prepared-Soroban signing path, but no Tacenda
Soroban envelope was signed or fingerprint-verified; compatibility remains
unverified. `signAndSubmitTransaction` is not acceptable for this proof because
it broadcasts from inside the Snap.

The alternative therefore remains **BLOCKED**: its package identity is
distinct, but its published source bundle fails the integrity check. Do not
install it, bypass validation, or modify its manifest. Future native MetaMask
Stellar work should resume only from a newly published artifact whose manifest
hash matches its exact bundle and whose Testnet/Soroban behavior is
independently revalidated.

Sources: [MetaMask Snap files and manifest guidance](https://docs.metamask.com/snaps/learn/about-snaps/files/), [MetaMask SIP-9 checksum specification](https://github.com/MetaMask/SIPs/blob/main/SIPS/sip-9.md), [CosmosPay source repository](https://github.com/CosmosPay/Stellar-Snap), and [Stellar SEP-43](https://github.com/stellar/stellar-protocol/blob/master/ecosystem/sep-0043.md).
