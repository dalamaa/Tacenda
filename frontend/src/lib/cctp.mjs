/**
 * Circle CCTP V2 route metadata and small ABI helpers.
 *
 * This module intentionally has no wallet or network side effects. It is shared
 * by the browser route builder and the Node regression tests so the arguments
 * shown in the UI are the arguments that a wallet would be asked to sign.
 */

export const CCTP_IRIS_SANDBOX = "https://iris-api-sandbox.circle.com";
export const CCTP_STELLAR_DOMAIN = 27;
export const CCTP_FAST_FINALITY = 1000;
export const CCTP_STANDARD_FINALITY = 2000;
export const CCTP_STANDARD_ATTESTATION_TIMEOUT_MS = 30 * 60 * 1000;
export const CCTP_DEPOSIT_FOR_BURN_TOPIC0 = "0x0c8c1cbdc5190613ebd485511d4e2812cfa45eecb79d845893331fedad5130a5";

// Circle's published averages are source-chain attestation times, not
// guarantees. Keep these labels close to the route metadata so the UI never
// invents a completion estimate for an unsupported source.
export const CCTP_ATTESTATION_ESTIMATES = Object.freeze({
  "eth-sepolia": Object.freeze({ fast: "about 8 seconds", standard: "about 15–19 minutes" }),
  base: Object.freeze({ fast: "about 8 seconds", standard: "about 15–19 minutes" }),
  arbitrum: Object.freeze({ fast: "about 8 seconds", standard: "about 15–19 minutes" }),
  stellar: Object.freeze({ fast: null, standard: "about 5 seconds" }),
});

export const CCTP_STELLAR_TESTNET = Object.freeze({
  domain: CCTP_STELLAR_DOMAIN,
  tokenMessengerMinter:
    "CDNG7HXAPBWICI2E3AUBP3YZWZELJLYSB6F5CC7WLDTLTHVM74SLRTHP",
  messageTransmitter:
    "CBJ6MTCKKZG73PMDZCJMSFRD7DQEMI4FKDH7CGDSV4W6FHCRBCQAVVJY",
  forwarder: "CA66Q2WFBND6V4UEB7RD4SAXSVIWMD6RA4X3U32ELVFGXV5PJK4T4VSZ",
  usdcIssuer: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
  usdcSac: "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA",
});

export const CCTP_EVM_TESTNET_ROUTES = Object.freeze({
  "eth-sepolia": Object.freeze({
    id: "eth-sepolia",
    label: "Ethereum Sepolia",
    chainId: 11155111,
    domain: 0,
    rpcUrl: "https://ethereum-sepolia-rpc.publicnode.com",
    usdc: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
    tokenMessenger: "0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA",
    messageTransmitter: "0xE737e5cebeeba77EFE34d4AA090756590b1CE275",
    explorerTx: "https://sepolia.etherscan.io/tx/",
  }),
  base: Object.freeze({
    id: "base",
    label: "Base Sepolia",
    chainId: 84532,
    domain: 6,
    rpcUrl: "https://sepolia.base.org",
    usdc: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
    tokenMessenger: "0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA",
    messageTransmitter: "0xE737e5cebeeba77EFE34d4AA090756590b1CE275",
    explorerTx: "https://sepolia.basescan.org/tx/",
  }),
  arbitrum: Object.freeze({
    id: "arbitrum",
    label: "Arbitrum Sepolia",
    chainId: 421614,
    domain: 3,
    rpcUrl: "https://sepolia-rollup.arbitrum.io/rpc",
    usdc: "0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d",
    tokenMessenger: "0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA",
    messageTransmitter: "0xE737e5cebeeba77EFE34d4AA090756590b1CE275",
    explorerTx: "https://sepolia.arbiscan.io/tx/",
  }),
});

export const EXECUTABLE_EXTERNAL_CHAINS = Object.freeze(["eth-sepolia", "base", "arbitrum"]);

/**
 * Circle's Iris endpoint uses the native transaction-hash representation for
 * the source chain. EVM hashes are 0x-prefixed; Stellar Soroban hashes are
 * 64 hexadecimal characters without that prefix.
 */
export function normalizeCctpSourceTransactionHash(
  sourceDomain,
  transactionHash,
  invalidMessage = "The source transaction hash is invalid.",
) {
  const raw = String(transactionHash || "").trim();
  const clean = raw.replace(/^0x/i, "");
  if (!/^[0-9a-f]{64}$/i.test(clean)) throw new Error(invalidMessage);
  if (Number(sourceDomain) === CCTP_STELLAR_DOMAIN) return clean.toLowerCase();
  if (!/^0x[0-9a-f]{64}$/i.test(raw)) throw new Error(invalidMessage);
  return `0x${clean.toLowerCase()}`;
}

function assertHex(value, bytes, label) {
  const clean = String(value || "").replace(/^0x/i, "");
  if (!new RegExp(`^[0-9a-f]{${bytes * 2}}$`, "i").test(clean)) {
    throw new Error(`${label} must be exactly ${bytes} bytes.`);
  }
  return clean.toLowerCase();
}

function assertAddress(value, label) {
  const clean = String(value || "").trim();
  if (!/^0x[0-9a-f]{40}$/i.test(clean)) {
    throw new Error(`${label} must be a valid EVM address.`);
  }
  return clean.toLowerCase();
}

function wordUint(value, label = "integer") {
  const numeric = typeof value === "bigint" ? value : BigInt(value);
  if (numeric < 0n) throw new Error(`${label} cannot be negative.`);
  return numeric.toString(16).padStart(64, "0");
}

function wordAddress(value) {
  return `${"0".repeat(24)}${assertAddress(value, "address").slice(2)}`;
}

function wordBytes32(value, label) {
  return assertHex(value, 32, label);
}

function padBytes(value) {
  const clean = assertHex(value, value.replace(/^0x/i, "").length / 2, "bytes");
  const paddedLength = Math.ceil(clean.length / 64) * 64;
  return clean.padEnd(paddedLength, "0");
}

function encodeDynamicBytes(value) {
  const clean = String(value || "").replace(/^0x/i, "");
  if (!/^[0-9a-f]*$/i.test(clean) || clean.length % 2 !== 0) {
    throw new Error("Dynamic bytes must be an even-length hexadecimal value.");
  }
  return `${wordUint(clean.length / 2)}${padBytes(`0x${clean}`)}`;
}

function encodeStaticAndDynamic(selector, staticWords, dynamicValues) {
  const headLength = (staticWords.length + dynamicValues.length) * 32;
  let tail = "";
  const dynamicWords = dynamicValues.map((value) => {
    const offset = headLength + tail.length / 2;
    const encoded = encodeDynamicBytes(value);
    tail += encoded;
    return wordUint(offset);
  });
  return `${selector}${[...staticWords, ...dynamicWords].join("")}${tail}`;
}

export function hexFromBytes(bytes) {
  return `0x${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

export function evmAddressToBytes32(address) {
  return `0x${wordAddress(address)}`;
}

export function stellarBytesToBytes32(bytes) {
  return `0x${assertHex(bytes, 32, "Stellar contract bytes")}`;
}

export function buildStellarForwarderHook(forwardRecipient) {
  const recipient = new TextEncoder().encode(String(forwardRecipient || ""));
  if (recipient.length === 0 || recipient.length > 0xffffffff) {
    throw new Error("The Stellar forward recipient is required.");
  }
  const hook = new Uint8Array(32 + recipient.length);
  const view = new DataView(hook.buffer);
  view.setUint32(24, 0, false);
  view.setUint32(28, recipient.length, false);
  hook.set(recipient, 32);
  return hexFromBytes(hook);
}

export function buildCctpApproveData(amount) {
  return `0x095ea7b3${wordAddress(amount.spender)}${wordUint(amount.amount, "approval amount")}`;
}

export function buildEvmUsdcTransferData({ recipient, amount }) {
  return `0xa9059cbb${wordAddress(recipient)}${wordUint(amount, "transfer amount")}`;
}

export function buildEvmDepositForBurnWithHook(params) {
  const route = CCTP_EVM_TESTNET_ROUTES[params.sourceChain];
  if (!route) throw new Error("CCTP is not enabled for this source chain.");
  const amount = BigInt(params.amount);
  const maxFee = BigInt(params.maxFee ?? 0);
  const destinationDomain = Number(params.destinationDomain);
  if (!Number.isInteger(destinationDomain) || destinationDomain < 0) {
    throw new Error("The CCTP destination domain is invalid.");
  }
  const mintRecipient = wordBytes32(params.mintRecipient, "mintRecipient");
  const destinationCaller = wordBytes32(
    params.destinationCaller || `0x${"0".repeat(64)}`,
    "destinationCaller",
  );
  const hookData = String(params.hookData || "0x");
  const burnData = encodeStaticAndDynamic(
    "0x779b432d",
    [
      wordUint(amount, "burn amount"),
      wordUint(destinationDomain, "destination domain"),
      mintRecipient,
      wordAddress(route.usdc),
      destinationCaller,
      wordUint(maxFee, "maximum fee"),
      wordUint(params.minFinalityThreshold ?? CCTP_STANDARD_FINALITY, "finality threshold"),
    ],
    [hookData],
  );
  return {
    route,
    approve: { to: route.usdc, data: buildCctpApproveData({ spender: route.tokenMessenger, amount }) },
    burn: { to: route.tokenMessenger, data: burnData },
  };
}

export function buildEvmDepositForBurn(params) {
  const route = CCTP_EVM_TESTNET_ROUTES[params.sourceChain];
  if (!route) throw new Error("CCTP is not enabled for this source chain.");
  const amount = BigInt(params.amount);
  const maxFee = BigInt(params.maxFee ?? 0);
  const destinationDomain = Number(params.destinationDomain);
  if (!Number.isInteger(destinationDomain) || destinationDomain < 0) {
    throw new Error("The CCTP destination domain is invalid.");
  }
  const mintRecipient = wordBytes32(params.mintRecipient, "mintRecipient");
  const destinationCaller = wordBytes32(
    params.destinationCaller || `0x${"0".repeat(64)}`,
    "destinationCaller",
  );
  const burnData = `0x8e0250ee${[
    wordUint(amount, "burn amount"),
    wordUint(destinationDomain, "destination domain"),
    mintRecipient,
    wordAddress(route.usdc),
    destinationCaller,
    wordUint(maxFee, "maximum fee"),
    wordUint(params.minFinalityThreshold ?? CCTP_STANDARD_FINALITY, "finality threshold"),
  ].join("")}`;
  return {
    route,
    approve: { to: route.usdc, data: buildCctpApproveData({ spender: route.tokenMessenger, amount }) },
    burn: { to: route.tokenMessenger, data: burnData },
  };
}

export function buildEvmReceiveMessage(params) {
  const message = String(params.message || "");
  const attestation = String(params.attestation || "");
  const encoded = encodeStaticAndDynamic("0x57ecfd28", [], [message, attestation]);
  return { to: assertAddress(params.messageTransmitter, "message transmitter"), data: encoded };
}

function eventWord(data, index) {
  const clean = String(data || "").replace(/^0x/i, "").toLowerCase();
  const word = clean.slice(index * 64, index * 64 + 64);
  if (word.length !== 64 || !/^[0-9a-f]+$/.test(word)) {
    throw new Error("The confirmed CCTP DepositForBurn event data is incomplete.");
  }
  return word;
}

function eventAddressTopic(address, label) {
  const normalized = assertAddress(address, label);
  return `0x${wordAddress(normalized)}`;
}

function eventBytes32(value, label) {
  return assertHex(value, 32, label);
}

/**
 * Validate the authenticated TokenMessengerV2 DepositForBurn event.
 *
 * The outer EVM transaction may be a wallet executor or another wrapper. The
 * event is the contract-authenticated evidence of the actual CCTP invocation.
 * Every field that binds this request is checked here so accepting a wrapper
 * transaction does not weaken source, amount, destination, fee, or hook
 * verification.
 */
export function validateCctpDepositForBurnEvent(log, expected) {
  const topics = Array.isArray(log?.topics) ? log.topics.map((topic) => String(topic || "").toLowerCase()) : [];
  const address = String(log?.address || "").toLowerCase();
  if (address !== assertAddress(expected.tokenMessenger, "TokenMessenger")) {
    throw new Error("The confirmed source receipt event was not emitted by the configured Circle TokenMessenger.");
  }
  if (topics[0] !== CCTP_DEPOSIT_FOR_BURN_TOPIC0 || topics.length < 4) {
    throw new Error("The confirmed source receipt contains no valid CCTP DepositForBurn event.");
  }
  const expectedBurnTokenTopic = eventAddressTopic(expected.burnToken, "burn token");
  if (topics[1] !== expectedBurnTokenTopic) {
    throw new Error("The confirmed CCTP burn event used a different native USDC contract.");
  }
  if (!/^0x[0-9a-f]{64}$/.test(topics[2]) || !/^0x[0-9a-f]{64}$/.test(topics[3])) {
    throw new Error("The confirmed CCTP burn event has malformed indexed fields.");
  }
  const depositor = `0x${topics[2].slice(-40)}`;
  if (expected.depositor && depositor !== assertAddress(expected.depositor, "CCTP depositor")) {
    throw new Error("The confirmed CCTP burn event was emitted for a different payer than the attested message.");
  }
  const minFinalityThreshold = BigInt(`0x${topics[3].slice(2)}`);
  if (minFinalityThreshold !== BigInt(expected.minFinalityThreshold)) {
    throw new Error("The confirmed CCTP burn event has a different finality threshold than the attestation.");
  }

  const amount = BigInt(`0x${eventWord(log?.data, 0)}`);
  if (amount !== BigInt(expected.amount)) {
    throw new Error("The confirmed CCTP burn event amount does not match the attested burn.");
  }
  const mintRecipient = eventBytes32(`0x${eventWord(log?.data, 1)}`, "mint recipient");
  if (mintRecipient !== eventBytes32(expected.mintRecipient, "expected mint recipient")) {
    throw new Error("The confirmed CCTP burn event targets a different Stellar mint recipient.");
  }
  const destinationDomain = BigInt(`0x${eventWord(log?.data, 2)}`);
  if (destinationDomain !== BigInt(expected.destinationDomain)) {
    throw new Error("The confirmed CCTP burn event targets a different destination domain.");
  }
  const destinationTokenMessenger = eventBytes32(`0x${eventWord(log?.data, 3)}`, "destination TokenMessenger");
  if (destinationTokenMessenger !== eventBytes32(expected.destinationTokenMessenger, "expected destination TokenMessenger")) {
    throw new Error("The confirmed CCTP burn event targets a different destination TokenMessenger.");
  }
  const destinationCaller = eventBytes32(`0x${eventWord(log?.data, 4)}`, "destination caller");
  if (destinationCaller !== eventBytes32(expected.destinationCaller, "expected destination caller")) {
    throw new Error("The confirmed CCTP burn event has a different destination caller.");
  }
  const maxFee = BigInt(`0x${eventWord(log?.data, 5)}`);
  if (maxFee !== BigInt(expected.maxFee)) {
    throw new Error("The confirmed CCTP burn event fee does not match the attested fee.");
  }
  const hookOffset = Number(BigInt(`0x${eventWord(log?.data, 6)}`));
  if (!Number.isSafeInteger(hookOffset) || hookOffset % 32 !== 0 || hookOffset < 224) {
    throw new Error("The confirmed CCTP burn event hook offset is malformed.");
  }
  const cleanData = String(log?.data || "").replace(/^0x/i, "").toLowerCase();
  const hookLengthWord = cleanData.slice(hookOffset * 2, hookOffset * 2 + 64);
  if (hookLengthWord.length !== 64 || !/^[0-9a-f]+$/.test(hookLengthWord)) {
    throw new Error("The confirmed CCTP burn event hook length is malformed.");
  }
  const hookLength = Number(BigInt(`0x${hookLengthWord}`));
  const hookStart = hookOffset * 2 + 64;
  const hookData = cleanData.slice(hookStart, hookStart + hookLength * 2);
  if (!Number.isSafeInteger(hookLength) || hookData.length !== hookLength * 2 || !/^[0-9a-f]*$/.test(hookData)) {
    throw new Error("The confirmed CCTP burn event hook data is malformed.");
  }
  if (hookData !== String(expected.hookData || "").replace(/^0x/i, "").toLowerCase()) {
    throw new Error("The confirmed CCTP burn event hook does not match the request-bound Stellar recipient.");
  }
  return {
    depositor,
    amount,
    minFinalityThreshold,
    mintRecipient: `0x${mintRecipient}`,
    destinationDomain,
    destinationTokenMessenger: `0x${destinationTokenMessenger}`,
    destinationCaller: `0x${destinationCaller}`,
    maxFee,
    hookData: `0x${hookData}`,
  };
}

export function buildCctpForwarderMintArgs(message, attestation) {
  return { message: assertHex(message, message.replace(/^0x/i, "").length / 2, "CCTP message"), attestation: assertHex(attestation, attestation.replace(/^0x/i, "").length / 2, "CCTP attestation") };
}

function parseFeeBps(feeBps) {
  const raw = String(feeBps).trim();
  if (!/^\d+(?:\.\d+)?$/.test(raw)) throw new Error("The CCTP fee quote is invalid.");
  const [whole, fraction = ""] = raw.split(".");
  const scale = 10n ** BigInt(fraction.length);
  const bps = BigInt(whole) * scale + BigInt(fraction || "0");
  const fullBps = 10_000n * scale;
  return { bps, fullBps };
}

export function feeUnitsForBps(units, feeBps) {
  const amount = BigInt(units);
  const { bps, fullBps } = parseFeeBps(feeBps);
  if (amount < 0n || bps >= fullBps) throw new Error("The CCTP fee quote is invalid.");
  return (amount * bps) / fullBps;
}

export function grossUpForBps(targetUnits, feeBps) {
  const target = BigInt(targetUnits);
  const { bps, fullBps } = parseFeeBps(feeBps);
  if (target <= 0n) throw new Error("The transfer amount must be greater than zero.");
  if (bps >= fullBps) throw new Error("The CCTP fee quote is invalid.");
  // CCTP executes the minimum fee with integer floor rounding. Find the
  // smallest gross amount whose exact floor-rounded net reaches the target;
  // a rational ceil overestimates some six-decimal boundary amounts by one.
  let low = target;
  let high = (target * fullBps + (fullBps - bps) - 1n) / (fullBps - bps);
  while (low < high) {
    const middle = (low + high) / 2n;
    const net = middle - (middle * bps) / fullBps;
    if (net >= target) high = middle;
    else low = middle + 1n;
  }
  return low;
}

export function getDecodedCctpMessageBody(messageRecord) {
  return messageRecord?.decodedMessage?.decodedMessageBody ?? messageRecord?.decodedMessageBody;
}

export function parseAttestedAmount(messageRecord) {
  const body = getDecodedCctpMessageBody(messageRecord);
  const amount = body?.amount;
  const feeExecuted = body?.feeExecuted ?? "0";
  if (!/^[0-9]+$/.test(String(amount || "")) || !/^[0-9]+$/.test(String(feeExecuted))) {
    throw new Error("Circle returned no usable CCTP amount data.");
  }
  const gross = BigInt(amount);
  const fee = BigInt(feeExecuted);
  if (fee > gross) throw new Error("Circle returned an impossible CCTP fee.");
  return { grossUnits6: gross, feeUnits6: fee, netUnits6: gross - fee };
}

export async function fetchCctpFees(sourceDomain, destinationDomain, options = {}) {
  const url = new URL(`${CCTP_IRIS_SANDBOX}/v2/burn/USDC/fees/${sourceDomain}/${destinationDomain}`);
  if (options.forward === true) url.searchParams.set("forward", "true");
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error("Circle did not return a CCTP fee quote.");
  const data = await response.json();
  if (!Array.isArray(data) || data.length === 0) throw new Error("Circle returned an empty CCTP fee quote.");
  return data.map((item) => ({
    finalityThreshold: Number(item.finalityThreshold),
    minimumFeeBps: Number(item.minimumFee),
    forwardFeeUnits6: item.forwardFee?.high == null ? null : BigInt(item.forwardFee.high),
  }));
}

export function selectCctpFeeQuote(quotes, preferFast = false) {
  const order = preferFast
    ? [CCTP_FAST_FINALITY, CCTP_STANDARD_FINALITY]
    : [CCTP_STANDARD_FINALITY];
  for (const finalityThreshold of order) {
    const selected = quotes.find((quote) => quote.finalityThreshold === finalityThreshold);
    const fee = selected == null ? null : Number(selected.minimumFeeBps);
    if (
      selected &&
      Number.isFinite(fee) &&
      fee >= 0 &&
      fee < 10_000 &&
      /^\d+(?:\.\d+)?$/.test(String(selected.minimumFeeBps))
    ) {
      return selected;
    }
  }
  throw new Error(`Circle did not return a usable ${preferFast ? "Fast or Standard" : "Standard"} Transfer fee quote.`);
}

export async function fetchCctpAttestationStatus(sourceDomain, transactionHash) {
  const normalizedHash = normalizeCctpSourceTransactionHash(sourceDomain, transactionHash);
  const checkedAt = Date.now();
  const url = new URL(`${CCTP_IRIS_SANDBOX}/v2/messages/${sourceDomain}`);
  url.searchParams.set("transactionHash", normalizedHash);
  const response = await fetch(url, { cache: "no-store" });
  if (response.status === 404) {
    return { status: "not_found", checkedAt, httpStatus: response.status, successful: true };
  }
  if (!response.ok) {
    throw new Error(`Circle attestation status request failed (${response.status}).`);
  }
  const data = await response.json();
  const message = data?.messages?.[0];
  if (!message) {
    return { status: "not_found", checkedAt, httpStatus: response.status, successful: true };
  }
  const status = String(message.status || "unknown").toLowerCase();
  return {
    status,
    checkedAt,
    httpStatus: response.status,
    successful: true,
    message,
  };
}

export async function waitForCctpAttestation(sourceDomain, transactionHash, options = {}) {
  const timeoutMs = options.timeoutMs ?? CCTP_STANDARD_ATTESTATION_TIMEOUT_MS;
  const intervalMs = options.intervalMs ?? 4000;
  const started = Date.now();
  let lastStatus = "unknown";
  let lastSuccessfulCheckAt = null;
  while (Date.now() - started < timeoutMs) {
    try {
      const snapshot = await fetchCctpAttestationStatus(sourceDomain, transactionHash);
      lastStatus = snapshot.status;
      lastSuccessfulCheckAt = snapshot.checkedAt;
      options.onStatus?.({ ...snapshot, lastSuccessfulCheckAt });
      const message = snapshot.message;
      if (snapshot.status === "complete" && message?.attestation && message?.message) return message;
      if (snapshot.status === "failed") {
        throw new Error("Circle reported that the CCTP message failed; the confirmed burn was not submitted to the destination.");
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes("message failed")) throw error;
      options.onStatus?.({
        status: "api_unavailable",
        checkedAt: Date.now(),
        successful: false,
        error: error instanceof Error ? error.message : "Circle status check failed.",
        lastSuccessfulCheckAt,
      });
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  throw new Error(`Circle attestation is delayed after the confirmed burn (last status: ${lastStatus}); no destination transaction was submitted. Resume this payment to continue without burning again.`);
}
