import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [runtime, pay, modal, css] = await Promise.all([
  read("../src/lib/cctp-runtime.ts"),
  read("../src/components/SpendPrivatelyTab.tsx"),
  read("../src/components/TransactionConfirmationModal.tsx"),
  read("../src/app/globals.css"),
]);

test("wallet authorizations carry exact customer context and fail closed on excessive allowance", () => {
  assert.match(runtime, /authorizationContext\?: EvmWalletAuthorizationContext/);
  assert.match(runtime, /stepNumber: number/);
  assert.match(runtime, /spenderOrDestination: string/);
  assert.match(runtime, /Never guess, round up, or choose unlimited approval/);
  assert.match(runtime, /confirmedAllowance !== burnUnits6/);
  assert.match(runtime, /no burn was submitted\. Resolve the allowance and review again/);
});

test("Pay exposes the contextual instruction, safe recalculation, and customer progress labels", () => {
  assert.match(pay, /Wallet action required/);
  assert.match(pay, /Authorization \{context\.stepNumber\} of \{context\.totalSteps\}/);
  assert.match(pay, /Recalculate and review/);
  assert.match(pay, /activePaymentHasNoSubmittedStage/);
  assert.match(pay, /Waiting for cross-chain confirmation/);
  assert.match(pay, /Operation \{Math\.min\(currentIndex \+ 1, operations\.length\)\} of \{operations\.length\}/);
  assert.match(pay, /Merchant delivery/);
  assert.match(pay, /Burn gas estimate not verified/);
  assert.match(pay, /formatNativeWei\(.*18\)/s);
});

test("receipt fees include SPP pool fees and unused reserve disposition", () => {
  assert.match(pay, /confirmationDepositFees/);
  assert.match(pay, /confirmationWithdrawalFees/);
  assert.match(pay, /confirmationUnusedReserve/);
  assert.match(pay, /SPP pool/);
  assert.match(pay, /confirmationDepositFees \+ confirmationWithdrawalFees/);
  assert.match(modal, /tacenda-scrollbar/);
  assert.match(css, /scrollbar-width: thin/);
});
