import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import {
  Account,
  Address,
  Contract,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import {
  calculateGasStationExpenditure,
  validatePreparedGasStationEnvelope,
} from "../src/lib/gasStationValidation.mjs";

const SOURCE = "GBYKY6SZVDJGNTJ7P6UVY3JI3AE3S7QMH6L5PK36RDQ3RLXFY2HBLJWM";
const RECIPIENT = "0x41ffcd1ec27bb20cdac68e0973720c8cb23d0605";
const AMOUNT_WEI = 5_000_000_000_000n;
const ROUTE = {
  destinationEid: 40231,
  sourceOApp: "CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW",
  inclusionFeeStroops: 100n,
};
const PASSPHRASE = "Test SDF Network ; September 2015";

function bytesFromHex(value) {
  const clean = value.replace(/^0x/, "");
  return Uint8Array.from(clean.match(/.{2}/g)?.map((item) => Number.parseInt(item, 16)) || []);
}

function buildMessage(recipient, amountWei) {
  return {
    payloadHex: `0x${recipient.slice(2).padStart(64, "0")}${amountWei.toString(16).padStart(64, "0")}`,
    optionsHex: `0x000301002101${"0".repeat(32)}${amountWei.toString(16).padStart(32, "0")}`,
  };
}

function feeScVal(nativeFee, zroFee) {
  return xdr.ScVal.scvMap([
    new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol("native_fee"), val: nativeToScVal(nativeFee, { type: "i128" }) }),
    new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol("zro_fee"), val: nativeToScVal(zroFee, { type: "i128" }) }),
  ]);
}

test("freshly prepares a real Testnet envelope and passes the complete pre-signing validation pipeline", async () => {
  const server = new rpc.Server("https://soroban-testnet.stellar.org");
  const message = buildMessage(RECIPIENT, AMOUNT_WEI);
  const quoteTransaction = new TransactionBuilder(new Account(SOURCE, "0"), {
    fee: "100",
    networkPassphrase: PASSPHRASE,
  }).addOperation(new Contract(ROUTE.sourceOApp).call(
    "quote_gas_drop",
    nativeToScVal(ROUTE.destinationEid, { type: "u32" }),
    nativeToScVal(bytesFromHex(message.payloadHex), { type: "bytes" }),
    nativeToScVal(bytesFromHex(message.optionsHex), { type: "bytes" }),
    nativeToScVal(false, { type: "bool" }),
  )).setTimeout(30).build();
  const quoteSimulation = await server.simulateTransaction(quoteTransaction);
  assert.equal(rpc.Api.isSimulationError(quoteSimulation), false, quoteSimulation.error || "quote simulation failed");
  const quoteNative = scValToNative(quoteSimulation.result.retval);
  const nativeFeeStroops = BigInt(quoteNative.native_fee);
  const zroFeeStroops = BigInt(quoteNative.zro_fee);
  const account = await server.getAccount(SOURCE);
  const currentSequence = account.sequenceNumber();
  const sendTransaction = new TransactionBuilder(account, {
    fee: "100",
    networkPassphrase: PASSPHRASE,
  }).addOperation(new Contract(ROUTE.sourceOApp).call(
    "send_gas_drop",
    new Address(SOURCE).toScVal(),
    nativeToScVal(ROUTE.destinationEid, { type: "u32" }),
    nativeToScVal(bytesFromHex(message.payloadHex), { type: "bytes" }),
    nativeToScVal(bytesFromHex(message.optionsHex), { type: "bytes" }),
    feeScVal(nativeFeeStroops, zroFeeStroops),
  )).setTimeout(180).build();
  const sendSimulation = await server.simulateTransaction(sendTransaction);
  assert.equal(rpc.Api.isSimulationError(sendSimulation), false, sendSimulation.error || "send simulation failed");
  assert.ok(Array.isArray(sendSimulation.stateChanges), "state-aware simulation did not return state changes");
  const simulatedResourceFeeStroops = BigInt(sendSimulation.minResourceFee);
  const prepared = await server.prepareTransaction(sendTransaction);
  const preparedRaw = prepared.toEnvelope().v1().tx();
  const preparedResourceFeeStroops = BigInt(preparedRaw.ext().sorobanData().resourceFee().toString());
  assert.ok(preparedResourceFeeStroops >= simulatedResourceFeeStroops);
  const expenditure = calculateGasStationExpenditure({
    nativeFeeStroops,
    zroFeeStroops,
    resourceFeeStroops: preparedResourceFeeStroops,
    inclusionFeeStroops: ROUTE.inclusionFeeStroops,
  });
  assert.equal(BigInt(preparedRaw.fee().toString()), preparedResourceFeeStroops + ROUTE.inclusionFeeStroops);
  const preparedTransactionXdr = prepared.toXDR();
  const quote = {
    sourceAccount: SOURCE,
    recipient: RECIPIENT.toLowerCase(),
    amountWei: AMOUNT_WEI.toString(),
    payloadHex: message.payloadHex,
    optionsHex: message.optionsHex,
    nativeFeeStroops: nativeFeeStroops.toString(),
    zroFeeStroops: zroFeeStroops.toString(),
    resourceFeeStroops: preparedResourceFeeStroops.toString(),
    inclusionFeeStroops: ROUTE.inclusionFeeStroops.toString(),
    expectedTotalStroops: expenditure.totalStroops.toString(),
    maximumAuthorizedStroops: expenditure.totalStroops.toString(),
    preparedTransactionXdr,
  };
  const validation = validatePreparedGasStationEnvelope({
    preparedTransactionXdr,
    quote,
    route: ROUTE,
    currentSequence,
    networkPassphrase: PASSPHRASE,
    now: Date.now(),
  });
  assert.equal(validation.transaction.toXDR(), preparedTransactionXdr);
  assert.equal(validation.expenditure.totalStroops, expenditure.totalStroops);
  assert.equal(quote.maximumAuthorizedStroops, quote.expectedTotalStroops);
  const withinExplicitMaximum = {
    ...quote,
    maximumAuthorizedStroops: (expenditure.totalStroops + 10n).toString(),
  };
  assert.equal(validatePreparedGasStationEnvelope({
    preparedTransactionXdr,
    quote: withinExplicitMaximum,
    route: ROUTE,
    currentSequence,
    networkPassphrase: PASSPHRASE,
    now: Date.now(),
  }).expenditure.totalStroops, expenditure.totalStroops);
  assert.throws(() => validatePreparedGasStationEnvelope({
    preparedTransactionXdr,
    quote: { ...quote, recipient: "0x0000000000000000000000000000000000000001" },
    route: ROUTE,
    currentSequence,
    networkPassphrase: PASSPHRASE,
    now: Date.now(),
  }), /reviewed Gas Station message changed/);
  assert.throws(() => validatePreparedGasStationEnvelope({
    preparedTransactionXdr,
    quote: { ...quote, amountWei: (AMOUNT_WEI + 1n).toString() },
    route: ROUTE,
    currentSequence,
    networkPassphrase: PASSPHRASE,
    now: Date.now(),
  }), /reviewed Gas Station message changed/);
  assert.throws(() => validatePreparedGasStationEnvelope({
    preparedTransactionXdr,
    quote: { ...quote, sourceAccount: "GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5" },
    route: ROUTE,
    currentSequence,
    networkPassphrase: PASSPHRASE,
    now: Date.now(),
  }), /different Stellar source account/);
  assert.throws(() => validatePreparedGasStationEnvelope({
    preparedTransactionXdr,
    quote,
    route: { ...ROUTE, sourceOApp: "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA" },
    currentSequence,
    networkPassphrase: PASSPHRASE,
    now: Date.now(),
  }), /reviewed Gas Station contract call changed/);
  const underquotedResource = preparedResourceFeeStroops - 1n;
  const overMaximumQuote = {
    ...quote,
    resourceFeeStroops: underquotedResource.toString(),
    expectedTotalStroops: (expenditure.totalStroops - 1n).toString(),
    maximumAuthorizedStroops: (expenditure.totalStroops - 1n).toString(),
  };
  assert.throws(() => validatePreparedGasStationEnvelope({
    preparedTransactionXdr,
    quote: overMaximumQuote,
    route: ROUTE,
    currentSequence,
    networkPassphrase: PASSPHRASE,
    now: Date.now(),
  }), /expenditure exceeds the displayed maximum/);
  console.log(JSON.stringify({
    ledger: sendSimulation.latestLedger,
    nativeFeeStroops: nativeFeeStroops.toString(),
    zroFeeStroops: zroFeeStroops.toString(),
    resourceFeeStroops: preparedResourceFeeStroops.toString(),
    inclusionFeeStroops: ROUTE.inclusionFeeStroops.toString(),
    expectedTotalStroops: quote.expectedTotalStroops,
    maximumAuthorizedStroops: quote.maximumAuthorizedStroops,
    differenceStroops: (BigInt(quote.maximumAuthorizedStroops) - validation.expenditure.totalStroops).toString(),
    preparedEnvelopeSha256: createHash("sha256").update(preparedTransactionXdr).digest("hex"),
    reachesSigningBoundary: true,
    broadcast: false,
  }));
});
