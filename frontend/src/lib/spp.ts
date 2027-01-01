"use client";

import initSpp, {
  bootnodeRequired,
  Client as SdkClient,
  DisclosureRequest,
  Storage as SdkStorage,
  configureTelemetry,
  dump_recent_logs,
  verifySelectiveDisclosure,
  type Account,
  type CircuitLockInput,
  type Client as SppClient,
  type ContractConfigInput,
  type PrivatePool,
  type Storage as SppStorage,
  type UserNoteSummary,
  type WalletSigner,
} from "stellar-private-payments";
import { hash, Keypair, TransactionBuilder } from "@stellar/stellar-sdk";
import type { FundingIdentity, PayoutIdentity, ReceivingIdentity } from "./payoutIdentity";
import { STELLAR_TESTNET_RPC } from "./stellar";
import {
  CONFIDENTIAL_USDC_ISSUER,
  CONFIDENTIAL_USDC_SAC,
  USDC_SCALE,
  TESTNET_NETWORK_PASSPHRASE,
} from "./confidentialWallet";

export const SPP_USDC_SCALE = USDC_SCALE;
export const SPP_USDC_DECIMALS = 7;
// Immutable deployment configuration: 0.0001 USDC charged by each pool
// transaction in the deployed Testnet pool.
export const SPP_USDC_POOL_FEE_UNITS = 1000n;
export const SPP_USDC_POOL_FEE_UNITS6 = SPP_USDC_POOL_FEE_UNITS / 10n;
// This is public Testnet deployment configuration, not a credential. Keep the
// environment override for deployment flexibility, while retaining the
// verified manifest pool when Vercel has no public env injection configured.
export const VERIFIED_SPP_USDC_POOL_CONTRACT_ID = "CC6ULCID5W2HKGL6T6YU4Q7HVCBFOBBZJI77PVSNA7CY6BDFMP2KWYQX";
export const SPP_USDC_POOL_CONTRACT_ID =
  process.env.NEXT_PUBLIC_SPP_USDC_POOL_CONTRACT_ID || VERIFIED_SPP_USDC_POOL_CONTRACT_ID;
export const SPP_BOOTNODE_URL = process.env.NEXT_PUBLIC_SPP_BOOTNODE_URL || "";
export const SPP_USDC_ASSET_CONFIGURATION = {
  kind: "classic" as const,
  code: "USDC",
  issuer: CONFIDENTIAL_USDC_ISSUER,
  tokenContract: CONFIDENTIAL_USDC_SAC,
  decimals: 7,
};
export const SPP_USDC_DEPLOYMENT_SPEC = `classic:USDC:${CONFIDENTIAL_USDC_ISSUER}:${CONFIDENTIAL_USDC_SAC}`;

const SPP_PUBLIC_ROOT = "/spp-v5";
const SPP_DEPLOYMENT_URL = `${SPP_PUBLIC_ROOT}/deployments.json`;
const SPP_CIRCUITS_URL = `${SPP_PUBLIC_ROOT}/circuits/circuits.json`;
const SPP_STORAGE_WORKER_URL = `${SPP_PUBLIC_ROOT}/workers/storage-worker.js`;
const SPP_PROVER_WORKER_URL = `${SPP_PUBLIC_ROOT}/workers/prover-worker.js`;
const SPP_STORAGE_READY_KEY = "tacenda:spp:encrypted-storage:v1";
const SPP_STORAGE_DIAGNOSTICS_KEY = "__tacendaSppStorageDiagnosticsV1";
// The preserved browser profile contains an earlier storage convention. The
// pinned 0.5.0 encrypted worker owns its default directory; passing an
// arbitrary directory does not create a usable SAH pool, so do not pretend the
// legacy directory is compatible. Fresh reconstruction uses the same SDK
// default only in a clean origin/profile and never probes or mutates the
// preserved profile.
const SPP_EXISTING_STORAGE_DIRECTORY = ".opfs-sahpool";
const SPP_FRESH_STORAGE_DIRECTORY = ".opfs-sahpool-encrypted";
const SPP_STORAGE_DATABASE_ID = "spp.encrypted.db";
type SppStorageMode = "existing" | "fresh" | "setup";
type SppStorageEntryPoint = "regular-runtime" | "receiving-runtime";

export interface SppWalletSigner extends WalletSigner { readonly address: string; }

export interface SppRuntime {
  readonly client: SppClient;
  readonly storage: SppStorage;
  readonly sessionId: string;
  readonly account: Account;
  /** Same note owner, but signed and sourced by the fresh payout identity. */
  readonly withdrawalAccount: Account;
  readonly pool: PrivatePool;
  readonly withdrawalPool: PrivatePool;
  readonly address: string;
  readonly payoutAddress: string;
  readonly poolContract: string;
  registrationRequired: boolean;
  readonly stop: () => Promise<void>;
}

/**
 * In-memory access to the user's existing SPP holdings. The passphrase is kept
 * only for the current unlocked browser session so Pay Privately can reopen
 * the same encrypted SPP route; it is never persisted or included in logs.
 */
export interface SppVaultAccess {
  readonly passphrase: string;
  readonly fundingIdentity: FundingIdentity;
  readonly payoutIdentity: PayoutIdentity;
  /** True only for the current prepared/active payment-bound payout record. */
  readonly payoutIdentityIsFresh: boolean;
  readonly runtime: SppRuntime;
  readonly balanceUnits7: bigint;
  readonly noteCount: number;
  readonly notes: readonly SppNoteSnapshot[];
  readonly synchronizedAt: number;
}

/**
 * Plain data copied out of the SDK's WASM note handles. Keeping the handles
 * inside the adapter means a refresh cannot leak one native object per note.
 */
export interface SppNoteSnapshot {
  readonly amount: bigint;
  readonly createdAtLedger: number;
  readonly id: string;
  readonly leafIndex: number;
  readonly pending: boolean;
  readonly poolContractId: string;
  readonly spent: boolean;
}

export interface SppVaultSnapshot {
  readonly balanceUnits7: bigint;
  readonly notes: readonly SppNoteSnapshot[];
  readonly unspentUnits7: bigint;
  readonly pendingUnits7: bigint;
  readonly spentUnits7: bigint;
  readonly zeroValueCount: number;
}

/**
 * Read-only SDK preflight for a direct SPP withdrawal. The SDK's `estimate`
 * reports pool transactions and pool fees; it deliberately does not expose a
 * Soroban XLM resource-fee quote, so that boundary remains explicit here.
 */
export interface SppWithdrawalPreflight {
  readonly amountUnits7: bigint;
  readonly recipient: string;
  readonly poolFeeUnits7: bigint;
  readonly estimateTransactionCount: number;
  readonly estimatePoolFeeUnits7: bigint;
  readonly maxSpendUnits7: bigint;
  readonly availableUnits7: bigint;
  readonly availableNoteCount: number;
  readonly selectedNoteCount: number;
  readonly selectedInputUnits7: bigint;
  readonly changeUnits7: bigint;
  readonly minimumDepositUnits7: bigint;
  readonly maximumDepositUnits7: bigint;
  readonly depositsPaused: boolean;
  readonly networkFee: "not-exposed-by-pinned-sdk-estimate";
}

/**
 * Receiving session: the independent G account signs the pool call, while the
 * existing primary identity remains the private-note owner. The receiving
 * signer is deliberately not asked to derive or register privacy keys.
 */
export interface SppReceivingRuntime {
  readonly client: SppClient;
  readonly storage: SppStorage;
  readonly sessionId: string;
  readonly account: Account;
  readonly pool: PrivatePool;
  readonly address: string;
  readonly noteOwnerAddress: string;
  readonly receivingAddress: string;
  readonly poolContract: string;
  registrationRequired: boolean;
  readonly stop: () => Promise<void>;
}

export interface SppOperationReceipt { hash: string; raw: unknown; }

export interface SppDisclosureRequest {
  selectedCommitments: string[];
  authorityLabel: string;
  authorityIdentityPayloadHex: string;
  purpose: string;
  contextNonce: string;
}

let wasmReady = false;
let deploymentPromise: Promise<ContractConfigInput> | null = null;
let circuitLockPromise: Promise<CircuitLockInput> | null = null;
let activeRuntime: SppRuntime | null = null;
let activeReceivingRuntime: SppReceivingRuntime | null = null;
interface SppSession {
  readonly id: string;
  readonly client: SppClient;
  readonly storage: SppStorage;
}

interface SppDiagnosticRecord {
  at: string;
  kind: string;
  sessionId?: string;
  operation?: string;
  details?: Record<string, unknown>;
}

interface SppActiveOperation {
  id: string;
  operation: string;
  startedAt: string;
}

interface SppGlobalLifecycleState {
  nextSessionNumber: number;
  nextOperationNumber?: number;
  session?: SppSession;
  opening?: Promise<SppSession>;
  diagnosticsInstalled?: boolean;
  telemetryConfigured?: boolean;
  instrumentationStatus?: "inactive" | "initializing" | "active" | "failed";
  instrumentationInitializedAt?: string;
  firstSessionStartedAt?: string;
  synchronizationMode?: "controlled-inline" | "background";
  recentDiagnostics?: SppDiagnosticRecord[];
  activeOperations?: SppActiveOperation[];
}

const SPP_GLOBAL_LIFECYCLE_KEY = "__tacendaSppLifecycleStateV1";
const SPP_DIAGNOSTICS_KEY = "__tacendaSppDiagnosticsV1";
const SPP_SDK_LOGS_KEY = "__tacendaSppSdkLogsV1";

let activeSession: SppSession | null = null;
let sessionOpening: Promise<SppSession> | null = null;
let runtimeOpening: Promise<SppRuntime | SppReceivingRuntime> | null = null;
let runtimeOpeningKey: string | null = null;
const sppClientTails = new WeakMap<object, Promise<void>>();
const sppSyncInFlight = new WeakMap<object, Promise<void>>();

function globalSppLifecycleState(): SppGlobalLifecycleState {
  if (typeof window === "undefined") throw new Error("SPP browser proving requires a browser context.");
  const globalWindow = window as unknown as Record<string, unknown>;
  const existing = globalWindow[SPP_GLOBAL_LIFECYCLE_KEY];
  if (existing && typeof existing === "object") return existing as SppGlobalLifecycleState;
  const state: SppGlobalLifecycleState = { nextSessionNumber: 1 };
  globalWindow[SPP_GLOBAL_LIFECYCLE_KEY] = state;
  return state;
}

function isAbortError(error: unknown): boolean {
  return Boolean(error && typeof error === "object" &&
    ((error as { name?: unknown }).name === "AbortError" ||
      String((error as { message?: unknown }).message || "").toLowerCase().includes("signal is aborted")));
}

function sanitizeSppSensitiveText(text: string): string {
  return text
    .replace(/0x[0-9a-f]{64}/gi, "<redacted-hex>")
    .replace(/\b[GM][A-Z2-7]{55}\b/g, "<redacted-stellar-address>")
    .replace(/\b[CW][A-Z2-7]{55}\b/g, "<redacted-stellar-contract>")
    .replace(/((?:passphrase|password|private[ _-]?key|secret|seed|note(?:[ _-]?key|[ _-]?data)?)\b[^:\n=]*[:=]\s*)("[^"]*"|'[^']*'|[^\s,}]+)/gi, "$1<redacted>");
}

function sanitizeSppDiagnosticValue(value: unknown, key = ""): unknown {
  if (/passphrase|password|private[ _-]?key|secret|seed/i.test(key)) return "<redacted>";
  if (typeof value === "string") return sanitizeSppSensitiveText(value);
  if (Array.isArray(value)) return value.map((item) => sanitizeSppDiagnosticValue(item));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([childKey, childValue]) => [
      childKey,
      sanitizeSppDiagnosticValue(childValue, childKey),
    ]));
  }
  return value;
}

function diagnosticError(error: unknown): Record<string, unknown> {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: sanitizeSppSensitiveText(error.message),
      stack: error.stack ? sanitizeSppSensitiveText(error.stack) : undefined,
    };
  }
  return { value: sanitizeSppSensitiveText(String(error)) };
}

function publishSppDiagnostics(state: SppGlobalLifecycleState): void {
  if (typeof window === "undefined") return;
  const globalWindow = window as unknown as Record<string, unknown>;
  globalWindow[SPP_DIAGNOSTICS_KEY] = {
    version: 1,
    status: state.instrumentationStatus || "inactive",
    instrumentationInitializedAt: state.instrumentationInitializedAt || null,
    firstSessionStartedAt: state.firstSessionStartedAt || null,
    listenerInstalled: state.diagnosticsInstalled === true,
    sdkTelemetryConfigured: state.telemetryConfigured === true,
    synchronizationMode: state.synchronizationMode || "controlled-inline",
    sessionId: state.session?.id || null,
    activeOperations: state.activeOperations || [],
    recentDiagnostics: state.recentDiagnostics || [],
  };
}

function publishSppSdkLogStatus(
  status: "not-captured" | "capturing" | "captured" | "capture-failed",
  details: Record<string, unknown> = {},
): void {
  if (typeof window === "undefined") return;
  const globalWindow = window as unknown as Record<string, unknown>;
  globalWindow[SPP_SDK_LOGS_KEY] = {
    version: 1,
    status,
    ...details,
  };
}

function sanitizeSppSdkLogs(logs: string): string {
  return sanitizeSppSensitiveText(logs);
}

function initializeSppDiagnostics(): void {
  if (typeof window === "undefined") return;
  const state = globalSppLifecycleState();
  state.instrumentationStatus ??= "inactive";
  state.instrumentationInitializedAt ??= new Date().toISOString();
  state.synchronizationMode ??= "controlled-inline";
  state.activeOperations ??= [];
  state.recentDiagnostics ??= [];
  publishSppDiagnostics(state);
  const globalWindow = window as unknown as Record<string, unknown>;
  if (!globalWindow[SPP_SDK_LOGS_KEY]) {
    publishSppSdkLogStatus("not-captured", {
      capturedAt: null,
      reason: "No SPP SDK log snapshot has been captured yet.",
      logs: null,
    });
  }
}

function recordSppDiagnostic(
  state: SppGlobalLifecycleState,
  kind: string,
  details: Record<string, unknown> = {},
  sessionId?: string,
  operation?: string,
): void {
  state.recentDiagnostics ??= [];
  state.recentDiagnostics.push({
    at: new Date().toISOString(),
    kind,
    ...(sessionId ? { sessionId } : {}),
    ...(operation ? { operation } : {}),
    details,
  });
  if (state.recentDiagnostics.length > 200) state.recentDiagnostics.splice(0, state.recentDiagnostics.length - 200);
  publishSppDiagnostics(state);
}

function captureSppSdkLogs(state: SppGlobalLifecycleState, reason: string): void {
  publishSppSdkLogStatus("capturing", { capturedAt: null, reason, logs: null });
  void dump_recent_logs().then((logs) => {
    const sanitizedLogs = sanitizeSppSdkLogs(logs);
    publishSppSdkLogStatus("captured", { capturedAt: new Date().toISOString(), reason, logs: sanitizedLogs });
    recordSppDiagnostic(state, "sdk-telemetry-captured", { reason, bytes: sanitizedLogs.length });
  }).catch((error) => {
    publishSppSdkLogStatus("capture-failed", { capturedAt: new Date().toISOString(), reason, error: diagnosticError(error), logs: null });
    recordSppDiagnostic(state, "sdk-telemetry-capture-failed", { reason, error: diagnosticError(error) });
  });
}

function configureSppTelemetry(state: SppGlobalLifecycleState): void {
  if (state.telemetryConfigured) return;
  try {
    // Keep SDK diagnostics in its bounded ring buffer. Sensitive Tier-1 values
    // remain disabled, and normal users do not receive a raw Rust log stream.
    configureTelemetry({
      level: "debug",
      sink: "ringBuffer",
      ringBufferBytes: 256 * 1024,
      revealSensitive: false,
    });
    state.telemetryConfigured = true;
    recordSppDiagnostic(state, "sdk-telemetry-configured", {
      sink: "ringBuffer",
      ringBufferBytes: 256 * 1024,
      revealSensitive: false,
    });
  } catch (error) {
    recordSppDiagnostic(state, "sdk-telemetry-configuration-failed", { error: diagnosticError(error) });
  }
}

function installSppDiagnostics(state: SppGlobalLifecycleState): void {
  if (state.diagnosticsInstalled || typeof window === "undefined") return;
  state.diagnosticsInstalled = true;
  state.activeOperations ??= [];
  state.recentDiagnostics ??= [];
  state.instrumentationStatus = state.instrumentationStatus === "active" ? "active" : "initializing";
  publishSppDiagnostics(state);
  window.addEventListener("unhandledrejection", (event) => {
    if (!isAbortError(event.reason)) return;
    const details = {
      error: diagnosticError(event.reason),
      activeOperations: state.activeOperations || [],
      lastDiagnostics: (state.recentDiagnostics || []).slice(-8).map(({ at, kind, sessionId, operation }) => ({ at, kind, sessionId, operation })),
      rpcUrl: STELLAR_TESTNET_RPC,
      storageWorkerUrl: SPP_STORAGE_WORKER_URL,
    };
    recordSppDiagnostic(state, "unhandled-abort", details, state.session?.id, "unhandled asynchronous rejection");
    // Diagnostic only: deliberately do not call preventDefault(). Genuine
    // failures remain visible in development and production telemetry.
    console.error("[Tacenda][SPP] unhandled abort diagnostic", {
      sessionId: state.session?.id || "opening",
      operation: "unhandled asynchronous rejection",
      rpcUrl: STELLAR_TESTNET_RPC,
      storageWorkerUrl: SPP_STORAGE_WORKER_URL,
      error: diagnosticError(event.reason),
      activeOperations: state.activeOperations || [],
    });
    captureSppSdkLogs(state, "unhandled-abort");
  });
  window.addEventListener("error", (event) => {
    if (!isAbortError(event.error) && !isAbortError(event.message)) return;
    const details = {
      error: diagnosticError(event.error || event.message),
      activeOperations: state.activeOperations || [],
      lastDiagnostics: (state.recentDiagnostics || []).slice(-8).map(({ at, kind, sessionId, operation }) => ({ at, kind, sessionId, operation })),
      rpcUrl: STELLAR_TESTNET_RPC,
      storageWorkerUrl: SPP_STORAGE_WORKER_URL,
    };
    recordSppDiagnostic(state, "window-abort-error", details, state.session?.id, "window error");
    // Diagnostic only: this listener does not hide the Next.js error overlay.
    console.error("[Tacenda][SPP] runtime abort diagnostic", {
      sessionId: state.session?.id || "opening",
      operation: "window error",
      rpcUrl: STELLAR_TESTNET_RPC,
      storageWorkerUrl: SPP_STORAGE_WORKER_URL,
      error: diagnosticError(event.error || event.message),
      activeOperations: state.activeOperations || [],
    });
    captureSppSdkLogs(state, "window-abort-error");
  });
}

async function runSppOperation<T>(session: SppSession, operation: string, work: () => Promise<T>): Promise<T> {
  const lifecycle = globalSppLifecycleState();
  lifecycle.nextOperationNumber = (lifecycle.nextOperationNumber || 0) + 1;
  const operationId = `${session.id}-operation-${lifecycle.nextOperationNumber}`;
  lifecycle.activeOperations ??= [];
  lifecycle.activeOperations.push({ id: operationId, operation, startedAt: new Date().toISOString() });
  recordSppDiagnostic(lifecycle, "operation-start", { operationId }, session.id, operation);
  try {
    const result = await work();
    recordSppDiagnostic(lifecycle, "operation-complete", { operationId }, session.id, operation);
    return result;
  } catch (error) {
    recordSppDiagnostic(lifecycle, "operation-failed", {
      operationId,
      abort: isAbortError(error),
      error: diagnosticError(error),
    }, session.id, operation);
    console.error("[Tacenda][SPP] operation failed", {
      sessionId: session.id,
      operation,
      rpcUrl: STELLAR_TESTNET_RPC,
      storageWorkerUrl: SPP_STORAGE_WORKER_URL,
      abort: isAbortError(error),
      error: diagnosticError(error),
    });
    if (isAbortError(error)) {
      throw new Error(`SPP ${operation} was cancelled before completion. No private settlement was submitted; retry the current stage.`, { cause: error });
    }
    throw error;
  } finally {
    lifecycle.activeOperations = (lifecycle.activeOperations || []).filter((entry) => entry.id !== operationId);
    publishSppDiagnostics(lifecycle);
  }
}

function sessionForClient(client: SppClient, sessionId: string): SppSession {
  const lifecycle = globalSppLifecycleState();
  const session = activeSession?.client === client
    ? activeSession
    : lifecycle.session?.client === client
      ? lifecycle.session
      : null;
  if (!session || session.id !== sessionId) {
    throw new Error("The SPP session changed before the operation completed; reopen the current route and retry.");
  }
  return session;
}

/**
 * The SDK's inline SyncHandle starts a fresh catch-up for each caller and does
 * not coalesce concurrent calls. Serialize all post-open calls made through
 * this adapter on the shared client so a refresh cannot race a financial
 * boundary or a runtime stop. This is an application boundary only; SDK errors
 * still reject.
 */
function enqueueSppClientOperation<T>(
  client: SppClient,
  sessionId: string,
  operation: string,
  work: () => Promise<T>,
): Promise<T> {
  const previous = sppClientTails.get(client) || Promise.resolve();
  const current = previous
    .catch(() => undefined)
    .then(() => runSppOperation(sessionForClient(client, sessionId), operation, work));
  sppClientTails.set(client, current.then(() => undefined, () => undefined));
  return current;
}

async function waitForSppClientIdle(client: SppClient): Promise<void> {
  await (sppClientTails.get(client) || Promise.resolve());
}

function assertValidGAddress(address: string): void {
  if (!/^G[A-Z2-7]{55}$/.test(address)) {
    throw new Error("SPP requires a valid Stellar G-address; contract addresses are not supported by this adapter.");
  }
}

export function createSppWalletSigner(identity: PayoutIdentity): SppWalletSigner {
  const keypair = identity.keypair;
  return {
    address: identity.address,
    async getPublicKey(): Promise<string> { return identity.address; },
    async signTransaction(xdr: string, opts = {}) {
      const transaction = TransactionBuilder.fromXDR(xdr, opts.networkPassphrase || TESTNET_NETWORK_PASSPHRASE);
      transaction.sign(keypair);
      return { signedTxXdr: transaction.toXDR(), signerAddress: identity.address };
    },
    async signAuthEntry(xdr: string) {
      return { signedAuthEntry: keypair.sign(hash(Buffer.from(xdr, "base64"))).toString("base64"), signerAddress: identity.address };
    },
    async signMessage(message: string) {
      return {
        signedMessage: keypair.sign(hash(Buffer.from(`Stellar Signed Message:\n${message}`, "utf8"))).toString("base64"),
        signerAddress: identity.address,
      };
    },
  };
}

async function ensureWasm(): Promise<void> {
  if (typeof window === "undefined") throw new Error("SPP browser proving requires a browser context.");
  if (wasmReady) return;
  await initSpp();
  wasmReady = true;
}

function configuredPool(poolContract = SPP_USDC_POOL_CONTRACT_ID): string {
  if (!poolContract || !/^C[A-Z2-7]{55}$/.test(poolContract)) {
    throw new Error("SPP USDC is not configured. Set NEXT_PUBLIC_SPP_USDC_POOL_CONTRACT_ID to the deployed Testnet pool.");
  }
  return poolContract;
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`SPP configuration could not be loaded (${response.status}).`);
  return response.json() as Promise<T>;
}

async function loadDeployment(): Promise<ContractConfigInput> {
  deploymentPromise ??= fetchJson<ContractConfigInput>(SPP_DEPLOYMENT_URL).then((config) => {
    const pool = config.pools.find((entry) => entry.poolContractId === SPP_USDC_POOL_CONTRACT_ID);
    if (!pool || pool.tokenContractId !== CONFIDENTIAL_USDC_SAC || pool.asset.kind !== "classic" ||
        pool.asset.code !== "USDC" || pool.asset.issuer !== CONFIDENTIAL_USDC_ISSUER) {
      throw new Error("The configured SPP deployment does not contain Tacenda's verified USDC SAC pool.");
    }
    return config;
  });
  return deploymentPromise;
}

async function loadCircuitLock(): Promise<CircuitLockInput> {
  circuitLockPromise ??= fetchJson<CircuitLockInput>(SPP_CIRCUITS_URL);
  return circuitLockPromise;
}

async function databaseKey(passphrase: string): Promise<Uint8Array> {
  if (!passphrase) throw new Error("The Vault recovery passphrase is required to open encrypted SPP storage.");
  const bytes = new TextEncoder().encode(`Tacenda SPP encrypted notes v1\0${passphrase}`);
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return String((error as { message?: unknown } | null)?.message || error);
}

function isMissingSppStorageError(error: unknown): boolean {
  return /file not found|no such file|not found.*spp\.encrypted\.db/i.test(errorMessage(error));
}

function isSppPurposeMismatchError(error: unknown): boolean {
  return /database create\/open purpose does not match existing file/i.test(errorMessage(error));
}

function safeStorageDiagnosticError(error: unknown): string {
  return sanitizeSppSensitiveText(errorMessage(error));
}

function storageDiagnosticStack(): string {
  return new Error().stack?.split("\n").slice(2, 8).join("\n") || "unavailable";
}

interface SppOpfsLocation {
  directoryPresent: boolean;
  databasePresent: boolean;
  probeError?: string;
}

interface SppOpfsProbe {
  opfsSupported: boolean;
  locations: Record<string, SppOpfsLocation>;
  probeError?: string;
}

async function inspectSppOpfsLocation(
  root: { getDirectoryHandle?: (name: string, options?: { create?: boolean }) => Promise<unknown> },
  directoryName: string,
): Promise<SppOpfsLocation> {
  if (typeof root.getDirectoryHandle !== "function") return { directoryPresent: false, databasePresent: false };
  let directory: { getFileHandle?: (name: string, options?: { create?: boolean }) => Promise<unknown> };
  try {
    directory = await root.getDirectoryHandle(directoryName, { create: false }) as typeof directory;
  } catch (error) {
    if (String((error as { name?: unknown })?.name || "") === "NotFoundError") {
      return { directoryPresent: false, databasePresent: false };
    }
    return { directoryPresent: false, databasePresent: false, probeError: safeStorageDiagnosticError(error) };
  }
  if (typeof directory.getFileHandle !== "function") return { directoryPresent: true, databasePresent: false };
  try {
    await directory.getFileHandle(SPP_STORAGE_DATABASE_ID, { create: false });
    return { directoryPresent: true, databasePresent: true };
  } catch (error) {
    if (String((error as { name?: unknown })?.name || "") === "NotFoundError") {
      return { directoryPresent: true, databasePresent: false };
    }
    return { directoryPresent: true, databasePresent: false, probeError: safeStorageDiagnosticError(error) };
  }
}

async function inspectSppOpfsLocations(): Promise<SppOpfsProbe> {
  const storage = typeof navigator === "undefined" ? null : navigator.storage as unknown as {
    getDirectory?: () => Promise<unknown>;
  };
  if (!storage || typeof storage.getDirectory !== "function") {
    return { opfsSupported: false, locations: {} };
  }
  try {
    const root = await storage.getDirectory() as {
      getDirectoryHandle?: (name: string, options?: { create?: boolean }) => Promise<unknown>;
    };
    const locations = {
      [SPP_EXISTING_STORAGE_DIRECTORY]: await inspectSppOpfsLocation(root, SPP_EXISTING_STORAGE_DIRECTORY),
      [SPP_FRESH_STORAGE_DIRECTORY]: await inspectSppOpfsLocation(root, SPP_FRESH_STORAGE_DIRECTORY),
    };
    const probeErrors = Object.values(locations).map((location) => location.probeError).filter(Boolean);
    return {
      opfsSupported: true,
      locations,
      ...(probeErrors.length > 0 ? { probeError: probeErrors.join(" | ") } : {}),
    };
  } catch (error) {
    return {
      opfsSupported: true,
      locations: {},
      probeError: safeStorageDiagnosticError(error),
    };
  }
}

function storageProbeDiagnostics(probe: SppOpfsProbe): Record<string, unknown> {
  return {
    opfsSupported: probe.opfsSupported,
    existingDirectory: SPP_EXISTING_STORAGE_DIRECTORY,
    existingDirectoryPresent: probe.locations[SPP_EXISTING_STORAGE_DIRECTORY]?.directoryPresent || false,
    existingDatabasePresent: probe.locations[SPP_EXISTING_STORAGE_DIRECTORY]?.databasePresent || false,
    freshDirectory: SPP_FRESH_STORAGE_DIRECTORY,
    freshDirectoryPresent: probe.locations[SPP_FRESH_STORAGE_DIRECTORY]?.directoryPresent || false,
    freshDatabasePresent: probe.locations[SPP_FRESH_STORAGE_DIRECTORY]?.databasePresent || false,
    ...(probe.probeError ? { probeError: probe.probeError } : {}),
  };
}

function assertPinnedSdkStorageLocation(probe: SppOpfsProbe): void {
  const legacy = probe.locations[SPP_EXISTING_STORAGE_DIRECTORY];
  const current = probe.locations[SPP_FRESH_STORAGE_DIRECTORY];
  if (legacy?.databasePresent && current?.databasePresent) {
    throw new Error("Multiple SPP encrypted storage databases are present; refusing to choose or modify one.");
  }
  if (legacy?.directoryPresent && !current?.directoryPresent) {
    throw new Error(
      `The preserved Vault is in legacy ${SPP_EXISTING_STORAGE_DIRECTORY} storage, but the pinned encrypted SDK expects ${SPP_FRESH_STORAGE_DIRECTORY}/${SPP_STORAGE_DATABASE_ID}. Refusing an unverified migration or replacement database.`,
    );
  }
}

function hasSppOpfsLocation(probe: SppOpfsProbe): boolean {
  return Object.values(probe.locations).some((location) => location.directoryPresent || location.databasePresent);
}

function recordSppStorageDiagnostic(event: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  const globalWindow = window as unknown as Record<string, unknown>;
  const current = globalWindow[SPP_STORAGE_DIAGNOSTICS_KEY];
  const previous = current && typeof current === "object" ? current as { events?: unknown } : null;
  const events = Array.isArray(previous?.events) ? previous.events.slice(-39) : [];
  const nextEvent = sanitizeSppDiagnosticValue({ at: new Date().toISOString(), ...event }) as Record<string, unknown>;
  globalWindow[SPP_STORAGE_DIAGNOSTICS_KEY] = { version: 1, events: [...events, nextEvent] };
  console.info("[Tacenda][SPP] storage diagnostic", nextEvent);
}

async function openSppStorage(
  passphrase: string,
  mode: Exclude<SppStorageMode, "setup">,
  entryPoint: SppStorageEntryPoint,
  requestedMode: SppStorageMode = mode,
): Promise<SppStorage> {
  const createNew = mode === "fresh";
  const expectedPurpose = createNew ? "create" : "open";
  const callSite = storageDiagnosticStack();
  const opfsProbe = await inspectSppOpfsLocations();
  if (!createNew) assertPinnedSdkStorageLocation(opfsProbe);
  // The pinned worker resolves its encrypted database in
  // .opfs-sahpool-encrypted when no override is supplied. Runtime evidence
  // shows that an override to an empty/legacy directory is not a valid create
  // path, so leave directory unset and let the SDK own this resolution.
  const storageDirectory = SPP_FRESH_STORAGE_DIRECTORY;
  recordSppStorageDiagnostic({
    event: "opfs-probe",
    entryPoint,
    requestedMode,
    storageMode: mode,
    createNew,
    expectedPurpose,
    requestedDatabaseId: SPP_STORAGE_DATABASE_ID,
    storageDirectory,
    ...storageProbeDiagnostics(opfsProbe),
    callSite,
  });
  recordSppStorageDiagnostic({
    event: "open-request",
    entryPoint,
    requestedMode,
    storageMode: mode,
    createNew,
    expectedPurpose,
    requestedDatabaseId: SPP_STORAGE_DATABASE_ID,
    storageDirectory,
    callSite,
  });
  try {
    const storage = await SdkStorage.open({
      workerUrl: SPP_STORAGE_WORKER_URL,
      createNew,
      keyProvider: (databaseId, purpose) => {
        recordSppStorageDiagnostic({
          event: "key-provider",
          entryPoint,
          requestedMode,
          storageMode: mode,
          createNew,
          expectedPurpose,
          databaseId,
          actualPurpose: purpose,
          purposeMatches: purpose === expectedPurpose,
          storageDirectory,
          callSite,
        });
        return databaseKey(passphrase);
      },
    });
    localStorage.setItem(SPP_STORAGE_READY_KEY, "ready");
    recordSppStorageDiagnostic({
      event: "open-success",
      entryPoint,
      requestedMode,
      storageMode: mode,
      createNew,
      expectedPurpose,
      requestedDatabaseId: SPP_STORAGE_DATABASE_ID,
      storageDirectory,
      callSite,
    });
    return storage;
  } catch (error) {
    const purposeMismatch = isSppPurposeMismatchError(error);
    recordSppStorageDiagnostic({
      event: "open-failure",
      entryPoint,
      requestedMode,
      storageMode: mode,
      createNew,
      expectedPurpose,
      requestedDatabaseId: SPP_STORAGE_DATABASE_ID,
      failureClass: purposeMismatch
        ? (createNew ? "existing-database-rejected-by-fresh-open" : "existing-database-unavailable-for-reopen")
        : undefined,
      storageDirectory,
      error: safeStorageDiagnosticError(error),
      callSite,
    });
    if (purposeMismatch) {
      throw new Error(
        createNew
          ? "The encrypted SPP database already exists, so fresh initialization was refused; the existing Vault was not replaced."
          : "The encrypted SPP database could not be reopened in this browser origin; no Vault data was changed. Approved identity reconstruction requires a clean profile.",
        { cause: error },
      );
    }
    throw error;
  }
}

async function openSppStorageForSetup(passphrase: string, entryPoint: SppStorageEntryPoint): Promise<SppStorage> {
  const probe = await inspectSppOpfsLocations();
  if (probe.opfsSupported && !probe.probeError && !hasSppOpfsLocation(probe)) {
    return openSppStorage(passphrase, "fresh", entryPoint, "setup");
  }
  try {
    // A stale or missing app marker must never make an existing OPFS database
    // take the SDK's create path. The SDK is the authority on file existence.
    return await openSppStorage(passphrase, "existing", entryPoint, "setup");
  } catch (error) {
    if (!isMissingSppStorageError(error)) throw error;
    return openSppStorage(passphrase, "fresh", entryPoint, "setup");
  }
}

/**
 * Path A is deliberately limited to a clean browser profile. A populated
 * OPFS store must never be silently replaced by identity reconstruction.
 */
export async function hasSppEncryptedStorage(): Promise<boolean> {
  if (typeof localStorage !== "undefined" && localStorage.getItem(SPP_STORAGE_READY_KEY) === "ready") return true;
  const probe = await inspectSppOpfsLocations();
  // If the browser cannot be inspected safely, fail closed rather than risk
  // restoring identity material into an unknown profile.
  if (!probe.opfsSupported || probe.probeError) return true;
  return hasSppOpfsLocation(probe);
}

function freeSppHandles(
  pool: PrivatePool | null,
  withdrawalPool: PrivatePool | null,
  fundingAccount: Account | null,
  withdrawalAccount: Account | null,
): void {
  // Account and pool handles are owned by the individual route runtime. The
  // Client/background-sync loop and its OPFS Storage are page-local shared
  // resources and intentionally remain alive across route/account changes.
  pool?.free();
  withdrawalPool?.free();
  fundingAccount?.free();
  withdrawalAccount?.free();
}

/**
 * Opens the SDK's page-local deployment session once. The upstream SDK's
 * background indexer is an independently spawned task whose stop method only
 * requests cancellation and has no awaitable join. Tacenda therefore keeps one
 * long-lived client/storage session and uses the SDK's default inline mode plus
 * explicit `client.sync()` at financial boundaries. This preserves note
 * discovery and balance correctness without an idle task whose timed-out fetch
 * cancellation can become an unhandled browser rejection.
 */
async function openSppSession(params: {
  passphrase: string;
  storageMode: SppStorageMode;
  entryPoint: SppStorageEntryPoint;
  bootnodeUrl?: string;
}): Promise<SppSession> {
  const lifecycle = globalSppLifecycleState();
  const requestedCreateNew = params.storageMode === "fresh";
  recordSppStorageDiagnostic({
    event: "session-request",
    entryPoint: params.entryPoint,
    requestedMode: params.storageMode,
    createNew: requestedCreateNew,
    expectedPurpose: requestedCreateNew ? "create" : params.storageMode === "existing" ? "open" : "setup-existing-then-create",
    requestedDatabaseId: "spp.encrypted.db",
    callSite: storageDiagnosticStack(),
  });
  lifecycle.instrumentationStatus = lifecycle.instrumentationStatus === "active" ? "active" : "initializing";
  lifecycle.instrumentationInitializedAt ??= new Date().toISOString();
  lifecycle.synchronizationMode = "controlled-inline";
  publishSppDiagnostics(lifecycle);
  installSppDiagnostics(lifecycle);
  if (params.storageMode === "fresh" && (lifecycle.session || lifecycle.opening || activeSession || sessionOpening)) {
    recordSppStorageDiagnostic({
      event: "session-request-blocked",
      entryPoint: params.entryPoint,
      requestedMode: params.storageMode,
      createNew: true,
      expectedPurpose: "create",
      reason: "fresh mode requires a clean page-local lifecycle",
    });
    throw new Error("Fresh SPP storage initialization requires a clean browser profile; an existing SPP session is active.");
  }
  if (lifecycle.session) {
    activeSession = lifecycle.session;
    recordSppStorageDiagnostic({
      event: "session-reuse",
      entryPoint: params.entryPoint,
      requestedMode: params.storageMode,
      createNew: requestedCreateNew,
      expectedPurpose: requestedCreateNew ? "create" : params.storageMode === "existing" ? "open" : "setup-existing-then-create",
      sessionId: activeSession.id,
      reason: "global lifecycle session cache",
    });
    console.info("[Tacenda][SPP] session:reuse", { sessionId: activeSession.id, reason: "module or route lifecycle reuse" });
    return activeSession;
  }
  if (activeSession) {
    recordSppStorageDiagnostic({
      event: "session-reuse",
      entryPoint: params.entryPoint,
      requestedMode: params.storageMode,
      createNew: requestedCreateNew,
      expectedPurpose: requestedCreateNew ? "create" : params.storageMode === "existing" ? "open" : "setup-existing-then-create",
      sessionId: activeSession.id,
      reason: "module session cache",
    });
    return activeSession;
  }
  if (lifecycle.opening) {
    sessionOpening = lifecycle.opening;
    recordSppStorageDiagnostic({
      event: "session-wait",
      entryPoint: params.entryPoint,
      requestedMode: params.storageMode,
      createNew: requestedCreateNew,
      expectedPurpose: requestedCreateNew ? "create" : params.storageMode === "existing" ? "open" : "setup-existing-then-create",
      reason: "global lifecycle opening cache",
    });
    return lifecycle.opening;
  }
  if (sessionOpening) {
    recordSppStorageDiagnostic({
      event: "session-wait",
      entryPoint: params.entryPoint,
      requestedMode: params.storageMode,
      createNew: requestedCreateNew,
      expectedPurpose: requestedCreateNew ? "create" : params.storageMode === "existing" ? "open" : "setup-existing-then-create",
      reason: "module session opening cache",
    });
    return sessionOpening;
  }

  const opening = (async () => {
    recordSppDiagnostic(lifecycle, "session-open-start", {
      rpcUrl: STELLAR_TESTNET_RPC,
      storageWorkerUrl: SPP_STORAGE_WORKER_URL,
      proverWorkerUrl: SPP_PROVER_WORKER_URL,
    }, undefined, "SPP session open");
    await ensureWasm();
    configureSppTelemetry(lifecycle);
    const [contractConfig, circuitLock, storage] = await Promise.all([
      loadDeployment(), loadCircuitLock(), (async () => {
        recordSppDiagnostic(lifecycle, "storage-open-start", {
          workerUrl: SPP_STORAGE_WORKER_URL,
          encrypted: true,
        }, undefined, "OPFS encrypted storage open");
        const opened = params.storageMode === "setup"
          ? await openSppStorageForSetup(params.passphrase, params.entryPoint)
          : await openSppStorage(params.passphrase, params.storageMode, params.entryPoint);
        recordSppDiagnostic(lifecycle, "storage-open-complete", {
          workerUrl: SPP_STORAGE_WORKER_URL,
          encrypted: true,
        }, undefined, "OPFS encrypted storage open");
        return opened;
      })(),
    ]);
    console.info("[Tacenda][SPP] storage:open:complete", { poolContract: SPP_USDC_POOL_CONTRACT_ID });
    recordSppDiagnostic(lifecycle, "bootnode-check-start", { rpcUrl: STELLAR_TESTNET_RPC }, undefined, "historical-sync bootnode check");
    const needsBootnode = await bootnodeRequired(STELLAR_TESTNET_RPC, storage, { contractConfig });
    recordSppDiagnostic(lifecycle, "bootnode-check-complete", { rpcUrl: STELLAR_TESTNET_RPC, required: needsBootnode }, undefined, "historical-sync bootnode check");
    const bootnodeUrl = params.bootnodeUrl || SPP_BOOTNODE_URL;
    if (needsBootnode && !bootnodeUrl) {
      throw new Error("SPP requires a historical-sync bootnode for this browser state; configure NEXT_PUBLIC_SPP_BOOTNODE_URL before continuing.");
    }
    recordSppDiagnostic(lifecycle, "client-open-start", { rpcUrl: STELLAR_TESTNET_RPC }, undefined, "SPP client open");
    const client = await SdkClient.new({
      rpcUrl: STELLAR_TESTNET_RPC,
      storage,
      contractConfig,
      circuitLock,
      circuitsBaseUrl: `${window.location.origin}${SPP_PUBLIC_ROOT}/circuits/`,
      proverWorkerUrl: `${window.location.origin}${SPP_PROVER_WORKER_URL}`,
      bootnodeUrl: bootnodeUrl || undefined,
    });
    recordSppDiagnostic(lifecycle, "client-open-complete", { rpcUrl: STELLAR_TESTNET_RPC }, undefined, "SPP client open");
    const sessionId = `spp-session-${lifecycle.nextSessionNumber}`;
    lifecycle.nextSessionNumber += 1;
    const session = { id: sessionId, client, storage } satisfies SppSession;
    // Do not start the SDK's independently spawned background loop here. The
    // SDK defaults to inline synchronization, and every deposit/withdrawal
    // boundary calls sppSync() explicitly before financial state changes.
    lifecycle.synchronizationMode = "controlled-inline";
    recordSppDiagnostic(lifecycle, "controlled-synchronization-enabled", {
      mode: lifecycle.synchronizationMode,
      reason: "SDK background indexer can expose timed-out fetch cancellation as an unhandled browser rejection; explicit sync remains required at financial boundaries.",
    }, sessionId, "SPP controlled synchronization");
    console.info("[Tacenda][SPP] client:controlled-sync:ready", {
      sessionId,
      mode: lifecycle.synchronizationMode,
      poolContract: SPP_USDC_POOL_CONTRACT_ID,
    });
    activeSession = session;
    lifecycle.session = session;
    lifecycle.firstSessionStartedAt ??= new Date().toISOString();
    lifecycle.instrumentationStatus = "active";
    publishSppDiagnostics(lifecycle);
    recordSppDiagnostic(lifecycle, "session-open-complete", {
      synchronizationMode: lifecycle.synchronizationMode,
    }, sessionId, "SPP session open");
    return session;
  })().catch((error) => {
    lifecycle.instrumentationStatus = "failed";
    publishSppDiagnostics(lifecycle);
    recordSppDiagnostic(lifecycle, "session-open-failed", { error: diagnosticError(error) }, undefined, "SPP session open");
    throw error;
  }).finally(() => {
    sessionOpening = null;
    if (lifecycle.opening === opening) lifecycle.opening = undefined;
  });
  sessionOpening = opening;
  lifecycle.opening = opening;
  return opening;
}

/**
 * The SDK deliberately keeps privacy-key derivation explicit. `Client.account`
 * only binds a signer; it does not create or restore the note/encryption keys.
 * Verify the persisted values immediately so a later pool call cannot fail with
 * the less actionable "derive privacy keys first" error.
 */
async function deriveAndVerifyPrivacyKeys(
  account: Account,
  identityAddress: string,
  role: "funding" | "payout",
): Promise<void> {
  console.info("[Tacenda][SPP] privacy-keys:derive:start", { role, address: identityAddress });
  const derived = await account.derivePrivacyKeys();
  let persisted: Awaited<ReturnType<Account["privacyKeys"]>> | null = null;
  try {
    persisted = await account.privacyKeys();
    if (
      derived.notePublicKey !== persisted.notePublicKey ||
      derived.encryptionPublicKey !== persisted.encryptionPublicKey
    ) {
      throw new Error(`SPP privacy-key persistence mismatch for the ${role} identity ${identityAddress}.`);
    }
    console.info("[Tacenda][SPP] privacy-keys:derive:complete", { role, address: identityAddress });
  } finally {
    derived.free();
    persisted?.free();
  }
}

/** Opens the upstream SDK against Tacenda's deployed USDC-specific configuration. */
async function openSppRuntimeInternal(params: {
  identity: PayoutIdentity;
  payoutIdentity: PayoutIdentity;
  passphrase: string;
  storageMode: SppStorageMode;
  poolContract?: string;
  bootnodeUrl?: string;
}): Promise<SppRuntime> {
  assertValidGAddress(params.identity.address);
  assertValidGAddress(params.payoutIdentity.address);
  if (params.identity.address === params.payoutIdentity.address) {
    throw new Error("SPP funding and payout identities must be independent Stellar accounts.");
  }
  const poolContract = configuredPool(params.poolContract);
  if (
    activeRuntime &&
    activeRuntime.address === params.identity.address &&
    activeRuntime.payoutAddress === params.payoutIdentity.address &&
    activeRuntime.poolContract === poolContract
  ) {
    return activeRuntime;
  }
  const session = await openSppSession({ ...params, entryPoint: "regular-runtime" });
  const { client, storage } = session;
  let cleanupFundingAccount: Account | null = null;
  let cleanupWithdrawalAccount: Account | null = null;
  let cleanupPool: PrivatePool | null = null;
  let cleanupWithdrawalPool: PrivatePool | null = null;
  try {
    const account = await client.account(
      { networkPassphrase: TESTNET_NETWORK_PASSPHRASE, userAddress: params.identity.address },
      createSppWalletSigner(params.identity),
    );
    cleanupFundingAccount = account;
    console.info("[Tacenda][SPP] account:bound", { role: "funding", address: account.userAddress });
    await deriveAndVerifyPrivacyKeys(account, params.identity.address, "funding");

    const withdrawalAccount = await client.account(
      {
        networkPassphrase: TESTNET_NETWORK_PASSPHRASE,
        userAddress: params.identity.address,
        signerAddress: params.payoutIdentity.address,
      },
      createSppWalletSigner(params.payoutIdentity),
    );
    cleanupWithdrawalAccount = withdrawalAccount;
    console.info("[Tacenda][SPP] account:bound", {
      role: "withdrawal-signer",
      userAddress: withdrawalAccount.userAddress,
      signerAddress: withdrawalAccount.signerAddress,
    });

    const pool = await account.pool({ poolContract });
    cleanupPool = pool;
    const withdrawalPool = await withdrawalAccount.pool({ poolContract });
    cleanupWithdrawalPool = withdrawalPool;
    console.info("[Tacenda][SPP] pool:bound", {
      userAddress: params.identity.address,
      signerAddress: params.payoutIdentity.address,
      poolContract,
    });
    const poolInfo = await pool.poolInfo();
    const poolFee = poolInfo.fee;
    poolInfo.free();
    if (poolFee !== SPP_USDC_POOL_FEE_UNITS) {
      throw new Error(`The deployed SPP USDC pool fee is ${poolFee} units; expected ${SPP_USDC_POOL_FEE_UNITS}.`);
    }
    const registrationRequired = !(await account.isRegistered());
    console.info("[Tacenda][SPP] registration:read", {
      address: params.identity.address,
      registrationRequired,
    });
    let runtime!: SppRuntime;
    let stopPromise: Promise<void> | null = null;
    runtime = {
      client,
      storage,
      sessionId: session.id,
      account,
      withdrawalAccount,
      pool,
      withdrawalPool,
      address: params.identity.address,
      payoutAddress: params.payoutIdentity.address,
      poolContract,
      registrationRequired,
      stop: () => {
        stopPromise ??= (async () => {
          await waitForSppClientIdle(runtime.client);
          if (activeRuntime === runtime) activeRuntime = null;
          recordSppDiagnostic(globalSppLifecycleState(), "runtime-handles-freed", {
            kind: "regular",
            userAddress: params.identity.address,
            payoutAddress: params.payoutIdentity.address,
          }, runtime.sessionId, "regular SPP runtime stop");
          freeSppHandles(cleanupPool, cleanupWithdrawalPool, cleanupFundingAccount, cleanupWithdrawalAccount);
        })();
        return stopPromise;
      },
    };
    activeRuntime = runtime;
    return runtime;
  } catch (error) {
    freeSppHandles(cleanupPool, cleanupWithdrawalPool, cleanupFundingAccount, cleanupWithdrawalAccount);
    throw error;
  }
}

/**
 * Open the supported delegated-deposit boundary. `userAddress` is the
 * existing registered note owner; `signerAddress` is a fresh receiving G.
 * The fresh signer therefore pays and authorizes the public deposit call, but
 * the resulting note is encrypted for the primary owner's stored keys.
 */
async function openSppReceivingRuntimeInternal(params: {
  primaryIdentity: FundingIdentity;
  receivingIdentity: ReceivingIdentity;
  passphrase: string;
  storageMode: SppStorageMode;
  poolContract?: string;
  bootnodeUrl?: string;
}): Promise<SppReceivingRuntime> {
  assertValidGAddress(params.primaryIdentity.address);
  assertValidGAddress(params.receivingIdentity.address);
  if (params.primaryIdentity.address === params.receivingIdentity.address) {
    throw new Error("The SPP note owner and receiving signer must be independent Stellar accounts.");
  }
  const poolContract = configuredPool(params.poolContract);
  if (
    activeReceivingRuntime &&
    activeReceivingRuntime.noteOwnerAddress === params.primaryIdentity.address &&
    activeReceivingRuntime.receivingAddress === params.receivingIdentity.address &&
    activeReceivingRuntime.poolContract === poolContract
  ) return activeReceivingRuntime;
  const session = await openSppSession({ ...params, entryPoint: "receiving-runtime" });
  const { client, storage } = session;
  let cleanupOwnerAccount: Account | null = null;
  let cleanupAccount: Account | null = null;
  let cleanupPool: PrivatePool | null = null;
  try {
    const ownerAccount = await client.account(
      { networkPassphrase: TESTNET_NETWORK_PASSPHRASE, userAddress: params.primaryIdentity.address },
      createSppWalletSigner(params.primaryIdentity),
    );
    cleanupOwnerAccount = ownerAccount;
    await deriveAndVerifyPrivacyKeys(ownerAccount, params.primaryIdentity.address, "funding");
    const registrationRequired = !(await ownerAccount.isRegistered());
    if (registrationRequired) {
      throw new Error("The primary SPP privacy identity must already be registered before a delegated receiving signer can deposit.");
    }
    const account = await client.account(
      {
        networkPassphrase: TESTNET_NETWORK_PASSPHRASE,
        userAddress: params.primaryIdentity.address,
        signerAddress: params.receivingIdentity.address,
      },
      createSppWalletSigner(params.receivingIdentity),
    );
    cleanupAccount = account;
    const pool = await account.pool({ poolContract });
    cleanupPool = pool;
    const poolInfo = await pool.poolInfo();
    const poolFee = poolInfo.fee;
    poolInfo.free();
    if (poolFee !== SPP_USDC_POOL_FEE_UNITS) {
      throw new Error(`The deployed SPP USDC pool fee is ${poolFee} units; expected ${SPP_USDC_POOL_FEE_UNITS}.`);
    }
    let runtime!: SppReceivingRuntime;
    let stopPromise: Promise<void> | null = null;
    runtime = {
      client,
      storage,
      sessionId: session.id,
      account,
      pool,
      address: params.receivingIdentity.address,
      noteOwnerAddress: params.primaryIdentity.address,
      receivingAddress: params.receivingIdentity.address,
      poolContract,
      registrationRequired: false,
      stop: () => {
        stopPromise ??= (async () => {
          await waitForSppClientIdle(runtime.client);
          if (activeReceivingRuntime === runtime) activeReceivingRuntime = null;
          recordSppDiagnostic(globalSppLifecycleState(), "runtime-handles-freed", {
            kind: "receiving",
            noteOwnerAddress: params.primaryIdentity.address,
            receivingAddress: params.receivingIdentity.address,
          }, runtime.sessionId, "receiving SPP runtime stop");
          freeSppHandles(cleanupPool, null, cleanupOwnerAccount, cleanupAccount);
        })();
        return stopPromise;
      },
    };
    activeReceivingRuntime = runtime;
    return runtime;
  } catch (error) {
    freeSppHandles(cleanupPool, null, cleanupOwnerAccount, cleanupAccount);
    throw error;
  }
}

/**
 * The upstream SDK requires one OPFS-backed storage/client session per page.
 * Serialize regular and receiving opens through the same coordinator so both
 * entry points observe the same long-lived session and cannot race Storage.open.
 */
function coordinateSppRuntimeOpen<T extends SppRuntime | SppReceivingRuntime>(
  openingKey: string,
  opener: () => Promise<T>,
): Promise<T> {
  if (runtimeOpening && runtimeOpeningKey === openingKey) {
    return runtimeOpening as Promise<T>;
  }
  if (runtimeOpening) {
    const previousOpening = runtimeOpening;
    return previousOpening.then(
      () => coordinateSppRuntimeOpen(openingKey, opener),
      () => coordinateSppRuntimeOpen(openingKey, opener),
    );
  }
  runtimeOpeningKey = openingKey;
  const opening = opener().finally(() => {
    runtimeOpening = null;
    runtimeOpeningKey = null;
  });
  runtimeOpening = opening;
  return opening;
}

export function openSppRuntime(params: {
  identity: PayoutIdentity;
  payoutIdentity: PayoutIdentity;
  passphrase: string;
  storageMode?: SppStorageMode;
  poolContract?: string;
  bootnodeUrl?: string;
}): Promise<SppRuntime> {
  const storageMode = params.storageMode || "existing";
  const poolContract = configuredPool(params.poolContract);
  const openingKey = `regular:${storageMode}:${params.identity.address}:${params.payoutIdentity.address}:${poolContract}`;
  return coordinateSppRuntimeOpen(openingKey, () => openSppRuntimeInternal({ ...params, storageMode }));
}

/**
 * Rebuild the private Vault from the original SPP identity and chain history.
 * This is a read-only recovery boundary: it refuses an existing local SPP
 * store, never registers keys, and leaves the recovered runtime available for
 * the existing Vault/Pay flow only after the synchronized snapshot succeeds.
 */
export async function reconstructSppVaultFromIdentity(params: {
  identity: FundingIdentity;
  payoutIdentity: PayoutIdentity;
  passphrase: string;
  poolContract?: string;
  bootnodeUrl?: string;
}): Promise<{ runtime: SppRuntime; snapshot: SppVaultSnapshot }> {
  const lifecycle = globalSppLifecycleState();
  if (
    await hasSppEncryptedStorage() ||
    activeSession ||
    lifecycle.session ||
    sessionOpening ||
    lifecycle.opening ||
    activeRuntime ||
    activeReceivingRuntime ||
    runtimeOpening
  ) {
    throw new Error("Path A recovery requires a clean browser profile; the existing SPP storage was left untouched.");
  }
  const runtime = await openSppRuntime({ ...params, storageMode: "fresh" });
  try {
    if (runtime.registrationRequired) {
      throw new Error("The recovered SPP identity is not registered on Testnet; recovery stopped without submitting registration.");
    }
    await sppSync(runtime);
    const snapshot = await sppVaultSnapshot(runtime);
    return { runtime, snapshot };
  } catch (error) {
    await runtime.stop();
    throw error;
  }
}

export function openSppReceivingRuntime(params: {
  primaryIdentity: FundingIdentity;
  receivingIdentity: ReceivingIdentity;
  passphrase: string;
  storageMode?: SppStorageMode;
  poolContract?: string;
  bootnodeUrl?: string;
}): Promise<SppReceivingRuntime> {
  const storageMode = params.storageMode || "existing";
  const poolContract = configuredPool(params.poolContract);
  const openingKey = `receiving:${storageMode}:${params.primaryIdentity.address}:${params.receivingIdentity.address}:${poolContract}`;
  return coordinateSppRuntimeOpen(openingKey, () => openSppReceivingRuntimeInternal({ ...params, storageMode }));
}

/** Explicit synchronization is a financial prerequisite for inbound deposit. */
export async function sppSync(runtime: Pick<SppRuntime | SppReceivingRuntime, "client" | "sessionId">): Promise<void> {
  const existing = sppSyncInFlight.get(runtime.client);
  if (existing) return existing;
  const current = enqueueSppClientOperation(
    runtime.client,
    runtime.sessionId,
    "explicit note synchronization",
    () => runtime.client.sync(),
  );
  sppSyncInFlight.set(runtime.client, current);
  try {
    await current;
  } finally {
    if (sppSyncInFlight.get(runtime.client) === current) sppSyncInFlight.delete(runtime.client);
  }
}

export async function registerSppPublicKeys(runtime: SppRuntime): Promise<string> {
  if (!runtime.registrationRequired) throw new Error("The SPP privacy identity is already registered.");
  const txHash = await enqueueSppClientOperation(runtime.client, runtime.sessionId, "register SPP privacy keys", () =>
    runtime.account.registerPublicKeys());
  runtime.registrationRequired = false;
  return txHash;
}

function assertRegistered(runtime: SppRuntime): void {
  if (runtime.registrationRequired) throw new Error("Register the SPP privacy identity on Testnet before using this pool.");
}

function assertAmount(amount: bigint): void {
  if (!Number.isSafeInteger(Number(amount)) || amount <= 0n) throw new Error("SPP USDC amount must be a positive seven-decimal integer amount.");
}

function copyAndFreeSppNotes(notes: UserNoteSummary[]): SppNoteSnapshot[] {
  try {
    return notes.map((note) => ({
      amount: note.amount,
      createdAtLedger: note.createdAtLedger,
      id: note.id,
      leafIndex: note.leafIndex,
      pending: note.pending,
      poolContractId: note.poolContractId,
      spent: note.spent,
    }));
  } finally {
    notes.forEach((note) => note.free());
  }
}

function summarizeSppVault(balanceUnits7: bigint, notes: readonly SppNoteSnapshot[]): SppVaultSnapshot {
  let unspentUnits7 = 0n;
  let pendingUnits7 = 0n;
  let spentUnits7 = 0n;
  let zeroValueCount = 0;
  for (const note of notes) {
    if (note.amount === 0n) zeroValueCount += 1;
    if (note.spent) spentUnits7 += note.amount;
    else if (note.pending) pendingUnits7 += note.amount;
    else unspentUnits7 += note.amount;
  }
  return { balanceUnits7, notes, unspentUnits7, pendingUnits7, spentUnits7, zeroValueCount };
}

/** Reads the live balance and note inventory under one serialized SDK-client boundary. */
export async function sppVaultSnapshot(runtime: SppRuntime): Promise<SppVaultSnapshot> {
  assertRegistered(runtime);
  return enqueueSppClientOperation(runtime.client, runtime.sessionId, "Vault balance and note snapshot", async () => {
    // Both SDK pool reads are genuine reads. In inline mode each also invokes
    // the SDK's own ensure_synced path; no cached or locally fabricated value
    // is substituted here.
    const balanceUnits7 = await runtime.pool.balance();
    const notes = copyAndFreeSppNotes(await runtime.pool.notes());
    return summarizeSppVault(balanceUnits7, notes);
  });
}

export async function sppBalance(runtime: SppRuntime): Promise<bigint> {
  assertRegistered(runtime);
  return enqueueSppClientOperation(runtime.client, runtime.sessionId, "private balance read", () => runtime.pool.balance());
}

export async function sppNotes(runtime: SppRuntime): Promise<readonly SppNoteSnapshot[]> {
  assertRegistered(runtime);
  return enqueueSppClientOperation(runtime.client, runtime.sessionId, "private note inventory read", async () =>
    copyAndFreeSppNotes(await runtime.pool.notes()));
}

/**
 * Run the pinned SDK's actual withdrawal checks without preparing a proof or
 * submitting a transaction. The withdrawal pool is used because it is bound
 * to the independent payout signer used by the live path.
 */
export async function sppWithdrawalPreflight(
  runtime: SppRuntime,
  amountUnits7: bigint,
  recipient: string,
): Promise<SppWithdrawalPreflight> {
  assertRegistered(runtime);
  assertAmount(amountUnits7);
  assertValidGAddress(recipient);
  return enqueueSppClientOperation(runtime.client, runtime.sessionId, "private withdrawal preflight", async () => {
    const poolInfo = await runtime.withdrawalPool.poolInfo();
    const poolFeeUnits7 = poolInfo.fee;
    const minimumDepositUnits7 = poolInfo.minimumDepositAmount;
    const maximumDepositUnits7 = poolInfo.maximumDepositAmount;
    const depositsPaused = poolInfo.depositsPaused;
    try {
      const availableUnits7 = await runtime.withdrawalPool.balance();
      const notes = copyAndFreeSppNotes(await runtime.withdrawalPool.notes());
      const spendableNotes = notes.filter((note) => !note.pending && !note.spent && note.amount > 0n);
      const selected = spendableNotes
        .filter((note) => note.amount >= amountUnits7 + poolFeeUnits7)
        .sort((left, right) => Number(right.amount - left.amount))[0];
      if (!selected) {
        const maxSpendUnits7 = await runtime.withdrawalPool.maxSpend();
        throw new Error(
          `The pinned SDK could not select one spendable note for ${amountUnits7} units plus the ${poolFeeUnits7}-unit pool fee; maxSpend=${maxSpendUnits7}.`,
        );
      }
      const selectedInputUnits7 = selected.amount;
      const changeUnits7 = selectedInputUnits7 - amountUnits7 - poolFeeUnits7;
      const estimate = await runtime.withdrawalPool.estimate(amountUnits7);
      try {
        const maxSpendUnits7 = await runtime.withdrawalPool.maxSpend();
        await runtime.withdrawalPool.checkTransact({
          extRecipient: recipient,
          extAmount: -amountUnits7,
          inputNoteIds: [selected.id],
          outputAmounts: [changeUnits7, 0n],
          outRecipientNoteKeysHex: [null, null],
          outRecipientEncKeysHex: [null, null],
        });
        const result = {
          amountUnits7,
          recipient,
          poolFeeUnits7,
          estimateTransactionCount: estimate.txCount,
          estimatePoolFeeUnits7: estimate.fees,
          maxSpendUnits7,
          availableUnits7,
          availableNoteCount: spendableNotes.length,
          selectedNoteCount: 1,
          selectedInputUnits7,
          changeUnits7,
          minimumDepositUnits7,
          maximumDepositUnits7,
          depositsPaused,
          networkFee: "not-exposed-by-pinned-sdk-estimate" as const,
        } satisfies SppWithdrawalPreflight;
        recordSppDiagnostic(globalSppLifecycleState(), "withdrawal-preflight-success", {
          amountUnits7,
          recipient,
          poolFeeUnits7,
          estimateTransactionCount: estimate.txCount,
          estimatePoolFeeUnits7: estimate.fees,
          maxSpendUnits7,
          availableUnits7,
          availableNoteCount: spendableNotes.length,
          selectedNoteCount: 1,
          selectedInputUnits7,
          changeUnits7,
          networkFee: result.networkFee,
        }, runtime.sessionId, "SPP withdrawal preflight");
        return result;
      } finally {
        estimate.free();
      }
    } finally {
      poolInfo.free();
    }
  });
}

export async function sppDeposit(runtime: SppRuntime, amountUnits7: bigint): Promise<unknown> {
  assertRegistered(runtime); assertAmount(amountUnits7);
  return enqueueSppClientOperation(runtime.client, runtime.sessionId, "private note deposit", () => runtime.pool.deposit(amountUnits7));
}
/** Deposits the desired private-note amount; the pool adds its fee to public ext_amount exactly once. */
export async function sppReceivingDeposit(runtime: SppReceivingRuntime, noteAmountUnits7: bigint): Promise<unknown> {
  if (runtime.registrationRequired) throw new Error("The primary SPP privacy identity is not registered.");
  assertAmount(noteAmountUnits7);
  return enqueueSppClientOperation(runtime.client, runtime.sessionId, "delegated private note deposit", () => runtime.pool.deposit(noteAmountUnits7));
}
export async function sppPrivateTransfer(runtime: SppRuntime, recipientAddress: string, amountUnits7: bigint): Promise<unknown> {
  assertRegistered(runtime); assertValidGAddress(recipientAddress); assertAmount(amountUnits7);
  return enqueueSppClientOperation(runtime.client, runtime.sessionId, "private note transfer", () => runtime.pool.transfer(recipientAddress, amountUnits7));
}
export async function sppPrivateTransferToKeys(
  runtime: SppRuntime,
  notePublicKeyHex: string,
  encryptionPublicKeyHex: string,
  amountUnits7: bigint,
): Promise<unknown> {
  assertRegistered(runtime);
  if (!/^0x[0-9a-f]{64}$/i.test(notePublicKeyHex) || !/^0x[0-9a-f]{64}$/i.test(encryptionPublicKeyHex)) {
    throw new Error("SPP explicit private-transfer keys must each be 32-byte hexadecimal values.");
  }
  assertAmount(amountUnits7);
  return enqueueSppClientOperation(runtime.client, runtime.sessionId, "private note transfer to keys", () =>
    runtime.pool.transferToKeys(notePublicKeyHex, encryptionPublicKeyHex, amountUnits7));
}
export async function sppWithdrawToPayout(runtime: SppRuntime, payoutAddress: string, amountUnits7: bigint): Promise<unknown> {
  assertRegistered(runtime); assertValidGAddress(payoutAddress); assertAmount(amountUnits7);
  if (runtime.withdrawalAccount.signerAddress !== payoutAddress || runtime.payoutAddress !== payoutAddress) {
    throw new Error("The SPP withdrawal signer and payout recipient must be the bound fresh payout identity.");
  }
  return enqueueSppClientOperation(runtime.client, runtime.sessionId, "private note withdrawal", () =>
    runtime.withdrawalPool.withdraw(amountUnits7, payoutAddress));
}
export async function sppSelectiveDisclosure(runtime: SppRuntime, request: SppDisclosureRequest): Promise<unknown> {
  assertRegistered(runtime);
  if (request.selectedCommitments.length < 1 || request.selectedCommitments.length > 4) {
    throw new Error("SPP disclosure accepts one to four note commitments.");
  }
  if (!request.authorityLabel.trim() || !request.purpose.trim() || !request.contextNonce.trim()) {
    throw new Error("SPP disclosure requires an authority label, purpose and context nonce.");
  }
  return enqueueSppClientOperation(runtime.client, runtime.sessionId, "selective disclosure", async () => {
    const disclosure = new DisclosureRequest(
      request.selectedCommitments,
      request.authorityLabel,
      request.authorityIdentityPayloadHex,
      request.purpose,
      request.contextNonce,
    );
    try {
      return await runtime.pool.disclose(disclosure);
    } finally {
      disclosure.free();
    }
  });
}

export function normalizeSppOperationReceipt(raw: unknown): SppOperationReceipt {
  if (!raw || typeof raw !== "object") throw new Error("SPP returned no transaction receipt; private settlement cannot continue safely.");
  const record = raw as Record<string, unknown>;
  const candidates = [...(Array.isArray(record.hashes) ? record.hashes : []), record.hash, record.txHash, record.transactionHash, record.tx_hash];
  const txHash = candidates.find((value): value is string => typeof value === "string" && /^(0x)?[0-9a-f]{64}$/i.test(value));
  if (!txHash) throw new Error("SPP returned an unrecognized transaction receipt; private settlement remains recoverable but outbound CCTP was not started.");
  return { hash: txHash.replace(/^0x/i, ""), raw };
}

export async function verifySppSelectiveDisclosure(receiptJson: string, expectedVkHash: string): Promise<unknown> {
  if (!receiptJson.trim() || !expectedVkHash.trim()) throw new Error("A disclosure receipt and expected verification-key hash are required.");
  const [contractConfig, circuitLock] = await Promise.all([loadDeployment(), loadCircuitLock()]);
  return verifySelectiveDisclosure(STELLAR_TESTNET_RPC, receiptJson, expectedVkHash, {
    contractConfig,
    circuitLock,
    circuitsBaseUrl: `${window.location.origin}${SPP_PUBLIC_ROOT}/circuits/`,
    proverWorkerUrl: `${window.location.origin}${SPP_PROVER_WORKER_URL}`,
  });
}

// The diagnostic globals must exist before the first Vault/receiving action so
// an empty log can be distinguished from an inactive instrumentation module.
initializeSppDiagnostics();
