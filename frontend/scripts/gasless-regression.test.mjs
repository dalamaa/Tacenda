import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("limited gasless proof remains bounded to Arbitrum Sepolia and one fixed refill", async () => {
  const server = await read("src/lib/gaslessUsdcServer.ts");
  const client = await read("src/components/GaslessUsdcFlow.tsx");
  assert.match(server, /GASLESS_CHAIN_ID = 421614/);
  assert.match(server, /GASLESS_REFILL_WEI = 5_000_000_000_000n/);
  assert.match(server, /GASLESS_USDC = "0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d"/);
  assert.match(server, /receiveWithAuthorization/);
  assert.match(server, /authorizationState/);
  assert.match(server, /collectionBalanceBeforeUnits/);
  assert.match(server, /The EIP-3009 nonce is consumed/);
  assert.match(server, /inspectGasStationDelivery/);
  assert.match(server, /no second source transaction/);
  assert.match(server, /no second refund/);
  assert.match(server, /\.tacenda-gasless-state/);
  assert.doesNotMatch(server, /approve\(/);
  assert.doesNotMatch(server, /permit\(/i);
  assert.match(client, /eth_signTypedData_v4/);
  assert.match(client, /not trustless or production-ready/);
  assert.match(client, /maximum USDC charge/i);
});

test("gasless API boundary has separate quote, collection, advance, status and refund stages", async () => {
  const [quote, collect, advance, status, refund] = await Promise.all([
    read("src/app/api/gasless/quote/route.ts"),
    read("src/app/api/gasless/collect/route.ts"),
    read("src/app/api/gasless/advance/route.ts"),
    read("src/app/api/gasless/status/route.ts"),
    read("src/app/api/gasless/refund/route.ts"),
  ]);
  assert.match(quote, /createGaslessQuote/);
  assert.match(collect, /collectGaslessAuthorization/);
  assert.match(advance, /advanceGaslessRequest/);
  assert.match(status, /getGaslessStatus/);
  assert.match(refund, /refundGaslessRequest/);
});
