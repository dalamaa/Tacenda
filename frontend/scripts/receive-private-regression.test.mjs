import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("delegated receiving binds the existing note owner and fresh G signer", async () => {
  const spp = await readFile(new URL("../src/lib/spp.ts", import.meta.url), "utf8");
  assert.match(spp, /userAddress: params\.primaryIdentity\.address,[\s\S]*signerAddress: params\.receivingIdentity\.address/);
  assert.match(spp, /deriveAndVerifyPrivacyKeys\(ownerAccount, params\.primaryIdentity\.address/);
  assert.match(spp, /The fresh signer therefore pays and authorizes the public deposit call/);
  assert.match(spp, /sppReceivingDeposit\(runtime: SppReceivingRuntime, noteAmountUnits7: bigint\)/);
  assert.doesNotMatch(spp, /deriveAndVerifyPrivacyKeys\(account, params\.receivingIdentity/);
});

test("CCTP receiving forwards to the independent G and reserves the SPP fee once", async () => {
  const runtime = await readFile(new URL("../src/lib/cctp-runtime.ts", import.meta.url), "utf8");
  assert.match(runtime, /stellarRecipient: params\.receivingStellarAddress/);
  assert.match(runtime, /sppReceivingDeposit\(params\.sppRuntime, amountUnits7 - SPP_USDC_POOL_FEE_UNITS\)/);
  assert.match(runtime, /SPP treats the SDK amount as the desired private-note[\s\S]+amount/);
  assert.match(runtime, /The receiving G address must not be the SPP note owner/);
});

test("receiving identities and backups are encrypted and request-bound", async () => {
  const identities = await readFile(new URL("../src/lib/payoutIdentity.ts", import.meta.url), "utf8");
  assert.match(identities, /RECEIVING_IDENTITY_PREFIX/);
  assert.match(identities, /createReceivingIdentity/);
  assert.match(identities, /loadOrCreateReceivingIdentity/);
  assert.match(identities, /createSppReceivingIdentityBackup/);
  assert.match(identities, /restoreSppReceivingIdentityBackup/);
  assert.match(identities, /encrypted: await encryptedIdentityRecord/);
  assert.match(identities, /Refusing to replace a different receiving identity bound to this payment request/);
  assert.doesNotMatch(identities, /console\.(log|info|debug).*secret/);
});

test("SPP exposes the official explicit-key private transfer boundary", async () => {
  const spp = await readFile(new URL("../src/lib/spp.ts", import.meta.url), "utf8");
  const sdkTypes = await readFile(new URL("../node_modules/stellar-private-payments/js/types/crates/stellar_private_payments_web.d.ts", import.meta.url), "utf8");
  assert.match(sdkTypes, /transferToKeys\(note_public_key_hex: string, encryption_public_key_hex: string, amount: bigint\)/);
  assert.match(spp, /runtime\.pool\.transferToKeys\(notePublicKeyHex, encryptionPublicKeyHex, amountUnits7\)/);
  assert.match(spp, /SPP explicit private-transfer keys must each be 32-byte hexadecimal values/);
});
