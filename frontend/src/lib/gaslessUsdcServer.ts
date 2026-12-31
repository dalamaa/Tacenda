import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { Buffer } from "node:buffer";
import {
  createPublicClient,
  createWalletClient,
  defineChain,
  encodeFunctionData,
  hashDomain,
  hashTypedData,
  http,
  parseEventLogs,
  parseSignature,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import {
  Keypair,
  Transaction,
  TransactionBuilder,
  rpc,
} from "@stellar/stellar-sdk";
import {
  inspectGasStationDelivery,
  quoteGasStation,
  type GasStationQuote,
  type GasStationReceipt,
} from "@/lib/gasStation";
import {
  GASLESS_EIP712_TYPES,
  GASLESS_EIP712_DOMAIN_TYPES,
  GASLESS_MIN_AUTHORIZATION_HEADROOM_SECONDS,
  gaslessAuthorizationViemDomain,
  gaslessAuthorizationViemMessage,
  recoverGaslessAuthorizationSigner,
} from "@/lib/gaslessUsdc";
import { TESTNET_NETWORK_PASSPHRASE } from "@/lib/walletPersistence";

export const GASLESS_ROUTE_ID = "arbitrum-sepolia" as const;
export const GASLESS_CHAIN_ID = 421614;
export const GASLESS_REFILL_WEI = 5_000_000_000_000n;
export const GASLESS_USDC = "0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d" as Address;
export const GASLESS_USDC_DECIMALS = 6;
export const GASLESS_SERVICE_CHARGE_UNITS = 1_000n;
const GASLESS_EXPIRY_SECONDS = 10 * 60;
const MAX_REQUEST_AGE_MS = 30 * 60 * 1000;
const STATE_FILE = join(process.cwd(), ".tacenda-gasless-state", "requests.json");

const TRANSFER_EVENT_ABI = [{
  type: "event",
  name: "Transfer",
  inputs: [
    { indexed: true, name: "from", type: "address" },
    { indexed: true, name: "to", type: "address" },
    { indexed: false, name: "value", type: "uint256" },
  ],
}] as const;

const USDC_ABI = [
  ...TRANSFER_EVENT_ABI,
  {
    type: "function",
    name: "name",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "string" }],
  },
  {
    type: "function",
    name: "version",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "string" }],
  },
  {
    type: "function",
    name: "DOMAIN_SEPARATOR",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "bytes32" }],
  },
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "authorizationState",
    stateMutability: "view",
    inputs: [
      { name: "authorizer", type: "address" },
      { name: "nonce", type: "bytes32" },
    ],
    outputs: [{ type: "bool" }],
  },
  {
    type: "function",
    name: "receiveWithAuthorization",
    stateMutability: "nonpayable",
    inputs: [
      { name: "from", type: "address" },
      { name: "to", type: "address" },
      { name: "value", type: "uint256" },
      { name: "validAfter", type: "uint256" },
      { name: "validBefore", type: "uint256" },
      { name: "nonce", type: "bytes32" },
      { name: "v", type: "uint8" },
      { name: "r", type: "bytes32" },
      { name: "s", type: "bytes32" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "transfer",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "value", type: "uint256" },
    ],
    outputs: [{ type: "bool" }],
  },
] as const;

type RequestState =
  | "quoted"
  | "expired"
  | "collection-submitted"
  | "collection-unknown"
  | "collected"
  | "stellar-submitted"
  | "delivery-pending"
  | "delivered"
  | "settled"
  | "delivery-failed"
  | "refund-submitted"
  | "refund-unknown"
  | "refunded";

export interface GaslessRequestRecord {
  version: 1;
  id: string;
  createdAt: number;
  updatedAt: number;
  state: RequestState;
  customerAddress: Address;
  collectionAddress: Address;
  usdcContract: Address;
  chainId: number;
  domainName: string;
  domainVersion: string;
  authorizationDigest?: Hex;
  chargeUnits: string;
  refillWei: string;
  nonce: Hex;
  validAfter: string;
  validBefore: string;
  treasuryAddress: string;
  maxXlmStroops: string;
  expectedXlmStroops: string;
  gasStationQuote: GasStationQuote;
  customerUsdcBeforeUnits: string;
  customerEthBeforeWei: string;
  collectionBalanceBeforeUnits: string;
  collectionTxHash?: Hex;
  collectionBalanceAfterUnits?: string;
  collectionGasUsed?: string;
  collectionGasPriceWei?: string;
  stellarSourceTxHash?: string;
  gasStationReceipt?: GasStationReceipt;
  refundTxHash?: Hex;
  refundBalanceBeforeUnits?: string;
  refundBalanceAfterUnits?: string;
  failure?: string;
}

interface StateFile {
  version: 1;
  activeRequestId: string | null;
  requests: GaslessRequestRecord[];
}

type GaslessPublicClient = ReturnType<typeof clients>["publicClient"];

export interface GaslessConfig {
  relayerAddress: Address;
  treasuryAddress: string;
  usdcContract: Address;
  chainId: number;
  chainLabel: string;
  rpcUrl: string;
  fixedRefillWei: string;
  fixedChargeUnits: string;
  relayerBalanceWei: string;
}

export interface GaslessStatusResponse {
  request: GaslessRequestRecord;
  config: GaslessConfig;
}

function fail(message: string): never {
  throw new Error(message);
}

function address(value: unknown, label: string): Address {
  if (typeof value !== "string" || !/^0x[0-9a-f]{40}$/i.test(value)) fail(`${label} must be a valid EVM address.`);
  return value as Address;
}

function hex32(value: unknown, label: string): Hex {
  if (typeof value !== "string" || !/^0x[0-9a-f]{64}$/i.test(value)) fail(`${label} must be a 32-byte hex value.`);
  return value.toLowerCase() as Hex;
}

function signatureHex(value: unknown): Hex {
  if (typeof value !== "string" || !/^0x[0-9a-f]{130}$/i.test(value)) fail("The EIP-3009 signature must be 65 bytes.");
  return value.toLowerCase() as Hex;
}

function authorizationInput(request: GaslessRequestRecord) {
  return {
    customerAddress: request.customerAddress,
    collectionAddress: request.collectionAddress,
    usdcContract: request.usdcContract,
    chainId: request.chainId,
    domainName: request.domainName,
    domainVersion: request.domainVersion,
    chargeUnits: request.chargeUnits,
    validAfter: request.validAfter,
    validBefore: request.validBefore,
    nonce: request.nonce,
  } as const;
}

function authorizationDigest(request: GaslessRequestRecord): Hex {
  const input = authorizationInput(request);
  return hashTypedData({
    domain: gaslessAuthorizationViemDomain(input),
    types: GASLESS_EIP712_TYPES,
    primaryType: "ReceiveWithAuthorization",
    message: gaslessAuthorizationViemMessage(input),
  });
}

function normalizedRecoveryV(signature: ReturnType<typeof parseSignature>): number {
  const yParity = Number(signature.yParity);
  if (yParity !== 0 && yParity !== 1) fail("The EIP-3009 signature has an invalid recovery value; no collection was submitted.");
  return yParity + 27;
}

function localDomainSeparator(request: GaslessRequestRecord): Hex {
  return hashDomain({
    domain: gaslessAuthorizationViemDomain(authorizationInput(request)),
    types: { EIP712Domain: GASLESS_EIP712_DOMAIN_TYPES },
  });
}

async function assertUsdcDomain(publicClient: GaslessPublicClient, request: GaslessRequestRecord): Promise<void> {
  const deployed = await publicClient.readContract({ address: request.usdcContract, abi: USDC_ABI, functionName: "DOMAIN_SEPARATOR" });
  const local = localDomainSeparator(request);
  if (deployed.toLowerCase() !== local.toLowerCase()) {
    fail("The deployed USDC EIP-712 domain changed; no authorization was submitted.");
  }
}

function privateKey(value: string | undefined, label: string): Hex {
  if (!/^0x[0-9a-f]{64}$/i.test(value || "")) fail(`${label} is not configured on this server.`);
  return value as Hex;
}

function rpcUrl(): string {
  return process.env.GASLESS_ARBITRUM_SEPOLIA_RPC_URL
    || process.env.CCTP_ARBITRUM_SEPOLIA_RPC_URL
    || "https://sepolia-rollup.arbitrum.io/rpc";
}

function treasurySecret(): string {
  const value = process.env.GASLESS_STELLAR_TREASURY_SECRET || process.env.STELLAR_SPONSOR_SECRET;
  if (!/^S[A-Z2-7]{55}$/.test(value || "")) fail("Gasless Stellar treasury secret is not configured on this server.");
  return value!;
}

function decodeStellarSecretSeed(secret: string): Uint8Array {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const decoded: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const character of secret) {
    const value = alphabet.indexOf(character);
    if (value < 0) fail("Gasless Stellar treasury secret contains an invalid StrKey character.");
    buffer = (buffer << 5) | value;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      decoded.push((buffer >> bits) & 0xff);
      buffer &= bits === 0 ? 0 : (1 << bits) - 1;
    }
  }
  if (decoded.length !== 35 || decoded[0] !== 0x90) fail("Gasless Stellar treasury secret has an invalid StrKey version or length.");
  const payload = new Uint8Array(decoded.slice(0, 33));
  let crc = 0;
  for (const byte of payload) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  const expectedLow = crc & 0xff;
  const expectedHigh = (crc >> 8) & 0xff;
  if (decoded[33] !== expectedLow || decoded[34] !== expectedHigh) fail("Gasless Stellar treasury secret has an invalid StrKey checksum.");
  return new Uint8Array(decoded.slice(1, 33));
}

function keypairFromSecret(secret: string): Keypair {
  return Keypair.fromRawEd25519Seed(Buffer.from(decodeStellarSecretSeed(secret)));
}

function relayerSecret(): Hex {
  return privateKey(process.env.GASLESS_EVM_RELAYER_PRIVATE_KEY || process.env.CCTP_DESTINATION_RELAYER_PRIVATE_KEY, "Gasless EVM relayer private key");
}

function chain() {
  return defineChain({
    id: GASLESS_CHAIN_ID,
    name: "Arbitrum Sepolia",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: { default: { http: [rpcUrl()] } },
  });
}

function clients() {
  const transport = http(rpcUrl());
  const account = privateKeyToAccount(relayerSecret());
  return {
    account,
    publicClient: createPublicClient({ chain: chain(), transport }),
    walletClient: createWalletClient({ account, chain: chain(), transport }),
  };
}

async function readState(): Promise<StateFile> {
  try {
    const raw = await readFile(STATE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<StateFile>;
    return {
      version: 1,
      activeRequestId: typeof parsed.activeRequestId === "string" ? parsed.activeRequestId : null,
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
    };
  } catch (error) {
    if ((error as { code?: string })?.code === "ENOENT") return { version: 1, activeRequestId: null, requests: [] };
    throw new Error("The gasless request ledger could not be read; no transaction was attempted.");
  }
}

async function writeState(state: StateFile): Promise<void> {
  const directory = dirname(STATE_FILE);
  await mkdir(directory, { recursive: true });
  const temporary = `${STATE_FILE}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(state, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
  await rename(temporary, STATE_FILE);
}

async function updateRequest(request: GaslessRequestRecord, activeRequestId = request.state === "settled" || request.state === "refunded" ? null : request.id): Promise<GaslessRequestRecord> {
  const state = await readState();
  const index = state.requests.findIndex((item) => item.id === request.id);
  if (index < 0) fail("The gasless request is not present in the durable request ledger.");
  request.updatedAt = Date.now();
  state.requests[index] = request;
  state.activeRequestId = activeRequestId;
  await writeState(state);
  return request;
}

async function readChainTimestamp(publicClient: GaslessPublicClient): Promise<number> {
  return Number((await publicClient.getBlock()).timestamp);
}

async function expireQuotedRequest(request: GaslessRequestRecord, failure: string): Promise<GaslessRequestRecord> {
  if (request.state !== "quoted" || request.collectionTxHash) return request;
  request.state = "expired";
  request.updatedAt = Date.now();
  request.failure = failure;
  return updateRequest(request, null);
}

async function getRequest(id: string): Promise<GaslessRequestRecord> {
  if (!/^[a-z0-9-]{12,80}$/i.test(id)) fail("The gasless request ID is invalid.");
  const state = await readState();
  const request = state.requests.find((item) => item.id === id);
  if (!request) fail("The gasless request was not found on this server.");
  return request;
}

function randomNonce(): Hex {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return `0x${Array.from(bytes, (item) => item.toString(16).padStart(2, "0")).join("")}` as Hex;
}

function randomRequestId(): string {
  return `gasless-${Date.now().toString(36)}-${randomNonce().slice(2, 14)}`;
}

function usdcUnits(value: bigint): string {
  const whole = value / 1_000_000n;
  const fraction = (value % 1_000_000n).toString().padStart(6, "0").replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole.toString();
}

function parseTransfer(receipt: { logs: readonly unknown[] }, from: Address, to: Address, value: bigint): boolean {
  try {
    const logs = parseEventLogs({ abi: TRANSFER_EVENT_ABI, logs: receipt.logs as never[], eventName: "Transfer", strict: false });
    return logs.some((log) =>
      log.address.toLowerCase() === GASLESS_USDC.toLowerCase()
      && String(log.args.from).toLowerCase() === from.toLowerCase()
      && String(log.args.to).toLowerCase() === to.toLowerCase()
      && BigInt(log.args.value as bigint) === value,
    );
  } catch {
    return false;
  }
}

function buildReceipt(request: GaslessRequestRecord, sourceTxHash?: string): GasStationReceipt {
  return {
    version: 1,
    id: request.id,
    routeId: GASLESS_ROUTE_ID,
    sourceAccount: request.treasuryAddress,
    recipient: request.customerAddress,
    amountWei: request.refillWei,
    requestedAt: request.createdAt,
    ...(sourceTxHash ? { sourceTxHash } : {}),
    nativeBalanceBeforeWei: request.customerEthBeforeWei,
    status: "submitted",
    statusMessage: "The Stellar treasury transaction was submitted; destination delivery is being independently reconciled.",
    expectedTotalStroops: request.expectedXlmStroops,
    maximumAuthorizedStroops: request.maxXlmStroops,
    quoteFingerprint: request.gasStationQuote.fingerprint,
  };
}

function assertActiveRequest(request: GaslessRequestRecord): void {
  if (Date.now() - request.createdAt > MAX_REQUEST_AGE_MS) fail("The gasless request expired; create a fresh quote.");
}

export async function getGaslessConfig(): Promise<GaslessConfig> {
  const { account, publicClient } = clients();
  const treasury = keypairFromSecret(treasurySecret()).publicKey();
  const relayerBalance = await publicClient.getBalance({ address: account.address });
  return {
    relayerAddress: account.address,
    treasuryAddress: treasury,
    usdcContract: GASLESS_USDC,
    chainId: GASLESS_CHAIN_ID,
    chainLabel: "Arbitrum Sepolia",
    rpcUrl: rpcUrl(),
    fixedRefillWei: GASLESS_REFILL_WEI.toString(),
    fixedChargeUnits: GASLESS_SERVICE_CHARGE_UNITS.toString(),
    relayerBalanceWei: relayerBalance.toString(),
  };
}

export async function createGaslessQuote(customerValue: unknown): Promise<GaslessStatusResponse> {
  const customerAddress = address(customerValue, "Customer address");
  const { publicClient } = clients();
  const chainNow = await readChainTimestamp(publicClient);
  const state = await readState();
  if (state.activeRequestId) {
    const active = state.requests.find((item) => item.id === state.activeRequestId);
    if (active && active.state !== "settled" && active.state !== "refunded") {
      const unsignedQuoteNeedsFresh = active.state === "quoted"
        && !active.collectionTxHash
        && Number(active.validBefore) <= chainNow + GASLESS_MIN_AUTHORIZATION_HEADROOM_SECONDS;
      if (unsignedQuoteNeedsFresh) {
        await expireQuotedRequest(active, "The quote expired or was too close to expiry; no blockchain transaction was submitted.");
      } else if (active.state === "quoted" && active.customerAddress.toLowerCase() === customerAddress.toLowerCase()) {
        return { request: active, config: await getGaslessConfig() };
      } else {
        fail("One gasless request is already in flight. Reconcile or refund it before creating another.");
      }
    }
  }
  const config = await getGaslessConfig();
  const ethBefore = await publicClient.getBalance({ address: customerAddress });
  if (ethBefore !== 0n) fail("The customer fixture must hold exactly zero ETH before a gasless refill quote.");
  const customerUsdcBefore = await publicClient.readContract({ address: GASLESS_USDC, abi: USDC_ABI, functionName: "balanceOf", args: [customerAddress] });
  const [domainName, domainVersion] = await Promise.all([
    publicClient.readContract({ address: GASLESS_USDC, abi: USDC_ABI, functionName: "name" }),
    publicClient.readContract({ address: GASLESS_USDC, abi: USDC_ABI, functionName: "version" }),
  ]);
  const treasuryQuote = await quoteGasStation({
    sourceAccount: config.treasuryAddress,
    recipient: customerAddress,
    amountWei: GASLESS_REFILL_WEI.toString(),
    routeId: GASLESS_ROUTE_ID,
  });
  const now = chainNow;
  const request: GaslessRequestRecord = {
    version: 1,
    id: randomRequestId(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    state: "quoted",
    customerAddress,
    collectionAddress: config.relayerAddress,
    usdcContract: GASLESS_USDC,
    chainId: GASLESS_CHAIN_ID,
    domainName: String(domainName),
    domainVersion: String(domainVersion),
    chargeUnits: GASLESS_SERVICE_CHARGE_UNITS.toString(),
    refillWei: GASLESS_REFILL_WEI.toString(),
    nonce: randomNonce(),
    validAfter: String(now - 30),
    validBefore: String(now + GASLESS_EXPIRY_SECONDS),
    treasuryAddress: config.treasuryAddress,
    maxXlmStroops: treasuryQuote.maximumAuthorizedStroops,
    expectedXlmStroops: treasuryQuote.expectedTotalStroops,
    gasStationQuote: treasuryQuote,
    customerUsdcBeforeUnits: customerUsdcBefore.toString(),
    customerEthBeforeWei: ethBefore.toString(),
    collectionBalanceBeforeUnits: (await publicClient.readContract({ address: GASLESS_USDC, abi: USDC_ABI, functionName: "balanceOf", args: [config.relayerAddress] })).toString(),
  };
  request.authorizationDigest = authorizationDigest(request);
  await assertUsdcDomain(publicClient, request);
  state.requests = [...state.requests, request].slice(-20);
  state.activeRequestId = request.id;
  await writeState(state);
  return { request, config };
}

async function reconcileCollection(request: GaslessRequestRecord): Promise<GaslessRequestRecord> {
  const { publicClient } = clients();
  if (request.collectionTxHash) {
    try {
      const receipt = await publicClient.getTransactionReceipt({ hash: request.collectionTxHash });
      if (receipt.status === "reverted") {
        request.state = "quoted";
        request.failure = "The previous collection transaction reverted; no USDC was accepted and a fresh identical authorization may be signed.";
        request.collectionTxHash = undefined;
        return updateRequest(request);
      }
    } catch {
      // A pending transaction remains unresolved. Do not submit another one.
    }
  }
  const consumed = await publicClient.readContract({ address: GASLESS_USDC, abi: USDC_ABI, functionName: "authorizationState", args: [request.customerAddress, request.nonce] });
  if (!consumed) {
    if (request.state === "collection-unknown") {
      request.state = "quoted";
      request.failure = "The previous collection submission was not found on-chain; a fresh identical authorization may be signed.";
      return updateRequest(request);
    }
    return request;
  }
  if (!request.collectionTxHash) {
    request.state = "collection-unknown";
    request.failure = "The EIP-3009 nonce is consumed but the collection transaction hash is not recorded; operator reconciliation is required before continuing.";
    return updateRequest(request);
  }
  const receipt = await publicClient.getTransactionReceipt({ hash: request.collectionTxHash });
  if (receipt.status !== "success" || !parseTransfer(receipt, request.customerAddress, request.collectionAddress, BigInt(request.chargeUnits))) {
    request.state = "collection-unknown";
    request.failure = "The EIP-3009 nonce is consumed but the exact USDC Transfer receipt could not be reconciled.";
    return updateRequest(request);
  }
  const after = await publicClient.readContract({ address: GASLESS_USDC, abi: USDC_ABI, functionName: "balanceOf", args: [request.collectionAddress] });
  if (after - BigInt(request.collectionBalanceBeforeUnits) !== BigInt(request.chargeUnits)) {
    request.state = "collection-unknown";
    request.failure = "The EIP-3009 receipt consumed the nonce but the service-wallet balance delta was not exactly the authorized charge.";
    return updateRequest(request);
  }
  request.collectionBalanceAfterUnits = after.toString();
  request.collectionGasUsed = receipt.gasUsed.toString();
  request.collectionGasPriceWei = (receipt.effectiveGasPrice || 0n).toString();
  request.state = "collected";
  request.failure = undefined;
  return updateRequest(request);
}

export async function collectGaslessAuthorization(idValue: unknown, customerValue: unknown, signatureValue: unknown): Promise<GaslessStatusResponse> {
  const request = await getRequest(String(idValue || ""));
  assertActiveRequest(request);
  const customer = address(customerValue, "Customer address");
  if (customer.toLowerCase() !== request.customerAddress.toLowerCase()) fail("The customer wallet changed after the quote; no authorization was submitted.");
  if (request.state === "collected" || request.state === "stellar-submitted" || request.state === "delivery-pending" || request.state === "delivered" || request.state === "settled") return { request, config: await getGaslessConfig() };
  if (request.state === "collection-submitted" || request.state === "collection-unknown") {
    const reconciled = await reconcileCollection(request);
    if (reconciled.state === "collected") return { request: reconciled, config: await getGaslessConfig() };
    if (reconciled.state === "collection-unknown") fail(reconciled.failure || "The prior collection outcome is uncertain; do not retry automatically.");
  }
  const { account, publicClient, walletClient } = clients();
  await assertUsdcDomain(publicClient, request);
  const chainNow = await readChainTimestamp(publicClient);
  if (chainNow < Number(request.validAfter)) fail("The gasless authorization is not active yet; no collection transaction was submitted.");
  if (chainNow + GASLESS_MIN_AUTHORIZATION_HEADROOM_SECONDS >= Number(request.validBefore)) {
    await expireQuotedRequest(request, chainNow >= Number(request.validBefore)
      ? "The EIP-3009 authorization expired before collection; no collection transaction was submitted."
      : "The EIP-3009 authorization was too close to expiry for safe collection; no collection transaction was submitted.");
    fail("The gasless authorization expired or was too close to expiry; create a fresh quote and sign only that request.");
  }
  const signature = signatureHex(signatureValue);
  const parsed = parseSignature(signature);
  const normalizedV = normalizedRecoveryV(parsed);
  const expectedDigest = authorizationDigest(request);
  if (request.authorizationDigest && request.authorizationDigest.toLowerCase() !== expectedDigest.toLowerCase()) {
    fail("The reviewed EIP-3009 authorization digest no longer matches the durable quote; no collection was submitted.");
  }
  let recoveredSigner: Address;
  try {
    recoveredSigner = await recoverGaslessAuthorizationSigner(authorizationInput(request), signature);
  } catch {
    request.failure = `The EIP-3009 signature could not be recovered for digest ${expectedDigest}; no collection was submitted.`;
    await updateRequest(request);
    fail(request.failure);
  }
  if (recoveredSigner.toLowerCase() !== request.customerAddress.toLowerCase()) {
    request.failure = `The EIP-3009 signature recovered ${recoveredSigner}, not the reviewed customer; no collection was submitted.`;
    await updateRequest(request);
    fail(request.failure);
  }
  const currentBalance = await publicClient.readContract({ address: GASLESS_USDC, abi: USDC_ABI, functionName: "balanceOf", args: [request.customerAddress] });
  if (currentBalance < BigInt(request.chargeUnits)) fail("The customer USDC balance is below the exact reviewed service charge.");
  const data = encodeFunctionData({
    abi: USDC_ABI,
    functionName: "receiveWithAuthorization",
    args: [
      request.customerAddress,
      request.collectionAddress,
      BigInt(request.chargeUnits),
      BigInt(request.validAfter),
      BigInt(request.validBefore),
      request.nonce,
      normalizedV,
      parsed.r,
      parsed.s,
    ],
  });
  try {
    await publicClient.call({ account: account.address, to: GASLESS_USDC, data });
  } catch (error) {
    const latestChainNow = await readChainTimestamp(publicClient);
    if (latestChainNow + GASLESS_MIN_AUTHORIZATION_HEADROOM_SECONDS >= Number(request.validBefore)) {
      await expireQuotedRequest(request, latestChainNow >= Number(request.validBefore)
        ? "The EIP-3009 authorization expired during collection preflight; no collection transaction was submitted."
        : "The EIP-3009 authorization became too close to expiry during collection preflight; no collection transaction was submitted.");
      fail("The gasless authorization expired during preflight; create a fresh quote and sign only that request.");
    }
    throw error;
  }
  const gas = await publicClient.estimateGas({ account: account.address, to: GASLESS_USDC, data, value: 0n });
  const gasPrice = await publicClient.getGasPrice();
  const relayerBalance = await publicClient.getBalance({ address: account.address });
  if (relayerBalance < gas * gasPrice) fail("The EVM relayer does not have enough Testnet ETH for the bounded USDC collection.");
  request.state = "collection-submitted";
  request.failure = undefined;
  await updateRequest(request);
  try {
    const hash = await walletClient.sendTransaction({ account, to: GASLESS_USDC, data, value: 0n, gas });
    request.collectionTxHash = hash;
    await updateRequest(request);
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success" || !parseTransfer(receipt, request.customerAddress, request.collectionAddress, BigInt(request.chargeUnits))) {
      request.state = "collection-unknown";
      request.failure = "The collection receipt did not confirm the exact authorized USDC Transfer; no retry was submitted.";
      await updateRequest(request);
      fail(request.failure);
    }
    const reconciled = await reconcileCollection(request);
    return { request: reconciled, config: await getGaslessConfig() };
  } catch (error) {
    if (request.collectionTxHash) throw error;
    request.state = "collection-unknown";
    request.failure = "The collection submission outcome is uncertain; inspect the nonce before retrying.";
    await updateRequest(request);
    fail(request.failure);
  }
}

async function submitStellarFromTreasury(request: GaslessRequestRecord): Promise<GaslessRequestRecord> {
  if (request.state !== "collected") return request;
  const secret = treasurySecret();
  const keypair = keypairFromSecret(secret);
  if (keypair.publicKey() !== request.treasuryAddress) fail("The configured Gasless Stellar treasury does not match the reviewed request.");
  const route = request.gasStationQuote;
  const server = new rpc.Server("https://soroban-testnet.stellar.org");
  const transaction = TransactionBuilder.fromXDR(route.preparedTransactionXdr, TESTNET_NETWORK_PASSPHRASE) as Transaction;
  transaction.sign(keypair);
  request.state = "stellar-submitted";
  request.failure = undefined;
  await updateRequest(request);
  try {
    const sent = await server.sendTransaction(transaction);
    if (sent.status === "ERROR") fail("The Stellar Gas Station transaction was rejected; no destination delivery was accepted.");
    request.stellarSourceTxHash = sent.hash;
    request.gasStationReceipt = buildReceipt(request, sent.hash);
    request.state = "delivery-pending";
    await updateRequest(request);
    return request;
  } catch (error) {
    if (request.stellarSourceTxHash) throw error;
    request.failure = "The Stellar treasury submission outcome is uncertain; no second source transaction will be submitted.";
    await updateRequest({ ...request, state: "stellar-submitted" });
    fail(request.failure);
  }
}

async function reconcileDelivery(request: GaslessRequestRecord): Promise<GaslessRequestRecord> {
  if (!request.gasStationReceipt || (request.state !== "delivery-pending" && request.state !== "stellar-submitted")) return request;
  const next = await inspectGasStationDelivery(request.gasStationReceipt);
  request.gasStationReceipt = next;
  if (next.status === "exact-native-credit-received") {
    request.state = "settled";
    request.failure = undefined;
  } else if (["failed", "unexpected-discrepancy", "excess-native-credit", "insufficient-native-credit"].includes(next.status)) {
    request.state = "delivery-failed";
    request.failure = next.failure || next.statusMessage;
  } else {
    request.state = "delivery-pending";
  }
  return updateRequest(request);
}

export async function advanceGaslessRequest(idValue: unknown): Promise<GaslessStatusResponse> {
  let request = await getRequest(String(idValue || ""));
  assertActiveRequest(request);
  if (request.state === "collected") request = await submitStellarFromTreasury(request);
  if (request.state === "delivery-pending" || request.state === "stellar-submitted") request = await reconcileDelivery(request);
  return { request, config: await getGaslessConfig() };
}

export async function getGaslessStatus(idValue: unknown): Promise<GaslessStatusResponse> {
  let request = await getRequest(String(idValue || ""));
  if (request.state === "quoted") {
    const { publicClient } = clients();
    const chainNow = await readChainTimestamp(publicClient);
    if (chainNow >= Number(request.validBefore)) {
      request = await expireQuotedRequest(request, "The quote expired before customer authorization; no blockchain transaction was submitted.");
    }
  }
  if (request.state === "collection-submitted" || request.state === "collection-unknown") request = await reconcileCollection(request);
  if (request.state === "delivery-pending" || request.state === "stellar-submitted") request = await reconcileDelivery(request);
  return { request, config: await getGaslessConfig() };
}

export async function refundGaslessRequest(idValue: unknown): Promise<GaslessStatusResponse> {
  let request = await getRequest(String(idValue || ""));
  if (request.state === "refunded") return { request, config: await getGaslessConfig() };
  if (request.state !== "delivery-failed") fail("A refund is available only after delivery reconciliation records a failed or discrepant refill.");
  const { account, publicClient, walletClient } = clients();
  const before = await publicClient.readContract({ address: GASLESS_USDC, abi: USDC_ABI, functionName: "balanceOf", args: [request.customerAddress] });
  const data = encodeFunctionData({ abi: USDC_ABI, functionName: "transfer", args: [request.customerAddress, BigInt(request.chargeUnits)] });
  await publicClient.call({ account: account.address, to: GASLESS_USDC, data });
  const gas = await publicClient.estimateGas({ account: account.address, to: GASLESS_USDC, data, value: 0n });
  const relayerBalance = await publicClient.getBalance({ address: account.address });
  const gasPrice = await publicClient.getGasPrice();
  if (relayerBalance < gas * gasPrice) fail("The EVM relayer does not have enough Testnet ETH for the explicit USDC refund.");
  request.state = "refund-submitted";
  request.refundBalanceBeforeUnits = before.toString();
  await updateRequest(request);
  try {
    const hash = await walletClient.sendTransaction({ account, to: GASLESS_USDC, data, value: 0n, gas });
    request.refundTxHash = hash;
    await updateRequest(request);
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    const after = await publicClient.readContract({ address: GASLESS_USDC, abi: USDC_ABI, functionName: "balanceOf", args: [request.customerAddress] });
    request.refundBalanceAfterUnits = after.toString();
    if (receipt.status !== "success" || !parseTransfer(receipt, request.collectionAddress, request.customerAddress, BigInt(request.chargeUnits))) {
      request.state = "refund-unknown";
      request.failure = "The refund receipt did not confirm the exact USDC return; no second refund was submitted.";
      await updateRequest(request);
      fail(request.failure);
    }
    request.state = "refunded";
    request.failure = undefined;
    await updateRequest(request, null);
    return { request, config: await getGaslessConfig() };
  } catch (error) {
    if (request.refundTxHash) throw error;
    request.state = "refund-unknown";
    request.failure = "The refund submission outcome is uncertain; no second refund was submitted.";
    await updateRequest(request);
    fail(request.failure);
  }
}

export function gaslessCustomerDisplay(request: GaslessRequestRecord): { chargeUsdc: string; refillEth: string } {
  return { chargeUsdc: usdcUnits(BigInt(request.chargeUnits)), refillEth: "0.000005" };
}
