import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [identities, spend, vault, unlock] = await Promise.all([
  read("../src/lib/payoutIdentity.ts"),
  read("../src/components/SpendPrivatelyTab.tsx"),
  read("../src/components/SppVaultPanel.tsx"),
  read("../src/components/SppVaultUnlockForm.tsx"),
]);

test("a completed payout signer can reopen the Vault but is not treated as a fresh payment signer", () => {
  assert.match(vault, /const historicalBinding = binding && \(binding\.status === "completed" \|\| binding\.status === "retired"\) \? binding : null/);
  assert.match(unlock, /const historicalBinding = binding && \(binding\.status === "completed" \|\| binding\.status === "retired"\) \? binding : null/);
  assert.match(vault, /payoutIdentityIsFresh: Boolean\(currentFreshBinding\)/);
  assert.match(unlock, /payoutIdentityIsFresh: Boolean\(currentFreshBinding\)/);
  assert.match(identities, /if \(existing\?\.status === "active"\)/);
  assert.match(identities, /existing\?\.status === "prepared" && localStorage\.getItem\(existing\.storageKey\)/);
});

test("consecutive private payments create a new prepared signer after completion", () => {
  assert.match(spend, /const prepared = await prepareSppIdentitySetup\(\);/);
  assert.match(spend, /loadOrCreateFreshPayoutIdentity\(privateVaultPassphrase\)/);
  assert.match(spend, /persistSppSetup\(prepared\.fundingIdentity\.address, prepared\.payoutIdentity\.address, prepared\.payoutIdentity\.storageKey\)/);
  assert.match(spend, /markFreshPayoutIdentityCompleted\(payoutIdentity\)/);
  assert.match(identities, /writeFreshPayoutMeta\(\{ version: 1, storageKey, address: restored\.address, status: "prepared" \}\)/);
});

test("interrupted private payments recover their exact saved signer and never create a replacement", () => {
  assert.match(spend, /legacyRecovery: !initial\.payoutIdentityStorageKey/);
  assert.match(spend, /payoutBinding: initial\.payoutIdentityStorageKey\n\s*\? \{ storageKey: initial\.payoutIdentityStorageKey, address: initial\.payoutIdentityAddress \}/);
  assert.match(spend, /prepareSppIdentitySetup\(\{ allowCreate: false, payoutBinding: freshPayoutBinding \}\)/);
  assert.match(spend, /No customer USDC funding transaction was started/);
  assert.match(identities, /Refusing to replace the fresh payout identity bound to an existing or prepared payment/);
});
