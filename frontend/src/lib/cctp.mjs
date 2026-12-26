/**
 * Circle CCTP V2 route metadata and small ABI helpers.
 *
 * This module intentionally has no wallet or network side effects. It is shared
 * by the browser route builder and the Node regression tests so the arguments
 * shown in the UI are the arguments that a wallet would be asked to sign.
 */

export const CCTP_IRIS_SANDBOX = "https://iris-api-sandbox.circle.com";
export const CCTP_STELLAR_DOMAIN = 27;
export const CCTP_STANDARD_FINALITY = 2000;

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

export const EXECUTABLE_EXTERNAL_CHAINS = Object.freeze(["base", "arbitrum"]);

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

export function buildEvmReceiveMessage(params) {
  const message = String(params.message || "");
  const attestation = String(params.attestation || "");
  const encoded = encodeStaticAndDynamic("0x57ecfd28", [], [message, attestation]);
  return { to: assertAddress(params.messageTransmitter, "message transmitter"), data: encoded };
}

export function buildCctpForwarderMintArgs(message, attestation) {
  return { message: assertHex(message, message.replace(/^0x/i, "").length / 2, "CCTP message"), attestation: assertHex(attestation, attestation.replace(/^0x/i, "").length / 2, "CCTP attestation") };
}

export function grossUpForBps(targetUnits, feeBps) {
  const target = BigInt(targetUnits);
  const bps = BigInt(feeBps);
  if (target <= 0n) throw new Error("The transfer amount must be greater than zero.");
  if (bps < 0n || bps >= 10_000n) throw new Error("The CCTP fee quote is invalid.");
  return (target * 10_000n + (10_000n - bps) - 1n) / (10_000n - bps);
}

export function parseAttestedAmount(messageRecord) {
  const body = messageRecord?.decodedMessageBody;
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

export async function waitForCctpAttestation(sourceDomain, transactionHash, options = {}) {
  if (!/^0x[0-9a-f]{64}$/i.test(String(transactionHash || ""))) {
    throw new Error("The source transaction hash is invalid.");
  }
  const timeoutMs = options.timeoutMs ?? 10 * 60 * 1000;
  const intervalMs = options.intervalMs ?? 4000;
  const started = Date.now();
  const url = new URL(`${CCTP_IRIS_SANDBOX}/v2/messages/${sourceDomain}`);
  url.searchParams.set("transactionHash", transactionHash);
  while (Date.now() - started < timeoutMs) {
    const response = await fetch(url, { cache: "no-store" });
    if (response.ok) {
      const data = await response.json();
      const message = data?.messages?.find((item) => item?.status === "complete" && item?.attestation && item?.message);
      if (message) return message;
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  throw new Error("Circle attestation was not available before the route timed out; no destination transaction was submitted.");
}
