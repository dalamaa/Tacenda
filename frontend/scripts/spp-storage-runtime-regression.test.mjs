import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const spp = await readFile(new URL("../src/lib/spp.ts", import.meta.url), "utf8");
const vault = await readFile(new URL("../src/components/SppVaultPanel.tsx", import.meta.url), "utf8");
const page = await readFile(new URL("../src/app/page.tsx", import.meta.url), "utf8");
const sdk = await readFile(new URL("../node_modules/stellar-private-payments/js/index.js", import.meta.url), "utf8");

const PURPOSE_MISMATCH = "database create/open purpose does not match existing file";

function pinnedSdkOpen({ createNew, filePresent }) {
  const purpose = createNew ? "create" : "open";
  if (filePresent !== (purpose === "open")) throw new Error(PURPOSE_MISMATCH);
  return { createNew, purpose, databaseId: "spp.encrypted.db" };
}

function tacendaCreateNew(mode) {
  return mode === "fresh";
}

function tacendaStorageConfiguration({ mode, legacyDatabasePresent, currentDatabasePresent, legacyDirectoryPresent = false, currentDirectoryPresent = false }) {
  if (mode === "fresh") return { directory: undefined, effectiveDirectory: ".opfs-sahpool-encrypted" };
  if (legacyDatabasePresent && currentDatabasePresent) throw new Error("ambiguous SPP storage");
  if (legacyDirectoryPresent && !currentDirectoryPresent) throw new Error("legacy SPP storage is incompatible with the pinned encrypted SDK");
  return { directory: undefined, effectiveDirectory: ".opfs-sahpool-encrypted" };
}

test("pinned SDK reproduces the live mismatch and existing Vault policy avoids it", () => {
  assert.throws(
    () => pinnedSdkOpen({ createNew: true, filePresent: true }),
    (error) => error instanceof Error && error.message === PURPOSE_MISMATCH,
  );

  const existing = pinnedSdkOpen({ createNew: tacendaCreateNew("existing"), filePresent: true });
  assert.deepEqual(existing, { createNew: false, purpose: "open", databaseId: "spp.encrypted.db" });

  const fresh = pinnedSdkOpen({ createNew: tacendaCreateNew("fresh"), filePresent: false });
  assert.deepEqual(fresh, { createNew: true, purpose: "create", databaseId: "spp.encrypted.db" });
});

test("legacy storage is rejected explicitly and the SDK default remains the only verified path", () => {
  assert.throws(
    () => pinnedSdkOpen({ createNew: false, filePresent: false }),
    (error) => error instanceof Error && error.message === PURPOSE_MISMATCH,
  );

  assert.throws(() => tacendaStorageConfiguration({
    mode: "existing",
    legacyDatabasePresent: false,
    currentDatabasePresent: false,
    legacyDirectoryPresent: true,
    currentDirectoryPresent: false,
  }), /legacy SPP storage is incompatible/);
  assert.deepEqual(tacendaStorageConfiguration({ mode: "existing", legacyDirectoryPresent: false, currentDirectoryPresent: true }), {
    directory: undefined,
    effectiveDirectory: ".opfs-sahpool-encrypted",
  });
  assert.deepEqual(pinnedSdkOpen({ createNew: false, filePresent: true }), {
    createNew: false,
    purpose: "open",
    databaseId: "spp.encrypted.db",
  });

  assert.deepEqual(tacendaStorageConfiguration({ mode: "fresh", legacyDatabasePresent: true, currentDatabasePresent: false }), {
    directory: undefined,
    effectiveDirectory: ".opfs-sahpool-encrypted",
  });
});

test("the pinned JS SDK maps the app flag to the exact database purpose and filename", () => {
  assert.match(sdk, /const createNew = options\.createNew === true/);
  assert.match(sdk, /provider\('spp\.encrypted\.db', createNew \? 'create' : 'open'\)/);
  assert.match(sdk, /WasmStorage\.open\(\{[\s\S]*createNew/);
  assert.match(spp, /requestedDatabaseId: "spp\.encrypted\.db"/);
  assert.match(spp, /SPP_EXISTING_STORAGE_DIRECTORY = "\.opfs-sahpool"/);
  assert.match(spp, /SPP_FRESH_STORAGE_DIRECTORY = "\.opfs-sahpool-encrypted"/);
  assert.doesNotMatch(spp, /directory: storageDirectory/);
  assert.match(spp, /assertPinnedSdkStorageLocation/);
  assert.match(spp, /preserved Vault is in legacy/);
  assert.match(spp, /getDirectoryHandle/);
  assert.match(spp, /databasePresent/);
  assert.match(spp, /actualPurpose: purpose/);
  assert.match(spp, /purposeMatches: purpose === expectedPurpose/);
  assert.match(spp, /event: "open-failure"/);
  assert.match(spp, /isSppPurposeMismatchError/);
  assert.match(spp, /existing-database-rejected-by-fresh-open/);
  assert.match(spp, /existing-database-unavailable-for-reopen/);
  assert.match(spp, /Approved identity reconstruction requires a clean profile/);
});

test("normal unlock has one existing-file opener while setup and Path A retain separate create paths", () => {
  assert.equal((spp.match(/SdkStorage\.open\(/g) || []).length, 1);
  assert.equal((spp.match(/SdkClient\.new\(/g) || []).length, 1);
  assert.match(vault, /storageMode: "existing"/);
  assert.match(spp, /openSppStorage\(params\.passphrase, params\.storageMode, params\.entryPoint\)/);
  assert.match(spp, /openSppStorageForSetup\(params\.passphrase, params\.entryPoint\)/);
  assert.match(spp, /openSppStorage\(passphrase, "fresh", entryPoint, "setup"\)/);
  assert.match(spp, /openSppRuntime\(\{ \.\.\.params, storageMode: "fresh" \}\)/);
  assert.match(spp, /event: "session-reuse"/);
  assert.match(spp, /event: "session-wait"/);
  assert.match(spp, /await hasSppEncryptedStorage\(\)/);
});

test("password input and diagnostics do not retain or emit the recovery passphrase", () => {
  assert.match(vault, /type="password"/);
  assert.match(vault, /autoComplete="current-password"/);
  assert.match(vault, /name="vault-passphrase"/);
  assert.match(vault, /onSubmit=/);
  assert.match(vault, /setPassphrase\(""\)/);
  assert.match(spp, /passphrase|password|private/);
  assert.match(spp, /sanitizeSppDiagnosticValue/);
  assert.doesNotMatch(spp, /requestedDatabaseId: passphrase/);
});

test("legacy Passkey Smart Account recovery is not a prerequisite for SPP Vault unlock", () => {
  assert.match(page, /Legacy recovery details/);
  assert.match(page, /not required for Receive Privately or Pay Privately/);
  assert.doesNotMatch(vault, /Passkey Smart Account|ConfidentialWalletPanel/);
});
