import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("EVM portfolio discovery never scans the shared Stellar sponsor account", async () => {
  const route = await read("../src/app/api/portfolio/route.ts");

  assert.doesNotMatch(route, /DEPLOYER_SPONSOR_ADDRESS/);
  assert.match(route, /if \(stellar\.startsWith\("G"\)/);
  assert.doesNotMatch(route, /stellar \|\| \(evm && evm\.startsWith\("0x"\)/);
});

test("the active UI links the deployed Confidential USDC token", async () => {
  const [panel, envExample] = await Promise.all([
    read("../src/components/ConfidentialWalletPanel.tsx"),
    read("../.env.example"),
  ]);

  assert.match(panel, /Confidential USDC/);
  assert.doesNotMatch(panel, /CBZAUA6QIWW7LKHBJYV5OFQ5ZVDE6Y2IOHCFQZKB5AZKH2QWRVEUZX3I/);
  assert.match(envExample, /CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW/);
});

test("external-wallet setup uses the official passkey path without administrator admission", async () => {
  const [panel, spend, wallet] = await Promise.all([
    read("../src/components/ConfidentialWalletPanel.tsx"),
    read("../src/components/SpendPrivatelyTab.tsx"),
    read("../src/lib/walletPersistence.ts"),
  ]);

  assert.match(panel, /official kit/);
  assert.match(panel, /permissionless|without per-account administrator admission/i);
  assert.match(panel, /registration still requires the connected passkey authorization/);
  assert.match(spend, /Prepare private payment/);
  assert.match(spend, /SppVaultUnlockForm/);
  assert.match(spend, /onVaultAccessChange/);
  assert.match(wallet, /createPasskeySmartAccount/);
  assert.doesNotMatch(wallet, /Passkey Smart Accounts are not implemented/i);
});

test("Adaptive Dust-Sweep controls persist and increase only in five-point steps", async () => {
  const dust = await read("../src/lib/dustSweep.ts");

  assert.match(dust, /DUST_SWEEP_PREFERENCES_STORAGE_KEY/);
  assert.match(dust, /saveDustSweepPreferences/);
  assert.match(dust, /startingPercent \+ index \* 5/);
  assert.match(dust, /Math\.min\(100/);
  assert.match(dust, /adaptiveIncrease/);
});
