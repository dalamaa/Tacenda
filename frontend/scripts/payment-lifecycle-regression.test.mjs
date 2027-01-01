import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [runtime, spend, lifecycle, identities, vault, unlock] = await Promise.all([
  read("../src/lib/cctp-runtime.ts"),
  read("../src/components/SpendPrivatelyTab.tsx"),
  read("../src/lib/paymentLifecycle.ts"),
  read("../src/lib/payoutIdentity.ts"),
  read("../src/components/SppVaultPanel.tsx"),
  read("../src/components/SppVaultUnlockForm.tsx"),
]);

test("reviewed multi-network execution performs only the expected verified chain switch", () => {
  assert.match(runtime, /provider identity and account have been revalidated/);
  assert.match(runtime, /await switchEvmChain\(provider, route\.chainId\)/);
  assert.match(runtime, /The wallet is not on \$\{route\.label\} after the expected network switch/);
  assert.doesNotMatch(runtime, /The EVM network changed after review; recalculate and explicitly review the payment again; no approval or burn was submitted\./);
});

test("recalculation keeps the active payment and exact selected funding sources", () => {
  assert.match(spend, /Recalculation\/review of an unsubmitted payment keeps its durable\s+\/\/ payment id and exact payout binding/);
  assert.match(spend, /const plannedSourceIds = new Set\(\(activePayment\.planSnapshot\?\.sources \|\| activePayment\.sources\)\.map\(\(source\) => source\.id\)\)/);
  assert.match(spend, /setRecalculationReviewRequested\(true\)/);
  assert.match(spend, /Promise\.resolve\(onRefreshPortfolio\?\.\(\)\)\.finally/);
  assert.doesNotMatch(spend, /const handleRecalculatePayment = \(\): void => \{[\s\S]*?persistActivePayment\(null\);[\s\S]*?setActivePayment\(null\);/);
});

test("submitted stages cannot be cancelled, while a zero-stage cancellation retires the payout signer", () => {
  assert.match(lifecycle, /paymentHasSubmittedStage/);
  assert.match(lifecycle, /if \(state\.recovery\.hasSubmittedStage\)/);
  assert.match(lifecycle, /retireFreshPayoutIdentity\(\{/);
  assert.match(spend, /cancelPersistedPaymentIfSafe\(\)/);
  assert.match(identities, /status: "retired"/);
  assert.match(identities, /export function retireFreshPayoutIdentity/);
});

test("Vault unlock treats prepared/active signers as current and completed/retired signers as historical", () => {
  for (const source of [vault, unlock]) {
    assert.match(source, /binding\.status === "prepared" \|\| binding\.status === "active"/);
    assert.match(source, /binding\.status === "completed" \|\| binding\.status === "retired"/);
    assert.match(source, /payoutIdentityIsFresh: Boolean\(currentFreshBinding\)/);
  }
});
