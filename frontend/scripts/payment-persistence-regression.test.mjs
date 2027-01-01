import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [diagnostics, spend, activity, lifecycle] = await Promise.all([
  read("../src/lib/paymentPersistenceDiagnostics.ts"),
  read("../src/components/SpendPrivatelyTab.tsx"),
  read("../src/components/ActivityPanel.tsx"),
  read("../src/lib/paymentLifecycle.ts"),
]);

test("startup restores the durable payment before reopening a draft modal", () => {
  assert.match(spend, /const existing = reconcilePersistedPaymentState\(\);/);
  assert.match(spend, /const fullReloadWithoutOperation/);
  assert.match(spend, /setDialogMode\(null\)/);
  assert.match(spend, /setPaymentPersistenceReady\(true\)/);
});

test("Prepare identities re-reads active state and never creates a replacement", () => {
  assert.match(spend, /const persisted = loadActivePayment\(\);/);
  assert.match(spend, /if \(persisted && !persisted\.completedAt\)/);
  assert.match(spend, /no replacement was created/);
  assert.match(spend, /const binding = freshPayoutIdentityBinding\(\);/);
});

test("active payout metadata without an exact payment binding blocks new preparation", () => {
  assert.match(spend, /payoutBindingBlocked/);
  assert.match(spend, /unresolved payout-identity binding/);
  assert.match(spend, /Recovery required/);
  assert.match(diagnostics, /active-payment-mismatch/);
  assert.match(diagnostics, /active-payout-without-active-payment/);
  assert.match(diagnostics, /matches-active-fields/);
});

test("diagnostics remain contextual and explicitly avoid on-chain inference", () => {
  assert.match(diagnostics, /deliberately never decrypts identity[\s\S]+records/);
  assert.match(diagnostics, /not-read-by-this-diagnostic/);
  assert.match(diagnostics, /requiresWalletAuthorization/);
  assert.doesNotMatch(spend, /Payment recovery status \(safe metadata\)/);
  assert.doesNotMatch(spend, /<summary[^>]*>Payment recovery status/);
  assert.match(spend, /data-testid="payment-recovery-card"/);
  assert.match(diagnostics, /An orphaned payout is a recovery warning, not an Activity record/);
});

test("customer progress uses an execution-derived overall operation plan", () => {
  assert.match(spend, /function buildPaymentOperationPlan/);
  assert.match(spend, /function PaymentProgressIndicator/);
  assert.match(spend, /Operation \{Math\.min\(currentIndex \+ 1, operations\.length\)\} of \{operations\.length\}/);
  assert.match(spend, /operationPlan/);
  assert.match(spend, /Overall payment operations/);
  assert.match(spend, /Current operation progress/);
});

test("Vault discovery is not Vault funding consent", () => {
  assert.match(spend, /const DEFAULT_DISABLED_SOURCE_IDS = \["stellar-vault"\]/);
  assert.match(spend, /useState<string\[\]>\(DEFAULT_DISABLED_SOURCE_IDS\)/);
  assert.match(spend, /setDisabledSourceIds\(DEFAULT_DISABLED_SOURCE_IDS\)/);
  assert.match(spend, /setDisabledSourceIds\(existing\.disabledSourceIdsSnapshot \|\| \[\]\)/);
  assert.match(spend, /onClick=\{\(\) => lockedVault/);
  assert.match(spend, /disabledSourceIds\.includes\(source\.id\)/);
});

test("Pay and Activity share one recovery projection and expose customer actions", () => {
  assert.match(spend, /readPaymentLifecycle/);
  assert.match(activity, /readPaymentLifecycle/);
  assert.match(spend, /data-testid="payment-recovery-card"/);
  assert.match(activity, /Continue payment/);
  assert.match(activity, /Refresh payment status/);
  assert.match(lifecycle, /readPaymentLifecycle/);
  assert.match(lifecycle, /cancelPersistedPaymentIfSafe/);
  assert.doesNotMatch(spend, /window\.localStorage\.removeItem\("tacenda:cctp:active-payment:v1"\)/);
});

test("reload clears only an unsubmitted draft while an active payment restores its exact fields", () => {
  assert.match(spend, /fullReloadWithoutOperation/);
  assert.match(spend, /if \(fullReloadWithoutOperation\) persistPaymentDraft\(null\)/);
  assert.match(spend, /setMerchantAddress\(existing\.merchantAddress\)/);
  assert.match(spend, /setCheckoutAmount\(existing\.amountUsdc\)/);
});

test("the read-only reconciliation is bounded to the recorded Payment #2 identity", async () => {
  const reconciliation = await read("../src/lib/paymentReconciliation.ts");
  const route = await read("../src/app/api/payments/reconcile/route.ts");
  assert.match(reconciliation, /1798760188181/);
  assert.match(reconciliation, /reconcileOrphanedPayment/);
  assert.match(route, /eth_getTransactionCount/);
  assert.match(route, /eth_getLogs/);
  assert.match(route, /horizon-testnet\.stellar\.org/);
  assert.match(route, /no-submission-confirmed/);
  assert.match(route, /active-payment/);
});
