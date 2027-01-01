import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [page, pay, assets, activity, gasPanel, lifecycle] = await Promise.all([
  read("../src/app/page.tsx"),
  read("../src/components/SpendPrivatelyTab.tsx"),
  read("../src/components/ConnectedWalletAssets.tsx"),
  read("../src/components/ActivityPanel.tsx"),
  read("../src/components/GasStationPanel.tsx"),
  read("../src/lib/paymentLifecycle.ts"),
]);

test("primary navigation is Pay, Receive, Vault with compact persisted Activity", () => {
  assert.match(page, /setActiveTab\("pay"\)/);
  assert.match(page, /setActiveTab\("receive"\)/);
  assert.match(page, /setActiveTab\("vault"\)/);
  assert.match(page, /<History/);
  assert.match(page, /getUnresolvedActivityCount/);
  assert.doesNotMatch(page, /Portfolio tab/i);
  assert.doesNotMatch(page, /Gas Station tab/i);
});

test("Activity reads unresolved and completed records from persisted browser state", () => {
  assert.match(activity, /readPaymentLifecycle/);
  assert.match(lifecycle, /tacenda:cctp:active-payment:v1/);
  assert.match(lifecycle, /tacenda:cctp:completed-history:v1/);
  assert.match(activity, /Needs attention/);
  assert.match(activity, /Completed/);
  assert.match(activity, /Continue payment/);
  assert.match(activity, /Refresh payment status/);
});

test("Connected Wallet Assets is a Pay supporting surface and does not require Vault access", () => {
  assert.match(pay, /<ConnectedWalletAssets/);
  assert.match(pay, /onRefuel=/);
  assert.match(assets, /without unlocking the private Vault/);
  assert.match(assets, /not spendable through Tacenda/);
  assert.doesNotMatch(page, /Connected Wallet Assets Breakdown/);
});

test("settlement modes keep customer-facing descriptions simple", () => {
  assert.match(pay, /Settlement mode/);
  assert.match(pay, /Private/);
  assert.match(pay, /Standard/);
  assert.match(pay, /Funding sources/);
  assert.match(pay, /Pay without directly exposing your primary wallet to the recipient/);
  assert.match(pay, /Make a regular payment without added privacy protection/);
  assert.doesNotMatch(pay, /same funding selector/);
});

test("Pay exposes operation-scoped gas status and invalidates changed plans", () => {
  assert.match(pay, /Native gas preflight/);
  assert.match(pay, /gasEligibilityScope/);
  assert.match(pay, /setGasPreflight\(null\)/);
  assert.match(pay, /onOpenGasStation\(arbitrumShortfall/);
  assert.match(assets, /Operation gas readiness/);
  assert.match(assets, /Not assessed/);
  assert.match(assets, /Refuel unavailable on Base Sepolia/);
  assert.match(assets, /Refuel unavailable on Ethereum Sepolia/);
  assert.match(assets, /Refuel/);
});

test("Pay starts clean, preserves locked Vault visibility, and keeps Activity authoritative", () => {
  assert.match(pay, /useState\(""\)/);
  assert.match(pay, /placeholder="0\.00"/);
  assert.match(pay, /Locked — unlock Vault to read available balance/);
  assert.match(pay, /balanceKnown !== false/);
  assert.match(pay, /Not used in Standard mode/);
  assert.match(pay, /Payment estimate/);
  assert.doesNotMatch(pay, /<span>Payment history/);
  assert.doesNotMatch(pay, /Recover a confirmed payment/);
  assert.match(activity, /Interrupted and recoverable/);
  assert.match(activity, /Gas Station/);
});

test("Pay preparation and review provide guarded feedback in a viewport-bounded modal", () => {
  assert.match(pay, /preparationOperationRef/);
  assert.match(pay, /readinessOperationRef/);
  assert.match(pay, /reviewOperationRef/);
  assert.match(pay, /retryGasOperationRef/);
  assert.match(pay, /startPaymentOperationRef/);
  assert.match(pay, /Prepare identities/);
  assert.match(pay, /Checking readiness/);
  assert.match(pay, /Checking live wallet authorizations/);
  assert.match(pay, /Checking gas/);
  assert.match(pay, /Preparing payment/);
  assert.match(pay, /Restoring/);
  assert.match(pay, /max-h-\[calc\(100dvh-24px\)\]/);
  assert.match(pay, /lg:max-h-\[calc\(100dvh-32px\)\]/);
  assert.match(pay, /w-\[75vw\]/);
  assert.match(pay, /max-w-\[1120px\]/);
  assert.match(pay, /overflow-y-auto/);
  assert.match(pay, /Network authorization/);
  assert.match(pay, /lg:grid-cols-2/);
  assert.match(pay, /Exact source plan/);
});

test("Pay gas retry and locked-Vault continuation retain operation safety", () => {
  assert.match(pay, /gasRetryRequested/);
  assert.match(pay, /retryGasTimeoutRef/);
  assert.match(pay, /setGasRetryRequested\(false\)/);
  assert.match(pay, /gasPreflightControllerRef\.current\?\.abort\(\)/);
  assert.match(pay, /reviewRunRef/);
  assert.match(pay, /SppVaultUnlockForm/);
  assert.match(pay, /onVaultAccessChange/);
  assert.match(pay, /vaultUnlockResumeRef\.current = true/);
  assert.match(pay, /No transaction was submitted/);
});

test("The workspace uses the approved responsive width bands and compact split", () => {
  assert.match(page, /w-\[calc\(100%_-_32px\)\].*lg:w-\[85vw\].*xl:w-\[60vw\]/s);
  assert.match(pay, /gap-3 lg:grid-cols-\[3fr_2fr\]/);
  assert.match(pay, /sm:w-\[75vw\]/);
});

test("Connected Wallet Assets scales with grouped filters and explicit fixtures", () => {
  assert.match(assets, /ASSET_NETWORK_GROUP_FIXTURE_COUNTS/);
  assert.ok(assets.includes("[3, 10, 20]"));
  assert.match(assets, /All discovered/);
  assert.match(assets, /Supported funding/);
  assert.match(assets, /max-h-\[28rem\]/);
  assert.match(assets, /aria-expanded/);
  assert.match(assets, /discovered stablecoins/);
  assert.match(assets, /const summaryAssets = assetFilter === "all" \? group\.assets : visibleAssets/);
  assert.match(assets, /formatGroupAssetSummary\(summaryAssets, stableValue\)/);
  assert.match(assets, /not Private Pay eligible/);
});

test("Gas Station remains one shared panel with close/return actions and no automatic authorization", () => {
  assert.match(page, /<GasStationPanel/);
  assert.match(page, /onClose=\{\(\) => setGasStationOpen\(false\)\}/);
  assert.match(gasPanel, /Return to Pay/);
  assert.match(gasPanel, /onClose/);
  assert.match(gasPanel, /no transaction was created/i);
});
