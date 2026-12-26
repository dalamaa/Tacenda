import assert from "node:assert/strict";
import test from "node:test";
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
