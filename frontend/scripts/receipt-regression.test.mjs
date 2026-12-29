import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import test from "node:test";
import * as ts from "typescript";

async function loadAccountingModule() {
  const source = await readFile(new URL("../src/lib/paymentReceiptAccounting.ts", import.meta.url), "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const module = { exports: {} };
  runInNewContext(output, { module, exports: module.exports });
  return module.exports;
}

test("Standard receipt accounting includes the same-network source without duplicating settlement", async () => {
  const { buildExecutedSourceRows } = await loadAccountingModule();
  const rows = buildExecutedSourceRows({
    paymentMethod: "standard",
    settlementMode: "standard",
    destinationChain: "base",
    planSnapshot: {
      sources: [
        {
          id: "base-source",
          chainId: "base",
          label: "Base Sepolia",
          amountUsdc: "0.417989",
          netAmountUsdc: "0.417989",
          feeUsdc: "0.000000",
          grossAmountUsdc: "0.417989",
        },
        {
          id: "arbitrum-source",
          chainId: "arbitrum",
          label: "Arbitrum Sepolia",
          amountUsdc: "0.582086",
          netAmountUsdc: "0.582011",
          feeUsdc: "0.000075",
          grossAmountUsdc: "0.582086",
        },
      ],
    },
    completedReceipts: [
      {
        sourceId: "arbitrum-source",
        sourceChain: "arbitrum",
        sourceTxHash: "0x6139bc597234c91c94125203f2cbd654e25e239808f7607b28c56894f7b02d1a",
        amountUsdc: "0.582011",
        feeUsdc: "0.000075",
        legType: "funding",
      },
      {
        sourceId: "merchant-settlement",
        sourceChain: "base",
        sourceTxHash: "0x33669c70b60499c1666cb23fb0c6b5aaa54890bff9d26002723922b5b55b8a86",
        amountUsdc: "1.000000",
        feeUsdc: "0.000000",
        legType: "merchant-settlement",
      },
    ],
  });

  assert.equal(rows.length, 2);
  assert.equal(rows.map((row) => `${row.label}:${row.grossUnits6}/${row.netUnits6}/${row.feeUnits6}`).join("|"),
    "Base Sepolia:417989/417989/0|Arbitrum Sepolia:582086/582011/75");
  assert.equal(rows.reduce((sum, row) => sum + BigInt(row.grossUnits6), 0n), 1000075n);
  assert.equal(rows.reduce((sum, row) => sum + BigInt(row.netUnits6), 0n), 1000000n);
  assert.equal(rows.reduce((sum, row) => sum + BigInt(row.feeUnits6), 0n), 75n);
  assert.equal(rows.filter((row) => row.evidence === "reviewed-same-network-plan").length, 1);
});

test("Private-only receipt includes the SPP withdrawal fee without inventing a deposit", async () => {
  const { buildExecutedSourceRows } = await loadAccountingModule();
  const rows = buildExecutedSourceRows({
    paymentMethod: "private",
    settlementMode: "spp",
    destinationChain: "base",
    planSnapshot: {
      sources: [{
        id: "stellar-vault",
        chainId: "stellar",
        label: "Stellar confidential vault",
        amountUsdc: "0.490100",
        grossAmountUsdc: "0.490100",
      }],
      sppWithdrawalFeeUsdc: "0.000100",
    },
    completedReceipts: [{
      sourceId: "merchant-settlement",
      sourceChain: "stellar",
      sourceTxHash: "55f9f1d39ac8b21a6ade2a1cba3f85f4e7af8aba5ed133905acf98fe701eba31",
      amountUsdc: "0.490000",
      feeUsdc: "0.000000",
    }],
  });

  assert.equal(rows.length, 1);
  assert.equal(rows[0].label, "Stellar confidential vault");
  assert.equal(rows[0].grossUnits6, "490100");
  assert.equal(rows[0].netUnits6, "490000");
  assert.equal(rows[0].feeUnits6, "100");
  assert.equal(rows[0].evidence, "verified-private-settlement");
});
