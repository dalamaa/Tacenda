import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import {
  feeUnitsForBps,
  grossUpForBps,
} from "../src/lib/cctp.mjs";

const dustSweepSourceUrl = new URL("../src/lib/dustSweep.ts", import.meta.url).href;
const cctpSourceUrl = new URL("../src/lib/cctp.mjs", import.meta.url).href;
const dustSweepSource = await readFile(new URL("../src/lib/dustSweep.ts", import.meta.url), "utf8");
const runtimeSource = await readFile(new URL("../src/lib/cctp-runtime.ts", import.meta.url), "utf8");
const spendSource = await readFile(new URL("../src/components/SpendPrivatelyTab.tsx", import.meta.url), "utf8");
const compiledDustSweep = ts.transpileModule(
  dustSweepSource.replace('from "./cctp.mjs"', `from "${cctpSourceUrl}"`),
  { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } },
).outputText;
const dustSweep = await import(`data:text/javascript;base64,${Buffer.from(compiledDustSweep).toString("base64")}`);

const base = (balanceUnits6) => ({
  id: "base-usdc",
  chainId: "base",
  balanceUsdc: Number(balanceUnits6) / 1_000_000,
  balanceUnits6,
});
const arbitrum = (balanceUnits6) => ({
  id: "arbitrum-usdc",
  chainId: "arbitrum",
  balanceUsdc: Number(balanceUnits6) / 1_000_000,
  balanceUnits6,
});

test("exact fee gross-up uses the smallest valid six-decimal debit", () => {
  assert.equal(grossUpForBps(1_000_000n, 1), 1_000_100n);
  assert.equal(grossUpForBps(100_000n, "1.3"), 100_013n);
  assert.equal(feeUnitsForBps(100_013n, "1.3"), 13n);
  assert.equal(100_013n - feeUnitsForBps(100_013n, "1.3"), 100_000n);
});

test("strict five-percent cap floors the 8.799785 USDC balance to 439989 units", () => {
  const result = dustSweep.buildDustSweepPlan({
    sources: [base(8_799_785n)],
    requiredUnits: 439_933n,
    sourceFeesBps: { base: 1.3 },
    priority: "smallest",
    utilizationPercent: 5,
  });
  assert.deepEqual(result, []);
  const boundary = dustSweep.buildDustSweepPlan({
    sources: [base(8_799_785n)],
    requiredUnits: 439_932n,
    sourceFeesBps: { base: 1.3 },
    priority: "smallest",
    utilizationPercent: 5,
  });
  assert.equal(boundary[0].amountUnits6, 439_989n);
  assert.ok(boundary[0].amountUnits6 <= boundary[0].utilizationCapUnits6);
  assert.notEqual(boundary[0].amountUnits6, 439_990n);
  assert.notEqual(boundary[0].amountUnits6, 439_991n);
});

test("a capped source redistributes the exact remainder and preserves the approved snapshot", () => {
  const result = dustSweep.buildDustSweepPlan({
    sources: [base(8_799_785n), arbitrum(20_000_000n)],
    requiredUnits: 500_000n,
    sourceFeesBps: { base: 1.3, arbitrum: 1.3 },
    fixedFeesByChain: { base: 100n, arbitrum: 100n },
    priority: "smallest",
    utilizationPercent: 5,
  });
  assert.equal(result.length, 2);
  assert.equal(result[0].amountUnits6, 439_989n);
  assert.equal(result[0].utilizationCapUnits6, 439_989n);
  assert.equal(result[0].netAmountUnits6, 439_932n);
  assert.equal(result[0].feeUnits6, 57n);
  assert.equal(result[1].netAmountUnits6 - 100n, 60_168n);
  assert.equal(result.reduce((sum, row) => sum + row.netAmountUnits6 - 100n, 0n), 500_000n);
  for (const row of result) assert.ok(row.amountUnits6 <= row.utilizationCapUnits6);
});

test("the preserved live balances produce the corrected 0.500000 USDC plan", () => {
  const result = dustSweep.buildDustSweepPlan({
    sources: [base(8_799_785n), arbitrum(19_739_566n)],
    requiredUnits: 500_100n,
    sourceFeesBps: { base: 1.3, arbitrum: 1.3 },
    fixedFeesByChain: { base: 100n, arbitrum: 100n },
    priority: "smallest",
    utilizationPercent: 5,
  });
  assert.deepEqual(result.map((row) => [row.id, row.amountUnits6, row.feeUnits6, row.netAmountUnits6]), [
    ["base-usdc", 439_989n, 57n, 439_932n],
    ["arbitrum-usdc", 60_375n, 7n, 60_368n],
  ]);
  assert.equal(result.reduce((sum, row) => sum + row.amountUnits6, 0n), 500_364n);
  assert.equal(result.reduce((sum, row) => sum + row.feeUnits6, 0n), 64n);
  assert.equal(result.reduce((sum, row) => sum + row.netAmountUnits6, 0n), 500_300n);
  assert.equal(result.reduce((sum, row) => sum + row.netAmountUnits6 - 100n, 0n), 500_100n);
});

test("Standard fragmented Base settlement keeps the source cap and debits the exact fee-aware total", () => {
  const result = dustSweep.buildDustSweepPlan({
    sources: [base(6_000_000n), arbitrum(5_000_000n)],
    requiredUnits: 10_000_000n,
    sourceFeesBps: { base: 0, arbitrum: 1.3 },
    priority: "smallest",
    utilizationPercent: 100,
  });
  assert.deepEqual(result.map((row) => [row.id, row.amountUnits6, row.netAmountUnits6, row.feeUnits6]), [
    ["arbitrum-usdc", 5_000_000n, 4_999_350n, 650n],
    ["base-usdc", 5_000_650n, 5_000_650n, 0n],
  ]);
  assert.equal(result.reduce((sum, row) => sum + row.amountUnits6, 0n), 10_000_650n);
  assert.equal(result.reduce((sum, row) => sum + row.netAmountUnits6, 0n), 10_000_000n);
  assert.equal(result.reduce((sum, row) => sum + row.feeUnits6, 0n), 650n);
});

test("adaptive off never increases a failed five-percent plan", () => {
  const result = dustSweep.buildAdaptiveDustSweepPlan({
    sources: [base(8_799_785n)],
    requiredUnits: 1_000_000n,
    sourceFeesBps: { base: 1.3 },
    priority: "smallest",
    utilizationPercent: 5,
    adaptiveIncrease: false,
  });
  assert.deepEqual(result.plan, []);
  assert.equal(result.effectiveUtilizationPercent, 5);
});

test("insufficient eligible balances fail closed instead of increasing a source debit", () => {
  const result = dustSweep.buildDustSweepPlan({
    sources: [base(8_799_785n), arbitrum(1_000_000n)],
    requiredUnits: 500_000n,
    sourceFeesBps: { base: 1.3, arbitrum: 1.3 },
    fixedFeesByChain: { base: 100n, arbitrum: 100n },
    priority: "smallest",
    utilizationPercent: 5,
  });
  assert.deepEqual(result, []);
});

test("gas-ineligible sources are removed before adaptive allocation", () => {
  const eligible = dustSweep.filterGasEligibleSources(
    [base(2_000_000n), arbitrum(8_000_000n)],
    {
      base: { status: "unknown", reason: "Base L1 fee read unavailable" },
      arbitrum: { status: "ready" },
    },
  );
  assert.deepEqual(eligible.map((source) => source.id), ["arbitrum-usdc"]);
  const result = dustSweep.buildAdaptiveDustSweepPlan({
    sources: eligible,
    requiredUnits: 1_000_000n,
    sourceFeesBps: { arbitrum: 1.3 },
    priority: "smallest",
    utilizationPercent: 100,
    adaptiveIncrease: false,
  });
  assert.deepEqual(result.plan.map((row) => row.id), ["arbitrum-usdc"]);
  assert.equal(result.plan[0].netAmountUnits6, 1_000_000n);
});

test("source plan retains integer-unit and no-silent-mutation safeguards", () => {
  assert.match(dustSweepSource, /balanceUnits6\?: bigint/);
  assert.match(dustSweepSource, /utilizationCapUnits6/);
  assert.match(dustSweepSource, /feeUnitsForBps\(take, sourceBps\)/);
  assert.match(dustSweepSource, /adaptiveIncrease/);
  assert.match(dustSweepSource, /filterGasEligibleSources/);
  assert.match(runtimeSource, /approvedGrossAmountUsdc/);
  assert.match(runtimeSource, /approvedMaximumGrossAmountUsdc/);
  assert.match(runtimeSource, /approvedBalanceUnits6/);
  assert.match(runtimeSource, /The live source balance changed after review/);
  assert.match(runtimeSource, /no duplicate burn will be attempted/);
  assert.match(spendSource, /reviewedPlanFingerprint/);
  assert.match(spendSource, /Review the revised exact plan before authorizing funding/);
  assert.ok(cctpSourceUrl.startsWith("file:"));
});
