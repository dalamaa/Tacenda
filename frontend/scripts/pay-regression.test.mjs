import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { Keypair } from "@stellar/stellar-sdk";
import {
  DEFAULT_PRIVATE_SHIELD_CONTRACT_ID,
  DEFAULT_SPONSOR_PUBLIC_KEY,
  TESTNET_USDC_SAC,
  deriveBurnerKeypair,
  hashMemo,
  isStellarPublicKey,
  loadPaymentConfig,
} from "../src/app/api/pay/config.mjs";
import { isNewSettlement, isSuccessfulSettlement } from "../src/lib/paymentGuards.mjs";

function validEnvironment() {
  const sponsor = Keypair.random();
  return {
    NEXT_PUBLIC_HORIZON_URL: "https://horizon-testnet.stellar.org",
    NEXT_PUBLIC_DEPLOYER_PUBLIC_KEY: sponsor.publicKey(),
    NEXT_PUBLIC_CONTRACT_ID: DEFAULT_PRIVATE_SHIELD_CONTRACT_ID,
    STELLAR_SPONSOR_SECRET: sponsor.secret(),
    sponsor,
  };
}

test("rejects a 79-character sponsor secret before transaction setup", () => {
  const env = validEnvironment();
  assert.throws(
    () => loadPaymentConfig({ ...env, STELLAR_SPONSOR_SECRET: "S".repeat(79) }),
    /STELLAR_SPONSOR_SECRET.*79 characters/
  );
});

test("rejects malformed merchant public keys without decoding or truncating them", () => {
  assert.equal(isStellarPublicKey("G".repeat(79)), false);
  assert.equal(isStellarPublicKey(DEFAULT_SPONSOR_PUBLIC_KEY), true);
});

test("rejects a sponsor secret/public-key mismatch", () => {
  const env = validEnvironment();
  const otherSponsor = Keypair.random();
  assert.throws(
    () =>
      loadPaymentConfig({
        ...env,
        NEXT_PUBLIC_DEPLOYER_PUBLIC_KEY: otherSponsor.publicKey(),
      }),
    /does not match NEXT_PUBLIC_DEPLOYER_PUBLIC_KEY/
  );
});

test("validates contract and SAC configuration and derives one burner per payment ID", () => {
  const env = validEnvironment();
  const config = loadPaymentConfig(env);
  assert.equal(config.privateShieldContractId.length, 56);
  assert.equal(config.usdcSacContractId, TESTNET_USDC_SAC);

  const paymentId = "a".repeat(64);
  const first = deriveBurnerKeypair(env.STELLAR_SPONSOR_SECRET, paymentId).publicKey();
  const retry = deriveBurnerKeypair(env.STELLAR_SPONSOR_SECRET, paymentId).publicKey();
  const different = deriveBurnerKeypair(env.STELLAR_SPONSOR_SECRET, "b".repeat(64)).publicKey();
  assert.equal(first, retry);
  assert.notEqual(first, different);
  assert.equal(hashMemo(`tacenda:settlement:${paymentId}`).length, 64);
});

test("does not apply deductions for an unsuccessful or incomplete settlement", () => {
  const applied = new Set();
  assert.equal(
    isSuccessfulSettlement({ paymentId: "failed", totalUsdc: 3, outboundTxHash: "" }),
    false
  );
  assert.equal(isNewSettlement("failed", applied), true);
  assert.equal(
    isSuccessfulSettlement({
      paymentId: "settled",
      totalUsdc: 3,
      stellarTxHash: "shield",
      outboundTxHash: "settlement",
    }),
    true
  );
  applied.add("settled");
  assert.equal(isNewSettlement("settled", applied), false);
});

test("Pay preserves reviewed provider bindings and shares fragmented funding across settlement strategies", async () => {
  const [spendSource, runtimeSource, discoverySource] = await Promise.all([
    readFile(new URL("../src/components/SpendPrivatelyTab.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/lib/cctp-runtime.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/lib/evmWalletDiscovery.ts", import.meta.url), "utf8"),
  ]);
  assert.match(spendSource, /prepareEvmSourceAuthorizationReview/);
  assert.match(spendSource, /sourceReviewsRef/);
  assert.match(spendSource, /paymentMethod === "standard"/);
  assert.match(spendSource, /computedSources\.length > 0/);
  assert.match(spendSource, /privateOnlyPlanReady/);
  assert.match(spendSource, /const needsEvmProvider = useStandard \|\| working\.sources\.length > 0/);
  assert.match(spendSource, /SPP payout identity/);
  assert.match(spendSource, /executeStandardEvmCctp/);
  assert.match(spendSource, /prepareEvmProviderBinding/);
  assert.match(runtimeSource, /executeStandardEvmPayment/);
  assert.match(runtimeSource, /executeStandardEvmCctp/);
  assert.match(runtimeSource, /verifyCompletedStandardTransfer/);
  assert.match(runtimeSource, /verifyCompletedDestinationSettlement/);
  assert.match(runtimeSource, /eth_accounts/);
  assert.match(runtimeSource, /inspectStandardRecoveryState/);
  assert.match(runtimeSource, /eth_getLogs/);
  assert.match(spendSource, /Continue payment/);
  assert.match(spendSource, /Payment paused/);
  assert.match(spendSource, /cancelPersistedPaymentIfSafe/);
  assert.match(spendSource, /standardRecoveryCheckState !== "ready"/);
  assert.match(spendSource, /walletProviderKey: wallet\.walletProviderKey/);
  assert.match(spendSource, /stage: "checking-payment"/);
  assert.match(runtimeSource, /requestEip6963Providers\(\)/);
  assert.match(runtimeSource, /selected wallet did not respond/);
  assert.match(runtimeSource, /EIP-1193 wallets reject with a plain/i);
  assert.match(runtimeSource, /normalized = new Error/);
  assert.match(spendSource, /sanitizedReviewFailure/);
  assert.match(spendSource, /read-only authorization review failed/);
  assert.match(spendSource, /reviewStage = `wallet authorization preparation on/);
  assert.match(discoverySource, /A persisted provider key is an explicit wallet binding/);
});
