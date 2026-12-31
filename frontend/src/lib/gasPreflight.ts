export interface EvmGasProvider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
}

export type EvmGasChain = "eth-sepolia" | "base" | "arbitrum";
export type EvmGasReadiness = "ready" | "insufficient" | "unknown";

export interface EvmGasLeg {
  id: string;
  chain: EvmGasChain;
  label: string;
  provider: EvmGasProvider;
  /** Route RPC used to make multi-chain reads independent of the wallet's currently selected chain. */
  rpcUrl?: string;
  from: string;
  to: string;
  data: string;
  /** EVM legs are customer-paid by default. Relayed legs are documented but not charged to this wallet. */
  payer?: "customer" | "relayer";
  /**
   * A dependent transaction whose estimate is invalid until a preceding
   * allowance/approval transaction is confirmed. It is reported to the caller
   * but deliberately excluded from the initial RPC estimate.
   */
  deferUntilAllowance?: boolean;
  deferredReason?: string;
}

export interface EvmGasDeferredLeg {
  id: string;
  chain: EvmGasChain;
  label: string;
  reason: string;
}

export interface EvmGasLegQuote {
  id: string;
  chain: EvmGasChain;
  label: string;
  gasLimit: bigint;
  gasPriceWei: bigint;
  executionCostWei: bigint;
  l1DataFeeWei: bigint;
  estimatedCostWei: bigint;
}

export interface EvmGasChainQuote {
  chain: EvmGasChain;
  label: string;
  nativeSymbol: "ETH";
  readiness: EvmGasReadiness;
  nativeBalanceWei: bigint | null;
  gasPriceWei: bigint | null;
  estimatedCostWei: bigint | null;
  bufferedCostWei: bigint | null;
  sufficient: boolean;
  legs: EvmGasLegQuote[];
  reason?: string;
}

export interface EvmGasPreflightResult {
  checkedAt: number;
  bufferBps: number;
  /** `ok` is retained for the existing execution boundary; status is the richer UI/planner contract. */
  ok: boolean;
  status: EvmGasReadiness;
  legs: EvmGasLegQuote[];
  chains: EvmGasChainQuote[];
  errors: string[];
  deferredLegs: EvmGasDeferredLeg[];
}

export const EVM_GAS_RESERVE_BUFFER_BPS = 12_000;
export const EVM_GAS_PREFLIGHT_TIMEOUT_MS = 12_000;

export class GasPreflightCancelledError extends Error {
  constructor() {
    super("The native gas check was superseded before it completed.");
    this.name = "GasPreflightCancelledError";
  }
}

export function isGasPreflightCancellation(error: unknown): error is GasPreflightCancelledError {
  return error instanceof GasPreflightCancelledError;
}

const CHAIN_LABELS: Record<EvmGasChain, string> = {
  "eth-sepolia": "Ethereum Sepolia",
  base: "Base Sepolia",
  arbitrum: "Arbitrum Sepolia",
};
const BASE_SEPOLIA_CHAIN_ID = 84_532n;
const BASE_GAS_PRICE_ORACLE = "0x420000000000000000000000000000000000000F";
const GET_L1_FEE_SELECTOR = "49948e0e";

function parseRpcQuantity(value: unknown, label: string): bigint {
  if (typeof value !== "string" || !/^0x[0-9a-f]+$/i.test(value)) {
    throw new Error(`${label} returned an invalid JSON-RPC quantity.`);
  }
  try {
    return BigInt(value);
  } catch {
    throw new Error(`${label} returned an invalid JSON-RPC quantity.`);
  }
}

function ceilDiv(numerator: bigint, denominator: bigint): bigint {
  return (numerator + denominator - 1n) / denominator;
}

function bytesFromHex(value: string): Uint8Array {
  const clean = value.slice(2);
  if (clean.length % 2 !== 0) throw new Error("Gas preflight transaction data has an odd hex length.");
  const bytes = new Uint8Array(clean.length / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(clean.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

function bigintBytes(value: bigint): Uint8Array {
  if (value < 0n) throw new Error("Gas preflight cannot encode a negative transaction value.");
  if (value === 0n) return new Uint8Array();
  let hex = value.toString(16);
  if (hex.length % 2 !== 0) hex = `0${hex}`;
  return bytesFromHex(`0x${hex}`);
}

function rlpLengthPrefix(length: number, shortPrefix: number, longPrefix: number): Uint8Array {
  if (length < 56) return new Uint8Array([shortPrefix + length]);
  const encodedLength = bigintBytes(BigInt(length));
  return concatBytes(new Uint8Array([longPrefix + encodedLength.length]), encodedLength);
}

function rlpBytes(value: Uint8Array): Uint8Array {
  if (value.length === 1 && value[0] < 0x80) return value;
  return concatBytes(rlpLengthPrefix(value.length, 0x80, 0xb7), value);
}

function rlpList(values: Uint8Array[]): Uint8Array {
  const payload = concatBytes(...values);
  return concatBytes(rlpLengthPrefix(payload.length, 0xc0, 0xf7), payload);
}

function toHex(value: Uint8Array): string {
  return `0x${Array.from(value, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

/** Builds the unsigned EIP-1559 transaction bytes priced by the OP Stack oracle. */
function serializeBaseL1OracleTransaction(
  leg: EvmGasLeg,
  gasLimit: bigint,
  gasPriceWei: bigint,
  nonce: bigint,
): string {
  const transaction = rlpList([
    rlpBytes(bigintBytes(BASE_SEPOLIA_CHAIN_ID)),
    rlpBytes(bigintBytes(nonce)),
    rlpBytes(bigintBytes(gasPriceWei)),
    rlpBytes(bigintBytes(gasPriceWei)),
    rlpBytes(bigintBytes(gasLimit)),
    rlpBytes(bytesFromHex(leg.to)),
    rlpBytes(new Uint8Array()),
    rlpBytes(bytesFromHex(leg.data)),
    rlpList([]),
  ]);
  return toHex(concatBytes(new Uint8Array([0x02]), transaction));
}

function encodeGetL1FeeCall(transaction: string): string {
  const bytes = bytesFromHex(transaction);
  const length = bigintBytes(BigInt(bytes.length));
  const encodedLength = new Uint8Array(32);
  encodedLength.set(length, 32 - length.length);
  const offset = new Uint8Array(32);
  offset[31] = 32;
  const paddedLength = Math.ceil(bytes.length / 32) * 32;
  const paddedData = new Uint8Array(paddedLength);
  paddedData.set(bytes);
  return `0x${GET_L1_FEE_SELECTOR}${toHex(offset).slice(2)}${toHex(encodedLength).slice(2)}${toHex(paddedData).slice(2)}`;
}

function validateLeg(leg: EvmGasLeg): void {
  if (!/^0x[0-9a-f]{40}$/i.test(leg.from) || !/^0x[0-9a-f]{40}$/i.test(leg.to)) {
    throw new Error(`Gas preflight leg ${leg.id} has an invalid EVM address.`);
  }
  if (!/^0x[0-9a-f]*$/i.test(leg.data) || leg.data.length % 2 !== 0) {
    throw new Error(`Gas preflight leg ${leg.id} has invalid transaction data.`);
  }
  if (leg.payer === "relayer") {
    throw new Error(`Gas preflight leg ${leg.id} is relayer-paid and must not be charged to the customer wallet.`);
  }
}

async function requestRead(
  leg: EvmGasLeg,
  method: string,
  params: unknown[],
  parentSignal?: AbortSignal,
): Promise<unknown> {
  if (!leg.rpcUrl) return leg.provider.request({ method, params });
  if (parentSignal?.aborted) throw new GasPreflightCancelledError();
  const controller = new AbortController();
  let timedOut = false;
  const abortFromParent = () => controller.abort();
  parentSignal?.addEventListener("abort", abortFromParent, { once: true });
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, EVM_GAS_PREFLIGHT_TIMEOUT_MS);
  try {
    const response = await fetch(leg.rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`${leg.label} RPC returned HTTP ${response.status}.`);
    const payload = await response.json() as { result?: unknown; error?: { message?: string } };
    if (payload.error) throw new Error(`${leg.label} RPC ${method} failed: ${payload.error.message || "unknown error"}.`);
    if (payload.result === undefined || payload.result === null) throw new Error(`${leg.label} RPC ${method} returned no result.`);
    return payload.result;
  } catch (error) {
    if (parentSignal?.aborted) throw new GasPreflightCancelledError();
    if (timedOut || controller.signal.aborted) {
      throw new Error(`${leg.label} gas check timed out. Try the gas check again; no transaction was submitted.`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
    parentSignal?.removeEventListener("abort", abortFromParent);
  }
}

async function estimateBaseL1DataFee(
  leg: EvmGasLeg,
  gasLimit: bigint,
  gasPriceWei: bigint,
  signal?: AbortSignal,
): Promise<bigint> {
  const nonce = parseRpcQuantity(
    await requestRead(leg, "eth_getTransactionCount", [leg.from, "pending"], signal),
    `${leg.label} transaction nonce`,
  );
  const transaction = serializeBaseL1OracleTransaction(leg, gasLimit, gasPriceWei, nonce);
  return parseRpcQuantity(
    await requestRead(leg, "eth_call", [{ to: BASE_GAS_PRICE_ORACLE, data: encodeGetL1FeeCall(transaction) }, "latest"], signal),
    `${leg.label} Base L1 data fee`,
  );
}

function unknownChainQuote(chain: EvmGasChain, reason: string): EvmGasChainQuote {
  return {
    chain,
    label: CHAIN_LABELS[chain],
    nativeSymbol: "ETH",
    readiness: "unknown",
    nativeBalanceWei: null,
    gasPriceWei: null,
    estimatedCostWei: null,
    bufferedCostWei: null,
    sufficient: false,
    legs: [],
    reason,
  };
}

function resultStatus(chains: EvmGasChainQuote[]): EvmGasReadiness {
  if (chains.some((chain) => chain.readiness === "unknown")) return "unknown";
  if (chains.some((chain) => chain.readiness === "insufficient")) return "insufficient";
  return "ready";
}

/**
 * Read-only native-gas quote for every customer-paid transaction leg in an
 * exact reviewed plan. Base includes the OP Stack L1 data-fee oracle. Arbitrum
 * deliberately uses its documented `eth_estimateGas × gasPrice` result because
 * Nitro's estimate already includes L2 execution and L1 data costs; adding a
 * second L1 fee would double-count it. No wallet transaction is requested.
 */
export async function preflightEvmGas(
  legs: readonly EvmGasLeg[],
  bufferBps = EVM_GAS_RESERVE_BUFFER_BPS,
  signal?: AbortSignal,
): Promise<EvmGasPreflightResult> {
  if (!Number.isInteger(bufferBps) || bufferBps < 10_000 || bufferBps > 50_000) {
    throw new Error("The native gas reserve buffer is invalid.");
  }
  const deferredLegs = legs
    .filter((leg) => leg.deferUntilAllowance)
    .map((leg) => ({
      id: leg.id,
      chain: leg.chain,
      label: leg.label,
      reason: leg.deferredReason || "This transaction will be estimated after the exact allowance is confirmed.",
    }));
  const activeLegs = legs.filter((leg) => !leg.deferUntilAllowance);
  activeLegs.forEach(validateLeg);
  if (activeLegs.length === 0) {
    return { checkedAt: Date.now(), bufferBps, ok: true, status: "ready", legs: [], chains: [], errors: [], deferredLegs };
  }

  const grouped = new Map<EvmGasChain, EvmGasLeg[]>();
  for (const leg of activeLegs) {
    const group = grouped.get(leg.chain) || [];
    group.push(leg);
    grouped.set(leg.chain, group);
  }

  const chains: EvmGasChainQuote[] = [];
  const allLegQuotes: EvmGasLegQuote[] = [];
  const errors: string[] = [];
  for (const [chain, chainLegs] of grouped) {
    try {
      if (signal?.aborted) throw new GasPreflightCancelledError();
      const [balanceRaw, gasPriceRaw] = await Promise.all([
        requestRead(chainLegs[0], "eth_getBalance", [chainLegs[0].from, "latest"], signal),
        requestRead(chainLegs[0], "eth_gasPrice", [], signal),
      ]);
      const nativeBalanceWei = parseRpcQuantity(balanceRaw, `${CHAIN_LABELS[chain]} native balance`);
      const gasPriceWei = parseRpcQuantity(gasPriceRaw, `${CHAIN_LABELS[chain]} gas price`);
      if (gasPriceWei <= 0n) throw new Error(`${CHAIN_LABELS[chain]} returned a zero gas price.`);

      const legQuotes: EvmGasLegQuote[] = [];
      for (const leg of chainLegs) {
        const gasLimit = parseRpcQuantity(
          await requestRead(leg, "eth_estimateGas", [{ from: leg.from, to: leg.to, data: leg.data, value: "0x0" }], signal),
          `${leg.label} gas estimate`,
        );
        if (gasLimit <= 0n) throw new Error(`${leg.label} returned a zero gas estimate.`);
        const executionCostWei = gasLimit * gasPriceWei;
        const l1DataFeeWei = chain === "base"
          ? await estimateBaseL1DataFee(leg, gasLimit, gasPriceWei, signal)
          : 0n;
        const quote: EvmGasLegQuote = {
          id: leg.id,
          chain,
          label: leg.label,
          gasLimit,
          gasPriceWei,
          executionCostWei,
          l1DataFeeWei,
          estimatedCostWei: executionCostWei + l1DataFeeWei,
        };
        legQuotes.push(quote);
        allLegQuotes.push(quote);
      }
      const estimatedCostWei = legQuotes.reduce((sum, quote) => sum + quote.estimatedCostWei, 0n);
      const bufferedCostWei = ceilDiv(estimatedCostWei * BigInt(bufferBps), 10_000n);
      const sufficient = nativeBalanceWei >= bufferedCostWei;
      chains.push({
        chain,
        label: CHAIN_LABELS[chain],
        nativeSymbol: "ETH",
        readiness: sufficient ? "ready" : "insufficient",
        nativeBalanceWei,
        gasPriceWei,
        estimatedCostWei,
        bufferedCostWei,
        sufficient,
        legs: legQuotes,
      });
    } catch (error) {
      if (isGasPreflightCancellation(error)) throw error;
      const reason = error instanceof Error ? error.message : `${CHAIN_LABELS[chain]} gas preflight failed.`;
      errors.push(reason);
      chains.push(unknownChainQuote(chain, reason));
    }
  }

  const status = resultStatus(chains);
  return {
    checkedAt: Date.now(),
    bufferBps,
    ok: status === "ready",
    status,
    legs: allLegQuotes,
    chains,
    errors,
    deferredLegs,
  };
}

export function formatNativeWei(value: bigint, decimals = 12): string {
  if (value === 0n) return "0";
  const whole = value / 1_000_000_000_000_000_000n;
  const fraction = (value % 1_000_000_000_000_000_000n).toString().padStart(18, "0").slice(0, decimals);
  const formatted = `${whole.toString()}.${fraction}`.replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1");
  return formatted === "0" ? `<0.${"0".repeat(Math.max(0, decimals - 1))}1` : formatted;
}

export function assertEvmGasSufficient(result: EvmGasPreflightResult, context: string): void {
  if (result.status === "ready") return;
  if (result.status === "unknown") {
    throw new Error(`${context}: We couldn't verify network gas right now. Try the gas check again; no transaction was submitted.`);
  }
  const insufficient = result.chains
    .filter((chain) => chain.readiness === "insufficient")
    .map((chain) => `${chain.label}: ${formatNativeWei(chain.nativeBalanceWei || 0n)} ETH available, ${formatNativeWei(chain.bufferedCostWei || 0n)} ETH reserved`)
    .join("; ");
  throw new Error(`${context}: native Testnet gas is insufficient. ${insufficient} No transaction was submitted.`);
}
