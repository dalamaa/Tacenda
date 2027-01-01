import { readFile } from "node:fs/promises";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Address, Contract, xdr } from "@stellar/stellar-sdk";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("legacy payment and relayer endpoints fail closed", async () => {
  const [pay, inbound, outbound] = await Promise.all([
    read("../src/app/api/pay/route.ts"),
    read("../src/app/api/relayer/inbound/route.ts"),
    read("../src/app/api/relayer/outbound/route.ts"),
  ]);

  for (const route of [pay, inbound, outbound]) {
    assert.match(route, /status:\s*410/);
    assert.match(route, /Milestone 1B/);
  }
});

test("confidential identity material is encrypted and browser-only", async () => {
  const wallet = await read("../src/lib/confidentialWallet.ts");

  assert.match(wallet, /AES-GCM/);
  assert.match(wallet, /PBKDF2/);
  assert.match(wallet, /crypto\.subtle/);
  assert.doesNotMatch(wallet, /STELLAR_SPONSOR_SECRET/);
  assert.doesNotMatch(wallet, /console\.(log|error).*root/i);
});

test("confidential panel does not call legacy settlement APIs", async () => {
  const [panel, spend, receive] = await Promise.all([
    read("../src/components/ConfidentialWalletPanel.tsx"),
    read("../src/components/SpendPrivatelyTab.tsx"),
    read("../src/components/ReceivePrivatelyTab.tsx"),
  ]);

  assert.match(panel, /prepareConfidentialRuntime/);
  assert.doesNotMatch(panel, /fetch\([\s\S]*\/api\/(pay|relayer)/);
  assert.match(spend, /executeEvmToConfidentialVault/);
  assert.match(spend, /executeConfidentialToEvm/);
  assert.match(spend, /networkMode === "simulator"/);
  assert.match(receive, /Create payment request/);
  assert.match(receive, /No automatic wallet authorization/);
  assert.doesNotMatch(receive, /Invoice preview unavailable|createMuxedInvoice/);
});

test("registered identities select the derivation that matches on-chain keys", async () => {
  const wallet = await read("../src/lib/confidentialWallet.ts");

  assert.match(wallet, /keysForRegisteredAccount/);
  assert.match(wallet, /root\.length === 32/);
  assert.match(wallet, /registered\.spendingKey/);
  assert.match(wallet, /registered\.viewingPublicKey/);
  assert.match(wallet, /Identity mismatch:/);
  assert.match(wallet, /StateDivergedError/);
  assert.match(wallet, /Event recovery failure:/);
  assert.match(wallet, /Event retrieval failure:/);
});

test("an imported backup is not persisted before a registered-identity match", async () => {
  const wallet = await read("../src/lib/confidentialWallet.ts");
  const importStart = wallet.indexOf('} else if (params.mode === "import")');
  const registeredStart = wallet.indexOf("if (registeredAccount)");

  assert.ok(importStart >= 0);
  assert.ok(registeredStart > importStart);
  assert.doesNotMatch(wallet.slice(importStart, registeredStart), /saveEncryptedIdentity/);
  assert.match(wallet.slice(registeredStart), /new StagedStateStore\(\)/);
  assert.match(wallet.slice(registeredStart), /commitRecoveredIdentity/);
  assert.match(wallet, /Local storage failure:/);
});

test("state serialization accepts both the broken frontend and SDK legacy bigint encodings", async () => {
  const wallet = await read("../src/lib/confidentialWallet.ts");

  assert.match(wallet, /`0x\$\{value\.toString\(16\)\}`/);
  assert.match(wallet, /encoded\.endsWith\("n"\)/);
  assert.match(wallet, /BigInt\(normalized\)/);
  assert.match(wallet, /const LEGACY_STATE_PREFIX = "ctd:state:"/);
  assert.match(wallet, /localStorage\.removeItem\(this\.legacyKey\(this\.address\)\)/);
});

test("import confirms only after staged recovery and commits root plus state together", async () => {
  const [wallet, panel] = await Promise.all([
    read("../src/lib/confidentialWallet.ts"),
    read("../src/components/ConfidentialWalletPanel.tsx"),
  ]);

  assert.match(wallet, /confirmReplace\?: \(\) => boolean \| Promise<boolean>/);
  assert.match(wallet, /Recovery confirmation is required before replacing/);
  assert.match(wallet, /Recovery cancelled; the existing encrypted confidential record was preserved/);
  assert.match(wallet, /const previousRoot = localStorage\.getItem\(rootKey\)/);
  assert.match(wallet, /const previousState = localStorage\.getItem\(stateKey\)/);
  assert.match(wallet, /if \(previousRoot === null\) localStorage\.removeItem\(rootKey\)/);
  assert.match(wallet, /if \(previousState === null\) localStorage\.removeItem\(stateKey\)/);
  assert.match(panel, /window\.confirm\(/);
  assert.match(panel, /Replace it with the recovered, verified backup/);
});

test("storage errors distinguish unlock failure, incompatible data, and account isolation", async () => {
  const wallet = await read("../src/lib/confidentialWallet.ts");

  assert.match(wallet, /Could not unlock encrypted confidential data/);
  assert.match(wallet, /Incompatible storage:/);
  assert.match(wallet, /saved confidential state belongs to another account/);
  assert.match(wallet, /saved confidential identity has an unsupported format/);
  assert.match(wallet, /STATE_STORAGE_PREFIX\}\$\{CONFIDENTIAL_TOKEN_ID\}:\$\{address\}/);
});

test("the SAC balance address argument serializes through the pinned Stellar SDK", async () => {
  const [packageJson, lockfile] = await Promise.all([
    read("../node_modules/@stellar/stellar-sdk/package.json"),
    read("../package-lock.json"),
  ]);
  const directSdk = JSON.parse(packageJson);
  assert.equal(directSdk.version, "14.6.1");
  assert.doesNotMatch(lockfile, /node_modules\/stellar-confidential-token-sdk\/node_modules\/@stellar\/stellar-sdk/);

  const token = "CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW";
  const sac = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";
  const argument = new Address(token).toScVal();
  assert.equal(argument.constructor, xdr.ScVal);
  assert.doesNotThrow(() => new Contract(sac).call("balance", argument).toXDR());
});

test("optional public and backing reads do not discard verified recovered state", async () => {
  const [wallet, panel] = await Promise.all([
    read("../src/lib/confidentialWallet.ts"),
    read("../src/components/ConfidentialWalletPanel.tsx"),
  ]);

  assert.match(wallet, /Promise\.allSettled\(\[/);
  assert.match(wallet, /publicUsdc = publicRead\.status === "fulfilled" \? publicRead\.value : null/);
  assert.match(wallet, /backingUsdc = backingRead\.status === "fulfilled" \? backingRead\.value : null/);
  assert.match(wallet, /balanceReadErrors/);
  assert.match(panel, /snapshot\?\.publicUsdc != null/);
  assert.match(panel, /snapshot\?\.backingUsdc != null/);
});
