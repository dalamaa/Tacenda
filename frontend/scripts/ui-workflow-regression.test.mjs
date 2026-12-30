import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [page, pay, assets, activity, gasPanel] = await Promise.all([
  read("../src/app/page.tsx"),
  read("../src/components/SpendPrivatelyTab.tsx"),
  read("../src/components/ConnectedWalletAssets.tsx"),
  read("../src/components/ActivityPanel.tsx"),
  read("../src/components/GasStationPanel.tsx"),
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
  assert.match(activity, /tacenda:cctp:active-payment:v1/);
  assert.match(activity, /tacenda:cctp:completed-history:v1/);
  assert.match(activity, /Needs attention/);
  assert.match(activity, /Completed/);
  assert.match(activity, /Open recovery in Pay/);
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

test("Connected Wallet Assets scales with grouped filters and explicit fixtures", () => {
  assert.match(assets, /ASSET_NETWORK_GROUP_FIXTURE_COUNTS/);
  assert.ok(assets.includes("[3, 10, 20]"));
  assert.match(assets, /All discovered/);
  assert.match(assets, /Supported funding/);
  assert.match(assets, /max-h-\[28rem\]/);
  assert.match(assets, /aria-expanded/);
  assert.match(assets, /discovered stablecoins/);
});

test("Gas Station remains one shared panel with close/return actions and no automatic authorization", () => {
  assert.match(page, /<GasStationPanel/);
  assert.match(page, /onClose=\{\(\) => setGasStationOpen\(false\)\}/);
  assert.match(gasPanel, /Return to Pay/);
  assert.match(gasPanel, /onClose/);
  assert.match(gasPanel, /no transaction was created/i);
});
