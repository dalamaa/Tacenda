# Tacenda Portable Vault recovery feasibility — 2026-12-30 / 2026-12-31

## Superseding result — isolated Brave reconstruction succeeded

The earlier passphrase-blocked Chrome probe is superseded by a successful
identity-based reconstruction in Brave on 2026-12-31. The exact encrypted
identity backup was imported in a separate Brave profile and the existing
recovery passphrase was entered in the UI. The recovered Vault displayed
`0.0097040 USDC`, `10` synchronized notes, the protected owner
`GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX`, and withdrawal
signer `GDJG6RFOYMTV7FNVSS4P66WLUFS4HPDNO67WDAQ4DT5AJKSV7E525N6V`.

The recovery used fresh Brave SPP storage and the configured public Testnet
RPC; it did not use the original Chrome database or an application-configured
bootnode. The balance exactly reconciles the previously verified private-only
settlement: `0.4998040 - 0.4900000 - 0.0001000 = 0.0097040 USDC`.

Physical Brave storage evidence, screenshot, historical transaction links,
protocol fee/minimum analysis, and remaining evidence boundaries are recorded
in [`docs/PORTABLE_VAULT_RECOVERY_EVIDENCE_2026-12-31.md`](PORTABLE_VAULT_RECOVERY_EVIDENCE_2026-12-31.md).

The aggregate recovery is live browser-verified. The expanded ten-row table
was not captured because the note-evidence disclosure remained collapsed, so
individual amount/ledger/leaf/spent/pending verification remains explicitly
pending. This does not block preserving the recovered Vault or preparing a
non-broadcast spending preflight, but it does block claiming full row-level
note evidence.

Historical status before the Brave breakthrough: **PATH A was exercised in an
isolated clean profile but was blocked on the existing recovery passphrase.**
The pinned SDK's default encrypted storage
lifecycle is browser-verified in a disposable profile. The original Vault has
a legacy storage-convention blocker, while the recommended encrypted identity
backup is present at the exact Downloads path. Encrypted OPFS portability
remains unimplemented; note-only export/import remains NO-GO with the pinned
public SDK.

This is a read-only technical reassessment. No wallet state, browser storage,
on-chain state or funds were changed, and no transaction was submitted.

## Decision

The SPP note database is not proven to be irreplaceable state. The pinned SDK
contains the primitives needed to create an empty encrypted database, derive
the same privacy identity, synchronize deployment history and report notes
with spent/unspent state. The actual legacy investigation found a
format/convention boundary: old `.opfs-sahpool` assets identify `spp.db`, while
the pinned encrypted worker uses `.opfs-sahpool-encrypted/spp.encrypted.db`.
A runtime directory override cannot create an empty usable pool, so directory
selection is not a migration. The remaining safe Path A blocker is the
existing backup passphrase. A read-only public-RPC probe returned the
documented historical pool range, but the SDK's runtime `bootnodeRequired`
result still needs to be observed during identity-backed reconstruction.

Origin-scoped OPFS is a browser storage boundary, not by itself a cryptographic
origin binding. Tacenda currently derives its SPP database key from the Vault
passphrase and a fixed context string; the origin is not part of that key
derivation. The app has not implemented an archive boundary, however, so this
technical possibility is not a current recovery feature.

The practical recommendation is:

1. Prove Path A first in a clean disposable browser profile. It is the
   smallest safe recovery implementation and avoids copying a live SQLite
   database.
2. If the RPC reports a historical gap, use the configured SPP bootnode or an
   equivalent trusted historical event source. Do not claim recovery from a
   public RPC that cannot return the required deployment history.
3. Add Path B only if historical synchronization is unavailable or too
   expensive operationally. It requires a consistent closed database archive,
   staged restore and integrity checks; it is not blocked by OPFS encryption or
   origin scoping in the current Tacenda key scheme.
4. Do not implement Path C against `UserNoteSummary` or raw worker calls. The
   pinned public SDK has no supported note export/import contract.

The implementation is present and the clean-profile workflow was started, but
the acceptance criterion remains unmet: the encrypted backup could not be
decrypted because the existing recovery passphrase was not supplied to this
agent. The exact file was selected in an empty disposable profile, and the
existing funded browser profile and Vault remain untouched.

## Evidence inspected

### Tacenda integration

- `frontend/src/lib/spp.ts` pins and uses `stellar-private-payments@0.5.0`.
- `openSppStorage()` calls `Storage.open()` with encrypted storage and a
  passphrase-derived 32-byte key. It currently uses the current origin's
  default SDK directory and does not expose an archive/import boundary.
- `databaseKey()` hashes
  `Tacenda SPP encrypted notes v1\0<passphrase>` with SHA-256. No origin,
  hostname, browser profile or random local-storage value participates in the
  current Tacenda database-key derivation.
- `openSppSession()` checks `bootnodeRequired`, constructs the deployment
  client, and fails closed when historical sync requires a bootnode that is
  not configured.
- The adapter explicitly calls `client.sync()` at financial boundaries.
- `deriveAndVerifyPrivacyKeys()` calls the SDK's idempotent
  `Account.derivePrivacyKeys()` and verifies the persisted public keys.
- `sppVaultSnapshot()` reads `pool.balance()` and `pool.notes()` and preserves
  note amount, creation ledger, commitment identifier, leaf index, `pending`
  and `spent` fields.
- `payoutIdentity.ts` can restore encrypted app-managed SPP funding and payout
  identity records with exact Stellar-address checks, but those envelopes do
  not include the SPP OPFS note database.
- The separate confidential-token import path stages and rebuilds a different
  local state model. It is not an SPP note recovery mechanism.

### Pinned SDK implementation and tests

The installed `stellar-private-payments@0.5.0` package exposes:

- `Storage.open({ keyProvider, createNew, directory })`.
- `Client.new({ storage, contractConfig, circuitLock, bootnodeUrl })`.
- `Client.sync()` and `Client.backgroundSync()`.
- `Account.derivePrivacyKeys()` and `Account.privacyKeys()`.
- `Account.userNotes(limit)`.
- `PrivatePool.notes()` and `PrivatePool.balance()`.
- `Client.dispose()`, `Account.free()`, `PrivatePool.free()` and
  `Storage.close()`.

`UserNoteSummary` and pool notes expose `spent` and `pending`; the SDK's
public types do not expose a note ciphertext export/import API. `Storage.call`
is a low-level worker protocol, not a documented portable note format and is
not safe to treat as one.

The existing isolated browser harness, recorded in `STATUS.md`, used a
disposable headless Chrome profile and fresh encrypted OPFS storage. It
completed empty `Storage.open`, `Client.new`, sync setup, both account
bindings, privacy-key derivation and verification, pool reads, repeated
preparation and same-profile reload with `createNew:false`, without a
financial transaction. That verifies empty-store initialization and reload,
not recovery of the funded Vault's actual notes.

The focused repository checks remain:

- confidential recovery regression: **10/10**;
- SPP separation/recovery regression: **6/6**.

These are source/regression checks and do not substitute for the required
clean-profile funded-note test.

## Behavioral SDK evidence — 2026-12-31

A disposable headless Chrome profile ran the actual pinned worker, not a mock:

- no directory override: `create` → `close` → `open` passed, with key-provider
  purposes `create`, then `open`;
- override to the already-populated SDK default: `open` passed;
- override to an empty directory: `open` failed with the SDK missing/invalid
  database error and `create` also failed before a usable database existed.

This explains why source-only tests passed while live acceptance failed: the
previous app change assumed that a directory string alone selected and created
a compatible pool. The worker requires a valid SAH-pool database in that
directory, and the old `.opfs-sahpool` convention is not validated as the
pinned encrypted `spp.encrypted.db` format. The app now leaves directory
resolution to the pinned SDK and fails closed on a legacy-only profile.

The original profile's LevelDB contains the public storage marker
`tacenda:spp-funding-identity:v1`. The recommended backup is present at
`~/Downloads/tacenda-spp-identities.encrypted (1).json`; a structural check
confirmed its funding address matches the documented protected identity.
Path A cannot safely proceed without the backup's existing passphrase. No
private key, passphrase, note content, original OPFS payload or transaction was
read or changed.

## Isolated Path A attempt — 2026-12-31

The disposable profile started with an empty top-level OPFS. The browser
selected the exact 1,141-byte backup file and retained no passphrase input.
The reconstruction control remained disabled, so no identity restore, storage
creation, SDK synchronization, note read, balance read, or registration was
attempted. The temporary profile was removed after the probe.

The public Stellar Testnet RPC was queried read-only: it reported latest ledger
6,539,861 and returned 12 events for the deployed pool beginning at ledger
6,492,267. This is positive evidence for the documented historical range, not
proof that every note event needed by the wallet is available. The repository
has no configured `NEXT_PUBLIC_SPP_BOOTNODE_URL`; upstream describes a bootnode
as an operator-provided historical-event service. Therefore no official public
compatible bootnode endpoint is available to claim from the current evidence.

Protected identity unlock, reconstructed notes, balance, and spent/pending
reconciliation remain unverified until the existing passphrase is entered in
the disposable profile. This is the precise recovery limitation; final product
verification and submission preparation should proceed without modifying the
original Vault.

## Path A — identity-based reconstruction

### What the pinned SDK supports

An empty storage environment can be rebuilt through the normal SDK lifecycle:

1. Open encrypted storage with `createNew: true` and the correct 32-byte key.
2. Construct the client with the exact deployment, circuit lock and pool.
3. Run `bootnodeRequired` and provide a bootnode when the RPC history is too
   short.
4. Call `Client.sync()` or the supported background synchronization path.
5. Bind the original SPP funding address with the original signing identity.
6. Call the idempotent `derivePrivacyKeys()`/`privacyKeys()` sequence.
7. Read the pool balance and note inventory, including `spent` and `pending`.

This is a supported reconstruction flow, not an invented note format. The
SDK architecture documents that synchronization consumes deployment contract
events, rebuilds local Merkle state and uses a bootnode when the wallet RPC
cannot provide the older event range.

### Can the same notes be rediscovered?

Conditionally yes. Received notes are discoverable when the synchronized
historical event stream includes their commitment and the privacy identity is
the same. Spent status is reconstructable from the corresponding spend/nullifier
events and the SDK's rebuilt local state. A local database cursor or note
summary is not the source of authority; the required event history is.

The condition matters. A public RPC with only a short event-retention window
may rebuild a recent Vault but cannot rebuild notes older than that window.
The SDK's `bootnodeRequired` check is the explicit boundary: if it reports a
gap, Tacenda must supply the configured bootnode or stop. It must not report a
zero balance as a successful recovery when history is incomplete.

### Required secrets and metadata

For the current Tacenda wiring, Path A needs:

- the encrypted app-managed SPP funding identity backup and its Vault
  passphrase, so the same Stellar G-address and signing key can be used;
- the Vault passphrase again for Tacenda's deterministic SPP database-key
  derivation in the new profile;
- the exact SPP deployment, pool, circuit-lock and network configuration;
- access to a complete enough historical event source, with the bootnode URL
  if `bootnodeRequired` demands it.

The SDK may derive and persist the privacy keys into the new database through
the funding identity signer. No plaintext note export is required. If the
original funding identity or passphrase is lost, identity reconstruction is
not possible through Tacenda's current records. A browser extension session,
cookie or existing OPFS directory is not a substitute for the identity key.

### Path A limitation

The current static and isolated evidence does not establish that the funded
notes in the preserved browser profile can be rediscovered from the currently
available RPC. A safe proof still needs a separate clean profile, the original
identity supplied through the UI, a fresh empty database, explicit sync and an
exact comparison of note IDs/amounts/ledgers/spent state and balance. It must
remain read-only and must not register, deposit, withdraw or spend.

## Path B — portable encrypted OPFS backup

### Is export technically possible?

Yes, in principle. The browser's Origin Private File System can enumerate
directories and read file contents through `navigator.storage.getDirectory()`
and `FileSystemDirectoryHandle` APIs. It is private to the origin and not
normally visible as a user file system, but page code can copy its encrypted
bytes into a user-selected archive and later create the same logical files in
another profile/origin.

The pinned SDK's `Storage.open` also accepts a `directory` option described as
an isolated encrypted OPFS directory for validated restoration. That is the
SDK boundary needed to stage a restored database; it is not an application
archive format by itself.

### Files and structure

The package documentation names the encrypted database `spp.encrypted.db` and
states that synchronized events and app settings are stored in it. The safe
archive rule is to copy every file and directory entry under the SDK storage
directory, preserving relative names and bytes, rather than assuming that one
visible filename is the complete SQLite state. This also protects against
SQLite sidecar files or SDK-version-specific storage files.

The archive must additionally record, outside the ciphertext:

- archive format version;
- SDK version and deployment/circuit identifiers;
- relative file manifest, sizes and integrity hashes;
- the encrypted identity records required by Tacenda; and
- the key-unlock metadata appropriate to the actual key scheme.

It must never contain plaintext note secrets, raw identity keys or the Vault
passphrase.

### Consistency and restore requirements

The SDK must be stopped at a quiescent boundary before export. The safe order
is to stop application work, free account and pool handles, dispose the client,
close storage, then copy the encrypted directory. An active SQLite/worker
directory must not be copied as an uncontrolled set of files.

Restore must write into a fresh isolated OPFS directory, validate the complete
manifest and file set, reopen it with the exact key, and run SDK/SQLite
integrity checks before switching the app's active directory pointer. If any
step fails, the original active storage must remain untouched. The restored
snapshot replaces the local snapshot; it does not merge later browser state.

### Are the credentials portable?

For current Tacenda: yes, conditionally. The key is deterministic from the
same passphrase and fixed context, so it is not cryptographically origin-bound.
The passphrase remains necessary and must stay outside the archive and server.

The installed package README also documents a separate upstream web-app
pattern that uses a random database key wrapped in local storage and unlocked
by a wallet signature. That pattern would require exporting the wrapped key
envelope with the ciphertext and reconnecting the original unlocking wallet.
It must not be confused with Tacenda's current `databaseKey()` implementation.

Therefore, origin scoping alone is not a cryptographic impossibility. The
current blocker is missing Tacenda implementation and the need to prove a
consistent, validated restore against the pinned SDK schema.

## Path C — minimal recoverable note state

**NO-GO with the current public SDK.** `UserNoteSummary` and `PrivatePool.notes()`
are read-only summaries for display and reconciliation. They do not provide a
documented export/import of the encrypted note opening data, privacy-key
material, Merkle state or spend state required to authorize a later spend.

`Storage.call()` is an internal worker RPC surface, not a stable note archive
contract. Inventing a JSON note format or writing directly into the encrypted
SQLite schema would bypass SDK integrity checks and create an unsafe recovery
boundary. Path C should remain deferred unless upstream provides an official
versioned note-state export/import API or the SDK itself adds a coordinated
schema migration and integrity contract.

## Reuse, mandatory work and deferral

### Reuse directly

- encrypted SPP identity backup/restore and exact-address validation;
- current SPP deployment and circuit-lock loading;
- `openSppStorage`, `openSppSession`, `sppSync` and `sppVaultSnapshot` read
  paths;
- SDK account privacy-key derivation and pool note/balance APIs;
- existing fail-closed identity mismatch and storage lifecycle cleanup;
- the isolated browser-harness pattern using a disposable profile.

### Genuinely mandatory

- an exact original funding identity and passphrase;
- complete historical events, or an available bootnode when public RPC history
  is insufficient;
- a new empty storage for Path A, or a quiescent complete archive for Path B;
- deployment/circuit/pool version matching;
- exact note and balance reconciliation before any spend is enabled;
- fail-closed handling for missing history, mismatched identity, invalid
  archive, schema mismatch and uncertain synchronization.

### Safe to defer

- cloud backup and remote key escrow;
- automated backup scheduling and retention;
- cross-device conflict merging;
- multi-version migration across incompatible deployments;
- recovery dashboard and support tooling;
- production KMS, formal disaster-recovery SLAs and malware-resistant archive
  distribution.

These can be deferred only while the Testnet limitation is explicit: recovery
is local/passphrase-protected, may require the original signing identity, and
does not create a trustless or custodial recovery service.

## Recommendation and next proof

The smallest read-only Path A implementation is now in
`frontend/src/lib/spp.ts` and `frontend/src/components/SppVaultPanel.tsx`.
It exposes **Reconstruct from Stellar history** and:

- accepts only the encrypted SPP identity backup and passphrase;
- refuses any profile with the existing SPP storage marker;
- opens a new encrypted SDK store, derives the original privacy keys and
  explicitly synchronizes history;
- refuses an unregistered identity without submitting registration; and
- exposes the recovered note/balance snapshot through the existing Vault/Pay
  access only after synchronization succeeds.

The remaining live proof is:

1. Create a disposable clean browser profile and a fresh Tacenda SPP storage.
2. Restore only the encrypted SPP funding identity through the existing
   identity envelope; do not copy or clear the original OPFS store.
3. Open the exact pinned deployment, run `bootnodeRequired`, then synchronize
   to the current tip or stop with an explicit historical-gap result.
4. Derive and verify the original privacy keys, read pool notes and balance,
   and compare exact note IDs, amounts, creation ledgers, leaf indices,
   `pending`, `spent` and total spendable balance with the preserved profile's
   read-only snapshot.
5. Stop before any registration, deposit, withdrawal or transfer.

If this succeeds, identity-based reconstruction is live-verified as the
smallest practical recovery implementation. If it fails only because RPC
history is unavailable,
configure a trusted bootnode before concluding that the funds are
irrecoverable. If no historical source exists, Path B becomes the fallback
and requires the staged archive work described above.

No registration, deposit, withdrawal or payment transaction is part of this
proof boundary. The clean-profile interaction is still required before
claiming recovery of the actual funded Vault and spending authority.

## Source references

- [SPP architecture and recovery model](https://nethermindeth.github.io/stellar-private-payments/docs/architecture.html)
- [Pinned SDK browser API](https://github.com/NethermindEth/stellar-private-payments/blob/main/sdk/web/README.md)
- [MDN Origin Private File System](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system)
- [MDN FileSystemDirectoryHandle](https://developer.mozilla.org/en-US/docs/Web/API/FileSystemDirectoryHandle)
