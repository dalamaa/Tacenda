import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const routeSource = await readFile(new URL("../src/lib/gasStationRoutes.ts", import.meta.url), "utf8");
const panelSource = await readFile(new URL("../src/components/GasStationPanel.tsx", import.meta.url), "utf8");
const gasStationSource = await readFile(new URL("../src/lib/gasStation.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(routeSource, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 },
}).outputText;
const routes = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

test("keeps the route capability matrix typed with only proven native routes executable", () => {
  const ids = routes.GAS_STATION_ROUTES.map((route) => route.id);
  assert.deepEqual(ids, [
    "arbitrum-sepolia",
    "bnb-testnet",
    "base-sepolia",
    "solana-devnet",
    "ethereum-sepolia",
    "tron-testnet",
    "polygon-amoy",
  ]);
  assert.deepEqual(routes.GAS_STATION_ROUTES.filter((route) => route.executable).map((route) => route.id), ["arbitrum-sepolia", "bnb-testnet"]);
  assert.equal(routes.getGasStationRoute("arbitrum-sepolia").sourcePeerConfigured, true);
  for (const route of routes.GAS_STATION_ROUTES.filter((candidate) => !candidate.executable)) {
    assert.equal(route.executable, false, route.id);
    assert.equal(route.sourcePeerConfigured, false, route.id);
    assert.match(route.reason, /peer|receiver|proof|adapter|support/i, route.id);
  }
});

test("preserves the investigation classifications for priority and deferred networks", () => {
  assert.equal(routes.getGasStationRoute("bnb-testnet").status, "verified-feasible");
  assert.equal(routes.getGasStationRoute("solana-devnet").status, "promising-but-unverified");
  assert.equal(routes.getGasStationRoute("base-sepolia").status, "blocked");
  assert.equal(routes.getGasStationRoute("ethereum-sepolia").status, "promising-but-unverified");
  assert.equal(routes.getGasStationRoute("tron-testnet").status, "deferred");
  assert.equal(routes.getGasStationRoute("polygon-amoy").status, "deferred");
  assert.equal(routes.assertExecutableGasStationRoute("bnb-testnet").id, "bnb-testnet");
  assert.equal(routes.assertExecutableGasStationRoute("arbitrum-sepolia").id, "arbitrum-sepolia");
});

test("separates destination address shapes without authorizing an unavailable route", () => {
  const evm = routes.getGasStationRoute("arbitrum-sepolia");
  const solana = routes.getGasStationRoute("solana-devnet");
  const tron = routes.getGasStationRoute("tron-testnet");
  assert.equal(routes.isGasStationRecipientShapeValid(evm, "0x1111111111111111111111111111111111111111"), true);
  assert.equal(routes.isGasStationRecipientShapeValid(evm, "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF"), false);
  assert.equal(routes.isGasStationRecipientShapeValid(solana, "11111111111111111111111111111111"), true);
  assert.equal(routes.isGasStationRecipientShapeValid(tron, "T111111111111111111111111111111111"), true);
  assert.equal(routes.getGasStationRoute("solana-devnet").addressKind, "solana");
  assert.equal(routes.getGasStationRoute("bnb-testnet").nativeAsset, "tBNB");
});

test("keeps the UI fail-closed and the live adapter bound to the existing Arbitrum route", () => {
  assert.match(panelSource, /GAS_STATION_ROUTES/);
  assert.match(panelSource, /disabled=\{!route\.executable\}/);
  assert.match(panelSource, /if \(!selectedRoute\.executable\)/);
  assert.match(panelSource, /setQuote\(null\)/);
  assert.match(panelSource, /aria-label="Destination network"/);
  assert.match(gasStationSource, /assertExecutableGasStationRoute\(route\.id\)/);
  assert.match(gasStationSource, /destinationEid: 40231/);
  assert.match(gasStationSource, /sourceOApp: "CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW"/);
  assert.doesNotMatch(gasStationSource, /nativeDrop|lzNativeDrop/);
});
