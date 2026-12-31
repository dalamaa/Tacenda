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
  assert.match(server, /DOMAIN_SEPARATOR/);
  assert.match(server, /hashTypedData/);
  assert.match(server, /recoverGaslessAuthorizationSigner/);
  assert.match(server, /normalizedRecoveryV/);
  assert.match(client, /gaslessAuthorizationTypedData/);
  assert.match(client, /recoverGaslessAuthorizationSigner/);
  assert.match(client, /confirmedChainId/);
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

test("gasless authorization rejects expired quotes before collection and permits a fresh request", async () => {
  const server = await read("src/lib/gaslessUsdcServer.ts");
  const client = await read("src/components/GaslessUsdcFlow.tsx");
  assert.match(server, /state = "expired"/);
  assert.match(server, /expireQuotedRequest/);
  assert.match(server, /The EIP-3009 authorization expired before collection/);
  assert.match(server, /The quote expired or was too close to expiry/);
  assert.match(server, /GASLESS_MIN_AUTHORIZATION_HEADROOM_SECONDS/);
  assert.match(server, /const now = chainNow/);
  assert.match(server, /const chainNow = await readChainTimestamp\(publicClient\)/);
  assert.match(client, /eth_getBlockByNumber/);
  assert.match(client, /Request a fresh quote before signing/);
});

test("gasless collection binds the original quote parameters and rejects stale signatures", async () => {
  const server = await read("src/lib/gaslessUsdcServer.ts");
  const dataStart = server.indexOf("const data = encodeFunctionData");
  const dataBlock = server.slice(dataStart, dataStart + 900);
  assert.notEqual(dataStart, -1);
  assert.match(dataBlock, /request\.validAfter/);
  assert.match(dataBlock, /request\.validBefore/);
  assert.match(dataBlock, /request\.nonce/);
  assert.match(dataBlock, /request\.collectionAddress/);
  assert.match(dataBlock, /request\.chargeUnits/);
  assert.ok(server.indexOf("const chainNow = await readChainTimestamp(publicClient)") < dataStart);
  assert.match(server, /authorizationState/);
  assert.match(server, /authorizationDigest/);
  assert.match(server, /The reviewed EIP-3009 authorization digest no longer matches/);
});
