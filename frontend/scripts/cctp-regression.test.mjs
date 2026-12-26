import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  CCTP_EVM_TESTNET_ROUTES,
  CCTP_STELLAR_TESTNET,
  buildCctpApproveData,
  buildEvmDepositForBurnWithHook,
  buildEvmReceiveMessage,
  buildStellarForwarderHook,
  evmAddressToBytes32,
  grossUpForBps,
  parseAttestedAmount,
} from "../src/lib/cctp.mjs";

test("CCTP route metadata uses the official Testnet domains and native USDC contracts", () => {
  assert.equal(CCTP_EVM_TESTNET_ROUTES.base.domain, 6);
  assert.equal(CCTP_EVM_TESTNET_ROUTES.arbitrum.domain, 3);
  assert.equal(CCTP_STELLAR_TESTNET.domain, 27);
  assert.equal(CCTP_EVM_TESTNET_ROUTES.base.usdc, "0x036CbD53842c5426634e7929541eC2318f3dCF7e");
  assert.equal(CCTP_EVM_TESTNET_ROUTES.arbitrum.usdc, "0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d");
});

test("actual EVM ABI data encodes approve and CCTP V2 depositForBurnWithHook", () => {
  const hook = buildStellarForwarderHook("GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF");
  const route = buildEvmDepositForBurnWithHook({
    sourceChain: "base",
    amount: 1_000_000n,
    destinationDomain: 27,
    mintRecipient: `0x${"11".repeat(32)}`,
    destinationCaller: `0x${"22".repeat(32)}`,
    maxFee: 0n,
    minFinalityThreshold: 2000,
    hookData: hook,
  });

  assert.equal(route.approve.data.slice(0, 10), "0x095ea7b3");
  assert.equal(route.burn.data.slice(0, 10), "0x779b432d");
  assert.equal(route.burn.to, route.route.tokenMessenger);
  assert.match(route.burn.data, /000000000000000000000000000000000000000000000000000000000000001b/);
  assert.match(route.burn.data, /00000000000000000000000000000000000000000000000000000000000007d0/);
  assert.ok(route.burn.data.endsWith(Buffer.from("GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF").toString("hex")) || route.burn.data.includes(Buffer.from("GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF").toString("hex")));
});

test("Stellar recipient and EVM destination arguments are validated and encoded", () => {
  assert.equal(evmAddressToBytes32("0x0000000000000000000000000000000000000001"), `0x${"0".repeat(63)}1`);
  const receive = buildEvmReceiveMessage({
    message: "0x1234",
    attestation: "0xabcd",
    messageTransmitter: CCTP_EVM_TESTNET_ROUTES.arbitrum.messageTransmitter,
  });
  assert.equal(receive.data.slice(0, 10), "0x57ecfd28");
  assert.equal(receive.to, CCTP_EVM_TESTNET_ROUTES.arbitrum.messageTransmitter.toLowerCase());
  assert.throws(() => buildCctpApproveData({ spender: "not-an-address", amount: 1n }));
});

test("fee gross-up and attested amount parsing preserve exact integer accounting", () => {
  assert.equal(grossUpForBps(1_000_000n, 1), 1_000_101n);
  assert.deepEqual(
    parseAttestedAmount({ decodedMessageBody: { amount: "1000101", feeExecuted: "101" } }),
    { grossUnits6: 1_000_101n, feeUnits6: 101n, netUnits6: 1_000_000n },
  );
  assert.throws(() => parseAttestedAmount({ decodedMessageBody: { amount: "10", feeExecuted: "11" } }));
});

test("Stellar CCTP burn construction uses the official caller-inclusive contract method", async () => {
  const runtime = await readFile(new URL("../src/lib/cctp-runtime.ts", import.meta.url), "utf8");
  assert.match(runtime, /new Address\(params\.caller\)\.toScVal\(\)/);
  assert.match(runtime, /"deposit_for_burn"/);
  assert.match(runtime, /runtime\.client\.invoke\([\s\S]*CCTP_STELLAR_TESTNET\.tokenMessengerMinter/);
});
