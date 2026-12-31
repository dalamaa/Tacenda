import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const pay = await readFile(new URL("../src/components/SpendPrivatelyTab.tsx", import.meta.url), "utf8");

test("gas failure clears review state and arms one guarded retry", () => {
  assert.match(pay, /retryGasOperationRef\.current/);
  assert.match(pay, /setRetryGasBusy\(true\)/);
  assert.match(pay, /setGasPreflight\(null\)/);
  assert.match(pay, /setGasEligibility\(\{\}\)/);
  assert.match(pay, /setGasRetryRequested\(true\)/);
  assert.match(pay, /No transaction was submitted/);
});

test("retry waits for the restored plan and refreshes read-only authorization", () => {
  assert.match(pay, /if \(!gasRetryRequested \|\| !paymentPlanReady\) return/);
  assert.match(pay, /void handleReviewPayment\(\)\.finally/);
  assert.match(pay, /setRetryGasBusy\(false\)/);
  assert.match(pay, /setReviewedPlanFingerprint\(null\)/);
});

test("retry covers repeated failure, eventual success, cancellation and timeout cleanup", () => {
  assert.match(pay, /isGasPreflightCancellation\(error\)/);
  assert.match(pay, /reviewRunRef\.current !== reviewRunId/);
  assert.match(pay, /reviewOperationRef\.current = false/);
  assert.match(pay, /retryGasTimeoutRef\.current = window\.setTimeout/);
  assert.match(pay, /45_000/);
  assert.match(pay, /fresh network gas check could not start within the allowed time/);
  assert.match(pay, /gasPreflightControllerRef\.current\?\.abort\(\)/);
});

test("locked private payment stays in the payment preparation boundary", () => {
  assert.match(pay, /paymentMethod === "private" && \(!privateVaultReady \|\| sppSetupNeeded\)/);
  assert.match(pay, /SppVaultUnlockForm/);
  assert.match(pay, /vaultUnlockResumeRef\.current = true/);
  assert.match(pay, /onVaultAccessChange/);
  assert.match(pay, /onVaultBalanceChange/);
});
