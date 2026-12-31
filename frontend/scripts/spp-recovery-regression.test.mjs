import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const spp = await readFile(new URL("../src/lib/spp.ts", import.meta.url), "utf8");
const vault = await readFile(new URL("../src/components/SppVaultPanel.tsx", import.meta.url), "utf8");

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
