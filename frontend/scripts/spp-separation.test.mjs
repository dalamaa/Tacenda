import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("SPP binds the funding identity as note owner and fresh payout as withdrawal signer", async () => {
  const spp = await readFile(new URL("../src/lib/spp.ts", import.meta.url), "utf8");
  assert.match(spp, /userAddress: params\.identity\.address,[\s\S]*signerAddress: params\.payoutIdentity\.address/);
  assert.match(spp, /const withdrawalPool = await withdrawalAccount\.pool/);
  assert.match(spp, /runtime\.withdrawalPool\.withdraw/);
  assert.doesNotMatch(spp, /deriveAndVerifyPrivacyKeys\(payoutAccount/);
});

test("regular and receiving SPP openers share one long-lived client and OPFS session", async () => {
  const spp = await readFile(new URL("../src/lib/spp.ts", import.meta.url), "utf8");
  assert.equal((spp.match(/SdkStorage\.open\(/g) || []).length, 1);
  assert.equal((spp.match(/SdkClient\.new\(/g) || []).length, 1);
  assert.equal((spp.match(/client\.backgroundSync\(\)/g) || []).length, 0);
  assert.match(spp, /synchronizationMode = "controlled-inline"/);
  assert.match(spp, /controlled-synchronization-enabled/);
  assert.match(spp, /const session = await openSppSession\(\{ \.\.\.params, entryPoint: "regular-runtime" \}\);/);
  assert.match(spp, /const session = await openSppSession\(\{ \.\.\.params, entryPoint: "receiving-runtime" \}\);/);
  assert.match(spp, /function coordinateSppRuntimeOpen/);
  assert.match(spp, /return coordinateSppRuntimeOpen\(openingKey, \(\) => openSppReceivingRuntimeInternal\(\{ \.\.\.params, storageMode \}\)\)/);
  assert.match(spp, /freeSppHandles\(cleanupPool, cleanupWithdrawalPool, cleanupFundingAccount, cleanupWithdrawalAccount\)/);
  assert.match(spp, /freeSppHandles\(cleanupPool, null, cleanupOwnerAccount, cleanupAccount\)/);
  assert.match(spp, /SPP_GLOBAL_LIFECYCLE_KEY/);
  assert.match(spp, /lifecycle\.session/);
  assert.match(spp, /window\.addEventListener\("unhandledrejection"/);
  assert.match(spp, /window\.addEventListener\("error"/);
  assert.match(spp, /export async function sppSync/);
  assert.match(spp, /const sppSyncInFlight = new WeakMap/);
  assert.match(spp, /function enqueueSppClientOperation/);
  assert.match(spp, /await waitForSppClientIdle\(runtime\.client\)/);
  assert.match(spp, /note\.free\(\)/);
  assert.doesNotMatch(spp, /event\.preventDefault\(\)/);
  assert.doesNotMatch(spp, /client\.stopBackgroundSync\(\)/);
  assert.doesNotMatch(spp, /storage\.close\(\)/);
});

test("SPP payment recovery binds the exact encrypted payout identity", async () => {
  const pay = await readFile(new URL("../src/components/SpendPrivatelyTab.tsx", import.meta.url), "utf8");
  assert.match(pay, /payoutIdentityStorageKey\?: string/);
  assert.match(pay, /unlockFreshPayoutIdentity\(privateVaultPassphrase, options\.payoutBinding\)/);
  assert.match(pay, /markFreshPayoutIdentityActive\(prepared\.payoutIdentity\)/);
  assert.match(pay, /markFreshPayoutIdentityCompleted\(payoutIdentity\)/);
});

test("main Vault unlocks the verified SPP primary and displays synchronized notes", async () => {
  const page = await readFile(new URL("../src/app/page.tsx", import.meta.url), "utf8");
  const vault = await readFile(new URL("../src/components/SppVaultPanel.tsx", import.meta.url), "utf8");
  const pay = await readFile(new URL("../src/components/SpendPrivatelyTab.tsx", import.meta.url), "utf8");
  const receive = await readFile(new URL("../src/components/ReceivePrivatelyTab.tsx", import.meta.url), "utf8");
  assert.match(page, /<SppVaultPanel/);
  assert.match(page, /<details className="rounded-xl border[^>]*>\s*<summary[^>]*>\s*Legacy Confidential Token wallet \(separate\)/s);
  assert.match(vault, /unlockFundingIdentity\(passphrase\)/);
  assert.match(vault, /VERIFIED_SPP_PRIMARY_ADDRESS/);
  assert.match(vault, /await sppVaultSnapshot\(current\.runtime\)/);
  assert.match(vault, /KNOWN_RECEIVING_DEPOSIT_LEDGERS/);
  assert.match(vault, /payoutIdentityIsFresh/);
  assert.doesNotMatch(vault, /loadOrCreateFreshPayoutIdentity/);
  assert.match(pay, /sppVaultAccess: SppVaultAccess \| null/);
  assert.match(pay, /const privateVaultReady = sppEnabled \? Boolean\(sppVaultAccess\)/);
  assert.match(pay, /open the SPP Vault and unlock the existing primary identity/i);
  assert.match(receive, /href="\/receive-test"/);
  assert.match(receive, /existing primary identity/);
});

test("destination mint recovery checks consumed CCTP nonces before relaying", async () => {
  const runtime = await readFile(new URL("../src/lib/cctp-runtime.ts", import.meta.url), "utf8");
  const relayer = await readFile(new URL("../src/app/api/relayer/cctp-destination/route.ts", import.meta.url), "utf8");
  assert.match(runtime, /usedNonces/);
  assert.match(runtime, /destinationNonceUsed\(params\.destinationChain, params\.message\)/);
  assert.match(relayer, /alreadyProcessed/);
  assert.match(relayer, /functionName: "usedNonces"/);
});

test("encrypted SPP identity backup verifies both public addresses without exposing keys", async () => {
  const identities = await readFile(new URL("../src/lib/payoutIdentity.ts", import.meta.url), "utf8");
  assert.match(identities, /createSppIdentityBackup/);
  assert.match(identities, /verifySppIdentityBackup/);
  assert.match(identities, /restoreSppIdentityBackup/);
  assert.match(identities, /encrypted: await encryptedIdentityRecord/);
  assert.doesNotMatch(identities, /console\.(log|info|debug).*secret/);
});
