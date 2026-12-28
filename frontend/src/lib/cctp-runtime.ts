"use client";

import {
  Account,
  Address,
  Contract,
  Networks,
  StrKey,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  xdr,
} from "@stellar/stellar-sdk";
import {
  ConfidentialRuntime,
  depositConfidentialUsdc,
  withdrawConfidentialUsdc,
} from "./confidentialWallet";
import { readPayoutAccount, payoutIdentityHasEnoughUsdc, type PayoutIdentity } from "./payoutIdentity";
import type { ChainClient, Signer } from "stellar-confidential-token-sdk";
import type { SppReceivingRuntime, SppRuntime } from "./spp";
import {
  normalizeSppOperationReceipt,
  sppDeposit,
  sppReceivingDeposit,
  sppSync,
  sppWithdrawToPayout,
  SPP_USDC_POOL_FEE_UNITS,
} from "./spp";
import { submitPublicContractCall } from "./smartAccountAdapter";
import {
  CCTP_EVM_TESTNET_ROUTES,
  CCTP_ATTESTATION_ESTIMATES,
  CCTP_IRIS_SANDBOX,
  CCTP_STANDARD_FINALITY,
  CCTP_STELLAR_DOMAIN,
  CCTP_STELLAR_TESTNET,
  buildEvmDepositForBurnWithHook,
  buildStellarForwarderHook,
  evmAddressToBytes32,
  feeUnitsForBps,
  fetchCctpFees,
  fetchCctpAttestationStatus,
  getDecodedCctpMessageBody,
  grossUpForBps,
  hexFromBytes,
  normalizeCctpSourceTransactionHash,
  parseAttestedAmount,
  selectCctpFeeQuote,
  waitForCctpAttestation,
} from "./cctp.mjs";
import { STELLAR_TESTNET_RPC } from "./stellar";
import { decodeFunctionData, encodeFunctionData, type Hex } from "viem";

export * from "./cctp.mjs";

export interface Eip1193Provider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
  isMetaMask?: boolean;
  providers?: Eip1193Provider[];
}

export interface EvmProviderIdentity {
  brand: "metamask" | "okx" | "unknown";
  discoveryPath: string;
  providerIndex: number | null;
  objectId: string;
  stableKey: string;
}

export interface EvmProviderSelection {
  provider: Eip1193Provider;
  identity: EvmProviderIdentity;
}

export interface EvmProviderComparison {
  reviewed: EvmProviderIdentity;
  runtime: EvmProviderIdentity;
  referenceEqual: boolean;
  stableIdentityEqual: boolean;
  brandEqual: boolean;
}

interface InjectedWindow {
  ethereum?: Eip1193Provider;
  okxwallet?: Eip1193Provider;
}

export interface CctpExecutionReceipt {
  sourceId?: string;
  sourceChain: "base" | "arbitrum" | "stellar";
  sourceTxHash: string;
  approvalTxHash?: string;
  sourceExplorerUrl: string;
  destinationTxHash?: string;
  destinationExplorerUrl?: string;
  confidentialDepositTxHash?: string;
  privateSettlementTxHash?: string;
  amountUsdc: string;
  feeUsdc: string;
  stage: "source-burned" | "settled" | "shielded";
}

export interface CctpExecutionProgress {
  stage: string;
  label: string;
  requiresWalletAuthorization: boolean;
  transactionHash?: string;
  transactionState?: EvmTransactionState;
  observationSource?: "configured-public-rpc" | "bound-injected-provider";
  observationError?: string;
  replacementOf?: string;
  approvalTxHash?: string;
  attestationStatus?: string;
  checkedAt?: number;
  lastSuccessfulCheckAt?: number | null;
  estimate?: string | null;
  error?: string;
}

export interface RuntimeFailureDetails {
  name: string;
  message: string;
  code?: string | number;
  data?: unknown;
  stage?: string;
  transactionHash?: string;
  transactionState?: EvmTransactionState;
  observationSource?: "configured-public-rpc" | "bound-injected-provider";
  observationError?: string;
}

export type EvmTransactionState =
  | "submitted"
  | "observed"
  | "pending"
  | "confirmed"
  | "reverted"
  | "unobserved";

interface EvmTransactionObservation {
  hash: string;
  state: Exclude<EvmTransactionState, "submitted">;
  source: "configured-public-rpc" | "bound-injected-provider";
  error?: string;
  replacementOf?: string;
}

interface EvmSubmissionContext {
  from: string;
  to: string;
  data: string;
  recoveryKey?: string;
  originalHash?: string;
  nonce?: bigint;
  searchFromBlock?: bigint;
  lastReplacementScanAt?: number;
}

export interface EvmTransactionRecoveryRecord {
  recoveryKey: string;
  originalHash: string;
  currentHash: string;
  replacementHash?: string;
  from: string;
  to: string;
  data: string;
  nonce?: string;
  state: EvmTransactionState;
  updatedAt: number;
}

const EVM_TRANSACTION_RECOVERY_PREFIX = "tacenda:cctp-evm-recovery:v1:";

function persistEvmTransactionRecovery(
  context: EvmSubmissionContext,
  hash: string,
  state: EvmTransactionState,
  replacementOf?: string,
): void {
  if (typeof localStorage === "undefined" || !context.recoveryKey) return;
  const record: EvmTransactionRecoveryRecord = {
    recoveryKey: context.recoveryKey,
    originalHash: context.originalHash || replacementOf || hash,
    currentHash: hash,
    ...(replacementOf ? { replacementHash: hash } : {}),
    from: context.from,
    to: context.to,
    data: context.data,
    ...(context.nonce === undefined ? {} : { nonce: context.nonce.toString() }),
    state,
    updatedAt: Date.now(),
  };
  try {
    localStorage.setItem(`${EVM_TRANSACTION_RECOVERY_PREFIX}${context.recoveryKey}`, JSON.stringify(record));
  } catch {
    // Recovery persistence is best effort; on-chain verification remains authoritative.
  }
}

export function readEvmTransactionRecovery(recoveryKey: string): EvmTransactionRecoveryRecord | null {
  if (typeof localStorage === "undefined" || !recoveryKey) return null;
  try {
    const raw = localStorage.getItem(`${EVM_TRANSACTION_RECOVERY_PREFIX}${recoveryKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as EvmTransactionRecoveryRecord;
    return parsed?.recoveryKey === recoveryKey && typeof parsed.currentHash === "string" ? parsed : null;
  } catch {
    return null;
  }
}

interface CctpSettlementRecoveryRecord {
  sourceTxHash: string;
  mintHash: string;
  depositHash?: string;
  updatedAt: number;
}

const CCTP_SETTLEMENT_RECOVERY_PREFIX = "tacenda:cctp-settlement-recovery:v1:";

function readCctpSettlementRecovery(sourceTxHash: string): CctpSettlementRecoveryRecord | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${CCTP_SETTLEMENT_RECOVERY_PREFIX}${sourceTxHash.toLowerCase()}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CctpSettlementRecoveryRecord;
    return parsed?.sourceTxHash?.toLowerCase() === sourceTxHash.toLowerCase() && typeof parsed.mintHash === "string" ? parsed : null;
  } catch {
    return null;
  }
}

function writeCctpSettlementRecovery(record: CctpSettlementRecoveryRecord): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(`${CCTP_SETTLEMENT_RECOVERY_PREFIX}${record.sourceTxHash.toLowerCase()}`, JSON.stringify(record));
  } catch {
    // Recovery persistence is best effort; on-chain checks remain authoritative.
  }
}

export interface CctpSourceBurn {
  direction: "inbound" | "outbound";
  sourceId?: string;
  sourceChain: "base" | "arbitrum" | "stellar";
  sourceTxHash: string;
  amountUsdc: string;
}

export interface EvmSourceBalanceCheck {
  walletAddress: string;
  reviewedPayerAddress?: string;
  chainIdHex: string;
  chainIdDecimal: number | null;
  usdcContract: string;
  configuredRpcUrl: string;
  provider: string;
  providerBound: boolean;
  reviewedBalanceUnits6?: string;
  reviewedBalanceType: string;
  liveBalanceUnits6: string;
  liveBalanceType: string;
  plannedDebitUnits6: string;
  reviewedBalanceUsdc: string | null;
  liveBalanceUsdc: string;
  plannedDebitUsdc: string;
  providerComparison?: EvmProviderComparison;
}

export interface EvmSourceReview {
  provider: Eip1193Provider;
  providerIdentity: EvmProviderIdentity;
  payerAddress: string;
  chainId: number;
  usdcContract: string;
  balanceUnits6: string;
  grossDebitUnits6: string;
}

interface CctpAttestationSnapshot {
  status: string;
  checkedAt: number;
  successful: boolean;
  lastSuccessfulCheckAt?: number | null;
  error?: string;
}

type CctpProgressHandler = (progress: CctpExecutionProgress) => void;

function failureRecord(error: unknown): Record<string, unknown> {
  if (error instanceof Error) {
    const candidate = error as Error & { code?: unknown; data?: unknown; reason?: unknown };
    return {
      name: error.name,
      message: error.message,
      ...(candidate.code !== undefined ? { code: candidate.code } : {}),
      ...(candidate.data !== undefined ? { data: candidate.data } : {}),
      ...(candidate.reason !== undefined ? { reason: candidate.reason } : {}),
    };
  }
  if (error && typeof error === "object") {
    const candidate = error as Record<string, unknown>;
    const record: Record<string, unknown> = {};
    for (const key of ["name", "message", "code", "data", "reason", "transactionState", "observationSource", "observationError"]) {
      if (candidate[key] !== undefined) record[key] = candidate[key];
    }
    if (Object.keys(record).length > 0) return record;
  }
  return { message: String(error) };
}

export function describeRuntimeFailure(error: unknown): RuntimeFailureDetails {
  const candidate = error && typeof error === "object" ? error as Record<string, unknown> : {};
  const providerError = candidate.providerError && typeof candidate.providerError === "object"
    ? candidate.providerError as Record<string, unknown>
    : {};
  const record = failureRecord(error);
  const message = String(record.message ?? providerError.message ?? error);
  const name = String(record.name ?? providerError.name ?? "Error");
  const code = (record.code ?? providerError.code) as string | number | undefined;
  const data = record.data ?? providerError.data;
  return {
    name,
    message,
    ...(code !== undefined ? { code } : {}),
    ...(data !== undefined ? { data } : {}),
    ...(typeof candidate.stage === "string" ? { stage: candidate.stage } : {}),
    ...(typeof candidate.transactionHash === "string" ? { transactionHash: candidate.transactionHash } : {}),
    ...(typeof candidate.transactionState === "string" ? { transactionState: candidate.transactionState as EvmTransactionState } : {}),
    ...(candidate.observationSource === "configured-public-rpc" || candidate.observationSource === "bound-injected-provider"
      ? { observationSource: candidate.observationSource }
      : {}),
    ...(typeof candidate.observationError === "string" ? { observationError: candidate.observationError } : {}),
  };
}

function evmExecutionError(stage: string, error: unknown, transactionHash?: string): Error {
  const details = describeRuntimeFailure(error);
  const context = transactionHash ? ` (${transactionHash})` : "";
  const serialized = JSON.stringify({
    name: details.name,
    message: details.message,
    ...(details.code !== undefined ? { code: details.code } : {}),
    ...(details.data !== undefined ? { data: details.data } : {}),
  });
  const wrapped = new Error(`${stage} failed${context}: ${details.message} | provider=${serialized}`);
  wrapped.name = "EvmExecutionError";
  Object.assign(wrapped, {
    stage,
    transactionHash,
    providerError: details,
    ...(details.code !== undefined ? { code: details.code } : {}),
    ...(details.data !== undefined ? { data: details.data } : {}),
    ...(details.transactionState !== undefined ? { transactionState: details.transactionState } : {}),
    ...(details.observationSource !== undefined ? { observationSource: details.observationSource } : {}),
    ...(details.observationError !== undefined ? { observationError: details.observationError } : {}),
  });
  return wrapped;
}

function emitProgress(
  onStep: ((step: string) => void) | undefined,
  onProgress: CctpProgressHandler | undefined,
  progress: CctpExecutionProgress,
): void {
  onStep?.(progress.label);
  onProgress?.(progress);
}

function attestationEstimate(
  sourceChain: "base" | "arbitrum" | "stellar",
  finalityThreshold: number = CCTP_STANDARD_FINALITY,
): string | null {
  return CCTP_ATTESTATION_ESTIMATES[sourceChain]?.[
    finalityThreshold === 1000 ? "fast" : "standard"
  ] ?? null;
}

const providerObjectIds = new WeakMap<object, string>();
let nextProviderObjectId = 1;

function providerObjectId(provider: Eip1193Provider): string {
  const object = provider as object;
  const existing = providerObjectIds.get(object);
  if (existing) return existing;
  const id = `provider-object-${nextProviderObjectId}`;
  nextProviderObjectId += 1;
  providerObjectIds.set(object, id);
  return id;
}

function providerBrand(provider: Eip1193Provider, path: string): "metamask" | "okx" | "unknown" {
  if (provider.isMetaMask) return "metamask";
  if (path === "window.okxwallet") return "okx";
  return "unknown";
}

function makeProviderSelection(
  provider: Eip1193Provider,
  discoveryPath: string,
  providerIndex: number | null,
): EvmProviderSelection {
  const brand = providerBrand(provider, discoveryPath);
  const stableKey = `${brand}:${discoveryPath}:${providerIndex ?? "direct"}`;
  return {
    provider,
    identity: {
      brand,
      discoveryPath,
      providerIndex,
      objectId: providerObjectId(provider),
      stableKey,
    },
  };
}

function discoverInjectedProvider(preferred?: "metamask" | "okx", requirePreferred = false): EvmProviderSelection {
  if (typeof window === "undefined") throw new Error("External wallet execution requires a browser wallet.");
  const injected = window as unknown as InjectedWindow;
  if (preferred === "okx" && injected.okxwallet) return makeProviderSelection(injected.okxwallet, "window.okxwallet", null);
  if (preferred === "metamask" && injected.ethereum?.providers) {
    const metaMaskIndex = injected.ethereum.providers.findIndex((item) => item.isMetaMask);
    if (metaMaskIndex >= 0) return makeProviderSelection(injected.ethereum.providers[metaMaskIndex], "window.ethereum.providers", metaMaskIndex);
  }
  if (preferred === "metamask" && injected.ethereum?.isMetaMask) {
    return makeProviderSelection(injected.ethereum, "window.ethereum", null);
  }
  if (requirePreferred) {
    throw new Error(`The reviewed ${preferred ?? "EVM"} provider is no longer available; recalculate and explicitly review the payment again; no approval or burn was submitted.`);
  }
  const provider = injected.okxwallet || injected.ethereum;
  if (!provider?.request) throw new Error("Install MetaMask or OKX Wallet to authorize the external-chain leg.");
  return makeProviderSelection(provider, injected.okxwallet ? "window.okxwallet" : "window.ethereum", null);
}

export function selectEvmProvider(preferred: "metamask" | "okx" = "metamask"): EvmProviderSelection {
  return discoverInjectedProvider(preferred, true);
}

function getInjectedProvider(preferred?: "metamask" | "okx"): Eip1193Provider {
  return discoverInjectedProvider(preferred).provider;
}

function compareEvmProviders(reviewed: EvmSourceReview, runtime: EvmProviderSelection): EvmProviderComparison {
  return {
    reviewed: reviewed.providerIdentity,
    runtime: runtime.identity,
    referenceEqual: runtime.provider === reviewed.provider,
    stableIdentityEqual: runtime.identity.stableKey === reviewed.providerIdentity.stableKey,
    brandEqual: runtime.identity.brand === reviewed.providerIdentity.brand,
  };
}

function hexToBytes(value: string): Uint8Array {
  const clean = value.replace(/^0x/i, "");
  if (!/^[0-9a-f]+$/i.test(clean) || clean.length % 2 !== 0) {
    throw new Error("Circle returned malformed message bytes.");
  }
  const bytes = new Uint8Array(clean.length / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(clean.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

function scvBytes(bytes: Uint8Array): xdr.ScVal {
  // SDK 14's declaration uses Buffer here; the browser XDR encoder accepts the
  // same Uint8Array byte representation without introducing a Node polyfill.
  return xdr.ScVal.scvBytes(bytes as never);
}

function parseDecimalUnits(value: string, decimals: number): bigint {
  const normalized = value.trim();
  if (!/^\d+(\.\d+)?$/.test(normalized)) throw new Error("Enter a valid positive USDC amount.");
  const [whole, fraction = ""] = normalized.split(".");
  if (fraction.length > decimals) throw new Error(`USDC supports at most ${decimals} decimal places on this route.`);
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(fraction.padEnd(decimals, "0") || "0");
}

function formatSixDecimalUnits(units: bigint): string {
  const whole = units / 1_000_000n;
  const fraction = (units % 1_000_000n).toString().padStart(6, "0");
  return `${whole}.${fraction}`;
}

function formatSevenDecimalUnits(units: bigint): string {
  const whole = units / 10_000_000n;
  const fraction = (units % 10_000_000n).toString().padStart(7, "0");
  return `${whole}.${fraction}`;
}

const HORIZON_TESTNET = "https://horizon-testnet.stellar.org";

function chainIdHex(chainId: number): string {
  return `0x${chainId.toString(16)}`;
}

async function switchEvmChain(provider: Eip1193Provider, chainId: number): Promise<void> {
  await provider.request({
    method: "wallet_switchEthereumChain",
    params: [{ chainId: chainIdHex(chainId) }],
  });
}

async function requestEvmAccount(provider: Eip1193Provider): Promise<string> {
  const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
  const account = accounts?.[0];
  if (!account || !/^0x[0-9a-f]{40}$/i.test(account)) throw new Error("The external wallet did not provide a valid EVM address.");
  return account;
}

async function requestReviewedEvmAccount(provider: Eip1193Provider, reviewedPayerAddress: string): Promise<string> {
  // Read the already-selected account first so a reviewed execution does not
  // reopen a wallet connection prompt. Request access only when no account is
  // exposed yet.
  let accounts = await provider.request({ method: "eth_accounts" }) as unknown;
  if (!Array.isArray(accounts) || !accounts[0]) {
    accounts = await provider.request({ method: "eth_requestAccounts" }) as unknown;
  }
  const available = Array.isArray(accounts) ? accounts.map((account) => String(account)) : [];
  const selected = available[0];
  if (!selected || !/^0x[0-9a-f]{40}$/i.test(selected) || selected.toLowerCase() !== reviewedPayerAddress.toLowerCase()) {
    throw new Error(`The reviewed EVM payer ${reviewedPayerAddress} is not the selected account from the bound provider; no approval or burn was submitted.`);
  }
  return selected;
}

async function assertReviewedEvmContext(
  provider: Eip1193Provider,
  reviewedSource: EvmSourceReview,
  route: EvmTestnetRoute,
): Promise<void> {
  const accounts = await provider.request({ method: "eth_accounts" });
  const selected = Array.isArray(accounts) ? String(accounts[0] ?? "") : "";
  if (selected.toLowerCase() !== reviewedSource.payerAddress.toLowerCase()) {
    throw new Error(`The reviewed EVM payer ${reviewedSource.payerAddress} changed before authorization; no approval or burn was submitted.`);
  }
  const chainIdResult = await provider.request({ method: "eth_chainId" });
  let chainId: number | null = null;
  try {
    chainId = Number(BigInt(String(chainIdResult)));
  } catch {
    chainId = null;
  }
  if (chainId !== route.chainId) {
    throw new Error("The EVM network changed after review; recalculate and explicitly review the payment again; no approval or burn was submitted.");
  }
}

async function sendEvmTransaction(
  provider: Eip1193Provider,
  from: string,
  to: string,
  data: string,
  stage: "CCTP approval" | "CCTP burn",
  publicRpcUrl: string,
  onSubmitted?: (hash: string) => void,
  onObservation?: (observation: EvmTransactionObservation) => void,
  recoveryKey?: string,
): Promise<string> {
  const submissionContext = await captureEvmSubmissionContext(provider, publicRpcUrl, from, to, data, recoveryKey);
  let hash: unknown;
  try {
    hash = await provider.request({
      method: "eth_sendTransaction",
      params: [{ from, to, data, value: "0x0" }],
    });
  } catch (error) {
    throw evmExecutionError(`${stage} submission`, error);
  }
  if (typeof hash !== "string" || !/^0x[0-9a-f]{64}$/i.test(hash)) {
    throw evmExecutionError(`${stage} submission`, new Error("The wallet returned no valid transaction hash."));
  }
  submissionContext.originalHash = hash;
  persistEvmTransactionRecovery(submissionContext, hash, "submitted");
  onSubmitted?.(hash);
  await enrichEvmSubmissionContext(provider, publicRpcUrl, hash, submissionContext);
  try {
    return await waitForEvmReceipt(provider, publicRpcUrl, hash, submissionContext, onObservation);
  } catch (error) {
    const failureHash = error && typeof error === "object" && typeof (error as { transactionHash?: unknown }).transactionHash === "string"
      ? (error as { transactionHash: string }).transactionHash
      : hash;
    throw evmExecutionError(`${stage} receipt polling`, error, failureHash);
  }
}

async function readPublicEvmRpc(rpcUrl: string, method: string, params: unknown[]): Promise<unknown> {
  const response = await fetch(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!response.ok) throw new Error(`Configured public RPC returned HTTP ${response.status}.`);
  const payload = await response.json() as { result?: unknown; error?: { message?: unknown } };
  if (payload.error) throw new Error(typeof payload.error.message === "string" ? payload.error.message : "Configured public RPC returned an error.");
  return payload.result;
}

function transactionObservationError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function captureEvmSubmissionContext(
  provider: Eip1193Provider,
  publicRpcUrl: string,
  from: string,
  to: string,
  data: string,
  recoveryKey?: string,
): Promise<EvmSubmissionContext> {
  const context: EvmSubmissionContext = { from, to, data, recoveryKey };
  try {
    const nonce = await provider.request({ method: "eth_getTransactionCount", params: [from, "pending"] });
    context.nonce = BigInt(String(nonce));
  } catch (error) {
    console.info("[Tacenda][EVM] replacement recovery could not capture the pending nonce", {
      from,
      to,
      error: transactionObservationError(error),
    });
  }
  try {
    const block = await readPublicEvmRpc(publicRpcUrl, "eth_blockNumber", []);
    context.searchFromBlock = BigInt(String(block));
  } catch (error) {
    console.info("[Tacenda][EVM] replacement recovery could not capture the public block anchor", {
      from,
      to,
      error: transactionObservationError(error),
    });
  }
  return context;
}

async function enrichEvmSubmissionContext(
  provider: Eip1193Provider,
  publicRpcUrl: string,
  hash: string,
  context: EvmSubmissionContext,
): Promise<void> {
  const candidates: unknown[] = [];
  try {
    candidates.push(await readPublicEvmRpc(publicRpcUrl, "eth_getTransactionByHash", [hash]));
  } catch {
    // The bound provider remains the second observer for context capture.
  }
  try {
    candidates.push(await provider.request({ method: "eth_getTransactionByHash", params: [hash] }));
  } catch {
    // Keep the pre-submission nonce capture if the wallet does not expose the pending transaction.
  }
  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== "object") continue;
    const transaction = candidate as { from?: unknown; to?: unknown; input?: unknown; nonce?: unknown };
    if (typeof transaction.from !== "string" || transaction.from.toLowerCase() !== context.from.toLowerCase()) continue;
    if (typeof transaction.to !== "string" || transaction.to.toLowerCase() !== context.to.toLowerCase()) continue;
    if (typeof transaction.input !== "string" || transaction.input.toLowerCase() !== context.data.toLowerCase()) continue;
    if (transaction.nonce !== undefined) context.nonce = BigInt(String(transaction.nonce));
    persistEvmTransactionRecovery(context, hash, "submitted");
    return;
  }
}

function hexQuantity(value: bigint): string {
  return `0x${value.toString(16)}`;
}

async function findReplacementTransaction(
  publicRpcUrl: string,
  originalHash: string,
  context: EvmSubmissionContext,
): Promise<string | undefined> {
  if (context.nonce === undefined || context.searchFromBlock === undefined) return undefined;
  const latest = BigInt(String(await readPublicEvmRpc(publicRpcUrl, "eth_blockNumber", [])));
  const minimumStart = latest > 128n ? latest - 128n : 0n;
  // The pre-send anchor is only an optimization hint. A delayed browser can
  // observe a replacement after the anchor has advanced past its block, so
  // always retain a bounded recent window for recovery.
  const start = minimumStart;
  for (let blockNumber = start; blockNumber <= latest; blockNumber += 1n) {
    const block = await readPublicEvmRpc(publicRpcUrl, "eth_getBlockByNumber", [hexQuantity(blockNumber), true]) as {
      transactions?: Array<{ hash?: unknown; from?: unknown; to?: unknown; nonce?: unknown; input?: unknown }>;
    } | null;
    for (const transaction of block?.transactions ?? []) {
      if (
        typeof transaction.hash === "string" && transaction.hash.toLowerCase() !== originalHash.toLowerCase() &&
        typeof transaction.from === "string" && transaction.from.toLowerCase() === context.from.toLowerCase() &&
        typeof transaction.to === "string" && transaction.to.toLowerCase() === context.to.toLowerCase() &&
        transaction.nonce !== undefined && BigInt(String(transaction.nonce)) === context.nonce &&
        typeof transaction.input === "string" && transaction.input.toLowerCase() === context.data.toLowerCase()
      ) {
        return transaction.hash;
      }
    }
  }
  return undefined;
}

function throwTransactionObservationFailure(
  hash: string,
  state: Exclude<EvmTransactionState, "submitted">,
  source: "configured-public-rpc" | "bound-injected-provider",
  error?: string,
): never {
  const label = state === "unobserved"
    ? "was submitted but remains unobserved by both transaction observers"
    : state === "pending"
      ? "was observed by the network but remains pending"
      : state === "reverted"
        ? "was observed but reverted on-chain"
        : "was not confirmed before timeout";
  const failure = new Error(`The external transaction ${label} (${hash}).`);
  Object.assign(failure, {
    transactionHash: hash,
    transactionState: state,
    observationSource: source,
    ...(error ? { observationError: error } : {}),
  });
  throw failure;
}

async function waitForEvmReceipt(
  provider: Eip1193Provider,
  publicRpcUrl: string,
  hash: string,
  submissionContext: EvmSubmissionContext,
  onObservation?: (observation: EvmTransactionObservation) => void,
): Promise<string> {
  const deadline = Date.now() + 180_000;
  let trackedHash = hash;
  let lastState: Exclude<EvmTransactionState, "submitted"> = "unobserved";
  let lastSource: "configured-public-rpc" | "bound-injected-provider" = "configured-public-rpc";
  let lastError: string | undefined;
  let observed = false;
  const observe = (observation: EvmTransactionObservation): void => {
    persistEvmTransactionRecovery(
      submissionContext,
      observation.hash,
      observation.state,
      observation.replacementOf,
    );
    onObservation?.(observation);
  };
  while (Date.now() < deadline) {
    let publicReceipt: { status?: string } | null = null;
    let publicTransaction: unknown = null;
    let publicReverted = false;
    try {
      publicReceipt = await readPublicEvmRpc(publicRpcUrl, "eth_getTransactionReceipt", [trackedHash]) as { status?: string } | null;
      if (publicReceipt) {
        const state = publicReceipt.status === "0x0" ? "reverted" : "confirmed";
        const observation = { hash: trackedHash, state, source: "configured-public-rpc" } satisfies EvmTransactionObservation;
        observe(observation);
        if (state === "reverted") {
          lastState = state;
          lastSource = observation.source;
          publicReverted = true;
        }
        if (!publicReverted) return trackedHash;
      } else {
        publicTransaction = await readPublicEvmRpc(publicRpcUrl, "eth_getTransactionByHash", [trackedHash]);
        if (publicTransaction) {
          observed = true;
          lastState = "pending";
          lastSource = "configured-public-rpc";
          lastError = undefined;
          observe({ hash: trackedHash, state: "observed", source: "configured-public-rpc" });
        }
      }
    } catch (error) {
      lastError = transactionObservationError(error);
    }
    if (publicReverted) throwTransactionObservationFailure(trackedHash, lastState, lastSource, lastError);

    if (!publicReceipt) {
      let shouldSearchForReplacement = !publicTransaction;
      if (publicTransaction && submissionContext.nonce !== undefined) {
        try {
          const latestSenderNonce = BigInt(String(await readPublicEvmRpc(
            publicRpcUrl,
            "eth_getTransactionCount",
            [submissionContext.from, "latest"],
          )));
          shouldSearchForReplacement = latestSenderNonce > submissionContext.nonce;
        } catch (error) {
          lastError = transactionObservationError(error);
          shouldSearchForReplacement = true;
        }
      }
      if (shouldSearchForReplacement && (submissionContext.lastReplacementScanAt === undefined || Date.now() - submissionContext.lastReplacementScanAt >= 2000)) {
        submissionContext.lastReplacementScanAt = Date.now();
      try {
        const replacementHash = await findReplacementTransaction(publicRpcUrl, trackedHash, submissionContext);
        if (replacementHash) {
          trackedHash = replacementHash;
          observed = true;
          lastState = "pending";
          lastSource = "configured-public-rpc";
          lastError = undefined;
          observe({
            hash: replacementHash,
            state: "observed",
            source: "configured-public-rpc",
            replacementOf: hash,
          });
          continue;
        }
      } catch (error) {
        lastError = `${lastError ? `${lastError}; ` : ""}${transactionObservationError(error)}`;
      }
      }
    }
    if (!publicReceipt && !publicTransaction) {
      let injectedReverted = false;
      try {
        const injectedReceipt = await provider.request({ method: "eth_getTransactionReceipt", params: [trackedHash] }) as { status?: string } | null;
        if (injectedReceipt) {
          const state = injectedReceipt.status === "0x0" ? "reverted" : "confirmed";
          const observation = { hash: trackedHash, state, source: "bound-injected-provider" } satisfies EvmTransactionObservation;
          observe(observation);
          if (state === "reverted") {
            lastState = state;
            lastSource = observation.source;
            injectedReverted = true;
          }
          if (!injectedReverted) return trackedHash;
        } else {
          const injectedTransaction = await provider.request({ method: "eth_getTransactionByHash", params: [trackedHash] });
          if (injectedTransaction) {
            observed = true;
            lastState = "pending";
            lastSource = "bound-injected-provider";
            observe({ hash: trackedHash, state: "observed", source: "bound-injected-provider" });
          } else if (!observed) {
            lastState = "unobserved";
            lastSource = "bound-injected-provider";
            observe({ hash: trackedHash, state: "unobserved", source: "bound-injected-provider", error: lastError });
          } else {
            lastState = "pending";
            observe({ hash: trackedHash, state: "pending", source: lastSource, error: lastError });
          }
        }
      } catch (error) {
        lastState = "unobserved";
        lastSource = "bound-injected-provider";
        lastError = `${lastError ? `${lastError}; ` : ""}${transactionObservationError(error)}`;
        observe({ hash: trackedHash, state: "unobserved", source: "bound-injected-provider", error: lastError });
      }
      if (injectedReverted) throwTransactionObservationFailure(trackedHash, lastState, lastSource, lastError);
    }
    if (lastState === "pending") {
      observe({ hash: trackedHash, state: "pending", source: lastSource });
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throwTransactionObservationFailure(trackedHash, lastState, lastSource, lastError);
}

async function readEvmAllowance(
  provider: Eip1193Provider,
  token: string,
  owner: string,
  spender: string,
): Promise<bigint> {
  if (!/^0x[0-9a-f]{40}$/i.test(token) || !/^0x[0-9a-f]{40}$/i.test(owner) || !/^0x[0-9a-f]{40}$/i.test(spender)) {
    throw new Error("The USDC allowance query contains an invalid address.");
  }
  const result = await provider.request({
    method: "eth_call",
    params: [{
      to: token,
      data: `0xdd62ed3e${owner.slice(2).padStart(64, "0")}${spender.slice(2).padStart(64, "0")}`,
    }, "latest"],
  });
  if (typeof result !== "string" || !/^0x[0-9a-f]+$/i.test(result)) {
    throw new Error("The wallet returned no usable USDC allowance.");
  }
  return BigInt(result);
}

async function readEvmBalance(
  provider: Eip1193Provider,
  token: string,
  owner: string,
): Promise<bigint> {
  if (!/^0x[0-9a-f]{40}$/i.test(token) || !/^0x[0-9a-f]{40}$/i.test(owner)) {
    throw new Error("The USDC balance query contains an invalid address.");
  }
  const result = await provider.request({
    method: "eth_call",
    params: [{
      to: token,
      data: `0x70a08231${owner.slice(2).padStart(64, "0")}`,
    }, "latest"],
  });
  if (typeof result !== "string" || !/^0x[0-9a-f]+$/i.test(result)) {
    throw new Error("The wallet returned no usable USDC balance.");
  }
  return BigInt(result);
}

/**
 * Validate a reviewed EVM source without opening Stellar/OPFS state.
 *
 * Receiving-request validation is deliberately a payer/network/balance
 * check.  SPP session construction and synchronization belong to the later
 * financial execution boundary, after the user has passed this check and is
 * ready to authorize a transaction.
 */
export async function validateReviewedEvmSource(params: {
  sourceChain: "base" | "arbitrum";
  amountUsdc: string;
  approvedGrossAmountUsdc?: string;
  approvedMaximumGrossAmountUsdc?: string;
  approvedBalanceUnits6?: string;
  approvedFeeBps?: string;
  reviewedSource: EvmSourceReview;
  walletProvider?: "metamask" | "okx";
  onProviderCheck?: (comparison: EvmProviderComparison) => void;
  onBalanceCheck?: (check: EvmSourceBalanceCheck) => void;
  onBalanceValidated?: (check: EvmSourceBalanceCheck) => void;
}): Promise<EvmSourceBalanceCheck> {
  const route = CCTP_EVM_TESTNET_ROUTES[params.sourceChain];
  const runtimeSelection = discoverInjectedProvider(params.walletProvider, true);
  const providerComparison = compareEvmProviders(params.reviewedSource, runtimeSelection);
  params.onProviderCheck?.(providerComparison);
  if (!providerComparison.stableIdentityEqual || !providerComparison.brandEqual) {
    throw new Error(`The injected EVM provider changed after review; recalculate and explicitly review the payment again; no approval or burn was submitted. Provider comparison: ${JSON.stringify(providerComparison)}`);
  }

  const provider = params.reviewedSource.provider;
  if (params.reviewedSource.chainId !== route.chainId) {
    throw new Error("The reviewed EVM network does not match the selected source route; recalculate and explicitly review the payment again; no approval or burn was submitted.");
  }
  if (params.reviewedSource.usdcContract.toLowerCase() !== route.usdc.toLowerCase()) {
    throw new Error("The reviewed USDC contract does not match the selected source route; recalculate and explicitly review the payment again; no approval or burn was submitted.");
  }

  const from = await requestReviewedEvmAccount(provider, params.reviewedSource.payerAddress);
  const providerChainIdBeforeQuote = await provider.request({ method: "eth_chainId" });
  const chainIdBeforeQuoteHex = typeof providerChainIdBeforeQuote === "string" ? providerChainIdBeforeQuote : String(providerChainIdBeforeQuote);
  let chainIdBeforeQuote: number | null = null;
  try {
    chainIdBeforeQuote = Number(BigInt(chainIdBeforeQuoteHex));
  } catch {
    chainIdBeforeQuote = null;
  }
  if (chainIdBeforeQuote !== params.reviewedSource.chainId) {
    throw new Error("The EVM network changed after review; recalculate and explicitly review the payment again; no approval or burn was submitted.");
  }

  const targetUnits6 = parseDecimalUnits(params.amountUsdc, 6);
  const quote = await quoteInboundFee(route.domain, CCTP_STELLAR_DOMAIN);
  if (params.approvedFeeBps !== undefined) {
    const reviewedRate = feeUnitsForBps(1_000_000_000n, params.approvedFeeBps);
    const liveRate = feeUnitsForBps(1_000_000_000n, quote.minimumFeeBps);
    if (reviewedRate !== liveRate) {
      throw new Error("The live CCTP source fee quote changed after review. Recalculate and explicitly review the payment again.");
    }
  }

  const burnUnits6 = params.approvedGrossAmountUsdc
    ? parseDecimalUnits(params.approvedGrossAmountUsdc, 6)
    : grossUpForBps(targetUnits6, quote.minimumFeeBps);
  if (params.approvedBalanceUnits6 !== undefined && params.approvedBalanceUnits6 !== params.reviewedSource.balanceUnits6) {
    throw new Error("The reviewed EVM balance binding changed before validation; recalculate and explicitly review the payment again; no approval or burn was submitted.");
  }
  if (params.approvedGrossAmountUsdc === undefined || burnUnits6.toString() !== params.reviewedSource.grossDebitUnits6) {
    throw new Error("The reviewed EVM debit binding changed before validation; recalculate and explicitly review the payment again; no approval or burn was submitted.");
  }
  const maximumGrossUnits6 = params.approvedMaximumGrossAmountUsdc
    ? parseDecimalUnits(params.approvedMaximumGrossAmountUsdc, 6)
    : null;
  if (maximumGrossUnits6 !== null && burnUnits6 > maximumGrossUnits6) {
    throw new Error(`The approved CCTP debit (${burnUnits6.toString()} units) exceeds the reviewed utilization ceiling (${maximumGrossUnits6.toString()} units); no burn was submitted.`);
  }
  const expectedNetUnits6 = burnUnits6 - feeUnitsForBps(burnUnits6, quote.minimumFeeBps);
  if (params.approvedGrossAmountUsdc && expectedNetUnits6 !== targetUnits6) {
    throw new Error("The reviewed gross debit no longer produces the reviewed net source contribution; no burn was submitted.");
  }

  const currentBalance = await readEvmBalance(provider, route.usdc, from);
  const providerChainId = await provider.request({ method: "eth_chainId" });
  const chainIdHex = typeof providerChainId === "string" ? providerChainId : String(providerChainId);
  let chainIdDecimal: number | null = null;
  try {
    chainIdDecimal = Number(BigInt(chainIdHex));
  } catch {
    chainIdDecimal = null;
  }
  const balanceCheck: EvmSourceBalanceCheck = {
    walletAddress: from,
    chainIdHex,
    chainIdDecimal,
    usdcContract: route.usdc,
    configuredRpcUrl: route.rpcUrl,
    provider: "bound reviewed EIP-1193 provider",
    providerBound: true,
    reviewedPayerAddress: params.reviewedSource.payerAddress,
    providerComparison,
    reviewedBalanceUnits6: params.approvedBalanceUnits6 ?? params.reviewedSource.balanceUnits6,
    reviewedBalanceType: typeof (params.approvedBalanceUnits6 ?? params.reviewedSource.balanceUnits6),
    liveBalanceUnits6: currentBalance.toString(),
    liveBalanceType: typeof currentBalance,
    plannedDebitUnits6: burnUnits6.toString(),
    reviewedBalanceUsdc: formatSixDecimalUnits(BigInt(params.approvedBalanceUnits6 ?? params.reviewedSource.balanceUnits6)),
    liveBalanceUsdc: formatSixDecimalUnits(currentBalance),
    plannedDebitUsdc: formatSixDecimalUnits(burnUnits6),
  };
  params.onBalanceCheck?.(balanceCheck);
  if (currentBalance.toString() !== (params.approvedBalanceUnits6 ?? params.reviewedSource.balanceUnits6)) {
    throw new Error("The live source balance changed after review. Recalculate and explicitly review the payment again; no burn was submitted.");
  }
  if (currentBalance < burnUnits6) {
    throw new Error(`The live USDC balance (${currentBalance.toString()} units) is below the approved CCTP debit (${burnUnits6.toString()} units); no approval or burn was submitted.`);
  }
  await assertReviewedEvmContext(provider, params.reviewedSource, route);
  params.onBalanceValidated?.(balanceCheck);
  return balanceCheck;
}

const USED_NONCES_ABI = [{
  type: "function",
  name: "usedNonces",
  stateMutability: "view",
  inputs: [{ name: "nonce", type: "bytes32" }],
  outputs: [{ name: "used", type: "bool" }],
}] as const;

const RECEIVE_MESSAGE_ABI = [{
  type: "function",
  name: "receiveMessage",
  stateMutability: "nonpayable",
  inputs: [
    { name: "message", type: "bytes" },
    { name: "attestation", type: "bytes" },
  ],
  outputs: [],
}] as const;

const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

type EvmRpcLog = { address?: unknown; topics?: unknown; data?: unknown };
type EvmTestnetRoute = (typeof CCTP_EVM_TESTNET_ROUTES)[keyof typeof CCTP_EVM_TESTNET_ROUTES];

async function readEvmRpc(route: EvmTestnetRoute, method: string, params: unknown[]): Promise<unknown> {
  const response = await fetch(route.rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!response.ok) throw new Error("The destination chain could not verify the completed settlement.");
  const result = await response.json() as { result?: unknown; error?: unknown };
  if (result.error || result.result === undefined) throw new Error("The destination chain returned no usable settlement evidence.");
  return result.result;
}

async function destinationNonceUsed(destinationChain: "base" | "arbitrum", message: string): Promise<boolean> {
  const route = CCTP_EVM_TESTNET_ROUTES[destinationChain];
  const clean = message.replace(/^0x/i, "");
  const nonce = `0x${clean.slice(24, 88)}` as Hex;
  if (!/^0x[0-9a-f]{64}$/i.test(nonce)) throw new Error("The attested CCTP message has no valid destination nonce.");
  const response = await fetch(route.rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_call",
      params: [{
        to: route.messageTransmitter.toLowerCase(),
        data: encodeFunctionData({ abi: USED_NONCES_ABI, functionName: "usedNonces", args: [nonce] }),
      }, "latest"],
    }),
  });
  if (!response.ok) throw new Error("The destination chain could not verify whether the CCTP nonce was consumed.");
  const result = await response.json() as { result?: unknown; error?: unknown };
  if (result.error || typeof result.result !== "string" || !/^0x[0-9a-f]+$/i.test(result.result)) {
    throw new Error("The destination chain returned no usable CCTP nonce state.");
  }
  return BigInt(result.result) !== 0n;
}

export async function verifyCompletedDestinationSettlement(params: {
  destinationChain: "base" | "arbitrum";
  transactionHash: string;
  merchantAddress: string;
  amountUsdc: string;
}): Promise<{ transactionHash: string; merchantAddress: string; amountUsdc: string; nonceKey: string }> {
  if (!/^0x[0-9a-f]{64}$/i.test(params.transactionHash)) throw new Error("The completed destination transaction hash is invalid.");
  if (!/^0x[0-9a-f]{40}$/i.test(params.merchantAddress)) throw new Error("The completed settlement merchant address is invalid.");
  const route = CCTP_EVM_TESTNET_ROUTES[params.destinationChain];
  const transaction = await readEvmRpc(route, "eth_getTransactionByHash", [params.transactionHash]) as {
    to?: unknown;
    input?: unknown;
  } | null;
  if (!transaction || typeof transaction.to !== "string" || transaction.to.toLowerCase() !== route.messageTransmitter.toLowerCase()) {
    throw new Error("The completed destination transaction is not a Circle MessageTransmitter call.");
  }
  if (typeof transaction.input !== "string" || !transaction.input.startsWith("0x57ecfd28")) {
    throw new Error("The completed destination transaction does not call receiveMessage.");
  }
  const decoded = decodeFunctionData({ abi: RECEIVE_MESSAGE_ABI, data: transaction.input as Hex });
  const message = decoded.args[0];
  const messageBytes = message.slice(2);
  if (messageBytes.length < 24) throw new Error("The completed CCTP message is too short to verify.");
  const sourceDomain = Number.parseInt(messageBytes.slice(8, 16), 16);
  const destinationDomain = Number.parseInt(messageBytes.slice(16, 24), 16);
  if (sourceDomain !== CCTP_STELLAR_DOMAIN || destinationDomain !== route.domain) {
    throw new Error("The completed CCTP message domains do not match the Stellar-to-destination route.");
  }
  const nonceKey = `0x${messageBytes.slice(24, 88)}`;
  const receipt = await readEvmRpc(route, "eth_getTransactionReceipt", [params.transactionHash]) as {
    status?: unknown;
    logs?: unknown;
  } | null;
  if (!receipt || receipt.status !== "0x1" || !Array.isArray(receipt.logs)) {
    throw new Error("The completed destination transaction has no successful receipt.");
  }
  const expectedMerchant = params.merchantAddress.toLowerCase();
  const expectedAmount = parseDecimalUnits(params.amountUsdc, 6);
  const transfer = (receipt.logs as EvmRpcLog[]).find((log) => {
    if (typeof log.address !== "string" || log.address.toLowerCase() !== route.usdc.toLowerCase()) return false;
    if (!Array.isArray(log.topics) || log.topics.length < 3 || log.topics[0] !== TRANSFER_TOPIC) return false;
    const recipient = `0x${String(log.topics[2]).slice(-40)}`.toLowerCase();
    return recipient === expectedMerchant;
  });
  if (!transfer || typeof transfer.data !== "string" || !/^0x[0-9a-f]+$/i.test(transfer.data)) {
    throw new Error("The completed destination receipt contains no USDC transfer to the intended merchant.");
  }
  const receivedUnits = BigInt(transfer.data);
  if (receivedUnits !== expectedAmount) {
    throw new Error(`The completed destination receipt transferred ${formatSixDecimalUnits(receivedUnits)} USDC, not ${formatSixDecimalUnits(expectedAmount)} USDC.`);
  }
  if (!(await destinationNonceUsed(params.destinationChain, message))) {
    throw new Error("The completed destination CCTP nonce is not marked consumed.");
  }
  return {
    transactionHash: params.transactionHash,
    merchantAddress: expectedMerchant,
    amountUsdc: formatSixDecimalUnits(receivedUnits),
    nonceKey,
  };
}

async function submitPermissionlessDestinationMint(params: {
  destinationChain: "base" | "arbitrum";
  merchantAddress: string;
  message: string;
  attestation: string;
}): Promise<{ hash?: string; alreadyProcessed: boolean }> {
  if (await destinationNonceUsed(params.destinationChain, params.message)) {
    return { alreadyProcessed: true };
  }
  const endpoint = process.env.NEXT_PUBLIC_CCTP_DESTINATION_RELAYER_URL || "/api/relayer/cctp-destination";
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  let result: { hash?: unknown; alreadyProcessed?: unknown; error?: unknown } = {};
  try {
    result = await response.json() as { hash?: unknown; error?: unknown };
  } catch {
    throw new Error("The destination mint relayer returned an unreadable response.");
  }
  if (!response.ok) {
    throw new Error(typeof result.error === "string" ? result.error : "The destination mint relayer rejected the request.");
  }
  if (result.alreadyProcessed === true) return { alreadyProcessed: true };
  if (typeof result.hash !== "string" || !/^0x[0-9a-f]{64}$/i.test(result.hash)) {
    throw new Error("The destination mint relayer returned no valid transaction hash.");
  }
  return { hash: result.hash, alreadyProcessed: false };
}

function stellarBytes32(address: string): string {
  if (!StrKey.isValidContract(address)) throw new Error("The configured Stellar CCTP contract address is invalid.");
  return hexFromBytes(StrKey.decodeContract(address));
}

function zeroBytes32(): Uint8Array {
  return new Uint8Array(32);
}

function cctpStellarArgs(params: {
  caller: string;
  amountUnits7: bigint;
  destinationDomain: number;
  mintRecipient: string;
  maxFeeUnits7: bigint;
  hookData?: Uint8Array;
}): xdr.ScVal[] {
  const args = [
    new Address(params.caller).toScVal(),
    nativeToScVal(params.amountUnits7, { type: "i128" }),
    xdr.ScVal.scvU32(params.destinationDomain),
    scvBytes(hexToBytes(params.mintRecipient)),
    new Address(CCTP_STELLAR_TESTNET.usdcSac).toScVal(),
    scvBytes(zeroBytes32()),
    nativeToScVal(params.maxFeeUnits7, { type: "i128" }),
    xdr.ScVal.scvU32(CCTP_STANDARD_FINALITY),
  ];
  return params.hookData ? [...args, scvBytes(params.hookData)] : args;
}

function decodeI128(value: xdr.ScVal): bigint {
  const raw = value.i128();
  return (BigInt(raw.hi().toString()) << 64n) | BigInt(raw.lo().toString());
}

async function latestStellarLedger(): Promise<number> {
  const response = await fetch(STELLAR_TESTNET_RPC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getLatestLedger" }),
  });
  if (!response.ok) throw new Error("Stellar Testnet latest ledger could not be read.");
  const data = await response.json() as { result?: { sequence?: unknown } };
  const sequence = data.result?.sequence;
  if (!Number.isSafeInteger(sequence)) throw new Error("Stellar Testnet returned no usable latest ledger.");
  return sequence as number;
}

async function waitForStellarTransaction(hash: string, timeoutMs = 180_000): Promise<void> {
  if (!/^[0-9a-f]{64}$/i.test(hash)) {
    throw new Error("The Stellar mint transaction hash is invalid.");
  }
  const server = new rpc.Server(STELLAR_TESTNET_RPC);
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    const result = await server.getTransaction(hash);
    if (result.status === rpc.Api.GetTransactionStatus.SUCCESS) return;
    if (result.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new Error(`The Stellar CCTP mint transaction failed (${hash}).`);
    }
    await new Promise((resolve) => window.setTimeout(resolve, 2_000));
  }
  throw new Error(`The Stellar CCTP mint confirmation timed out (${hash}); no SPP deposit was attempted.`);
}

interface StellarCctpSignerContext {
  address: string;
  client: ChainClient;
  signer: Signer;
}

async function ensureCctpAllowance(
  context: StellarCctpSignerContext,
  amountUnits7: bigint,
  onStep: ((step: string) => void) | undefined,
  onProgress: CctpProgressHandler | undefined,
  previousHash?: string,
): Promise<string | undefined> {
  const allowance = decodeI128(await context.client.simulate(
    CCTP_STELLAR_TESTNET.usdcSac,
    "allowance",
    [
      new Address(context.address).toScVal(),
      new Address(CCTP_STELLAR_TESTNET.tokenMessengerMinter).toScVal(),
    ],
  ));
  if (allowance >= amountUnits7) return undefined;

  emitProgress(onStep, onProgress, {
    stage: "stellar-burn-allowance",
    label: "Authorize the exact public USDC allowance for the Stellar CCTP burn…",
    requiresWalletAuthorization: true,
    transactionHash: previousHash,
  });
  const liveUntilLedger = (await latestStellarLedger()) + 100;
  const approval = await context.client.invoke(
    CCTP_STELLAR_TESTNET.usdcSac,
    "approve",
    [
      new Address(context.address).toScVal(),
      new Address(CCTP_STELLAR_TESTNET.tokenMessengerMinter).toScVal(),
      nativeToScVal(amountUnits7, { type: "i128" }),
      xdr.ScVal.scvU32(liveUntilLedger),
    ],
    context.signer,
  );
  return approval.hash;
}

async function quoteStandardFee(sourceDomain: number, destinationDomain: number): Promise<{ minimumFeeBps: number }> {
  const quotes = await fetchCctpFees(sourceDomain, destinationDomain);
  return selectCctpFeeQuote(quotes, false);
}

async function quoteInboundFee(
  sourceDomain: number,
  destinationDomain: number,
): Promise<{ minimumFeeBps: number; finalityThreshold: number }> {
  const quotes = await fetchCctpFees(sourceDomain, destinationDomain);
  return selectCctpFeeQuote(quotes, true);
}

export interface CctpInboundRecovery {
  sourceTxHash: string;
  sourceChain: "base" | "arbitrum";
  amountUsdc: string;
  feeUsdc: string;
  grossUnits6?: string;
  nonce: string;
  evmNonce?: string;
  stellarRecipient: string;
  attestationStatus: string;
  isNonceUsed: boolean;
  stellarMintTxHash?: string;
}

const CCTP_DEPOSIT_FOR_BURN_TOPIC0 = "0x0c8c1cbdc5190613ebd485511d4e2812cfa45eecb79d845893331fedad5130a5";

function calldataWord(input: string, index: number): string {
  const start = 10 + index * 64;
  const word = input.slice(start, start + 64);
  if (word.length !== 64) throw new Error("The confirmed burn calldata is incomplete.");
  return word.toLowerCase();
}

function decodeForwardRecipient(input: string): string {
  const offset = Number(BigInt(`0x${calldataWord(input, 7)}`));
  const start = 10 + offset * 2;
  const lengthWord = input.slice(start, start + 64);
  if (lengthWord.length !== 64) throw new Error("The confirmed burn hook is incomplete.");
  const length = Number(BigInt(`0x${lengthWord}`));
  const hook = input.slice(start + 64, start + 64 + length * 2);
  if (hook.length !== length * 2 || hook.length < 64) throw new Error("The confirmed burn hook is malformed.");
  const recipientLength = Number(BigInt(`0x${hook.slice(56, 64)}`));
  const recipientHex = hook.slice(64, 64 + recipientLength * 2);
  if (recipientHex.length !== recipientLength * 2) throw new Error("The confirmed Stellar recipient is malformed.");
  return new TextDecoder().decode(hexToBytes(recipientHex));
}

async function readStellarNonceUsage(nonce: string): Promise<boolean> {
  const server = new rpc.Server("https://soroban-testnet.stellar.org");
  const transaction = new TransactionBuilder(
    new Account("GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF", "0"),
    { fee: "100", networkPassphrase: Networks.TESTNET },
  )
    .addOperation(
      new Contract(CCTP_STELLAR_TESTNET.messageTransmitter).call(
        "is_nonce_used",
        scvBytes(hexToBytes(nonce)),
      ),
    )
    .setTimeout(30)
    .build();
  const simulated = await server.simulateTransaction(transaction);
  if (rpc.Api.isSimulationError(simulated) || !simulated.result?.retval) {
    throw new Error("Stellar could not verify whether the CCTP nonce was consumed.");
  }
  if (simulated.result.retval.switch().name !== "scvBool") {
    throw new Error("Stellar returned an unexpected CCTP nonce state.");
  }
  return simulated.result.retval.b();
}

async function findConfirmedStellarMintByCredit(
  recipient: string,
  amountUnits7: bigint,
): Promise<string | undefined> {
  const response = await fetch(
    `${HORIZON_TESTNET}/accounts/${encodeURIComponent(recipient)}/effects?order=desc&limit=200`,
    { cache: "no-store" },
  );
  if (!response.ok) throw new Error("Stellar could not locate the existing inbound USDC credit.");
  const data = await response.json() as {
    _embedded?: { records?: Array<{
      type?: string;
      account?: string;
      asset_type?: string;
      asset_code?: string;
      asset_issuer?: string;
      amount?: string;
      transaction_hash?: string;
    }> };
  };
  const expectedAmount = formatSevenDecimalUnits(amountUnits7);
  const match = data._embedded?.records?.find((effect) =>
    effect.type === "account_credited" &&
    effect.account === recipient &&
    effect.asset_type === "credit_alphanum4" &&
    effect.asset_code === "USDC" &&
    effect.asset_issuer === CCTP_STELLAR_TESTNET.usdcIssuer &&
    effect.amount === expectedAmount &&
    typeof effect.transaction_hash === "string" &&
    /^[0-9a-f]{64}$/i.test(effect.transaction_hash),
  );
  return match?.transaction_hash;
}

/**
 * Verifies a confirmed inbound burn before it is placed back into the resumable
 * payment state. All calls here are read-only: EVM receipt, Iris, and Soroban
 * nonce simulation. No approval, burn, mint, deposit, or settlement is sent.
 */
export async function recoverCctpInboundBurn(params: {
  sourceChain: "base" | "arbitrum";
  sourceTxHash: string;
  expectedStellarRecipient: string;
  expectedPayerAddress?: string;
  expectedGrossUnits6?: bigint;
}): Promise<CctpInboundRecovery> {
  if (!/^0x[0-9a-f]{64}$/i.test(params.sourceTxHash)) {
    throw new Error("Enter a valid confirmed source burn hash.");
  }
  if (!StrKey.isValidEd25519PublicKey(params.expectedStellarRecipient) && !StrKey.isValidContract(params.expectedStellarRecipient)) {
    throw new Error("Unlock the existing Stellar settlement identity before recovering this payment.");
  }

  const route = CCTP_EVM_TESTNET_ROUTES[params.sourceChain];
  const status = await fetchCctpAttestationStatus(route.domain, params.sourceTxHash);
  const message = status.message;
  if (status.status !== "complete" || !message?.message || !message?.attestation) {
    throw new Error(`Circle attestation is not ready (status: ${status.status}). The confirmed burn remains resumable.`);
  }

  const decoded = message.decodedMessage;
  const body = getDecodedCctpMessageBody(message);
  if (
    String(decoded?.sourceDomain) !== String(route.domain) ||
    String(decoded?.destinationDomain) !== String(CCTP_STELLAR_DOMAIN) ||
    ![1000, CCTP_STANDARD_FINALITY].includes(Number(decoded?.minFinalityThreshold)) ||
    String(decoded?.finalityThresholdExecuted) !== String(decoded?.minFinalityThreshold)
  ) {
    throw new Error("The confirmed burn does not match the approved Standard Base/Arbitrum-to-Stellar route.");
  }
  const actual = parseAttestedAmount(message);
  if (params.expectedGrossUnits6 !== undefined && actual.grossUnits6 !== params.expectedGrossUnits6) {
    throw new Error(`The confirmed CCTP gross amount (${actual.grossUnits6.toString()} units) does not match the reviewed burn (${params.expectedGrossUnits6.toString()} units).`);
  }
  const nonce = String(decoded?.nonce || "");
  if (!/^0x[0-9a-f]{64}$/i.test(nonce)) throw new Error("Circle returned no usable CCTP nonce.");
  const hookRecipient = String(body?.hookData || "").toLowerCase();
  const expectedHook = buildStellarForwarderHook(params.expectedStellarRecipient).toLowerCase();
  if (hookRecipient !== expectedHook) {
    throw new Error("The attested Stellar recipient does not match the unlocked app-managed settlement identity.");
  }

  const response = await fetch(route.rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionByHash", params: [params.sourceTxHash] }),
  });
  if (!response.ok) throw new Error("The source-chain receipt could not be read.");
  const transactionData = await response.json();
  const transaction = transactionData?.result;
  if (!transaction || String(transaction.to).toLowerCase() !== route.tokenMessenger.toLowerCase()) {
    throw new Error("The confirmed hash is not a transaction to the configured Circle TokenMessenger.");
  }
  if (params.expectedPayerAddress && String(transaction.from).toLowerCase() !== params.expectedPayerAddress.toLowerCase()) {
    throw new Error("The confirmed replacement burn was signed by a different payer than the reviewed EVM identity.");
  }
  if (!/^0x[0-9a-f]+$/i.test(String(transaction.nonce || ""))) {
    throw new Error("The confirmed replacement burn has no usable source-chain nonce.");
  }
  const receiptResponse = await fetch(route.rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "eth_getTransactionReceipt", params: [params.sourceTxHash] }),
  });
  const receiptData = await receiptResponse.json();
  if (receiptData?.result?.status !== "0x1") throw new Error("The confirmed source burn receipt is not successful.");
  const burnEvent = (receiptData?.result?.logs || []).find((log: { address?: unknown; topics?: unknown }) =>
    String(log.address || "").toLowerCase() === route.tokenMessenger.toLowerCase() &&
    Array.isArray(log.topics) && String(log.topics[0] || "").toLowerCase() === CCTP_DEPOSIT_FOR_BURN_TOPIC0,
  );
  if (!burnEvent) throw new Error("The confirmed source burn receipt contains no CCTP DepositForBurn event.");
  const input = String(transaction.input || "");
  if (input.slice(0, 10).toLowerCase() !== "0x779b432d") throw new Error("The confirmed transaction is not a CCTP depositForBurnWithHook call.");
  const forwarderBytes32 = stellarBytes32(CCTP_STELLAR_TESTNET.forwarder).slice(2).toLowerCase();
  if (
    BigInt(`0x${calldataWord(input, 0)}`) !== actual.grossUnits6 ||
    BigInt(`0x${calldataWord(input, 1)}`) !== BigInt(CCTP_STELLAR_DOMAIN) ||
    calldataWord(input, 2) !== forwarderBytes32 ||
    calldataWord(input, 3) !== evmAddressToBytes32(route.usdc).slice(2).toLowerCase() ||
    calldataWord(input, 4) !== forwarderBytes32 ||
    BigInt(`0x${calldataWord(input, 6)}`) !== BigInt(decoded?.minFinalityThreshold) ||
    decodeForwardRecipient(input) !== params.expectedStellarRecipient
  ) {
    throw new Error("The confirmed source calldata does not match the attested CCTP message.");
  }

  const nonceUsed = await readStellarNonceUsage(nonce);
  const stellarMintTxHash = nonceUsed
    ? await findConfirmedStellarMintByCredit(params.expectedStellarRecipient, actual.netUnits6 * 10n)
    : undefined;
  if (nonceUsed && !stellarMintTxHash) {
    throw new Error("The CCTP nonce is already consumed, but the confirmed Stellar mint could not be located. No duplicate mint was attempted.");
  }
  return {
    sourceTxHash: params.sourceTxHash,
    sourceChain: params.sourceChain,
    amountUsdc: formatSixDecimalUnits(actual.netUnits6),
    feeUsdc: formatSixDecimalUnits(actual.feeUnits6),
    grossUnits6: actual.grossUnits6.toString(),
    nonce,
    evmNonce: String(transaction.nonce),
    stellarRecipient: params.expectedStellarRecipient,
    attestationStatus: status.status,
    isNonceUsed: nonceUsed,
    stellarMintTxHash,
  };
}

/**
 * Execute external EVM USDC -> Stellar CCTP Forwarder -> confidential vault.
 * Source funding and confidential settlement are wallet-authorized. The
 * publicly callable Stellar forward is fee-relayed and the function stops with
 * a stage-specific error if an earlier step did not finalize.
 */
export async function executeEvmToConfidentialVault(params: {
  sourceChain: "base" | "arbitrum";
  sourceId?: string;
  amountUsdc: string;
  approvedGrossAmountUsdc?: string;
  approvedMaximumGrossAmountUsdc?: string;
  approvedBalanceUnits6?: string;
  approvedFeeBps?: string;
  reviewedSource?: EvmSourceReview;
  runtime?: ConfidentialRuntime;
  stellarRecipient?: string;
  walletProvider?: "metamask" | "okx";
  resumeSourceTxHash?: string;
  resumeStellarMintTxHash?: string;
  onStep?: (step: string) => void;
  onProgress?: CctpProgressHandler;
  onSourceBurn?: (burn: CctpSourceBurn) => void;
  onProviderCheck?: (comparison: EvmProviderComparison) => void;
  onBalanceCheck?: (check: EvmSourceBalanceCheck) => void;
  onBalanceValidated?: (check: EvmSourceBalanceCheck) => void;
  onStellarArrival?: (amountUnits7: bigint, mintHash: string) => Promise<{ hash: string }>;
}): Promise<CctpExecutionReceipt> {
  const stellarRecipient = params.stellarRecipient || params.runtime?.address;
  if (!stellarRecipient || (!StrKey.isValidEd25519PublicKey(stellarRecipient) && !StrKey.isValidContract(stellarRecipient))) {
    throw new Error("Unlock a verified Stellar confidential identity before starting external funding.");
  }
  const route = CCTP_EVM_TESTNET_ROUTES[params.sourceChain];
  let approvalHash: string | undefined;
  let sourceTxHash = params.resumeSourceTxHash;
  let inboundFinality = CCTP_STANDARD_FINALITY;
  let expectedBurnUnits6: bigint | undefined;
  let recoveredStellarMintTxHash: string | undefined;
  let providerComparison: EvmProviderComparison | undefined;

  if (sourceTxHash) {
    sourceTxHash = normalizeCctpSourceTransactionHash(
      params.sourceChain === "arbitrum" ? 3 : 6,
      sourceTxHash,
      "The resumable CCTP burn hash is invalid.",
    );
    expectedBurnUnits6 = params.approvedGrossAmountUsdc
      ? parseDecimalUnits(params.approvedGrossAmountUsdc, 6)
      : undefined;
    const recovered = await recoverCctpInboundBurn({
      sourceChain: params.sourceChain,
      sourceTxHash,
      expectedStellarRecipient: stellarRecipient,
      expectedPayerAddress: params.reviewedSource?.payerAddress,
      expectedGrossUnits6: expectedBurnUnits6,
    });
    expectedBurnUnits6 ??= recovered.grossUnits6 === undefined ? undefined : BigInt(recovered.grossUnits6);
    recoveredStellarMintTxHash = recovered.stellarMintTxHash;
  }

  if (!sourceTxHash) {
    let provider: Eip1193Provider;
    if (params.reviewedSource) {
      const runtimeSelection = discoverInjectedProvider(params.walletProvider, true);
      providerComparison = compareEvmProviders(params.reviewedSource, runtimeSelection);
      params.onProviderCheck?.(providerComparison);
      if (!providerComparison.stableIdentityEqual || !providerComparison.brandEqual) {
        throw new Error(`The injected EVM provider changed after review; recalculate and explicitly review the payment again; no approval or burn was submitted. Provider comparison: ${JSON.stringify(providerComparison)}`);
      }
      provider = params.reviewedSource.provider;
      if (params.reviewedSource.chainId !== route.chainId) {
        throw new Error("The reviewed EVM network does not match the selected source route; recalculate and explicitly review the payment again; no approval or burn was submitted.");
      }
      if (params.reviewedSource.usdcContract.toLowerCase() !== route.usdc.toLowerCase()) {
        throw new Error("The reviewed USDC contract does not match the selected source route; recalculate and explicitly review the payment again; no approval or burn was submitted.");
      }
    } else {
      provider = getInjectedProvider(params.walletProvider);
    }
    const from = params.reviewedSource
      ? await requestReviewedEvmAccount(provider, params.reviewedSource.payerAddress)
      : await requestEvmAccount(provider);
    if (!params.reviewedSource) await switchEvmChain(provider, route.chainId);
    const providerChainIdBeforeQuote = await provider.request({ method: "eth_chainId" });
    const chainIdBeforeQuoteHex = typeof providerChainIdBeforeQuote === "string" ? providerChainIdBeforeQuote : String(providerChainIdBeforeQuote);
    let chainIdBeforeQuote: number | null = null;
    try {
      chainIdBeforeQuote = Number(BigInt(chainIdBeforeQuoteHex));
    } catch {
      chainIdBeforeQuote = null;
    }
    if (params.reviewedSource && chainIdBeforeQuote !== params.reviewedSource.chainId) {
      throw new Error("The EVM network changed after review; recalculate and explicitly review the payment again; no approval or burn was submitted.");
    }
    const targetUnits6 = parseDecimalUnits(params.amountUsdc, 6);
    const quote = await quoteInboundFee(route.domain, CCTP_STELLAR_DOMAIN);
    inboundFinality = quote.finalityThreshold;
    if (params.approvedFeeBps !== undefined) {
      const reviewedRate = feeUnitsForBps(1_000_000_000n, params.approvedFeeBps);
      const liveRate = feeUnitsForBps(1_000_000_000n, quote.minimumFeeBps);
      if (reviewedRate !== liveRate) {
        throw new Error("The live CCTP source fee quote changed after review. Recalculate and explicitly review the payment again.");
      }
    }
    const burnUnits6 = params.approvedGrossAmountUsdc
      ? parseDecimalUnits(params.approvedGrossAmountUsdc, 6)
      : grossUpForBps(targetUnits6, quote.minimumFeeBps);
    expectedBurnUnits6 = burnUnits6;
    if (params.reviewedSource) {
      if (params.approvedBalanceUnits6 !== params.reviewedSource.balanceUnits6) {
        throw new Error("The reviewed EVM balance binding changed before execution; recalculate and explicitly review the payment again; no approval or burn was submitted.");
      }
      if (params.approvedGrossAmountUsdc === undefined || burnUnits6.toString() !== params.reviewedSource.grossDebitUnits6) {
        throw new Error("The reviewed EVM debit binding changed before execution; recalculate and explicitly review the payment again; no approval or burn was submitted.");
      }
    }
    const maximumGrossUnits6 = params.approvedMaximumGrossAmountUsdc
      ? parseDecimalUnits(params.approvedMaximumGrossAmountUsdc, 6)
      : null;
    if (maximumGrossUnits6 !== null && burnUnits6 > maximumGrossUnits6) {
      throw new Error(`The approved CCTP debit (${burnUnits6.toString()} units) exceeds the reviewed utilization ceiling (${maximumGrossUnits6.toString()} units); no burn was submitted.`);
    }
    const expectedNetUnits6 = burnUnits6 - feeUnitsForBps(burnUnits6, quote.minimumFeeBps);
    if (params.approvedGrossAmountUsdc && expectedNetUnits6 !== targetUnits6) {
      throw new Error("The reviewed gross debit no longer produces the reviewed net source contribution; no burn was submitted.");
    }
    const maxFeeUnits6 = burnUnits6 - targetUnits6;
    const forwarderBytes32 = stellarBytes32(CCTP_STELLAR_TESTNET.forwarder);
    const burn = buildEvmDepositForBurnWithHook({
      sourceChain: params.sourceChain,
      amount: burnUnits6,
      destinationDomain: CCTP_STELLAR_DOMAIN,
      mintRecipient: forwarderBytes32,
      destinationCaller: forwarderBytes32,
      maxFee: maxFeeUnits6,
      minFinalityThreshold: quote.finalityThreshold,
      hookData: buildStellarForwarderHook(stellarRecipient),
    });

    const currentBalance = await readEvmBalance(provider, route.usdc, from);
    const providerChainId = await provider.request({ method: "eth_chainId" });
    const chainIdHex = typeof providerChainId === "string" ? providerChainId : String(providerChainId);
    let chainIdDecimal: number | null = null;
    try {
      chainIdDecimal = Number(BigInt(chainIdHex));
    } catch {
      chainIdDecimal = null;
    }
    const balanceCheck: EvmSourceBalanceCheck = {
      walletAddress: from,
      chainIdHex,
      chainIdDecimal,
      usdcContract: route.usdc,
      configuredRpcUrl: route.rpcUrl,
      provider: params.reviewedSource ? "bound reviewed EIP-1193 provider" : `${params.walletProvider ?? "unknown"} injected EIP-1193 provider`,
      providerBound: Boolean(params.reviewedSource),
      reviewedPayerAddress: params.reviewedSource?.payerAddress,
      providerComparison,
      reviewedBalanceUnits6: params.approvedBalanceUnits6,
      reviewedBalanceType: typeof params.approvedBalanceUnits6,
      liveBalanceUnits6: currentBalance.toString(),
      liveBalanceType: typeof currentBalance,
      plannedDebitUnits6: burnUnits6.toString(),
      reviewedBalanceUsdc: params.approvedBalanceUnits6 === undefined ? null : formatSixDecimalUnits(BigInt(params.approvedBalanceUnits6)),
      liveBalanceUsdc: formatSixDecimalUnits(currentBalance),
      plannedDebitUsdc: formatSixDecimalUnits(burnUnits6),
    };
    params.onBalanceCheck?.(balanceCheck);
    if (params.approvedBalanceUnits6 !== undefined && currentBalance.toString() !== params.approvedBalanceUnits6) {
      throw new Error("The live source balance changed after review. Recalculate and explicitly review the payment again; no burn was submitted.");
    }
    if (currentBalance < burnUnits6) {
      throw new Error(`The live USDC balance (${currentBalance.toString()} units) is below the approved CCTP debit (${burnUnits6.toString()} units); no burn was submitted.`);
    }
    params.onBalanceValidated?.(balanceCheck);
    if (params.reviewedSource) await assertReviewedEvmContext(provider, params.reviewedSource, route);
    const currentAllowance = await readEvmAllowance(provider, route.usdc, from, route.tokenMessenger);
    if (currentAllowance < burnUnits6) {
      emitProgress(params.onStep, params.onProgress, {
        stage: "wallet-authorization",
        label: "Authorizing exact USDC allowance…",
          requiresWalletAuthorization: true,
        });
      if (params.reviewedSource) await assertReviewedEvmContext(provider, params.reviewedSource, route);
      approvalHash = await sendEvmTransaction(
        provider,
        from,
        burn.approve.to,
        burn.approve.data,
        "CCTP approval",
        route.rpcUrl,
        (hash) => emitProgress(params.onStep, params.onProgress, {
          stage: "approval-submitted",
          label: `USDC allowance transaction submitted (${hash.slice(0, 10)}…). Waiting for confirmation…`,
          requiresWalletAuthorization: true,
          transactionState: "submitted",
          transactionHash: hash,
          approvalTxHash: hash,
        }),
        (observation) => emitProgress(params.onStep, params.onProgress, {
          stage: "approval-observation",
          label: observation.replacementOf
            ? `MetaMask replacement approval ${observation.hash.slice(0, 10)}… found for obsolete hash ${observation.replacementOf.slice(0, 10)}….`
            : `USDC allowance transaction ${observation.state} (${observation.hash.slice(0, 10)}…).`,
          requiresWalletAuthorization: true,
          transactionState: observation.state,
          observationSource: observation.source,
          observationError: observation.error,
          replacementOf: observation.replacementOf,
          transactionHash: observation.hash,
          approvalTxHash: observation.hash,
        }),
        `${params.sourceChain}:${params.sourceId || "unknown"}:approval`,
      );
      let confirmedAllowance: bigint;
      try {
        confirmedAllowance = await readEvmAllowance(provider, route.usdc, from, route.tokenMessenger);
      } catch (error) {
        throw evmExecutionError("CCTP approval post-approval validation", error, approvalHash);
      }
      if (confirmedAllowance < burnUnits6) {
        throw new Error(`The confirmed USDC allowance (${confirmedAllowance.toString()} units) is below the exact CCTP burn (${burnUnits6.toString()} units); no burn was submitted.`);
      }
      emitProgress(params.onStep, params.onProgress, {
        stage: "allowance-confirmed",
        label: `Allowance confirmed (${approvalHash.slice(0, 10)}…). Authorizing CCTP burn…`,
        requiresWalletAuthorization: true,
        transactionHash: approvalHash,
        approvalTxHash: approvalHash,
      });
    } else {
      emitProgress(params.onStep, params.onProgress, {
        stage: "allowance-confirmed",
        label: "Existing USDC allowance covers the exact CCTP burn. Authorizing CCTP burn…",
        requiresWalletAuthorization: true,
      });
    }
    if (params.reviewedSource) await assertReviewedEvmContext(provider, params.reviewedSource, route);
    sourceTxHash = await sendEvmTransaction(
      provider,
      from,
      burn.burn.to,
      burn.burn.data,
      "CCTP burn",
      route.rpcUrl,
      (hash) => emitProgress(params.onStep, params.onProgress, {
        stage: "burn-submitted",
        label: `CCTP burn transaction submitted (${hash.slice(0, 10)}…). Waiting for confirmation…`,
        requiresWalletAuthorization: true,
        transactionState: "submitted",
        transactionHash: hash,
        approvalTxHash: approvalHash,
      }),
        (observation) => emitProgress(params.onStep, params.onProgress, {
          stage: "burn-observation",
          label: observation.replacementOf
            ? `MetaMask replacement burn ${observation.hash.slice(0, 10)}… found for obsolete hash ${observation.replacementOf.slice(0, 10)}….`
            : `CCTP burn transaction ${observation.state} (${observation.hash.slice(0, 10)}…).`,
          requiresWalletAuthorization: true,
          transactionState: observation.state,
          observationSource: observation.source,
          observationError: observation.error,
          replacementOf: observation.replacementOf,
        transactionHash: observation.hash,
        approvalTxHash: approvalHash,
      }),
      `${params.sourceChain}:${params.sourceId || "unknown"}:burn`,
    );
    params.onSourceBurn?.({
      direction: "inbound",
      sourceId: params.sourceId,
      sourceChain: params.sourceChain,
      sourceTxHash,
      amountUsdc: params.amountUsdc,
    });
  } else if (!/^0x[0-9a-f]{64}$/i.test(sourceTxHash)) {
    throw new Error("The resumable CCTP burn hash is invalid.");
  }

  emitProgress(params.onStep, params.onProgress, {
    stage: "attestation",
    label: "Burn confirmed. Waiting for Circle attestation…",
    requiresWalletAuthorization: false,
    transactionHash: sourceTxHash,
    approvalTxHash: approvalHash,
    attestationStatus: "pending_confirmations",
    estimate: attestationEstimate(params.sourceChain, inboundFinality),
  });
  const attestation = await waitForCctpAttestation(route.domain, sourceTxHash, {
    onStatus: (snapshot: CctpAttestationSnapshot) => {
      emitProgress(params.onStep, params.onProgress, {
        stage: "attestation",
        label: snapshot.status === "complete"
          ? "Circle attestation is ready. Relaying the public Stellar forward…"
          : snapshot.status === "api_unavailable"
            ? "Circle status check temporarily unavailable; retaining the last confirmed status…"
            : `Circle attestation status: ${snapshot.status}`,
        requiresWalletAuthorization: false,
        transactionHash: sourceTxHash,
        approvalTxHash: approvalHash,
        attestationStatus: snapshot.status,
        checkedAt: snapshot.checkedAt,
        lastSuccessfulCheckAt: snapshot.lastSuccessfulCheckAt,
        estimate: attestationEstimate(params.sourceChain, inboundFinality),
        error: snapshot.error,
      });
    },
  });
  const actual = parseAttestedAmount(attestation);
  if (expectedBurnUnits6 !== undefined && actual.grossUnits6 !== expectedBurnUnits6) {
    throw new Error("The confirmed CCTP burn gross amount does not match the approved source snapshot; recovery is required and no duplicate burn will be attempted.");
  }
  emitProgress(params.onStep, params.onProgress, {
    stage: "stellar-forward",
    label: "Attestation verified by Circle. Relaying the public Stellar forward…",
    requiresWalletAuthorization: false,
    transactionHash: sourceTxHash,
    approvalTxHash: approvalHash,
    attestationStatus: "complete",
  });
  let mintHash = recoveredStellarMintTxHash || params.resumeStellarMintTxHash;
  if (mintHash && !/^[0-9a-f]{64}$/i.test(mintHash)) {
    throw new Error("The resumable Stellar mint transaction hash is invalid.");
  }
  if (!mintHash) {
    const nonce = String(attestation.decodedMessage?.nonce || "");
    if (!/^0x[0-9a-f]{64}$/i.test(nonce)) {
      throw new Error("Circle returned no usable CCTP nonce for safe Stellar mint recovery.");
    }
    if (await readStellarNonceUsage(nonce)) {
      mintHash = await findConfirmedStellarMintByCredit(stellarRecipient, actual.netUnits6 * 10n);
      if (!mintHash) {
        throw new Error("The CCTP nonce is already consumed, but the confirmed Stellar mint could not be located. No duplicate mint was attempted.");
      }
    }
  }
  if (!mintHash) {
    const mint = await submitPublicContractCall(
      CCTP_STELLAR_TESTNET.forwarder,
      "mint_and_forward",
      [scvBytes(hexToBytes(attestation.message)), scvBytes(hexToBytes(attestation.attestation))],
    );
    mintHash = mint.hash;
  }
  emitProgress(params.onStep, params.onProgress, {
    stage: "stellar-forward",
    label: params.resumeStellarMintTxHash
      ? "Using the confirmed Stellar forward; checking it before private settlement…"
      : "Public Stellar forward submitted. Waiting for confirmation before private settlement…",
    requiresWalletAuthorization: false,
    transactionHash: mintHash,
    attestationStatus: "complete",
  });
  const priorSettlement = readCctpSettlementRecovery(sourceTxHash);
  if (priorSettlement && priorSettlement.mintHash.toLowerCase() !== mintHash.toLowerCase()) {
    throw new Error("The saved Stellar settlement checkpoint does not match the confirmed CCTP forward; recovery stopped without a duplicate deposit.");
  }
  writeCctpSettlementRecovery({
    sourceTxHash,
    mintHash,
    ...(priorSettlement?.depositHash ? { depositHash: priorSettlement.depositHash } : {}),
    updatedAt: Date.now(),
  });
  await waitForStellarTransaction(mintHash);
  const receivedUnits7 = actual.netUnits6 * 10n;
  emitProgress(params.onStep, params.onProgress, {
    stage: "confidential-deposit",
    label: params.onStellarArrival
      ? "USDC arrived on Stellar. Authorize the SPP private-pool deposit…"
      : "USDC arrived on Stellar. Authorize the confidential vault deposit…",
    requiresWalletAuthorization: true,
    transactionHash: mintHash,
  });
  let settlement: { hash?: string };
  if (priorSettlement?.depositHash) {
    await waitForStellarTransaction(priorSettlement.depositHash);
    settlement = { hash: priorSettlement.depositHash };
  } else {
    settlement = params.onStellarArrival
      ? await params.onStellarArrival(receivedUnits7, mintHash)
      : params.runtime
        ? { hash: (await depositConfidentialUsdc(params.runtime, formatSevenDecimalUnits(receivedUnits7))).receipts[0]?.hash }
        : { hash: undefined };
  }
  if (!settlement.hash) throw new Error("The Stellar private-settlement step returned no verified transaction hash.");
  writeCctpSettlementRecovery({ sourceTxHash, mintHash, depositHash: settlement.hash, updatedAt: Date.now() });
  return {
    sourceId: params.sourceId,
    sourceChain: params.sourceChain,
    sourceTxHash,
    approvalTxHash: approvalHash,
    sourceExplorerUrl: `${route.explorerTx}${sourceTxHash}`,
    destinationTxHash: mintHash,
    destinationExplorerUrl: `https://stellar.expert/explorer/testnet/tx/${mintHash}`,
    confidentialDepositTxHash: settlement.hash,
    amountUsdc: formatSixDecimalUnits(actual.netUnits6),
    feeUsdc: formatSixDecimalUnits(actual.feeUnits6),
    stage: "shielded",
  };
}

/**
 * CCTP inbound funding followed by an explicit SPP USDC pool deposit. The
 * source G account is the app-managed internal funding identity; the SPP pool
 * later exits to the independent app-managed payout G identity.
 */
export async function executeEvmToSpp(params: {
  sourceChain: "base" | "arbitrum";
  sourceId?: string;
  amountUsdc: string;
  approvedGrossAmountUsdc?: string;
  approvedMaximumGrossAmountUsdc?: string;
  approvedBalanceUnits6?: string;
  approvedFeeBps?: string;
  reviewedSource?: EvmSourceReview;
  sourceStellarAddress: string;
  sppRuntime: SppRuntime;
  walletProvider?: "metamask" | "okx";
  resumeSourceTxHash?: string;
  resumeStellarMintTxHash?: string;
  onStep?: (step: string) => void;
  onProgress?: CctpProgressHandler;
  onSourceBurn?: (burn: CctpSourceBurn) => void;
  onProviderCheck?: (comparison: EvmProviderComparison) => void;
  onBalanceCheck?: (check: EvmSourceBalanceCheck) => void;
  onBalanceValidated?: (check: EvmSourceBalanceCheck) => void;
}): Promise<CctpExecutionReceipt> {
  if (params.sppRuntime.address !== params.sourceStellarAddress) {
    throw new Error("The SPP account and CCTP forward recipient must be the same verified Stellar G address.");
  }
  if (params.sppRuntime.registrationRequired) {
    throw new Error("Register the SPP privacy identity before starting inbound funding.");
  }
  return executeEvmToConfidentialVault({
    sourceChain: params.sourceChain,
    sourceId: params.sourceId,
    amountUsdc: params.amountUsdc,
    approvedGrossAmountUsdc: params.approvedGrossAmountUsdc,
    approvedMaximumGrossAmountUsdc: params.approvedMaximumGrossAmountUsdc,
    approvedBalanceUnits6: params.approvedBalanceUnits6,
    approvedFeeBps: params.approvedFeeBps,
    reviewedSource: params.reviewedSource,
    stellarRecipient: params.sourceStellarAddress,
    walletProvider: params.walletProvider,
    resumeSourceTxHash: params.resumeSourceTxHash,
    resumeStellarMintTxHash: params.resumeStellarMintTxHash,
    onStep: params.onStep,
    onProgress: params.onProgress,
    onSourceBurn: params.onSourceBurn,
    onProviderCheck: params.onProviderCheck,
    onBalanceCheck: params.onBalanceCheck,
    onBalanceValidated: params.onBalanceValidated,
    onStellarArrival: async (amountUnits7) => {
      if (amountUnits7 <= SPP_USDC_POOL_FEE_UNITS) {
        throw new Error("The inbound CCTP amount does not cover the deployed SPP pool deposit fee.");
      }
      await sppSync(params.sppRuntime);
      const receipt = normalizeSppOperationReceipt(
        await sppDeposit(params.sppRuntime, amountUnits7 - SPP_USDC_POOL_FEE_UNITS),
      );
      return { hash: receipt.hash };
    },
  });
}

/**
 * Inbound CCTP to an independent receiving G followed by a delegated SPP
 * deposit. The recipient in the Circle hook is never the primary note-owner;
 * the SPP account instead binds `userAddress=primary` and
 * `signerAddress=receiving`. The CCTP arrival is reduced by exactly one pool
 * fee before `deposit`: SPP treats the SDK amount as the desired private-note
 * amount and adds its 0.0001000-USDC fee to public `ext_amount` itself.
 */
export async function executeEvmToSppReceiving(params: {
  sourceChain: "base" | "arbitrum";
  sourceId?: string;
  amountUsdc: string;
  approvedGrossAmountUsdc?: string;
  approvedMaximumGrossAmountUsdc?: string;
  approvedBalanceUnits6?: string;
  approvedFeeBps?: string;
  reviewedSource?: EvmSourceReview;
  receivingStellarAddress: string;
  sppRuntime: SppReceivingRuntime;
  walletProvider?: "metamask" | "okx";
  resumeSourceTxHash?: string;
  resumeStellarMintTxHash?: string;
  onStep?: (step: string) => void;
  onProgress?: CctpProgressHandler;
  onSourceBurn?: (burn: CctpSourceBurn) => void;
  onProviderCheck?: (comparison: EvmProviderComparison) => void;
  onBalanceCheck?: (check: EvmSourceBalanceCheck) => void;
  onBalanceValidated?: (check: EvmSourceBalanceCheck) => void;
}): Promise<CctpExecutionReceipt> {
  if (params.sppRuntime.receivingAddress !== params.receivingStellarAddress) {
    throw new Error("The CCTP forward recipient must be the bound independent receiving G address.");
  }
  if (params.sppRuntime.noteOwnerAddress === params.receivingStellarAddress) {
    throw new Error("The receiving G address must not be the SPP note owner.");
  }
  if (params.sppRuntime.registrationRequired) {
    throw new Error("The primary SPP privacy identity must be registered before starting inbound receiving.");
  }
  return executeEvmToConfidentialVault({
    sourceChain: params.sourceChain,
    sourceId: params.sourceId,
    amountUsdc: params.amountUsdc,
    approvedGrossAmountUsdc: params.approvedGrossAmountUsdc,
    approvedMaximumGrossAmountUsdc: params.approvedMaximumGrossAmountUsdc,
    approvedBalanceUnits6: params.approvedBalanceUnits6,
    approvedFeeBps: params.approvedFeeBps,
    reviewedSource: params.reviewedSource,
    stellarRecipient: params.receivingStellarAddress,
    walletProvider: params.walletProvider,
    resumeSourceTxHash: params.resumeSourceTxHash,
    resumeStellarMintTxHash: params.resumeStellarMintTxHash,
    onStep: params.onStep,
    onProgress: params.onProgress,
    onSourceBurn: params.onSourceBurn,
    onProviderCheck: params.onProviderCheck,
    onBalanceCheck: params.onBalanceCheck,
    onBalanceValidated: params.onBalanceValidated,
    onStellarArrival: async (amountUnits7) => {
      if (amountUnits7 <= SPP_USDC_POOL_FEE_UNITS) {
        throw new Error("The inbound CCTP amount does not cover the deployed SPP pool deposit fee.");
      }
          await sppSync(params.sppRuntime);
      const receipt = normalizeSppOperationReceipt(
        await sppReceivingDeposit(params.sppRuntime, amountUnits7 - SPP_USDC_POOL_FEE_UNITS),
      );
      return { hash: receipt.hash };
    },
  });
}

/**
 * Execute confidential Stellar -> CCTP -> Base/Arbitrum. The CCTP message
 * deliberately leaves destinationCaller open, so a narrow application gas
 * relayer submits receiveMessage. The merchant address is the attested mint
 * recipient and never needs to connect to Tacenda or authorize a transaction.
 */
export async function executeConfidentialToEvm(params: {
  destinationChain: "base" | "arbitrum";
  sourceId?: string;
  merchantAddress: string;
  amountUsdc: string;
  runtime: ConfidentialRuntime;
  resumeSourceTxHash?: string;
  resumeWithdrawalTxHash?: string;
  onStep?: (step: string) => void;
  onProgress?: CctpProgressHandler;
  onSourceBurn?: (burn: CctpSourceBurn) => void;
}): Promise<CctpExecutionReceipt> {
  const runtime = params.runtime;
  const route = CCTP_EVM_TESTNET_ROUTES[params.destinationChain];
  if (!/^0x[0-9a-f]{40}$/i.test(params.merchantAddress)) throw new Error("Enter a valid merchant EVM address.");
  let withdrawalHash: string | undefined = params.resumeWithdrawalTxHash;
  let approvalHash: string | undefined;
  let sourceTxHash = params.resumeSourceTxHash;
  if (sourceTxHash) {
    sourceTxHash = normalizeCctpSourceTransactionHash(
      CCTP_STELLAR_DOMAIN,
      sourceTxHash,
      "The resumable CCTP burn hash is invalid.",
    );
  }

  if (!sourceTxHash) {
    const targetUnits6 = parseDecimalUnits(params.amountUsdc, 6);
    const quote = await quoteStandardFee(CCTP_STELLAR_DOMAIN, route.domain);
    const burnUnits6 = grossUpForBps(targetUnits6, quote.minimumFeeBps);
    const maxFeeUnits6 = burnUnits6 - targetUnits6;
    const localBurnUnits7 = burnUnits6 * 10n;
    if (!withdrawalHash) {
      const withdrawalAmount = formatSevenDecimalUnits(localBurnUnits7);
      emitProgress(params.onStep, params.onProgress, {
        stage: "confidential-withdrawal",
        label: `Authorize withdrawal of ${withdrawalAmount} USDC from the confidential vault…`,
        requiresWalletAuthorization: true,
      });
      const withdrawal = await withdrawConfidentialUsdc(runtime, withdrawalAmount);
      withdrawalHash = withdrawal.receipt.hash;
    }
    if (!withdrawalHash) throw new Error("The confirmed confidential withdrawal is required before the Stellar CCTP burn.");
    emitProgress(params.onStep, params.onProgress, {
      stage: "stellar-burn-authorization",
      label: "Withdrawal confirmed. Authorize the native Stellar CCTP burn…",
      requiresWalletAuthorization: true,
      transactionHash: withdrawalHash,
    });
    approvalHash = await ensureCctpAllowance(
      { address: runtime.address, client: runtime.client, signer: runtime.signer },
      localBurnUnits7,
      params.onStep,
      params.onProgress,
      withdrawalHash,
    );
    if (approvalHash) {
      emitProgress(params.onStep, params.onProgress, {
        stage: "stellar-burn-authorization",
        label: "Allowance confirmed. Authorize the native Stellar CCTP burn…",
        requiresWalletAuthorization: true,
        transactionHash: withdrawalHash,
        approvalTxHash: approvalHash,
      });
    }
    const burn = await runtime.client.invoke(
      CCTP_STELLAR_TESTNET.tokenMessengerMinter,
      "deposit_for_burn",
      cctpStellarArgs({
        caller: runtime.address,
        amountUnits7: localBurnUnits7,
        destinationDomain: route.domain,
        mintRecipient: evmAddressToBytes32(params.merchantAddress),
        maxFeeUnits7: maxFeeUnits6 * 10n,
      }),
      runtime.signer,
    );
    sourceTxHash = burn.hash;
    params.onSourceBurn?.({
      direction: "outbound",
      sourceId: params.sourceId,
      sourceChain: "stellar",
      sourceTxHash,
      amountUsdc: params.amountUsdc,
    });
  }

  emitProgress(params.onStep, params.onProgress, {
    stage: "attestation",
    label: "Stellar burn confirmed. Waiting for Circle attestation…",
    requiresWalletAuthorization: false,
    transactionHash: sourceTxHash,
    estimate: attestationEstimate("stellar"),
    attestationStatus: "pending_confirmations",
  });
  const attestation = await waitForCctpAttestation(CCTP_STELLAR_DOMAIN, sourceTxHash, {
    onStatus: (snapshot: CctpAttestationSnapshot) => {
      emitProgress(params.onStep, params.onProgress, {
        stage: "attestation",
        label: snapshot.status === "complete"
          ? "Circle attestation is ready. The permissionless destination mint is ready for relaying."
          : snapshot.status === "api_unavailable"
            ? "Circle status check temporarily unavailable; retaining the last confirmed status…"
            : `Circle attestation status: ${snapshot.status}`,
        requiresWalletAuthorization: false,
        transactionHash: sourceTxHash,
        attestationStatus: snapshot.status,
        checkedAt: snapshot.checkedAt,
        lastSuccessfulCheckAt: snapshot.lastSuccessfulCheckAt,
        estimate: attestationEstimate("stellar"),
        error: snapshot.error,
      });
    },
  });
  emitProgress(params.onStep, params.onProgress, {
    stage: "destination-mint",
    label: "Attestation ready. Submitting the permissionless destination mint with application-paid gas…",
    requiresWalletAuthorization: false,
    transactionHash: sourceTxHash,
    attestationStatus: "complete",
  });
  const destinationMint = await submitPermissionlessDestinationMint({
    destinationChain: params.destinationChain,
    merchantAddress: params.merchantAddress,
    message: attestation.message,
    attestation: attestation.attestation,
  });
  return {
    sourceId: params.sourceId,
    sourceChain: "stellar",
    sourceTxHash,
    approvalTxHash: approvalHash,
    sourceExplorerUrl: `https://stellar.expert/explorer/testnet/tx/${sourceTxHash}`,
    destinationTxHash: destinationMint.hash,
    destinationExplorerUrl: destinationMint.hash ? `${route.explorerTx}${destinationMint.hash}` : undefined,
    confidentialDepositTxHash: withdrawalHash,
    amountUsdc: formatSixDecimalUnits(parseAttestedAmount(attestation).netUnits6),
    feeUsdc: formatSixDecimalUnits(parseAttestedAmount(attestation).feeUnits6),
    stage: "settled",
  };
}

/**
 * Execute an already-completed private-pool withdrawal from the app-managed
 * customer G account into Circle CCTP. This deliberately does not withdraw or
 * move confidential-token funds itself; the SPP adapter owns that checkpoint.
 * The payout key remains browser-only and signs the allowance and burn.
 */
export async function executePayoutIdentityToEvm(params: {
  destinationChain: "base" | "arbitrum";
  sourceId?: string;
  merchantAddress: string;
  amountUsdc: string;
  payoutIdentity: PayoutIdentity;
  privateSettlementTxHash?: string;
  resumeSourceTxHash?: string;
  onStep?: (step: string) => void;
  onProgress?: CctpProgressHandler;
  onSourceBurn?: (burn: CctpSourceBurn) => void;
}): Promise<CctpExecutionReceipt> {
  return executePayoutIdentityToEvmInternal(params);
}

async function executePayoutIdentityToEvmInternal(params: {
  destinationChain: "base" | "arbitrum";
  sourceId?: string;
  merchantAddress: string;
  amountUsdc: string;
  payoutIdentity: PayoutIdentity;
  privateSettlementTxHash?: string;
  resumeSourceTxHash?: string;
  onStep?: (step: string) => void;
  onProgress?: CctpProgressHandler;
  onSourceBurn?: (burn: CctpSourceBurn) => void;
}): Promise<CctpExecutionReceipt> {
  const payout = params.payoutIdentity;
  const context: StellarCctpSignerContext = {
    address: payout.address,
    client: payout.client,
    signer: payout.signer,
  };
  if (!StrKey.isValidEd25519PublicKey(payout.address)) {
    throw new Error("The app-managed payout identity is not a valid Stellar G address.");
  }
  const route = CCTP_EVM_TESTNET_ROUTES[params.destinationChain];
  if (!/^0x[0-9a-f]{40}$/i.test(params.merchantAddress)) throw new Error("Enter a valid merchant EVM address.");
  let sourceTxHash = params.resumeSourceTxHash;
  let approvalHash: string | undefined;
  if (sourceTxHash) {
    sourceTxHash = normalizeCctpSourceTransactionHash(
      CCTP_STELLAR_DOMAIN,
      sourceTxHash,
      "The resumable Stellar CCTP burn hash is invalid.",
    );
  }

  if (!sourceTxHash) {
    const targetUnits6 = parseDecimalUnits(params.amountUsdc, 6);
    const quote = await quoteStandardFee(CCTP_STELLAR_DOMAIN, route.domain);
    const burnUnits6 = grossUpForBps(targetUnits6, quote.minimumFeeBps);
    const localBurnUnits7 = burnUnits6 * 10n;
    const payoutSnapshot = await readPayoutAccount(payout);
    if (!payoutIdentityHasEnoughUsdc(payoutSnapshot, localBurnUnits7)) {
      throw new Error("The app-managed payout identity is not funded with enough verified USDC and trustline capacity for this CCTP burn.");
    }
    emitProgress(params.onStep, params.onProgress, {
      stage: "stellar-payout-authorization",
      label: "Authorize the exact SAC allowance and outbound CCTP burn from the app-managed payout identity…",
      requiresWalletAuthorization: true,
    });
    approvalHash = await ensureCctpAllowance(
      context,
      localBurnUnits7,
      params.onStep,
      params.onProgress,
      params.privateSettlementTxHash,
    );
    const burn = await payout.client.invoke(
      CCTP_STELLAR_TESTNET.tokenMessengerMinter,
      "deposit_for_burn",
      cctpStellarArgs({
        caller: payout.address,
        amountUnits7: localBurnUnits7,
        destinationDomain: route.domain,
        mintRecipient: evmAddressToBytes32(params.merchantAddress),
        maxFeeUnits7: (burnUnits6 - targetUnits6) * 10n,
      }),
      payout.signer,
    );
    sourceTxHash = burn.hash;
    params.onSourceBurn?.({
      direction: "outbound",
      sourceId: params.sourceId,
      sourceChain: "stellar",
      sourceTxHash,
      amountUsdc: params.amountUsdc,
    });
  }

  emitProgress(params.onStep, params.onProgress, {
    stage: "attestation",
    label: "Payout burn confirmed. Waiting for Circle attestation…",
    requiresWalletAuthorization: false,
    transactionHash: sourceTxHash,
    approvalTxHash: approvalHash,
    estimate: attestationEstimate("stellar"),
    attestationStatus: "pending_confirmations",
  });
  const attestation = await waitForCctpAttestation(CCTP_STELLAR_DOMAIN, sourceTxHash, {
    onStatus: (snapshot: CctpAttestationSnapshot) => {
      emitProgress(params.onStep, params.onProgress, {
        stage: "attestation",
        label: snapshot.status === "complete"
          ? "Circle attestation is ready. The permissionless destination mint is ready for relaying."
          : snapshot.status === "api_unavailable"
            ? "Circle status check temporarily unavailable; retaining the last confirmed status…"
            : `Circle attestation status: ${snapshot.status}`,
        requiresWalletAuthorization: false,
        transactionHash: sourceTxHash,
        approvalTxHash: approvalHash,
        attestationStatus: snapshot.status,
        checkedAt: snapshot.checkedAt,
        lastSuccessfulCheckAt: snapshot.lastSuccessfulCheckAt,
        estimate: attestationEstimate("stellar"),
        error: snapshot.error,
      });
    },
  });
  emitProgress(params.onStep, params.onProgress, {
    stage: "destination-mint",
    label: "Attestation ready. Submitting the permissionless destination mint with application-paid gas…",
    requiresWalletAuthorization: false,
    transactionHash: sourceTxHash,
    attestationStatus: "complete",
  });
  const destinationMint = await submitPermissionlessDestinationMint({
    destinationChain: params.destinationChain,
    merchantAddress: params.merchantAddress,
    message: attestation.message,
    attestation: attestation.attestation,
  });
  return {
    sourceId: params.sourceId,
    sourceChain: "stellar",
    sourceTxHash,
    approvalTxHash: approvalHash,
    sourceExplorerUrl: `https://stellar.expert/explorer/testnet/tx/${sourceTxHash}`,
    destinationTxHash: destinationMint.hash,
    destinationExplorerUrl: destinationMint.hash ? `${route.explorerTx}${destinationMint.hash}` : undefined,
    confidentialDepositTxHash: params.privateSettlementTxHash,
    privateSettlementTxHash: params.privateSettlementTxHash,
    amountUsdc: formatSixDecimalUnits(parseAttestedAmount(attestation).netUnits6),
    feeUsdc: formatSixDecimalUnits(parseAttestedAmount(attestation).feeUnits6),
    stage: "settled",
  };
}

/**
 * Complete the sequential SPP -> payout G -> outbound CCTP leg. The private
 * withdrawal hash is an explicit recovery checkpoint; callers must persist it
 * before allowing this function to be resumed after a later failure.
 */
export async function executeSppToEvm(params: {
  destinationChain: "base" | "arbitrum";
  sourceId?: string;
  merchantAddress: string;
  amountUsdc: string;
  sppRuntime: SppRuntime;
  payoutIdentity: PayoutIdentity;
  resumePrivateSettlementTxHash?: string;
  resumeSourceTxHash?: string;
  onStep?: (step: string) => void;
  onProgress?: CctpProgressHandler;
  onSourceBurn?: (burn: CctpSourceBurn) => void;
}): Promise<CctpExecutionReceipt> {
  let privateSettlementTxHash = params.resumePrivateSettlementTxHash;
  if (privateSettlementTxHash && !/^[0-9a-f]{64}$/i.test(privateSettlementTxHash)) {
    throw new Error("The resumable SPP withdrawal hash is invalid.");
  }
  if (!privateSettlementTxHash) {
    // A confirmed deposit creates pending notes. The SDK deliberately excludes
    // those notes from balance/spend selection until a client sync observes
    // the pool event chain. This is also required when resuming after the
    // deposit receipt was persisted by an earlier runtime.
    await sppSync(params.sppRuntime);
    const targetUnits6 = parseDecimalUnits(params.amountUsdc, 6);
    const route = CCTP_EVM_TESTNET_ROUTES[params.destinationChain];
    const quote = await quoteStandardFee(CCTP_STELLAR_DOMAIN, route.domain);
    const burnUnits6 = grossUpForBps(targetUnits6, quote.minimumFeeBps);
    const withdrawalUnits7 = burnUnits6 * 10n;
    emitProgress(params.onStep, params.onProgress, {
      stage: "spp-withdrawal",
      label: `Authorize the SPP private withdrawal of ${formatSevenDecimalUnits(withdrawalUnits7)} USDC to the app-managed payout identity…`,
      requiresWalletAuthorization: true,
    });
    const withdrawal = normalizeSppOperationReceipt(
      await sppWithdrawToPayout(params.sppRuntime, params.payoutIdentity.address, withdrawalUnits7),
    );
    privateSettlementTxHash = withdrawal.hash;
    emitProgress(params.onStep, params.onProgress, {
      stage: "spp-withdrawal-confirmed",
      label: "SPP withdrawal confirmed. The payout identity is ready for the outbound CCTP authorization.",
      requiresWalletAuthorization: true,
      transactionHash: privateSettlementTxHash,
    });
  }
  return executePayoutIdentityToEvm({
    destinationChain: params.destinationChain,
    sourceId: params.sourceId,
    merchantAddress: params.merchantAddress,
    amountUsdc: params.amountUsdc,
    payoutIdentity: params.payoutIdentity,
    privateSettlementTxHash,
    resumeSourceTxHash: params.resumeSourceTxHash,
    onStep: params.onStep,
    onProgress: params.onProgress,
    onSourceBurn: params.onSourceBurn,
  });
}

export function cctpAttestationUrl(sourceDomain: number, transactionHash: string): string {
  const url = new URL(`${CCTP_IRIS_SANDBOX}/v2/messages/${sourceDomain}`);
  url.searchParams.set("transactionHash", normalizeCctpSourceTransactionHash(sourceDomain, transactionHash));
  return url.toString();
}
