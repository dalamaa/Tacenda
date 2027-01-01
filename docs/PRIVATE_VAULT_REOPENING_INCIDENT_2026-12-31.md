# Private Vault reopening incident — 2026-12-31

Status: **CURRENT BRAVE STATE IS NOT THE ACCEPTED RECOVERED VAULT; PAYMENT
ACCEPTANCE REMAINS PAUSED**.

No browser storage was cleared, no OPFS payload was opened or modified, no
identity backup was changed, no Vault reconstruction was started, and no live
transaction was submitted during this investigation.

## Finding

The active Brave metadata still identifies `Profile 1`, and the file-system
origin index still contains `http_localhost_3001`. Those identifiers match the
environment recorded by the accepted isolated recovery. The persistent state
does not match, however:

- The accepted recovery recorded a fresh Brave SPP container `File System/005`
  with a largest opaque payload of `462,848` bytes and a Vault balance of
  `0.0097040 USDC` across 10 notes.
- The current Brave Profile 1 has no `File System/005` container. Its current
  origin records include a newer container with
  `.opfs-sahpool-encrypted` and six `4,096`-byte opaque files. Their contents
  were not opened.
- The current Brave Local Storage does not contain the saved
  `tacenda:spp-funding-identity:v1` marker. The preserved Chrome Default
  profile does contain that marker and retains the legacy SPP pool.

Therefore this is not evidence that the accepted post-withdrawal database was
reopened and then corrupted. It is evidence that the current Brave profile/origin
pair has lost or is no longer presenting the accepted recovered SPP database and
funding-identity state. The accepted recovery checkpoint remains valid as
historical evidence, but it is not currently available for a normal `existing`
open in the observed Brave state.

## SDK and application evidence

The pinned `stellar-private-payments@0.5.0` JavaScript layer maps
`createNew: true` to the key-provider purpose `create`, and `createNew: false`
to `open`, for the fixed encrypted database ID `spp.encrypted.db`. The worker
rejects `createNew: true` when a database already exists with the exact error
`database create/open purpose does not match existing file`.

The actual disposable browser regression verified:

1. SDK-default encrypted storage `create → close → open`: passed, with key
   purposes `create`, then `open`.
2. `createNew: true` against the existing database: rejected with the exact
   purpose-mismatch error.
3. Reopening the valid SDK-default database with `createNew: false`: passed.
4. Empty/arbitrary directory overrides: rejected; a directory name is not a
   supported database migration or recovery mechanism.

Tacenda's ordinary Vault unlock already requests `storageMode: "existing"`,
which maps to `createNew: false`. Pay identity setup has a separate `setup`
path that may create a database only after a clean OPFS probe. The incident
fix now classifies the SDK purpose mismatch explicitly and fails closed with a
safe message. It does not replace or reconstruct any database.

## Lifecycle assessment

The adapter keeps one page-local SDK client and encrypted storage session alive
across route changes. Runtime stop waits for queued client work and frees only
account/pool handles; it intentionally does not call `Storage.close()` while
the shared session remains reusable. The disposable pinned-SDK lifecycle test
shows that a clean storage handle can be closed and reopened successfully.

The following boundaries remain distinct:

| Boundary | Result |
| --- | --- |
| SDK database create/reopen in isolated browser | Verified |
| Same-page route lock/unlock session reuse | Implemented; no new database open is expected |
| Accepted recovered Vault reopen before withdrawal | Verified in the accepted evidence |
| Accepted recovered Vault reopen after withdrawal | Not independently verified |
| Current Brave state reopen | Blocked by the observed state mismatch |
| Isolated browser-process restart using the same disposable database | Verified: the second process reopened with purpose `open` |
| Isolated development-server restart using the same disposable database | Verified: after stopping and restarting the single local Next server, a new browser process reopened with purpose `open` |
| New private spending transaction | Not authorized and not performed |

There is no evidence that the authorized `0.0000010 USDC` withdrawal itself
changed the database purpose or invalidated the SDK file. The accepted record
explicitly stopped before post-withdrawal lock/reopen. That gap remains open.

## Resolution and boundary

The supported code correction is limited to fail-closed purpose-mismatch
classification. It prevents an existing-database conflict from being presented
as a normal recoverable Vault and records whether the failure occurred on a
fresh-create or existing-open path. It does not clear storage, migrate the
legacy `.opfs-sahpool` database, or create a replacement identity.

The current Brave state cannot be restored to the accepted `0.0096030 USDC`,
11-note post-withdrawal state from the repository alone. Reconstructing that
state from `tacenda-spp-identities.encrypted (1).json` would be the supported
next path, but it requires a clean profile and explicit customer approval. No
reconstruction was attempted in this incident.

Until that approval and a successful read-only reconciliation are complete,
the pending fragmented payment remains paused and its preliminary screenshot
remains unchanged.
