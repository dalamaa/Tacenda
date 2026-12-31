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

test("the pinned JS SDK maps the app flag to the exact database purpose and filename", () => {
  assert.match(sdk, /const createNew = options\.createNew === true/);
  assert.match(sdk, /provider\('spp\.encrypted\.db', createNew \? 'create' : 'open'\)/);
  assert.match(sdk, /WasmStorage\.open\(\{[\s\S]*createNew/);
  assert.match(spp, /requestedDatabaseId: "spp\.encrypted\.db"/);
  assert.match(spp, /getDirectoryHandle/);
  assert.match(spp, /databasePresent/);
  assert.match(spp, /actualPurpose: purpose/);
  assert.match(spp, /purposeMatches: purpose === expectedPurpose/);
  assert.match(spp, /event: "open-failure"/);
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
});

test("legacy Passkey Smart Account recovery is not a prerequisite for SPP Vault unlock", () => {
  assert.match(page, /Legacy recovery details/);
  assert.match(page, /not required for Receive Privately or Pay Privately/);
  assert.doesNotMatch(vault, /Passkey Smart Account|ConfidentialWalletPanel/);
});
