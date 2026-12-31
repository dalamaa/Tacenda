import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const spp = await readFile(new URL("../src/lib/spp.ts", import.meta.url), "utf8");
const vault = await readFile(new URL("../src/components/SppVaultPanel.tsx", import.meta.url), "utf8");
const spend = await readFile(new URL("../src/components/SpendPrivatelyTab.tsx", import.meta.url), "utf8");
const receiveTest = await readFile(new URL("../src/app/receive-test/page.tsx", import.meta.url), "utf8");

test("existing Vault unlock opens the SDK database instead of recreating it", () => {
  assert.match(spp, /type SppStorageMode = "existing" \| "fresh" \| "setup"/);
  assert.match(spp, /const createNew = mode === "fresh"/);
  assert.match(spp, /createNew,\n\s+keyProvider/);
  assert.doesNotMatch(spp, /directory: storageDirectory/);
  assert.doesNotMatch(spp, /createNew: !localStorage\.getItem\(SPP_STORAGE_READY_KEY\)/);
  assert.match(vault, /storageMode: "existing"/);
  assert.match(spp, /openSppStorage\(params\.passphrase, params\.storageMode, params\.entryPoint\)/);
});

test("fresh reconstruction and clean setup retain an explicit create path", () => {
  assert.match(spp, /openSppRuntime\(\{ \.\.\.params, storageMode: "fresh" \}\)/);
  assert.match(spp, /openSppStorage\(passphrase, "fresh", entryPoint, "setup"\)/);
  assert.match(spp, /params\.storageMode === "setup"\s*\n\s*\? await openSppStorageForSetup\(params\.passphrase, params\.entryPoint\)/);
  assert.match(spend, /storageMode: "setup"/);
  assert.match(receiveTest, /storageMode: "setup"/);
});

test("Path A recovery refuses populated SPP storage and does not register keys", () => {
  assert.match(spp, /hasSppEncryptedStorage\(\)/);
  assert.match(spp, /Path A recovery requires a clean browser profile/);
  assert.match(spp, /runtime\.registrationRequired/);
  assert.match(spp, /without submitting registration/);
  assert.match(spp, /await sppSync\(runtime\)/);
  assert.match(spp, /const snapshot = await sppVaultSnapshot\(runtime\)/);
});

test("Vault recovery restores encrypted identities and exposes the synchronized snapshot", () => {
  assert.match(vault, /restoreSppIdentityBackup\(backup, passphrase\)/);
  assert.match(vault, /reconstructSppVaultFromIdentity\(/);
  assert.match(vault, /Reconstruct from Stellar history/);
  assert.match(vault, /existing SPP storage was not replaced/);
  assert.match(vault, /does not copy the old browser database or submit a transaction/);
});
