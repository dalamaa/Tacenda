import {
  Address,
  Transaction,
  TransactionBuilder,
  nativeToScVal,
  xdr,
} from "@stellar/stellar-sdk";

function bytesFromHex(value) {
  const clean = value.replace(/^0x/, "");
  if (clean.length % 2 !== 0 || !/^[0-9a-f]*$/i.test(clean)) throw new Error("Gas Station produced invalid binary data.");
  const result = new Uint8Array(clean.length / 2);
  for (let index = 0; index < result.length; index += 1) {
    result[index] = Number.parseInt(clean.slice(index * 2, index * 2 + 2), 16);
  }
  return result;
}

function buildMessage(recipient, amountWei) {
  const recipientWord = recipient.slice(2).padStart(64, "0");
  const amountWord = amountWei.toString(16).padStart(64, "0");
  return {
    payloadHex: `0x${recipientWord}${amountWord}`,
    optionsHex: `0x000301002101${"0".repeat(32)}${amountWei.toString(16).padStart(32, "0")}`,
  };
}

function feeScVal(nativeFee, zroFee) {
  return xdr.ScVal.scvMap([
    new xdr.ScMapEntry({
      key: xdr.ScVal.scvSymbol("native_fee"),
      val: nativeToScVal(nativeFee, { type: "i128" }),
    }),
    new xdr.ScMapEntry({
      key: xdr.ScVal.scvSymbol("zro_fee"),
      val: nativeToScVal(zroFee, { type: "i128" }),
    }),
  ]);
}

export function calculateGasStationExpenditure({ nativeFeeStroops, zroFeeStroops, resourceFeeStroops, inclusionFeeStroops }) {
  const values = { nativeFeeStroops, zroFeeStroops, resourceFeeStroops, inclusionFeeStroops };
  for (const [label, value] of Object.entries(values)) {
    if (value < 0n) throw new Error(`Gas Station ${label} cannot be negative.`);
  }
  return {
    nativeFeeStroops,
    zroFeeStroops,
    resourceFeeStroops,
    inclusionFeeStroops,
    totalStroops: nativeFeeStroops + zroFeeStroops + resourceFeeStroops + inclusionFeeStroops,
  };
}

export function validateGasStationFeeBinding({
  nativeFeeStroops,
  zroFeeStroops,
  quotedResourceFeeStroops,
  inclusionFeeStroops,
  actualResourceFeeStroops,
  actualTransactionFeeStroops,
  expectedTotalStroops,
  maximumAuthorizedStroops,
}) {
  const quoted = calculateGasStationExpenditure({
    nativeFeeStroops,
    zroFeeStroops,
    resourceFeeStroops: quotedResourceFeeStroops,
    inclusionFeeStroops,
  });
  if (expectedTotalStroops !== quoted.totalStroops) {
    throw new Error("The reviewed Gas Station quote total is internally inconsistent; request a fresh quote before authorizing.");
  }
  if (maximumAuthorizedStroops < expectedTotalStroops) {
    throw new Error("The reviewed Gas Station maximum is below the expected expenditure; request a fresh quote before authorizing.");
  }
  const actual = calculateGasStationExpenditure({
    nativeFeeStroops,
    zroFeeStroops,
    resourceFeeStroops: actualResourceFeeStroops,
    inclusionFeeStroops,
  });
  if (actualTransactionFeeStroops !== actualResourceFeeStroops + inclusionFeeStroops) {
    throw new Error("The reviewed Soroban transaction fee changed; request a fresh quote before authorizing.");
  }
  if (actual.totalStroops > maximumAuthorizedStroops) {
    throw new Error("The reviewed Gas Station expenditure exceeds the displayed maximum; request a fresh quote before authorizing.");
  }
  return actual;
}

export function validatePreparedGasStationEnvelope({
  preparedTransactionXdr,
  quote,
  route,
  currentSequence,
  networkPassphrase,
  now = Date.now(),
}) {
  const transaction = TransactionBuilder.fromXDR(preparedTransactionXdr, networkPassphrase);
  if (!(transaction instanceof Transaction)) throw new Error("The reviewed Gas Station envelope is not a standard Stellar transaction.");
  if (transaction.source !== quote.sourceAccount || transaction.sequence === undefined) {
    throw new Error("The reviewed Soroban envelope is bound to a different Stellar source account.");
  }
  if (BigInt(transaction.sequence) !== BigInt(currentSequence) + 1n) {
    throw new Error("The Stellar account sequence changed; request a fresh quote before authorizing.");
  }
  if (!transaction.timeBounds || BigInt(transaction.timeBounds.maxTime) * 1000n <= BigInt(now)) {
    throw new Error("The reviewed Soroban envelope expired; request a fresh quote before authorizing.");
  }

  const recipient = quote.recipient.toLowerCase();
  const amountWei = BigInt(quote.amountWei);
  const message = buildMessage(recipient, amountWei);
  if (quote.payloadHex !== message.payloadHex || quote.optionsHex !== message.optionsHex) {
    throw new Error("The reviewed Gas Station message changed; request a fresh quote before authorizing.");
  }

  const rawTransaction = transaction.tx;
  const operations = rawTransaction.operations();
  const operation = operations[0];
  if (!operation || operations.length !== 1) {
    throw new Error("The reviewed Gas Station envelope contains an unexpected operation set.");
  }
  if (operation.body().switch().name !== "invokeHostFunction") {
    throw new Error("The reviewed Gas Station operation is not a Soroban contract invocation.");
  }
  const invoke = operation.body().value().hostFunction().invokeContract();
  const args = invoke.args();
  const expectedArgs = [
    new Address(quote.sourceAccount).toScVal(),
    nativeToScVal(route.destinationEid, { type: "u32" }),
    nativeToScVal(bytesFromHex(message.payloadHex), { type: "bytes" }),
    nativeToScVal(bytesFromHex(message.optionsHex), { type: "bytes" }),
    feeScVal(BigInt(quote.nativeFeeStroops), BigInt(quote.zroFeeStroops)),
  ];
  const sameScVal = (left, right) => left.toXDR("base64") === right.toXDR("base64");
  const sameScAddress = (left, right) => left.toXDR("base64") === right.toXDR("base64");
  if (
    !sameScAddress(invoke.contractAddress(), new Address(route.sourceOApp).toScAddress()) ||
    invoke.functionName().toString() !== "send_gas_drop" ||
    args.length !== expectedArgs.length ||
    args.some((arg, index) => !sameScVal(arg, expectedArgs[index]))
  ) {
    throw new Error("The reviewed Gas Station contract call changed; request a fresh quote before authorizing.");
  }

  const sorobanData = rawTransaction.ext().sorobanData();
  const actualResourceFeeStroops = BigInt(sorobanData.resourceFee().toString());
  const actualTransactionFeeStroops = BigInt(rawTransaction.fee().toString());
  const expenditure = validateGasStationFeeBinding({
    nativeFeeStroops: BigInt(quote.nativeFeeStroops),
    zroFeeStroops: BigInt(quote.zroFeeStroops),
    quotedResourceFeeStroops: BigInt(quote.resourceFeeStroops),
    inclusionFeeStroops: BigInt(quote.inclusionFeeStroops),
    actualResourceFeeStroops,
    actualTransactionFeeStroops,
    expectedTotalStroops: BigInt(quote.expectedTotalStroops),
    maximumAuthorizedStroops: BigInt(quote.maximumAuthorizedStroops),
  });
  return { transaction, expenditure };
}
