import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const sourceUrl = new URL("../src/lib/gasPreflight.ts", import.meta.url);
const source = await readFile(sourceUrl, "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 },
}).outputText;
const gas = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

function provider({ balance = "0x8ca0", gasPrice = "0x64", estimates = ["0x64", "0xc8"], nonce = "0x0", l1Fee = "0x0" } = {}) {
  const calls = [];
  let estimateIndex = 0;
  return {
    calls,
    async request({ method }) {
      calls.push(method);
      if (method === "eth_getBalance") return balance;
      if (method === "eth_gasPrice") return gasPrice;
      if (method === "eth_estimateGas") return estimates[estimateIndex++] || estimates.at(-1);
      if (method === "eth_getTransactionCount") return nonce;
      if (method === "eth_call") return l1Fee;
      throw new Error(`unexpected method ${method}`);
    },
  };
}

const leg = (id, providerValue, data = "0x1234", chain = "arbitrum") => ({
  id,
  chain,
  label: id,
  provider: providerValue,
  from: "0x1111111111111111111111111111111111111111",
  to: "0x2222222222222222222222222222222222222222",
  data,
});

test("aggregates all approval and execution legs with a 20% native-gas reserve", async () => {
  const mock = provider();
  const result = await gas.preflightEvmGas([leg("approval", mock), leg("burn", mock)]);
  assert.equal(result.ok, true);
  assert.equal(result.chains[0].estimatedCostWei, 30_000n);
  assert.equal(result.chains[0].bufferedCostWei, 36_000n);
  assert.equal(result.chains[0].nativeBalanceWei, 36_000n);
  assert.deepEqual(mock.calls, ["eth_getBalance", "eth_gasPrice", "eth_estimateGas", "eth_estimateGas"]);
});

test("fails closed when the wallet has less than the buffered route reserve", async () => {
  const mock = provider({ balance: "0x2edf" });
  const result = await gas.preflightEvmGas([leg("burn", mock)]);
  assert.equal(result.ok, false);
  assert.equal(result.chains[0].sufficient, false);
  assert.throws(() => gas.assertEvmGasSufficient(result, "Payment plan"), /native Testnet gas is insufficient/);
});

test("rejects malformed RPC quantities instead of treating them as zero gas", async () => {
  const mock = provider({ gasPrice: "0x" });
  const result = await gas.preflightEvmGas([leg("burn", mock)]);
  assert.equal(result.status, "unknown");
  assert.equal(result.chains[0].nativeBalanceWei, null);
  assert.throws(() => gas.assertEvmGasSufficient(result, "Payment plan"), /couldn't verify network gas/);
});

test("superseded RPC checks cancel without becoming an unknown funding result", async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    gas.preflightEvmGas([{
      ...leg("arbitrum-transfer", provider()),
      rpcUrl: "https://example.invalid/rpc",
    }], undefined, controller.signal),
    /superseded/,
  );
});

test("Base adds the OP Stack L1 data fee while Arbitrum does not double-count one", async () => {
  const baseMock = provider({ balance: "0xffff", gasPrice: "0x64", estimates: ["0x64"], l1Fee: "0x3e8" });
  const baseResult = await gas.preflightEvmGas([leg("base-burn", baseMock, "0x1234", "base")]);
  assert.equal(baseResult.status, "ready");
  assert.equal(baseResult.legs[0].executionCostWei, 10_000n);
  assert.equal(baseResult.legs[0].l1DataFeeWei, 1_000n);
  assert.equal(baseResult.legs[0].estimatedCostWei, 11_000n);
  assert.deepEqual(baseMock.calls, [
    "eth_getBalance",
    "eth_gasPrice",
    "eth_estimateGas",
    "eth_getTransactionCount",
    "eth_call",
  ]);

  const arbitrumMock = provider({ balance: "0xffff", gasPrice: "0x64", estimates: ["0x64"], l1Fee: "0x3e8" });
  const arbitrumResult = await gas.preflightEvmGas([leg("arbitrum-burn", arbitrumMock)]);
  assert.equal(arbitrumResult.legs[0].l1DataFeeWei, 0n);
  assert.equal(arbitrumResult.legs[0].estimatedCostWei, 10_000n);
  assert.deepEqual(arbitrumMock.calls, ["eth_getBalance", "eth_gasPrice", "eth_estimateGas"]);

  const ethereumMock = provider({ balance: "0xffff", gasPrice: "0x64", estimates: ["0x64"], l1Fee: "0x3e8" });
  const ethereumResult = await gas.preflightEvmGas([leg("ethereum-burn", ethereumMock, "0x1234", "eth-sepolia")]);
  assert.equal(ethereumResult.legs[0].l1DataFeeWei, 0n);
  assert.equal(ethereumResult.legs[0].estimatedCostWei, 10_000n);
  assert.deepEqual(ethereumMock.calls, ["eth_getBalance", "eth_gasPrice", "eth_estimateGas"]);
});

test("zero, insufficient, and sufficient native balances map to explicit readiness states", async () => {
  const zero = await gas.preflightEvmGas([leg("zero", provider({ balance: "0x0", estimates: ["0x64"] }))]);
  assert.equal(zero.status, "insufficient");
  assert.equal(zero.chains[0].readiness, "insufficient");

  const insufficient = await gas.preflightEvmGas([leg("short", provider({ balance: "0x2000", estimates: ["0x64"] }))]);
  assert.equal(insufficient.status, "insufficient");
  assert.equal(insufficient.chains[0].readiness, "insufficient");

  const sufficient = await gas.preflightEvmGas([leg("ready", provider({ balance: "0xffff", estimates: ["0x64"] }))]);
  assert.equal(sufficient.status, "ready");
  assert.equal(sufficient.chains[0].readiness, "ready");
});

test("portfolio and execution paths keep native-gas checks read-only and shared", async () => {
  const [portfolio, runtime, spend] = await Promise.all([
    readFile(new URL("../src/app/api/portfolio/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/lib/cctp-runtime.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/components/SpendPrivatelyTab.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(portfolio, /scanNativeGasBalances/);
  assert.match(portfolio, /eth_getBalance/);
  assert.match(portfolio, /Native gas reserve/);
  assert.match(runtime, /preflightEvmGas/);
  assert.match(runtime, /Private CCTP funding/);
  assert.match(runtime, /Standard merchant transfer/);
  assert.match(spend, /runGasPreflightForCurrentPlan/);
  assert.match(spend, /20% buffer/);
  assert.match(spend, /requiresApproval/);
  assert.match(spend, /USDC approval/);
  assert.match(spend, /private funding.*burn/);
  assert.match(spend, /filterGasEligibleSources/);
});
