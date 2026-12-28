"use client";

import initSpp, {
  bootnodeRequired,
  Client as SdkClient,
  DisclosureRequest,
  Storage as SdkStorage,
  verifySelectiveDisclosure,
  type Account,
  type CircuitLockInput,
  type Client as SppClient,
  type ContractConfigInput,
  type PrivatePool,
  type Storage as SppStorage,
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
export const SPP_USDC_POOL_CONTRACT_ID = process.env.NEXT_PUBLIC_SPP_USDC_POOL_CONTRACT_ID || "";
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

export interface SppWalletSigner extends WalletSigner { readonly address: string; }

export interface SppRuntime {
  readonly client: SppClient;
  readonly storage: SppStorage;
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
 * Receiving session: the independent G account signs the pool call, while the
 * existing primary identity remains the private-note owner. The receiving
 * signer is deliberately not asked to derive or register privacy keys.
 */
export interface SppReceivingRuntime {
  readonly client: SppClient;
  readonly storage: SppStorage;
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
let runtimeOpening: Promise<SppRuntime> | null = null;
let runtimeOpeningKey: string | null = null;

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

async function openSppStorage(passphrase: string): Promise<SppStorage> {
  const storage = await SdkStorage.open({
    workerUrl: SPP_STORAGE_WORKER_URL,
    createNew: !localStorage.getItem(SPP_STORAGE_READY_KEY),
    keyProvider: () => databaseKey(passphrase),
  });
  localStorage.setItem(SPP_STORAGE_READY_KEY, "ready");
  return storage;
}

async function disposeSppClient(
  client: SppClient,
  storage: SppStorage,
  pool: PrivatePool | null,
  withdrawalPool: PrivatePool | null,
  fundingAccount: Account | null,
  withdrawalAccount: Account | null,
): Promise<void> {
  // The SDK owns native handles for the pool and accounts. Free those handles
  // before disposing the client, then close OPFS last so no stale account or
  // indexer handle can outlive the client/storage session.
  try {
    client.stopBackgroundSync();
  } finally {
    try {
      pool?.free();
      withdrawalPool?.free();
      fundingAccount?.free();
      withdrawalAccount?.free();
      client.dispose();
    } finally {
      await storage.close();
    }
  }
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
  if (activeRuntime) await activeRuntime.stop();
  if (activeReceivingRuntime) await activeReceivingRuntime.stop();
  await ensureWasm();
  const [contractConfig, circuitLock, storage] = await Promise.all([
    loadDeployment(), loadCircuitLock(), openSppStorage(params.passphrase),
  ]);
  console.info("[Tacenda][SPP] storage:open:complete", {
    fundingAddress: params.identity.address,
    payoutAddress: params.payoutIdentity.address,
    poolContract,
  });
  const needsBootnode = await bootnodeRequired(STELLAR_TESTNET_RPC, storage, { contractConfig });
  const bootnodeUrl = params.bootnodeUrl || SPP_BOOTNODE_URL;
  if (needsBootnode && !bootnodeUrl) {
    throw new Error("SPP requires a historical-sync bootnode for this browser state; configure NEXT_PUBLIC_SPP_BOOTNODE_URL before continuing.");
  }
  const client = await SdkClient.new({
    rpcUrl: STELLAR_TESTNET_RPC,
    storage,
    contractConfig,
    circuitLock,
    circuitsBaseUrl: `${window.location.origin}${SPP_PUBLIC_ROOT}/circuits/`,
    proverWorkerUrl: `${window.location.origin}${SPP_PROVER_WORKER_URL}`,
    bootnodeUrl: bootnodeUrl || undefined,
  });
  let cleanupFundingAccount: Account | null = null;
  let cleanupWithdrawalAccount: Account | null = null;
  let cleanupPool: PrivatePool | null = null;
  let cleanupWithdrawalPool: PrivatePool | null = null;
  try {
    await client.backgroundSync();
    console.info("[Tacenda][SPP] client:background-sync:complete", { poolContract });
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
          if (activeRuntime === runtime) activeRuntime = null;
          await disposeSppClient(client, storage, cleanupPool, cleanupWithdrawalPool, cleanupFundingAccount, cleanupWithdrawalAccount);
        })();
        return stopPromise;
      },
    };
    activeRuntime = runtime;
    return runtime;
  } catch (error) {
    await disposeSppClient(client, storage, cleanupPool, cleanupWithdrawalPool, cleanupFundingAccount, cleanupWithdrawalAccount);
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
  if (activeReceivingRuntime) await activeReceivingRuntime.stop();
  if (activeRuntime) await activeRuntime.stop();
  await ensureWasm();
  const [contractConfig, circuitLock, storage] = await Promise.all([
    loadDeployment(), loadCircuitLock(), openSppStorage(params.passphrase),
  ]);
  console.info("[Tacenda][SPP] receiving-storage:open:complete", {
    noteOwnerAddress: params.primaryIdentity.address,
    receivingAddress: params.receivingIdentity.address,
    poolContract,
  });
  const needsBootnode = await bootnodeRequired(STELLAR_TESTNET_RPC, storage, { contractConfig });
  const bootnodeUrl = params.bootnodeUrl || SPP_BOOTNODE_URL;
  if (needsBootnode && !bootnodeUrl) {
    throw new Error("SPP requires a historical-sync bootnode for this browser state; configure NEXT_PUBLIC_SPP_BOOTNODE_URL before continuing.");
  }
  const client = await SdkClient.new({
    rpcUrl: STELLAR_TESTNET_RPC,
    storage,
    contractConfig,
    circuitLock,
    circuitsBaseUrl: `${window.location.origin}${SPP_PUBLIC_ROOT}/circuits/`,
    proverWorkerUrl: `${window.location.origin}${SPP_PROVER_WORKER_URL}`,
    bootnodeUrl: bootnodeUrl || undefined,
  });
  let cleanupOwnerAccount: Account | null = null;
  let cleanupAccount: Account | null = null;
  let cleanupPool: PrivatePool | null = null;
  try {
    await client.backgroundSync();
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
      account,
      pool,
      address: params.receivingIdentity.address,
      noteOwnerAddress: params.primaryIdentity.address,
      receivingAddress: params.receivingIdentity.address,
      poolContract,
      registrationRequired: false,
      stop: () => {
        stopPromise ??= (async () => {
          if (activeReceivingRuntime === runtime) activeReceivingRuntime = null;
          await disposeSppClient(client, storage, cleanupPool, null, cleanupOwnerAccount, cleanupAccount);
        })();
        return stopPromise;
      },
    };
    activeReceivingRuntime = runtime;
    return runtime;
  } catch (error) {
    await disposeSppClient(client, storage, cleanupPool, null, cleanupOwnerAccount, cleanupAccount);
    throw error;
  }
}

/**
 * The upstream SDK requires one OPFS-backed storage/client session per page.
 * Serialize opens so rapid React submit events cannot create competing workers.
 */
export function openSppRuntime(params: {
  identity: PayoutIdentity;
  payoutIdentity: PayoutIdentity;
  passphrase: string;
  poolContract?: string;
  bootnodeUrl?: string;
}): Promise<SppRuntime> {
  const poolContract = configuredPool(params.poolContract);
  const openingKey = `${params.identity.address}:${params.payoutIdentity.address}:${poolContract}`;
  if (!runtimeOpening) {
    runtimeOpeningKey = openingKey;
    runtimeOpening = openSppRuntimeInternal(params).finally(() => {
      runtimeOpening = null;
      runtimeOpeningKey = null;
    });
  }
  if (runtimeOpeningKey !== openingKey) {
    const previousOpening = runtimeOpening;
    return previousOpening.then(
      () => openSppRuntime(params),
      () => openSppRuntime(params),
    );
  }
  return runtimeOpening;
}

export function openSppReceivingRuntime(params: {
  primaryIdentity: FundingIdentity;
  receivingIdentity: ReceivingIdentity;
  passphrase: string;
  poolContract?: string;
  bootnodeUrl?: string;
}): Promise<SppReceivingRuntime> {
  return openSppReceivingRuntimeInternal(params);
}

export async function registerSppPublicKeys(runtime: SppRuntime): Promise<string> {
  if (!runtime.registrationRequired) throw new Error("The SPP privacy identity is already registered.");
  const txHash = await runtime.account.registerPublicKeys();
  runtime.registrationRequired = false;
  return txHash;
}

function assertRegistered(runtime: SppRuntime): void {
  if (runtime.registrationRequired) throw new Error("Register the SPP privacy identity on Testnet before using this pool.");
}

function assertAmount(amount: bigint): void {
  if (!Number.isSafeInteger(Number(amount)) || amount <= 0n) throw new Error("SPP USDC amount must be a positive seven-decimal integer amount.");
}

export async function sppBalance(runtime: SppRuntime): Promise<bigint> { assertRegistered(runtime); return runtime.pool.balance(); }
export async function sppNotes(runtime: SppRuntime): Promise<unknown> { assertRegistered(runtime); return runtime.pool.notes(); }
export async function sppDeposit(runtime: SppRuntime, amountUnits7: bigint): Promise<unknown> {
  assertRegistered(runtime); assertAmount(amountUnits7); return runtime.pool.deposit(amountUnits7);
}
/** Deposits the desired private-note amount; the pool adds its fee to public ext_amount exactly once. */
export async function sppReceivingDeposit(runtime: SppReceivingRuntime, noteAmountUnits7: bigint): Promise<unknown> {
  if (runtime.registrationRequired) throw new Error("The primary SPP privacy identity is not registered.");
  assertAmount(noteAmountUnits7);
  return runtime.pool.deposit(noteAmountUnits7);
}
export async function sppPrivateTransfer(runtime: SppRuntime, recipientAddress: string, amountUnits7: bigint): Promise<unknown> {
  assertRegistered(runtime); assertValidGAddress(recipientAddress); assertAmount(amountUnits7);
  return runtime.pool.transfer(recipientAddress, amountUnits7);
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
  return runtime.pool.transferToKeys(notePublicKeyHex, encryptionPublicKeyHex, amountUnits7);
}
export async function sppWithdrawToPayout(runtime: SppRuntime, payoutAddress: string, amountUnits7: bigint): Promise<unknown> {
  assertRegistered(runtime); assertValidGAddress(payoutAddress); assertAmount(amountUnits7);
  if (runtime.withdrawalAccount.signerAddress !== payoutAddress || runtime.payoutAddress !== payoutAddress) {
    throw new Error("The SPP withdrawal signer and payout recipient must be the bound fresh payout identity.");
  }
  return runtime.withdrawalPool.withdraw(amountUnits7, payoutAddress);
}
export async function sppSelectiveDisclosure(runtime: SppRuntime, request: SppDisclosureRequest): Promise<unknown> {
  assertRegistered(runtime);
  if (request.selectedCommitments.length < 1 || request.selectedCommitments.length > 4) {
    throw new Error("SPP disclosure accepts one to four note commitments.");
  }
  if (!request.authorityLabel.trim() || !request.purpose.trim() || !request.contextNonce.trim()) {
    throw new Error("SPP disclosure requires an authority label, purpose and context nonce.");
  }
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
