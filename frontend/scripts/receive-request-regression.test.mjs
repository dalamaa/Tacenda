import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { grossUpForBps } from "../src/lib/cctp.mjs";

test("application receiving requests carry a genuine G address, never a fake muxed address", async () => {
  const source = await readFile(new URL("../src/lib/receivingRequest.ts", import.meta.url), "utf8");
  assert.match(source, /StrKey\.isValidEd25519PublicKey\(params\.receivingIdentity\.address\)/);
  assert.match(source, /receivingAddress: params\.receivingIdentity\.address/);
  assert.doesNotMatch(source, /M[A-Z2-7]\{55\}/);
  assert.doesNotMatch(source, /W[A-Z2-7]\{55\}/);
  assert.match(source, /never invents an M\/W/);
});

test("main Receive is receiver-only and uses only the supported EVM receiving registry", async () => {
  const [component, registry, requestSource, checkout, runtime, vault] = await Promise.all([
    readFile(new URL("../src/components/ReceivePrivatelyTab.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/lib/networkRegistry.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/lib/receivingRequest.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/components/ReceivingCheckout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/lib/cctp-runtime.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/components/SppVaultPanel.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(component, /Create payment request/);
  assert.match(component, /Copy payment link/);
  assert.match(component, /Verify received payment/);
  assert.match(component, /Shield verified payment into Vault/);
  assert.doesNotMatch(component, /Connect and review payer|Start payer payment|selectEvmProvider/);
  assert.match(component, /No automatic wallet authorization/);
  assert.match(component, /loadOrCreateReceivingIdentity/);
  assert.match(component, /executeEvmToSppReceiving/);
  assert.match(component, /resumeSourceTxHash/);
  assert.match(component, /formatFeePercent/);
  assert.doesNotMatch(component, /Invoice preview unavailable|WhatsApp|createMuxedInvoice/);
  assert.match(requestSource, /RECEIVING_REQUESTS_STORAGE_KEY/);
  assert.match(requestSource, /saveSppReceivingRequest/);
  assert.match(requestSource, /status: ReceivingRequestStatus/);
  assert.match(requestSource, /PublicReceivingRequest/);
  assert.match(requestSource, /encodePublicReceivingRequest/);
  assert.match(requestSource, /decodePublicReceivingRequest/);
  assert.match(requestSource, /environment: "testnet"/);
  assert.match(requestSource, /asset: "native-usdc"/);
  assert.doesNotMatch(requestSource, /primaryAddress:\s*request|payerAddress:\s*request/);
  assert.match(registry, /EXECUTABLE_RECEIVING_NETWORKS/);
  assert.match(registry, /privateReceiving: "implemented"/);
  assert.doesNotMatch(component, /value="(?:solana|bnb|tron|polygon)"/i);
  assert.match(checkout, /unsigned public transport data/);
  assert.match(checkout, /executeEvmToStellarReceiving/);
  assert.doesNotMatch(checkout, /function isEip7702DelegatedAccountCode/);
  assert.doesNotMatch(checkout, /method: "eth_getCode"/);
  assert.match(runtime, /simulateEvmTransaction\(provider, from, burn\.burn\.to, burn\.burn\.data, "Private CCTP burn"\)/);
  assert.match(checkout, /Retry is paused until the same wallet, network and request are revalidated/);
  assert.doesNotMatch(checkout, /openSpp|sppVaultAccess|unlock.*Vault/i);
  assert.match(runtime, /stopAfterStellarArrival/);
  assert.match(runtime, /executeEvmToStellarReceiving/);
  assert.match(vault, /Withdraw private funds/);
  assert.match(vault, /onWithdraw/);
});

test("Receive separates the clean draft from explicitly selected persisted requests", async () => {
  const component = await readFile(new URL("../src/components/ReceivePrivatelyTab.tsx", import.meta.url), "utf8");
  assert.match(component, /setCurrentRequest\(\(current\) => current \? saved\.find/);
  assert.doesNotMatch(component, /setCurrentRequest\(saved\.find/);
  assert.match(component, /const \[currentRequest, setCurrentRequest\] = useState<[^>]+>\(null\)/);
  assert.match(component, /Viewing an existing request/);
  assert.match(component, /Back to new request/);
  assert.match(component, /const selectRequest =/);
  assert.match(component, /setAmountInput\(""\)/);
  assert.match(component, /quote\.draftKey === draftKey/);
  assert.match(component, /value=\{sourceHashInput\}/);
});

test("draft accounting uses exact integer arithmetic for the reference 0.300000 USDC case", () => {
  const requestedUnits6 = 300_000n;
  const grossUnits6 = grossUpForBps(requestedUnits6, 1.3);
  assert.equal(grossUnits6, 300_039n);
  assert.equal(grossUnits6 - requestedUnits6, 39n);
  assert.equal(requestedUnits6 * 10n - 1_000n, 2_999_000n);
});

test("draft quote responses are generation-bound and no Receive polling loop is present", async () => {
  const [component, checkout, activity, vault] = await Promise.all([
    readFile(new URL("../src/components/ReceivePrivatelyTab.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/components/ReceivingCheckout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/components/ActivityPanel.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/components/SppVaultPanel.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(component, /const generation = \+\+quoteGeneration\.current/);
  assert.match(component, /generation !== quoteGeneration\.current/);
  assert.match(component, /No transaction was submitted/);
  assert.doesNotMatch(component, /setInterval/);
  assert.doesNotMatch(checkout, /setInterval/);
  assert.doesNotMatch(activity, /setInterval/);
  assert.doesNotMatch(vault, /setInterval/);
  assert.match(component, /onClick=\{refreshRequests\}/);
  assert.match(component, /last checked/);
});

test("new payment links are origin-bound and transport only the selected request", async () => {
  const [component, requestSource] = await Promise.all([
    readFile(new URL("../src/components/ReceivePrivatelyTab.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/lib/receivingRequest.ts", import.meta.url), "utf8"),
  ]);
  assert.match(component, /window\.location\.origin\}\/receive-checkout/);
  assert.match(component, /encodePublicReceivingRequest\(currentRequest\)/);
  assert.match(requestSource, /amountUnits6: amountUnits6\(request\.amountUsdc\)\.toString\(\)/);
  assert.match(requestSource, /receivingAddress: request\.receivingAddress/);
  assert.doesNotMatch(requestSource, /primaryAddress: request/);
});
