import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  CCTP_EVM_TESTNET_ROUTES,
  CCTP_ATTESTATION_ESTIMATES,
  CCTP_FAST_FINALITY,
  CCTP_STANDARD_ATTESTATION_TIMEOUT_MS,
  CCTP_STANDARD_FINALITY,
  CCTP_STELLAR_TESTNET,
  CCTP_DEPOSIT_FOR_BURN_TOPIC0,
  buildCctpApproveData,
  buildEvmDepositForBurn,
  buildEvmDepositForBurnWithHook,
  buildEvmUsdcTransferData,
  buildEvmReceiveMessage,
  buildStellarForwarderHook,
  evmAddressToBytes32,
  feeUnitsForBps,
  grossUpForBps,
  parseAttestedAmount,
  selectCctpFeeQuote,
  validateCctpDepositForBurnEvent,
} from "../src/lib/cctp.mjs";

const RECEIVE_RECIPIENT = "GDGP7TZ4PS3ANGQ7IN3BFLHOPOI6K2K7YMIEZF2K3WEGD2WSH52YSXTM";
const RECEIVE_PAYER = "0xbAf228755E5D97112F6EfBf79E03d179eE534fdA";
const STELLAR_FORWARDER_BYTES32 = "0x3de86ac50b47eaf2840fe23e48179551660fd1072fba6f445d4a6bd7af4ab93e";
const STELLAR_TOKEN_MESSENGER_BYTES32 = "0xda6f9ee0786c812344d82817ef19b648b4af120f8bd10bf658e6b99eacff24b8";

function eventWord(value) {
  return BigInt(value).toString(16).padStart(64, "0");
}

function actualReceiveDepositForBurnEvent(overrides = {}) {
  const hookData = overrides.hookData ?? buildStellarForwarderHook(RECEIVE_RECIPIENT);
  const hook = hookData.slice(2);
  const route = CCTP_EVM_TESTNET_ROUTES.base;
  return {
    address: overrides.address ?? route.tokenMessenger,
    topics: [
      CCTP_DEPOSIT_FOR_BURN_TOPIC0,
      overrides.burnTokenTopic ?? evmAddressToBytes32(route.usdc),
      overrides.depositorTopic ?? evmAddressToBytes32(RECEIVE_PAYER),
      overrides.finalityTopic ?? `0x${eventWord(1000)}`,
    ],
    data: overrides.data ?? `0x${[
      eventWord(overrides.amount ?? 50006),
      STELLAR_FORWARDER_BYTES32.slice(2),
      eventWord(27),
      STELLAR_TOKEN_MESSENGER_BYTES32.slice(2),
      STELLAR_FORWARDER_BYTES32.slice(2),
      eventWord(6),
      eventWord(224),
      eventWord(hook.length / 2),
      hook.padEnd(Math.ceil(hook.length / 64) * 64, "0"),
    ].join("")}`,
  };
}

function actualReceiveDepositExpectation() {
  const route = CCTP_EVM_TESTNET_ROUTES.base;
  return {
    tokenMessenger: route.tokenMessenger,
    burnToken: route.usdc,
    depositor: RECEIVE_PAYER,
    amount: 50006n,
    destinationDomain: 27,
    destinationTokenMessenger: STELLAR_TOKEN_MESSENGER_BYTES32,
    mintRecipient: STELLAR_FORWARDER_BYTES32,
    destinationCaller: STELLAR_FORWARDER_BYTES32,
    maxFee: 6n,
    minFinalityThreshold: 1000,
    hookData: buildStellarForwarderHook(RECEIVE_RECIPIENT),
  };
}

test("CCTP route metadata uses the official Testnet domains and native USDC contracts", () => {
  assert.equal(CCTP_EVM_TESTNET_ROUTES["eth-sepolia"].domain, 0);
  assert.equal(CCTP_EVM_TESTNET_ROUTES.base.domain, 6);
  assert.equal(CCTP_EVM_TESTNET_ROUTES.arbitrum.domain, 3);
  assert.equal(CCTP_STELLAR_TESTNET.domain, 27);
  assert.equal(CCTP_EVM_TESTNET_ROUTES["eth-sepolia"].usdc, "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238");
  assert.equal(CCTP_EVM_TESTNET_ROUTES.base.usdc, "0x036CbD53842c5426634e7929541eC2318f3dCF7e");
  assert.equal(CCTP_EVM_TESTNET_ROUTES.arbitrum.usdc, "0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d");
});

test("CCTP route finality and resumable polling remain explicit", async () => {
  assert.equal(CCTP_FAST_FINALITY, 1000);
  assert.equal(CCTP_STANDARD_FINALITY, 2000);
  assert.equal(CCTP_STANDARD_ATTESTATION_TIMEOUT_MS, 30 * 60 * 1000);
  assert.equal(CCTP_ATTESTATION_ESTIMATES.base.fast, "about 8 seconds");
  assert.equal(CCTP_ATTESTATION_ESTIMATES["eth-sepolia"].standard, "about 15–19 minutes");
  assert.equal(CCTP_ATTESTATION_ESTIMATES.base.standard, "about 15–19 minutes");
  assert.equal(CCTP_ATTESTATION_ESTIMATES.stellar.fast, null);
  const runtime = await readFile(new URL("../src/lib/cctp-runtime.ts", import.meta.url), "utf8");
  assert.match(runtime, /resumeSourceTxHash/);
  assert.match(runtime, /onSourceBurn/);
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

test("authenticated DepositForBurn evidence accepts the actual MetaMask wrapper receipt", async () => {
  const event = actualReceiveDepositForBurnEvent();
  const decoded = validateCctpDepositForBurnEvent(event, actualReceiveDepositExpectation());
  assert.equal(decoded.depositor, RECEIVE_PAYER.toLowerCase());
  assert.equal(decoded.amount, 50006n);
  assert.equal(decoded.destinationDomain, 27n);
  assert.equal(decoded.hookData, buildStellarForwarderHook(RECEIVE_RECIPIENT).toLowerCase());

  const runtime = await readFile(new URL("../src/lib/cctp-runtime.ts", import.meta.url), "utf8");
  assert.match(runtime, /validateCctpDepositForBurnEvent/);
  assert.doesNotMatch(runtime, /String\(transaction\.to\)\.toLowerCase\(\) !== route\.tokenMessenger\.toLowerCase\(\)/);
  assert.match(runtime, /multiple matching CCTP burns/);
});

test("authenticated DepositForBurn evidence rejects contract, payer, amount and hook substitutions", () => {
  const expected = actualReceiveDepositExpectation();
  assert.throws(() => validateCctpDepositForBurnEvent(actualReceiveDepositForBurnEvent({ address: "0xdb9b1e94b5b69df7e401ddbede43491141047db3" }), expected), /configured Circle TokenMessenger/);
  assert.throws(() => validateCctpDepositForBurnEvent(actualReceiveDepositForBurnEvent({ depositorTopic: evmAddressToBytes32("0x0000000000000000000000000000000000000001") }), expected), /different payer/);
  assert.throws(() => validateCctpDepositForBurnEvent(actualReceiveDepositForBurnEvent({ amount: 50007 }), expected), /amount does not match/);
  assert.throws(() => validateCctpDepositForBurnEvent(actualReceiveDepositForBurnEvent({ hookData: buildStellarForwarderHook("GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF") }), expected), /request-bound Stellar recipient/);
});

test("Standard EVM consolidation uses no-hook depositForBurn calldata", () => {
  const route = buildEvmDepositForBurn({
    sourceChain: "arbitrum",
    amount: 582086n,
    destinationDomain: 6,
    mintRecipient: evmAddressToBytes32("0x532647B5E7a59F53f531e0e2ae793db96C2aff98"),
    destinationCaller: `0x${"0".repeat(64)}`,
    maxFee: 75n,
    minFinalityThreshold: CCTP_FAST_FINALITY,
  });
  assert.equal(route.burn.data.slice(0, 10), "0x8e0250ee");
  assert.doesNotMatch(route.burn.data, /779b432d/);
  assert.equal(route.burn.data.length, 10 + 7 * 64);
  assert.equal(route.approve.data.slice(-64), "0".repeat(64 - "8e1c6".length) + "8e1c6");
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

test("Standard mode encodes an exact native-USDC transfer without an approval path", () => {
  const transfer = buildEvmUsdcTransferData({
    recipient: "0x0000000000000000000000000000000000000001",
    amount: 123456n,
  });
  assert.equal(transfer.slice(0, 10), "0xa9059cbb");
  assert.equal(transfer.slice(-64), `${"0".repeat(59)}1e240`);
});

test("fee gross-up and attested amount parsing preserve exact integer accounting", () => {
  assert.equal(grossUpForBps(1_000_000n, 1), 1_000_100n);
  assert.equal(grossUpForBps(100_000n, "1.3"), 100_013n);
  assert.equal(feeUnitsForBps(100_013n, "1.3"), 13n);
  assert.deepEqual(
    parseAttestedAmount({ decodedMessageBody: { amount: "1000101", feeExecuted: "101" } }),
    { grossUnits6: 1_000_101n, feeUnits6: 101n, netUnits6: 1_000_000n },
  );
  assert.deepEqual(
    parseAttestedAmount({ decodedMessage: { decodedMessageBody: { amount: "100000", feeExecuted: "0" } } }),
    { grossUnits6: 100_000n, feeUnits6: 0n, netUnits6: 100_000n },
  );
  assert.throws(() => parseAttestedAmount({ decodedMessageBody: { amount: "10", feeExecuted: "11" } }));
});

test("new external inbound routes prefer Fast only when Circle quotes it", () => {
  assert.equal(
    selectCctpFeeQuote([
      { finalityThreshold: CCTP_STANDARD_FINALITY, minimumFeeBps: 0 },
      { finalityThreshold: CCTP_FAST_FINALITY, minimumFeeBps: 13 },
    ], true).finalityThreshold,
    CCTP_FAST_FINALITY,
  );
  assert.equal(
    selectCctpFeeQuote([{ finalityThreshold: CCTP_STANDARD_FINALITY, minimumFeeBps: 0 }], true).finalityThreshold,
    CCTP_STANDARD_FINALITY,
  );
});

test("Stellar CCTP burn construction uses the official caller-inclusive contract method", async () => {
  const runtime = await readFile(new URL("../src/lib/cctp-runtime.ts", import.meta.url), "utf8");
  assert.match(runtime, /new Address\(params\.caller\)\.toScVal\(\)/);
  assert.match(runtime, /"deposit_for_burn"/);
  assert.match(runtime, /runtime\.client\.invoke\([\s\S]*CCTP_STELLAR_TESTNET\.tokenMessengerMinter/);
  assert.match(runtime, /amountUnits7: localBurnUnits7/);
  assert.match(runtime, /maxFeeUnits7: maxFeeUnits6 \* 10n/);
  assert.match(runtime, /CCTP_STELLAR_TESTNET\.usdcSac[\s\S]*"approve"/);
  assert.match(runtime, /resumeWithdrawalTxHash/);
  assert.match(runtime, /quoteInboundFee[\s\S]*selectCctpFeeQuote\(quotes, true\)/);
  assert.match(runtime, /minFinalityThreshold: quote\.finalityThreshold/);
});

test("public Stellar CCTP forwarding uses the fee-only relayer without customer authorization", async () => {
  const runtime = await readFile(new URL("../src/lib/cctp-runtime.ts", import.meta.url), "utf8");
  const adapter = await readFile(new URL("../src/lib/smartAccountAdapter.ts", import.meta.url), "utf8");
  const publicForward = runtime.slice(runtime.indexOf("const mint = await submitPublicContractCall"), runtime.indexOf("const receivedUnits7"));
  assert.match(publicForward, /submitPublicContractCall\([\s\S]*mint_and_forward/);
  assert.doesNotMatch(publicForward, /runtime\.client\.invoke/);
  assert.match(adapter, /body: JSON\.stringify\(\{ func: hostFunction\.toXDR\("base64"\), auth: \[\] \}\)/);
});
  assert.equal(CCTP_EVM_TESTNET_ROUTES["eth-sepolia"].usdc, "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238");
