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
  assert.deepEqual(result.deferredLegs, []);
  assert.deepEqual(mock.calls, ["eth_getBalance", "eth_gasPrice", "eth_estimateGas", "eth_estimateGas"]);
});

test("does not deadlock on a zero or partial USDC allowance", async () => {
  const calls = [];
  const mock = {
    async request({ method, params }) {
      calls.push({ method, params });
      if (method === "eth_getBalance") return "0xffff";
      if (method === "eth_gasPrice") return "0x64";
      if (method === "eth_estimateGas") {
        if (params[0].data === "0x1234") {
          throw new Error("execution reverted: ERC20: transfer amount exceeds allowance");
        }
        assert.equal(params[0].to, "0x2222222222222222222222222222222222222222");
        return "0x64";
      }
      throw new Error(`unexpected method ${method}`);
    },
  };
  for (const allowance of [0n, 500_000n]) {
    const approval = leg(`approval-${allowance}`, mock, "0xabcd");
    const burn = {
      ...leg(`burn-${allowance}`, mock),
      deferUntilAllowance: allowance < 1_000_000n,
      deferredReason: "The burn estimate will be refreshed after the exact USDC allowance is confirmed.",
    };
    const result = await gas.preflightEvmGas([approval, burn]);
    assert.equal(result.status, "ready");
    assert.equal(result.legs.length, 1);
    assert.equal(result.deferredLegs.length, allowance < 1_000_000n ? 1 : 0);
    if (allowance < 1_000_000n) assert.match(result.deferredLegs[0].reason, /refreshed after/);
  }
  assert.equal(calls.filter((call) => call.method === "eth_estimateGas").length, 2);
});

test("estimates the burn after the allowance stage and skips approval when allowance is sufficient", async () => {
  const sufficient = provider({ estimates: ["0x12c"] });
  const result = await gas.preflightEvmGas([leg("burn-after-approval", sufficient)]);
  assert.equal(result.status, "ready");
  assert.equal(result.deferredLegs.length, 0);
  assert.equal(result.legs[0].gasLimit, 0x12cn);
  assert.deepEqual(sufficient.calls, ["eth_getBalance", "eth_gasPrice", "eth_estimateGas"]);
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

test("formats sub-micro-ETH gas reserves without displaying valid values as zero", () => {
  assert.equal(gas.formatNativeWei(404_928_000_000n), "0.000000404928");
  assert.equal(gas.formatNativeWei(325_961_904n), "0.000000000325");
  assert.equal(gas.formatNativeWei(1n), "<0.000000000001");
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
  assert.match(runtime, /deferUntilAllowance: true/);
  assert.match(runtime, /confirmedAllowance/);
  assert.match(runtime, /revalidateEvmCctpAfterApproval/);
  assert.match(runtime, /sendEvmTransaction\(/);
  assert.match(runtime, /CCTP approval post-approval validation/);
  assert.match(runtime, /live CCTP fee or finality quote changed after approval/);
  assert.match(runtime, /private-cctp-burn-final/);
  assert.match(runtime, /Standard CCTP burn/);
  assert.match(spend, /Burn gas estimate deferred until allowance confirmation/);
});
