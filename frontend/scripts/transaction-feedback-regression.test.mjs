import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [spend, receive, gas, activity, modal, page, lifecycle] = await Promise.all([
  read("../src/components/SpendPrivatelyTab.tsx"),
  read("../src/components/ReceivePrivatelyTab.tsx"),
  read("../src/components/GasStationPanel.tsx"),
  read("../src/components/ActivityPanel.tsx"),
  read("../src/components/TransactionConfirmationModal.tsx"),
  read("../src/app/page.tsx"),
  read("../src/lib/paymentLifecycle.ts"),
]);

test("verified Pay completion stays visible until the customer dismisses it", () => {
  assert.match(spend, /archiveCompletedPayment\(completed\)/);
  assert.match(spend, /setConfirmationPayment\(completed\)/);
  assert.match(spend, /TransactionConfirmationModal/);
  assert.match(spend, /status="success"/);
  assert.match(spend, /onOpenActivity/);
  assert.match(spend, /onDone=\{handleNewPayment\}/);
  assert.doesNotMatch(spend, /if \(!activePayment\?\.completedAt\) return;[\s\S]{0,800}setActivePayment\(null\)/);
});

test("shared confirmation includes customer summary, receipt actions and expandable details", () => {
  assert.match(modal, /Payment confirmed/);
  assert.match(modal, /Payment is still processing/);
  assert.match(modal, /Payment was not completed/);
  assert.match(modal, /Amount/);
  assert.match(modal, /Recipient/);
  assert.match(modal, /Payment type/);
  assert.match(modal, /View receipt/);
  assert.match(modal, />Done</);
  assert.match(modal, /<details/);
  assert.match(modal, /target="_blank"/);
});

test("Receive and verified Gas Station outcomes use the same confirmation boundary", () => {
  assert.match(receive, /setConfirmationRequest\(completed\)/);
  assert.match(receive, /TransactionConfirmationModal/);
  assert.match(receive, /Payment shielded into the Private Vault/);
  assert.match(gas, /setConfirmationReceipt\(next\)/);
  assert.match(gas, /receiver event and GUID consumption were verified/i);
  assert.match(gas, /TransactionConfirmationModal/);
  assert.match(page, /onOpenActivity=\{\(\) => setActiveTab\("activity"\)\}/);
});

test("Activity retains completed receipt evidence and uses explorer links when available", () => {
  assert.match(lifecycle, /completed-history:v1/);
  assert.match(activity, /receiptDetails\(payment\)/);
  assert.match(activity, /sourceExplorerUrl/);
  assert.match(activity, /destinationExplorerUrl/);
  assert.match(activity, /target="_blank"/);
});
