import {
  Account,
  Contract,
  Transaction,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import { getAddress } from "@stellar/freighter-api";
import { keccak256, stringToHex } from "viem";
import { signWithFreighter, TESTNET_NETWORK_PASSPHRASE } from "./walletPersistence";
import { assertExecutableGasStationRoute } from "./gasStationRoutes";
import { calculateGasStationExpenditure, validatePreparedGasStationEnvelope } from "./gasStationValidation.mjs";
import type { GasStationRouteId } from "./gasStationRoutes";

export { calculateGasStationExpenditure, validateGasStationFeeBinding } from "./gasStationValidation.mjs";

export type GasStationExecutionRouteId = Extract<GasStationRouteId, "arbitrum-sepolia" | "bnb-testnet">;

export interface GasStationExecutionRoute {
  readonly id: GasStationExecutionRouteId;
  readonly sourceLabel: "Stellar Testnet";
  readonly destinationLabel: string;
  readonly nativeAsset: string;
  readonly sourceEid: 40600;
  readonly destinationEid: number;
  readonly sourceOApp: string;
  readonly destinationReceiver: string;
  readonly stellarRpcUrl: string;
  readonly horizonUrl: string;
  readonly destinationRpcUrl: string;
  readonly stellarExplorerUrl: string;
  readonly destinationExplorerUrl: string;
  readonly destinationLogLookbackBlocks: bigint;
  readonly inclusionFeeStroops: 100n;
}

const COMMON_STELLAR_ROUTE = {
  sourceLabel: "Stellar Testnet",
  sourceEid: 40600,
  sourceOApp: "CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW",
  stellarRpcUrl: "https://soroban-testnet.stellar.org",
  horizonUrl: "https://horizon-testnet.stellar.org",
  stellarExplorerUrl: "https://stellar.expert/explorer/testnet/tx",
  inclusionFeeStroops: 100n,
} as const;

export const GAS_STATION_EXECUTION_ROUTES: Readonly<Record<GasStationExecutionRouteId, GasStationExecutionRoute>> = Object.freeze({
  "arbitrum-sepolia": Object.freeze({
    ...COMMON_STELLAR_ROUTE,
    id: "arbitrum-sepolia",
    destinationLabel: "Arbitrum Sepolia",
    nativeAsset: "ETH",
    destinationEid: 40231,
    destinationReceiver: "0xac83db8225735b98fbaaefe8a4d69c66cab55bbe",
    destinationRpcUrl: "https://sepolia-rollup.arbitrum.io/rpc",
    destinationExplorerUrl: "https://sepolia.arbiscan.io/tx",
    destinationLogLookbackBlocks: 20_000n,
  }),
  "bnb-testnet": Object.freeze({
    ...COMMON_STELLAR_ROUTE,
    id: "bnb-testnet",
    destinationLabel: "BNB Chain Testnet",
    nativeAsset: "tBNB",
    destinationEid: 40102,
    destinationReceiver: "0x370915a84465069bdC3F9E506dFE3BA95353f407",
    destinationRpcUrl: "https://bsc-testnet-rpc.publicnode.com",
    destinationExplorerUrl: "https://testnet.bscscan.com/tx",
    destinationLogLookbackBlocks: 9_000n,
  }),
});

export const GAS_STATION_ROUTE = GAS_STATION_EXECUTION_ROUTES["arbitrum-sepolia"];

export const GAS_STATION_PRESETS = Object.freeze({
  emergency: 5_000_000_000_000n,
  smallReserve: 25_000_000_000_000n,
});

interface GasStationPresetSet {
  readonly emergency: bigint;
  readonly smallReserve: bigint;
}

export const GAS_STATION_PRESETS_BY_ROUTE: Readonly<Record<GasStationExecutionRouteId, GasStationPresetSet>> = Object.freeze({
  "arbitrum-sepolia": GAS_STATION_PRESETS,
  "bnb-testnet": Object.freeze({
    emergency: 5_000_000_000_000n,
    smallReserve: 10_000_000_000_000n,
  }),
});

export function getGasStationPresets(routeId: GasStationExecutionRouteId = "arbitrum-sepolia") {
  return GAS_STATION_PRESETS_BY_ROUTE[routeId];
}

export function getGasStationExecutionRoute(routeId: GasStationExecutionRouteId = "arbitrum-sepolia"): GasStationExecutionRoute {
  const route = GAS_STATION_EXECUTION_ROUTES[routeId];
  if (!route) throw new Error(`Unknown executable Gas Station route: ${routeId}`);
  return route;
}

const GAS_STATION_QUOTE_TTL_MS = 60_000;
const GAS_STATION_STORAGE_KEY = "tacenda:gas-station:state:v1";
const GAS_STATION_EVENT_TOPIC = keccak256(stringToHex("GasStationReceived(bytes32,uint32,bytes32,bytes,address)"));
const CONSUMED_GUID_SELECTOR = keccak256(stringToHex("consumedGuid(bytes32)")).slice(0, 10);

export type GasStationQuoteStatus = "ready" | "insufficient";
export type GasStationDeliveryStatus =
  | "awaiting-authorization"
  | "submitted"
  | "awaiting-delivery"
  | "exact-native-credit-received"
  | "insufficient-native-credit"
  | "excess-native-credit"
  | "failed"
  | "unexpected-discrepancy";

export interface GasStationQuote {
  routeId: GasStationExecutionRouteId;
  sourceAccount: string;
  recipient: string;
  amountWei: string;
  payloadHex: string;
  optionsHex: string;
  nativeFeeStroops: string;
  zroFeeStroops: string;
  resourceFeeStroops: string;
  inclusionFeeStroops: string;
  expectedTotalStroops: string;
  maximumAuthorizedStroops: string;
  nativeBalanceStroops: string;
  reserveStroops: string;
  availableAboveReserveStroops: string;
  latestLedger: number;
  simulationEnvelopeHash: string;
  issuedAt: number;
  expiresAt: number;
  fingerprint: string;
  status: GasStationQuoteStatus;
  preparedTransactionXdr: string;
  recipientBalanceBeforeWei: string;
  stateSummary: {
    stateChanges: number;
    ttlEntriesObserved: number;
    restorationRequired: boolean;
  };
}

export interface GasStationReceipt {
  version: 1;
  id: string;
  routeId?: GasStationExecutionRouteId;
  sourceAccount: string;
  recipient: string;
  amountWei: string;
  requestedAt: number;
  sourceTxHash?: string;
  guid?: string;
  destinationTxHash?: string;
  nativeBalanceBeforeWei?: string;
  nativeBalanceAfterWei?: string;
  nativeBalanceDeltaWei?: string;
  status: GasStationDeliveryStatus;
  statusMessage: string;
  expectedTotalStroops: string;
  maximumAuthorizedStroops: string;
  quoteFingerprint: string;
  lastCheckedAt?: number;
  failure?: string;
}

export interface GasStationState {
  active: GasStationReceipt | null;
  history: GasStationReceipt[];
}

function assertTestnetRoute(route: GasStationExecutionRoute): void {
  assertExecutableGasStationRoute(route.id);
  if (route.sourceLabel !== "Stellar Testnet") {
    throw new Error("Only Stellar Testnet gas refills are supported.");
  }
  if (route.stellarRpcUrl.includes("mainnet") || route.destinationRpcUrl.includes("mainnet") || route.destinationRpcUrl.includes("arb1")) {
    throw new Error("Mainnet gas-station execution is forbidden.");
  }
}

function assertStellarPublicAddress(address: string): void {
  decodeStellarGAddress(address);
}

function decodeStellarGAddress(address: string): Uint8Array {
  if (!/^G[A-Z2-7]{55}$/.test(address)) throw new Error("Gas Station requires a valid customer-controlled Stellar G-address.");
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const decoded: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const character of address) {
    const value = alphabet.indexOf(character);
    if (value < 0) throw new Error("Gas Station requires a valid customer-controlled Stellar G-address.");
    buffer = (buffer << 5) | value;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      decoded.push((buffer >> bits) & 0xff);
      buffer &= bits === 0 ? 0 : (1 << bits) - 1;
    }
  }
  if (decoded.length !== 35 || decoded[0] !== 0x30) throw new Error("Gas Station requires a valid customer-controlled Stellar G-address.");
  const payload = decoded.slice(0, 33);
  let crc = 0;
  for (const byte of payload) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  if (decoded[33] !== (crc & 0xff) || decoded[34] !== ((crc >> 8) & 0xff)) throw new Error("Gas Station requires a valid customer-controlled Stellar G-address.");
  return new Uint8Array(decoded.slice(1, 33));
}

function assertRecipient(address: string, route: GasStationExecutionRoute): string {
  if (!/^0x[0-9a-f]{40}$/i.test(address)) {
    throw new Error(`Enter a valid ${route.destinationLabel} EVM destination address.`);
  }
  return address.toLowerCase();
}

function assertPositiveWei(value: string): bigint {
  if (!/^\d+$/.test(value)) throw new Error("The refill amount is invalid.");
  const amount = BigInt(value);
  if (amount <= 0n || amount >= (1n << 256n)) throw new Error("The refill amount must be positive and fit uint256.");
  return amount;
}

function bytesFromHex(value: string): Uint8Array {
  const clean = value.replace(/^0x/, "");
  if (clean.length % 2 !== 0 || !/^[0-9a-f]*$/i.test(clean)) throw new Error("Gas Station produced invalid binary data.");
  const result = new Uint8Array(clean.length / 2);
  for (let index = 0; index < result.length; index += 1) {
    result[index] = Number.parseInt(clean.slice(index * 2, index * 2 + 2), 16);
  }
  return result;
}

function toHex(value: Uint8Array): string {
  return `0x${Array.from(value, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

function hexWord(value: string, index: number): string {
  const clean = value.replace(/^0x/, "");
  const word = clean.slice(index * 64, index * 64 + 64);
  if (word.length !== 64) throw new Error("Gas Station received an incomplete ABI value.");
  return word;
}

function toBigInt(value: unknown, label: string): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "string" && /^\d+$/.test(value)) return BigInt(value);
  if (typeof value === "number" && Number.isSafeInteger(value)) return BigInt(value);
  throw new Error(`${label} was not returned as a usable integer.`);
}

function feeScVal(nativeFee: bigint, zroFee: bigint): xdr.ScVal {
  return xdr.ScVal.scvMap([
    new xdr.ScMapEntry({
      key: xdr.ScVal.scvSymbol("native_fee"),
      // The deployed Stellar OApp exposes MessagingFee as i128 fields.
      // Encoding these as u128 makes quote_gas_drop succeed but traps
      // send_gas_drop in the Soroban VM before LayerZero is called.
      val: nativeToScVal(nativeFee, { type: "i128" }),
    }),
    new xdr.ScMapEntry({
      key: xdr.ScVal.scvSymbol("zro_fee"),
      val: nativeToScVal(zroFee, { type: "i128" }),
    }),
  ]);
}

function buildMessage(recipient: string, amountWei: bigint): { payloadHex: string; optionsHex: string } {
  const recipientWord = recipient.slice(2).padStart(64, "0");
  const amountWord = amountWei.toString(16).padStart(64, "0");
  return {
    payloadHex: `0x${recipientWord}${amountWord}`,
    // Caller supplies only the value-bearing lzReceive option. The deployed
    // OApp contributes its enforced 500,000 gas option exactly once.
    optionsHex: `0x000301002101${"0".repeat(32)}${amountWei.toString(16).padStart(32, "0")}`,
  };
}

function quoteOperation(route: GasStationExecutionRoute, recipient: string, amountWei: bigint): { args: xdr.ScVal[]; message: ReturnType<typeof buildMessage> } {
  const message = buildMessage(recipient, amountWei);
  return {
    message,
    args: [
      nativeToScVal(route.destinationEid, { type: "u32" }),
      nativeToScVal(bytesFromHex(message.payloadHex), { type: "bytes" }),
      nativeToScVal(bytesFromHex(message.optionsHex), { type: "bytes" }),
      nativeToScVal(false, { type: "bool" }),
    ],
  };
}

function buildSendOperation(route: GasStationExecutionRoute, sourceAccount: string, recipient: string, amountWei: bigint, nativeFee: bigint, zroFee: bigint): xdr.Operation {
  const message = buildMessage(recipient, amountWei);
  return new Contract(route.sourceOApp).call(
    "send_gas_drop",
    xdr.ScVal.scvAddress(xdr.ScAddress.scAddressTypeAccount(xdr.PublicKey.publicKeyTypeEd25519(decodeStellarGAddress(sourceAccount) as unknown as Buffer))),
    nativeToScVal(route.destinationEid, { type: "u32" }),
    nativeToScVal(bytesFromHex(message.payloadHex), { type: "bytes" }),
    nativeToScVal(bytesFromHex(message.optionsHex), { type: "bytes" }),
    feeScVal(nativeFee, zroFee),
  );
}

function diagnosticValue(value: unknown): unknown {
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Uint8Array) return toHex(value);
  if (Array.isArray(value)) return value.map(diagnosticValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, nested]) => [key, diagnosticValue(nested)]));
  }
  return value;
}

function formatSorobanDiagnostics(events: unknown): string[] {
  if (!Array.isArray(events)) return [];
  return events.map((event) => {
    try {
      const diagnostic = event as {
        event?: () => {
          body?: () => { value?: () => { topics?: () => xdr.ScVal[]; data?: () => xdr.ScVal } };
        };
        inSuccessfulContractCall?: () => boolean;
      };
      const value = diagnostic.event?.()?.body?.()?.value?.();
      if (!value?.topics || !value.data) return JSON.stringify(diagnosticValue(event));
      return JSON.stringify({
        inSuccessfulContractCall: diagnostic.inSuccessfulContractCall?.(),
        topics: value.topics().map((topic) => diagnosticValue(scValToNative(topic))),
        data: diagnosticValue(scValToNative(value.data())),
      });
    } catch {
      return JSON.stringify(diagnosticValue(event));
    }
  });
}

async function rpcSimulation(server: rpc.Server, transaction: ReturnType<TransactionBuilder["build"]>): Promise<rpc.Api.SimulateTransactionSuccessResponse> {
  const simulation = await server.simulateTransaction(transaction);
  if (rpc.Api.isSimulationError(simulation)) {
    const diagnostics = formatSorobanDiagnostics(simulation.events);
    console.error("Soroban gas-station simulation diagnostics", {
      error: simulation.error,
      diagnostics,
      events: simulation.events,
    });
    const detail = diagnostics.length > 0 ? `; diagnostics: ${diagnostics.join(" | ")}` : "";
    throw new Error(`Stellar gas-station simulation failed: ${simulation.error}${detail}`);
  }
  if (!simulation.result?.retval) throw new Error("Stellar gas-station simulation returned no contract result.");
  return simulation;
}

async function sha256(value: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  return (hash >>> 0).toString(16).padStart(64, "0");
}

async function readHorizonReserve(sourceAccount: string): Promise<{ balance: bigint; reserve: bigint; available: bigint }> {
  const [accountResponse, ledgerResponse] = await Promise.all([
    fetch(`${GAS_STATION_ROUTE.horizonUrl}/accounts/${sourceAccount}`, { cache: "no-store" }),
    // Horizon 30 no longer exposes base_reserve_in_stroops on its root
    // document. The latest closed ledger is the authoritative response that
    // carries the network's current base reserve.
    fetch(`${GAS_STATION_ROUTE.horizonUrl}/ledgers?order=desc&limit=1`, { cache: "no-store" }),
  ]);
  if (!accountResponse.ok || !ledgerResponse.ok) throw new Error("Stellar Horizon could not verify the customer XLM reserve.");
  const account = await accountResponse.json() as {
    balances?: Array<{ asset_type?: string; balance?: string }>;
    subentry_count?: number;
    num_sponsoring?: number;
    num_sponsored?: number;
  };
  const ledger = await ledgerResponse.json() as {
    _embedded?: { records?: Array<{ base_reserve_in_stroops?: number | string }> };
  };
  const native = account.balances?.find((balance) => balance.asset_type === "native")?.balance;
  if (!native || !/^\d+(?:\.\d{1,7})?$/.test(native)) throw new Error("Stellar Horizon returned no usable XLM balance.");
  const baseReserveValue = ledger._embedded?.records?.[0]?.base_reserve_in_stroops;
  if (!/^\d+$/.test(String(baseReserveValue ?? ""))) throw new Error("Stellar Testnet base reserve is unknown.");
  const [whole, fraction = ""] = native.split(".");
  const balance = BigInt(whole) * 10_000_000n + BigInt(fraction.padEnd(7, "0"));
  const baseReserve = BigInt(String(baseReserveValue));
  const subentries = BigInt(account.subentry_count || 0);
  const sponsoring = BigInt(account.num_sponsoring || 0);
  const sponsored = BigInt(account.num_sponsored || 0);
  const reserve = baseReserve * (2n + subentries + sponsoring - sponsored);
  return { balance, reserve, available: balance > reserve ? balance - reserve : 0n };
}

async function inspectSorobanState(server: rpc.Server, simulation: rpc.Api.SimulateTransactionSuccessResponse): Promise<GasStationQuote["stateSummary"]> {
  if ("restorePreamble" in simulation && simulation.restorePreamble) {
    throw new Error("This refill requires a separate Soroban restoration transaction; Gas Station stops before authorization.");
  }
  if (!Array.isArray(simulation.stateChanges)) {
    throw new Error("Soroban did not expose state changes needed to bound TTL and resource fees.");
  }
  const keys = simulation.stateChanges.map((change) => change.key).filter(Boolean);
  const ledgerEntries = keys.length > 0 ? await server.getLedgerEntries(...keys) : { entries: [] };
  let ttlEntriesObserved = 0;
  for (const entry of ledgerEntries.entries) {
    const kind = String(entry.val.switch().name).toLowerCase();
    if (kind.includes("contractdata")) {
      if (!Number.isInteger(entry.liveUntilLedgerSeq)) throw new Error("Soroban contract-data TTL is unknown; no refill was authorized.");
      ttlEntriesObserved += 1;
    }
  }
  return {
    stateChanges: simulation.stateChanges.length,
    ttlEntriesObserved,
    restorationRequired: false,
  };
}

export async function quoteGasStation(params: { sourceAccount: string; recipient: string; amountWei: string; routeId?: GasStationExecutionRouteId }): Promise<GasStationQuote> {
  const route = getGasStationExecutionRoute(params.routeId);
  assertTestnetRoute(route);
  assertStellarPublicAddress(params.sourceAccount);
  const recipient = assertRecipient(params.recipient, route);
  const amountWei = assertPositiveWei(params.amountWei);
  const server = new rpc.Server(route.stellarRpcUrl);
  const { args, message } = quoteOperation(route, recipient, amountWei);
  const readTx = new TransactionBuilder(new Account(params.sourceAccount, "0"), {
    fee: "100",
    networkPassphrase: TESTNET_NETWORK_PASSPHRASE,
  }).addOperation(new Contract(route.sourceOApp).call("quote_gas_drop", ...args)).setTimeout(30).build();
  const quoteSimulation = await rpcSimulation(server, readTx);
  const nativeQuote = scValToNative(quoteSimulation.result!.retval) as Record<string, unknown>;
  const nativeFee = toBigInt(nativeQuote.native_fee, "LayerZero native fee");
  const zroFee = toBigInt(nativeQuote.zro_fee, "LayerZero ZRO fee");
  if (zroFee !== 0n) throw new Error("This Testnet route returned a non-zero ZRO fee; execution is blocked.");

  const account = await server.getAccount(params.sourceAccount);
  const sendTx = new TransactionBuilder(account, {
    fee: "100",
    networkPassphrase: TESTNET_NETWORK_PASSPHRASE,
  }).addOperation(buildSendOperation(route, params.sourceAccount, recipient, amountWei, nativeFee, zroFee)).setTimeout(180).build();
  const sendSimulation = await rpcSimulation(server, sendTx);
  const stateSummary = await inspectSorobanState(server, sendSimulation);
  const simulatedResourceFee = toBigInt(sendSimulation.minResourceFee, "Soroban resource fee");
  const reserve = await readHorizonReserve(params.sourceAccount);
  const prepared = await server.prepareTransaction(sendTx);
  const preparedRawTransaction = (prepared as unknown as { tx: xdr.Transaction }).tx;
  const preparedResourceFee = BigInt(preparedRawTransaction.ext().sorobanData().resourceFee().toString());
  if (preparedResourceFee < simulatedResourceFee) {
    throw new Error("The prepared Soroban envelope lowered the simulated resource fee; no refill was authorized.");
  }
  const preparedTransactionFee = BigInt(preparedRawTransaction.fee().toString());
  const expenditure = calculateGasStationExpenditure({
    nativeFeeStroops: nativeFee,
    zroFeeStroops: zroFee,
    resourceFeeStroops: preparedResourceFee,
    inclusionFeeStroops: route.inclusionFeeStroops,
  });
  if (preparedTransactionFee !== preparedResourceFee + route.inclusionFeeStroops) {
    throw new Error("The prepared Soroban transaction fee could not be reconciled; no refill was authorized.");
  }
  const simulationEnvelopeHash = await sha256(prepared.toXDR());
  const recipientBalanceBefore = await readEvmBalance(route, recipient);
  const issuedAt = Date.now();
  const fingerprint = await sha256(JSON.stringify({
    sourceAccount: params.sourceAccount,
    recipient,
    amountWei: amountWei.toString(),
    payloadHex: message.payloadHex,
    optionsHex: message.optionsHex,
    nativeFee: nativeFee.toString(),
    resourceFee: preparedResourceFee.toString(),
    inclusionFee: route.inclusionFeeStroops.toString(),
    latestLedger: sendSimulation.latestLedger,
    simulationEnvelopeHash,
  }));
  return {
    routeId: route.id,
    sourceAccount: params.sourceAccount,
    recipient,
    amountWei: amountWei.toString(),
    payloadHex: message.payloadHex,
    optionsHex: message.optionsHex,
    nativeFeeStroops: nativeFee.toString(),
    zroFeeStroops: zroFee.toString(),
    resourceFeeStroops: expenditure.resourceFeeStroops.toString(),
    inclusionFeeStroops: route.inclusionFeeStroops.toString(),
    expectedTotalStroops: expenditure.totalStroops.toString(),
    maximumAuthorizedStroops: expenditure.totalStroops.toString(),
    nativeBalanceStroops: reserve.balance.toString(),
    reserveStroops: reserve.reserve.toString(),
    availableAboveReserveStroops: reserve.available.toString(),
    latestLedger: sendSimulation.latestLedger,
    simulationEnvelopeHash,
    issuedAt,
    expiresAt: issuedAt + GAS_STATION_QUOTE_TTL_MS,
    fingerprint,
    status: reserve.available >= expenditure.totalStroops ? "ready" : "insufficient",
    preparedTransactionXdr: prepared.toXDR(),
    recipientBalanceBeforeWei: recipientBalanceBefore,
    stateSummary,
  };
}

async function validateReviewedGasStationEnvelope(quote: GasStationQuote, route: GasStationExecutionRoute): Promise<Transaction> {
  const envelopeHash = await sha256(quote.preparedTransactionXdr);
  if (envelopeHash !== quote.simulationEnvelopeHash) {
    throw new Error("The reviewed Soroban envelope was altered; request a fresh quote before authorizing.");
  }
  const currentAccount = await new rpc.Server(route.stellarRpcUrl).getAccount(quote.sourceAccount);
  const validation = validatePreparedGasStationEnvelope({
    preparedTransactionXdr: quote.preparedTransactionXdr,
    quote,
    route,
    currentSequence: currentAccount.sequenceNumber(),
    networkPassphrase: TESTNET_NETWORK_PASSPHRASE,
  });
  return validation.transaction as Transaction;
}

export async function submitGasStationQuote(quote: GasStationQuote): Promise<{ sourceTxHash: string; quote: GasStationQuote }> {
  const route = getGasStationExecutionRoute(quote.routeId);
  assertTestnetRoute(route);
  if (Date.now() > quote.expiresAt) throw new Error("The Gas Station quote expired. Re-quote before authorizing.");
  if (quote.status !== "ready") throw new Error("The customer-controlled Stellar account does not have enough XLM above reserve.");
  const addressResult = await getAddress();
  const connectedAddress = addressResult?.address || "";
  if (connectedAddress !== quote.sourceAccount) throw new Error("Freighter is connected to a different Stellar account than the reviewed funding identity.");
  const reviewedTransaction = await validateReviewedGasStationEnvelope(quote, route);
  const signedXdr = await signWithFreighter(quote.preparedTransactionXdr);
  if (!signedXdr) throw new Error("Freighter did not return a signed Stellar transaction. No refill was submitted.");
  const signedTransaction = TransactionBuilder.fromXDR(signedXdr, TESTNET_NETWORK_PASSPHRASE);
  const signedRawTransaction = signedTransaction instanceof Transaction
    ? (signedTransaction as unknown as { tx: xdr.Transaction }).tx
    : null;
  const reviewedRawTransaction = (reviewedTransaction as unknown as { tx: xdr.Transaction }).tx;
  if (!signedRawTransaction || signedRawTransaction.toXDR("base64") !== reviewedRawTransaction.toXDR("base64")) {
    throw new Error("Freighter returned a transaction different from the reviewed Gas Station envelope. No refill was submitted.");
  }
  const server = new rpc.Server(route.stellarRpcUrl);
  const sent = await server.sendTransaction(signedTransaction);
  if (sent.status === "ERROR") throw new Error("Stellar rejected the Gas Station transaction. No delivery was recorded.");
  return { sourceTxHash: sent.hash, quote };
}

async function rpcCall(route: GasStationExecutionRoute, method: string, params: unknown[]): Promise<unknown> {
  const response = await fetch(route.destinationRpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`${route.destinationLabel} RPC returned HTTP ${response.status}.`);
  const body = await response.json() as { result?: unknown; error?: { message?: string } };
  if (body.error) throw new Error(`${route.destinationLabel} RPC failed: ${body.error.message || "unknown error"}.`);
  return body.result;
}

async function readEvmBalance(route: GasStationExecutionRoute, address: string): Promise<string> {
  const result = await rpcCall(route, "eth_getBalance", [address, "latest"]);
  if (typeof result !== "string" || !/^0x[0-9a-f]+$/i.test(result)) throw new Error(`${route.destinationLabel} returned no usable destination gas balance.`);
  return BigInt(result).toString();
}

function bytesToHex(value: unknown): string {
  if (value instanceof Uint8Array) return toHex(value);
  if (Array.isArray(value)) return toHex(new Uint8Array(value as number[]));
  throw new Error("Stellar did not return a GUID as bytes.");
}

function sourceGuidFromTransaction(transaction: Awaited<ReturnType<rpc.Server["getTransaction"]>>): string | null {
  const events = transaction.status === rpc.Api.GetTransactionStatus.SUCCESS
    ? transaction.events?.contractEventsXdr?.flat() || []
    : [];
  for (const event of events) {
    const body = event.body();
    if (body.switch() !== 0) continue;
    const topics = body.v0().topics().map((topic) => scValToNative(topic));
    if (topics[0] !== "gs_sent") continue;
    const data = scValToNative(body.v0().data());
    if (!Array.isArray(data) || data.length < 1) continue;
    return bytesToHex(data[0]).toLowerCase();
  }
  return null;
}

function decodeGasStationLog(log: { topics?: unknown; data?: unknown; transactionHash?: unknown }): { guid: string; recipient: string; amountWei: bigint; transactionHash: string } | null {
  const topics = Array.isArray(log.topics) ? log.topics as string[] : [];
  if (topics.length < 2 || typeof log.data !== "string" || typeof log.transactionHash !== "string") return null;
  const data = log.data;
  const offset = Number(BigInt(`0x${hexWord(data, 0)}`)) * 2;
  const clean = data.replace(/^0x/, "");
  if (offset < 0 || offset + 64 > clean.length) return null;
  const messageLength = Number(BigInt(`0x${clean.slice(offset, offset + 64)}`));
  const message = clean.slice(offset + 64, offset + 64 + messageLength * 2);
  if (message.length < 128) return null;
  return {
    guid: topics[1].toLowerCase(),
    recipient: `0x${message.slice(24, 64)}`.toLowerCase(),
    amountWei: BigInt(`0x${message.slice(64, 128)}`),
    transactionHash: log.transactionHash,
  };
}

async function readGuidConsumed(route: GasStationExecutionRoute, guid: string): Promise<boolean> {
  const result = await rpcCall(route, "eth_call", [{
    to: route.destinationReceiver,
    data: `${CONSUMED_GUID_SELECTOR}${guid.replace(/^0x/, "")}`,
  }, "latest"]);
  return typeof result === "string" && /1$/.test(result);
}

export async function inspectGasStationDelivery(receipt: GasStationReceipt): Promise<GasStationReceipt> {
  if (!receipt.sourceTxHash) return receipt;
  const route = getGasStationExecutionRoute(receipt.routeId);
  assertTestnetRoute(route);
  const server = new rpc.Server(route.stellarRpcUrl);
  const source = await server.getTransaction(receipt.sourceTxHash);
  if (source.status === rpc.Api.GetTransactionStatus.NOT_FOUND) {
    return { ...receipt, status: "submitted", statusMessage: "Submitted on Stellar; awaiting source confirmation.", lastCheckedAt: Date.now() };
  }
  if (source.status === rpc.Api.GetTransactionStatus.FAILED) {
    return { ...receipt, status: "failed", statusMessage: "The Stellar source transaction failed; no destination delivery was accepted.", failure: "Stellar source transaction failed.", lastCheckedAt: Date.now() };
  }
  const guid = receipt.guid || sourceGuidFromTransaction(source);
  if (!guid) {
    return { ...receipt, status: "unexpected-discrepancy", statusMessage: "The Stellar transaction succeeded but no Gas Station GUID event was found.", failure: "Missing gs_sent GUID event.", lastCheckedAt: Date.now() };
  }
  const latestHex = await rpcCall(route, "eth_blockNumber", []);
  if (typeof latestHex !== "string") throw new Error(`${route.destinationLabel} returned no latest block.`);
  const latest = BigInt(latestHex);
  const fromBlock = latest > route.destinationLogLookbackBlocks
    ? `0x${(latest - route.destinationLogLookbackBlocks).toString(16)}`
    : "0x0";
  const logs = await rpcCall(route, "eth_getLogs", [{ address: route.destinationReceiver, fromBlock, toBlock: "latest", topics: [GAS_STATION_EVENT_TOPIC] }]);
  const decoded = Array.isArray(logs)
    ? logs.map((log) => decodeGasStationLog(log as { topics?: unknown; data?: unknown; transactionHash?: unknown })).find((item) => item?.guid === guid.toLowerCase())
    : null;
  const base = { ...receipt, guid, lastCheckedAt: Date.now() };
  if (!decoded) return { ...base, status: "awaiting-delivery", statusMessage: `Source confirmed; awaiting the ${route.destinationLabel} receiver event. Automatic resend is disabled.` };
  const after = await readEvmBalance(route, receipt.recipient);
  const before = BigInt(receipt.nativeBalanceBeforeWei || "0");
  const afterWei = BigInt(after);
  const delta = afterWei > before ? afterWei - before : 0n;
  const consumed = await readGuidConsumed(route, guid);
  if (decoded.recipient !== receipt.recipient.toLowerCase() || decoded.amountWei !== BigInt(receipt.amountWei) || !consumed) {
    return { ...base, destinationTxHash: decoded.transactionHash, nativeBalanceAfterWei: after, nativeBalanceDeltaWei: delta.toString(), status: "unexpected-discrepancy", statusMessage: "Destination evidence does not match the reviewed recipient, amount or consumed GUID.", failure: "Unexpected delivery discrepancy." };
  }
  if (delta === BigInt(receipt.amountWei)) {
    return { ...base, destinationTxHash: decoded.transactionHash, nativeBalanceAfterWei: after, nativeBalanceDeltaWei: delta.toString(), status: "exact-native-credit-received", statusMessage: "Exact native gas delivered once; receiver event and GUID consumption verified." };
  }
  return {
    ...base,
    destinationTxHash: decoded.transactionHash,
    nativeBalanceAfterWei: after,
    nativeBalanceDeltaWei: delta.toString(),
    status: delta > BigInt(receipt.amountWei) ? "excess-native-credit" : "insufficient-native-credit",
    statusMessage: delta > BigInt(receipt.amountWei) ? "More native gas arrived than authorized; do not resend." : "The receiver event was found but the exact native balance is not visible; do not resend.",
  };
}

export function loadGasStationState(): GasStationState {
  if (typeof window === "undefined") return { active: null, history: [] };
  try {
    const parsed = JSON.parse(window.localStorage.getItem(GAS_STATION_STORAGE_KEY) || "{}") as Partial<GasStationState>;
    return { active: parsed.active || null, history: Array.isArray(parsed.history) ? parsed.history : [] };
  } catch {
    return { active: null, history: [] };
  }
}

export function saveGasStationState(state: GasStationState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(GAS_STATION_STORAGE_KEY, JSON.stringify(state));
  window.dispatchEvent(new Event("tacenda:activity-changed"));
}

export function persistGasStationReceipt(receipt: GasStationReceipt): GasStationState {
  const current = loadGasStationState();
  const completed = receipt.status === "exact-native-credit-received";
  const history = completed && !current.history.some((item) => item.id === receipt.id)
    ? [...current.history, receipt]
    : current.history;
  const state = { active: completed ? null : receipt, history };
  saveGasStationState(state);
  return state;
}

export function formatXlmStroops(value: string | bigint): string {
  const stroops = typeof value === "bigint" ? value : BigInt(value);
  const whole = stroops / 10_000_000n;
  const fraction = (stroops % 10_000_000n).toString().padStart(7, "0").replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole.toString();
}

export function formatWei(value: string | bigint, decimals = 6): string {
  const wei = typeof value === "bigint" ? value : BigInt(value);
  const whole = wei / 1_000_000_000_000_000_000n;
  const fraction = (wei % 1_000_000_000_000_000_000n).toString().padStart(18, "0").slice(0, decimals).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole.toString();
}
