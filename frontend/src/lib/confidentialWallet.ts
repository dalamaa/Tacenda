"use client";

import { signTransaction } from "@stellar/freighter-api";
import {
  Address,
  StrKey,
  xdr,
} from "@stellar/stellar-sdk";
import {
  CircuitProver,
  ChainClient,
  StateEngine,
  StateDivergedError,
  StateUnverifiedError,
  deriveKeys,
  deriveSk,
  isAllowed,
  buildRegisterWitness,
  buildTransferWitness,
  buildWithdrawWitness,
  pointToBytes,
  submitDeposit,
  submitMerge,
  submitRegister,
  submitTransfer,
  submitWithdraw,
  setUltraHonkBackendLoader,
  proverFromArtifact,
} from "stellar-confidential-token-sdk";
import type {
  AccountState,
  KeyPair,
  Opening,
  Signer,
  StateStore,
} from "stellar-confidential-token-sdk";
import registerCircuit from "stellar-confidential-token-sdk/circuits/register.json";
import transferCircuit from "stellar-confidential-token-sdk/circuits/transfer.json";
import withdrawCircuit from "stellar-confidential-token-sdk/circuits/withdraw.json";
import { STELLAR_TESTNET_RPC } from "./stellar";
import {
  SmartAccountChainClient,
  ensureConfidentialAccountAdmission,
  smartAccountSigner,
  type ConfidentialAdmissionResult,
  type SmartAccountAuthorization,
} from "./smartAccountAdapter";

export const CONFIDENTIAL_TOKEN_ID =
  "CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW";
export const CONFIDENTIAL_VERIFIER_ID =
  "CDS2JS5WCLUZYLRJR4XUWJIARQNPNQ5UIE42OBPB3OIXFP5TL5W2C7GW";
export const CONFIDENTIAL_AUDITOR_ID =
  "CCZ75CJFVDQQAYBJY63VD4WY7N64NRMLWNYR4XKE77IZL4FAYZIYE7AL";
export const CONFIDENTIAL_ALLOWLIST_ID =
  "CAYQKHJ2PP37Z6ADSD27I7O2Q2GACC2SCU6BPVFHVF76VIJTZLPCDACS";
export const CONFIDENTIAL_USDC_SAC =
  "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";
export const CONFIDENTIAL_USDC_ISSUER =
  "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
export const CONFIDENTIAL_FROM_LEDGER = 6450000;
export const USDC_SCALE = 10_000_000n;
export const TESTNET_NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";
const HORIZON_TESTNET = "https://horizon-testnet.stellar.org";
const ROOT_STORAGE_PREFIX = "tacenda:confidential-root:v1:";
const STATE_STORAGE_PREFIX = "tacenda:confidential-state:v1:";
// The SDK's original browser store used this unencrypted namespace. Read it
// only to migrate a legacy state into the encrypted store on the next save.
const LEGACY_STATE_PREFIX = "ctd:state:";
const PBKDF2_ITERATIONS = 310_000;

type CircuitKind = "register" | "transfer" | "withdraw";

export interface ConfidentialSnapshot {
  allowed: boolean;
  registered: boolean;
  publicUsdc: bigint | null;
  backingUsdc: bigint | null;
  spendableUsdc: bigint;
  receivingUsdc: bigint;
  syncedLedger: number;
  consistencyVerified: boolean;
  balanceReadErrors: string[];
}

export interface ConfidentialTxReceipt {
  label: string;
  hash: string;
  ledger: number | null;
  proofVerified: boolean;
}

export interface ConfidentialRuntime {
  address: string;
  keys: KeyPair;
  client: ChainClient;
  engine: StateEngine;
  signer: Signer;
  store: StateStore;
  passphrase: string;
  authorization: "freighter" | "smart-account";
}

interface EncryptedBlob {
  version: 1;
  salt: string;
  iv: string;
  ciphertext: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function hexToBytes(value: string): Uint8Array {
  const clean = value.replace(/^0x/i, "").trim();
  if (!/^[0-9a-f]+$/i.test(clean) || clean.length % 2 !== 0) {
    throw new Error("The confidential identity backup is not valid hexadecimal.");
  }
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function bigintReplacer(_key: string, value: unknown): unknown {
  // Match the official SDK state encoding. The previous frontend writer used
  // a trailing `n`, which JSON.parse preserves but BigInt() cannot consume.
  return typeof value === "bigint" ? `0x${value.toString(16)}` : value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function reviveBigInt(value: unknown, field: string): bigint {
  if (typeof value !== "string" && typeof value !== "number") {
    throw new Error(`Incompatible storage: confidential state field ${field} is not a bigint string.`);
  }
  const encoded = String(value).trim();
  const normalized = encoded.endsWith("n") ? encoded.slice(0, -1) : encoded;
  if (!/^(0x[0-9a-f]+|\d+)$/i.test(normalized)) {
    throw new Error(`Incompatible storage: confidential state field ${field} is malformed.`);
  }
  try {
    return BigInt(normalized);
  } catch {
    throw new Error(`Incompatible storage: confidential state field ${field} is malformed.`);
  }
}

function reviveState(raw: Record<string, unknown>): AccountState {
  if (typeof raw.address !== "string" || !isRecord(raw.spendable) || !isRecord(raw.receiving)) {
    throw new Error("Incompatible storage: saved confidential state has an invalid shape.");
  }
  const syncedLedger = Number(raw.syncedLedger ?? 0);
  if (!Number.isInteger(syncedLedger) || syncedLedger < 0) {
    throw new Error("Incompatible storage: saved confidential state has an invalid ledger.");
  }
  return {
    address: raw.address,
    registered: Boolean(raw.registered),
    cursor: typeof raw.cursor === "string" ? raw.cursor : undefined,
    syncedLedger,
    spendable: {
      v: reviveBigInt(raw.spendable.v, "spendable.v"),
      r: reviveBigInt(raw.spendable.r, "spendable.r"),
    },
    receiving: {
      v: reviveBigInt(raw.receiving.v, "receiving.v"),
      r: reviveBigInt(raw.receiving.r, "receiving.r"),
    },
  };
}

async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  if (!passphrase) throw new Error("A recovery passphrase is required.");
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

async function encryptJson(value: unknown, passphrase: string): Promise<EncryptedBlob> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt);
  const plaintext = new TextEncoder().encode(JSON.stringify(value, bigintReplacer));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
  return {
    version: 1,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
  };
}

function parseEncryptedBlob(raw: string, label: string): EncryptedBlob {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Incompatible storage: ${label} is not valid encrypted JSON.`);
  }
  if (
    !isRecord(parsed) ||
    parsed.version !== 1 ||
    typeof parsed.salt !== "string" ||
    typeof parsed.iv !== "string" ||
    typeof parsed.ciphertext !== "string"
  ) {
    throw new Error(`Incompatible storage: ${label} uses an unsupported encrypted schema.`);
  }
  try {
    const salt = base64ToBytes(parsed.salt);
    const iv = base64ToBytes(parsed.iv);
    const ciphertext = base64ToBytes(parsed.ciphertext);
    if (salt.length !== 16 || iv.length !== 12 || ciphertext.length === 0) throw new Error();
  } catch {
    throw new Error(`Incompatible storage: ${label} has invalid encrypted payload fields.`);
  }
  return parsed as unknown as EncryptedBlob;
}

async function decryptJson<T>(blob: EncryptedBlob, passphrase: string): Promise<T> {
  const salt = base64ToBytes(blob.salt);
  const iv = base64ToBytes(blob.iv);
  const key = await deriveAesKey(passphrase, salt);
  let plaintext: ArrayBuffer;
  try {
    plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv as BufferSource },
      key,
      base64ToBytes(blob.ciphertext) as BufferSource,
    );
  } catch {
    throw new Error("Could not unlock encrypted confidential data: the recovery passphrase is incorrect or the payload authentication failed.");
  }
  try {
    return JSON.parse(new TextDecoder().decode(plaintext)) as T;
  } catch {
    throw new Error("Incompatible storage: decrypted confidential data is not valid JSON.");
  }
}

export class EncryptedStateStore implements StateStore {
  constructor(
    private readonly address: string,
    private readonly passphrase: string,
  ) {}

  private key(address: string): string {
    return `${STATE_STORAGE_PREFIX}${CONFIDENTIAL_TOKEN_ID}:${address}`;
  }

  private legacyKey(address: string): string {
    return `${LEGACY_STATE_PREFIX}${address}`;
  }

  async load(address: string): Promise<AccountState | null> {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(this.key(address));
    if (raw) {
      try {
        const state = reviveState(
          await decryptJson<Record<string, unknown>>(
            parseEncryptedBlob(raw, "saved confidential state"),
            this.passphrase,
          ),
        );
        if (state.address !== address) {
          throw new Error("Incompatible storage: saved confidential state belongs to another account.");
        }
        return state;
      } catch (error) {
        if (error instanceof Error && (error.message.startsWith("Could not unlock") || error.message.startsWith("Incompatible storage:"))) throw error;
        throw new Error("Local storage failure: saved confidential state is unreadable.");
      }
    }

    const legacyRaw = localStorage.getItem(this.legacyKey(address));
    if (!legacyRaw) return null;
    try {
      const state = reviveState(JSON.parse(legacyRaw) as Record<string, unknown>);
      if (state.address !== address) {
        throw new Error("Incompatible storage: legacy confidential state belongs to another account.");
      }
      return state;
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Incompatible storage:")) throw error;
      throw new Error("Incompatible storage: legacy confidential state is unreadable.");
    }
  }

  async save(state: AccountState): Promise<void> {
    if (typeof localStorage === "undefined") return;
    const blob = await encryptJson(state, this.passphrase);
    try {
      localStorage.setItem(this.key(this.address), JSON.stringify(blob));
      localStorage.removeItem(this.legacyKey(this.address));
    } catch {
      throw new Error("Local storage failure: could not save encrypted confidential state.");
    }
  }
}

class StagedStateStore implements StateStore {
  private state: AccountState | null = null;

  async load(address: string): Promise<AccountState | null> {
    if (!this.state) return null;
    if (this.state.address !== address) {
      throw new Error("Incompatible storage: staged confidential state belongs to another account.");
    }
    return {
      ...this.state,
      spendable: { ...this.state.spendable },
      receiving: { ...this.state.receiving },
    };
  }

  async save(state: AccountState): Promise<void> {
    this.state = {
      ...state,
      spendable: { ...state.spendable },
      receiving: { ...state.receiving },
    };
  }
}

function rootStorageKey(address: string): string {
  return `${ROOT_STORAGE_PREFIX}${CONFIDENTIAL_TOKEN_ID}:${address}`;
}

function stateStorageKey(address: string): string {
  return `${STATE_STORAGE_PREFIX}${CONFIDENTIAL_TOKEN_ID}:${address}`;
}

export function hasEncryptedIdentity(address: string): boolean {
  return typeof localStorage !== "undefined" && Boolean(localStorage.getItem(rootStorageKey(address)));
}

export function hasEncryptedConfidentialRecord(address: string): boolean {
  if (typeof localStorage === "undefined") return false;
  return Boolean(
    localStorage.getItem(rootStorageKey(address)) ||
      localStorage.getItem(stateStorageKey(address)) ||
      localStorage.getItem(`${LEGACY_STATE_PREFIX}${address}`),
  );
}

export async function saveEncryptedIdentity(
  address: string,
  root: Uint8Array,
  passphrase: string,
): Promise<void> {
  const blob = await encryptJson(Array.from(root), passphrase);
  try {
    localStorage.setItem(rootStorageKey(address), JSON.stringify(blob));
  } catch {
    throw new Error("Local storage failure: could not save the encrypted confidential identity.");
  }
}

export async function loadEncryptedIdentity(
  address: string,
  passphrase: string,
): Promise<Uint8Array> {
  if (typeof localStorage === "undefined") throw new Error("Local storage is unavailable in this browser.");
  const raw = localStorage.getItem(rootStorageKey(address));
  if (!raw) throw new Error("No encrypted confidential identity is saved for this wallet.");
  try {
    const bytes = await decryptJson<number[]>(parseEncryptedBlob(raw, "saved confidential identity"), passphrase);
    if (
      !Array.isArray(bytes) ||
      (bytes.length !== 32 && bytes.length !== 64) ||
      bytes.some((byte) => !Number.isInteger(byte) || byte < 0 || byte > 255)
    ) {
      throw new Error("Incompatible storage: saved confidential identity has an unsupported format.");
    }
    return new Uint8Array(bytes);
  } catch (error) {
    if (error instanceof Error && (error.message.startsWith("Could not unlock") || error.message.startsWith("Incompatible storage:"))) throw error;
    throw new Error("Local storage failure: saved encrypted identity is unreadable.");
  }
}

export function parseIdentityBackup(value: string): Uint8Array {
  const input = value.trim();
  if (!input) throw new Error("Paste a confidential identity backup to import it.");
  if (/^(0x)?[0-9a-f]+$/i.test(input)) {
    const bytes = hexToBytes(input);
    if (bytes.length !== 32 && bytes.length !== 64) {
      throw new Error("A confidential identity backup must be 32 or 64 bytes.");
    }
    return bytes;
  }
  try {
    const bytes = base64ToBytes(input);
    if (bytes.length !== 32 && bytes.length !== 64) {
      throw new Error("A confidential identity backup must be 32 or 64 bytes.");
    }
    return bytes;
  } catch {
    throw new Error("The confidential identity backup must be 32/64-byte hex or base64.");
  }
}

function toUnits(amount: string | number): bigint {
  const value = typeof amount === "number" ? amount.toString() : amount.trim();
  if (!/^\d+(\.\d{1,7})?$/.test(value)) {
    throw new Error("Enter a positive USDC amount with at most 7 decimal places.");
  }
  const [whole, fraction = ""] = value.split(".");
  const units = BigInt(whole) * USDC_SCALE + BigInt(fraction.padEnd(7, "0") || "0");
  if (units <= 0n) throw new Error("The USDC amount must be greater than zero.");
  return units;
}

function validAddress(address: string): boolean {
  return StrKey.isValidEd25519PublicKey(address) || StrKey.isValidContract(address);
}

function pointFingerprint(point: unknown): string {
  const bytes = pointToBytes(point as never);
  return Array.from(bytes).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function bytesToBigInt(bytes: Uint8Array): bigint {
  let value = 0n;
  for (const byte of bytes) value = (value << 8n) | BigInt(byte);
  return value;
}

function keysMatchRegisteredAccount(
  keys: KeyPair,
  registered: { spendingKey: unknown; viewingPublicKey: unknown },
): boolean {
  return (
    pointFingerprint(keys.Y) === pointFingerprint(registered.spendingKey) &&
    pointFingerprint(keys.PVK) === pointFingerprint(registered.viewingPublicKey)
  );
}

function keysForRegisteredAccount(
  root: Uint8Array,
  address: string,
  registered: { spendingKey: unknown; viewingPublicKey: unknown },
): KeyPair {
  const derived = deriveSk(root, CONFIDENTIAL_TOKEN_ID, address);
  const candidates: KeyPair[] = [];

  // Milestone 1 created these identities with the SDK's raw-scalar flow:
  // the 32-byte backup itself was passed to deriveKeys as `sk`. Preserve that
  // identity instead of deriving a new, incompatible account from its root.
  if (root.length === 32) candidates.push(deriveKeys(bytesToBigInt(root), derived.addrF));

  // Keep the documented root-derivation path for identities created by the
  // frontend or by a conformant signer-root flow.
  candidates.push(deriveKeys(derived.sk, derived.addrF));

  const match = candidates.find((keys) => keysMatchRegisteredAccount(keys, registered));
  if (!match) {
    throw new Error(
      "Identity mismatch: this backup does not derive the confidential public keys registered for this Stellar account and token.",
    );
  }
  return match;
}

function eventRecoveryError(error: unknown): Error {
  const name = error instanceof Error ? error.name : "";
  const message = error instanceof Error ? error.message : String(error);
  if (message.startsWith("Local storage failure:")) return new Error(message);
  if (name === StateDivergedError.name) {
    return new Error(
      "Event recovery failure: the recovered openings do not match the on-chain confidential commitment. Confirm the original backup and token configuration.",
    );
  }
  if (name === StateUnverifiedError.name) {
    return new Error(
      "Event retrieval failure: Stellar Testnet events and the commitment were not available at one verifiable ledger. Retry after the RPC catches up.",
    );
  }
  if (/event|cursor|getevents|rpc|retention|ledger/i.test(message)) {
    return new Error("Event retrieval failure: Stellar Testnet confidential events could not be read.");
  }
  return new Error("Event recovery failure: the confidential state could not be reconstructed safely.");
}

function makeClient(authorization?: SmartAccountAuthorization): ChainClient {
  const config = {
    rpcUrl: STELLAR_TESTNET_RPC,
    networkPassphrase: TESTNET_NETWORK_PASSPHRASE,
    contracts: {
      token: CONFIDENTIAL_TOKEN_ID,
      verifier: CONFIDENTIAL_VERIFIER_ID,
      auditor: CONFIDENTIAL_AUDITOR_ID,
    },
  };
  return authorization
    ? new SmartAccountChainClient(config, authorization)
    : new ChainClient(config);
}

function makeSigner(address: string): Signer {
  if (StrKey.isValidContract(address)) return smartAccountSigner(address);
  return {
    publicKey: address,
    async sign(txXdrBase64: string): Promise<string> {
      const response = await signTransaction(txXdrBase64, {
        networkPassphrase: TESTNET_NETWORK_PASSPHRASE,
        address,
      });
      if (response.error || !response.signedTxXdr || response.signerAddress !== address) {
        throw new Error("Freighter did not authorize the requested Stellar transaction.");
      }
      return response.signedTxXdr;
    },
  };
}

let proverLoaderConfigured = false;
const provers = new Map<CircuitKind, CircuitProver>();

async function getProver(kind: CircuitKind): Promise<CircuitProver> {
  if (typeof window === "undefined") throw new Error("Confidential proofs require a browser.");
  if (!window.crossOriginIsolated) {
    throw new Error("Live proofs require cross-origin isolation. Reload the Testnet app after its security headers are active.");
  }
  if (!proverLoaderConfigured) {
    setUltraHonkBackendLoader(async () => {
      const load = new Function("path", "return import(path)") as (
        path: string,
      ) => Promise<{ UltraHonkBackend: new (bytecode: string) => unknown }>;
      const module = await load("/confidential-bb/index.js");
      return module.UltraHonkBackend as never;
    });
    proverLoaderConfigured = true;
  }
  const existing = provers.get(kind);
  if (existing) return existing;
  const artifact =
    kind === "register"
      ? registerCircuit
      : kind === "transfer"
        ? transferCircuit
        : withdrawCircuit;
  const prover = proverFromArtifact(artifact as unknown as { bytecode: string });
  provers.set(kind, prover);
  return prover;
}

async function proveAndVerify(kind: CircuitKind, inputs: Record<string, string>): Promise<{
  proof: Uint8Array;
  verified: boolean;
}> {
  const prover = await getProver(kind);
  const result = await prover.prove(inputs);
  const verified = await prover.verify(result);
  if (!verified) throw new Error(`${kind} proof failed local verification; no transaction was submitted.`);
  return { proof: result.proof, verified };
}

async function transactionLedger(client: ChainClient, hash: string): Promise<number | null> {
  const result = await client.server.getTransaction(hash);
  const ledger = (result as unknown as { ledger?: unknown }).ledger;
  return typeof ledger === "number" ? ledger : null;
}

function decodeI128(value: xdr.ScVal): bigint {
  const i128 = value.i128();
  return (BigInt(i128.hi().toString()) << 64n) | BigInt(i128.lo().toString());
}

async function readPublicUsdc(address: string, client: ChainClient): Promise<bigint> {
  if (StrKey.isValidContract(address)) {
    return decodeI128(
      await client.simulate(CONFIDENTIAL_USDC_SAC, "balance", [
        new Address(address).toScVal(),
      ]),
    );
  }
  const response = await fetch(`${HORIZON_TESTNET}/accounts/${encodeURIComponent(address)}`, {
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Could not read the connected Stellar account from Horizon.");
  const account = (await response.json()) as {
    balances?: Array<{ asset_type?: string; asset_code?: string; asset_issuer?: string; balance?: string }>;
  };
  const balance = account.balances?.find(
    (item) =>
      item.asset_type === "credit_alphanum4" &&
      item.asset_code === "USDC" &&
      item.asset_issuer === CONFIDENTIAL_USDC_ISSUER,
  );
  if (!balance?.balance || Number(balance.balance) <= 0) return 0n;
  return toUnits(balance.balance);
}

async function readBackingUsdc(client: ChainClient): Promise<bigint> {
  const result = await client.simulate(CONFIDENTIAL_USDC_SAC, "balance", [
    new Address(CONFIDENTIAL_TOKEN_ID).toScVal(),
  ]);
  const value = result.i128();
  return (BigInt(value.hi().toString()) << 64n) | BigInt(value.lo().toString());
}

function runtimeFromRoot(
  address: string,
  keys: KeyPair,
  passphrase: string,
  store: StateStore = new EncryptedStateStore(address, passphrase),
  authorization?: SmartAccountAuthorization,
): ConfidentialRuntime {
  const client = makeClient(authorization);
  const engine = new StateEngine({
    client,
    store,
    keys,
    address,
    fromLedger: CONFIDENTIAL_FROM_LEDGER,
  });
  return {
    address,
    keys,
    client,
    engine,
    signer: makeSigner(address),
    store,
    passphrase,
    authorization: authorization ? "smart-account" : "freighter",
  };
}

async function commitRecoveredIdentity(
  address: string,
  root: Uint8Array,
  state: AccountState,
  passphrase: string,
): Promise<void> {
  if (typeof localStorage === "undefined") {
    throw new Error("Local storage is unavailable; the recovered confidential identity was not saved.");
  }

  const rootKey = rootStorageKey(address);
  const stateKey = stateStorageKey(address);
  const previousRoot = localStorage.getItem(rootKey);
  const previousState = localStorage.getItem(stateKey);
  const nextRoot = JSON.stringify(await encryptJson(Array.from(root), passphrase));
  const nextState = JSON.stringify(await encryptJson(state, passphrase));

  try {
    localStorage.setItem(rootKey, nextRoot);
    localStorage.setItem(stateKey, nextState);
    localStorage.removeItem(`${LEGACY_STATE_PREFIX}${address}`);
  } catch {
    try {
      if (previousRoot === null) localStorage.removeItem(rootKey);
      else localStorage.setItem(rootKey, previousRoot);
      if (previousState === null) localStorage.removeItem(stateKey);
      else localStorage.setItem(stateKey, previousState);
    } catch {
      // The original failure remains the actionable error; do not expose data.
    }
    throw new Error("Local storage failure: could not commit the recovered confidential identity; the previous record was preserved when storage allowed.");
  }
}

export async function isConfidentialAccountAllowed(address: string): Promise<boolean> {
  if (!validAddress(address)) throw new Error("The connected wallet is not a valid Stellar G or C address.");
  return isAllowed(makeClient(), CONFIDENTIAL_ALLOWLIST_ID, address);
}

export async function isConfidentialAccountRegistered(address: string): Promise<boolean> {
  if (!validAddress(address)) throw new Error("The connected wallet is not a valid Stellar G or C address.");
  return makeClient().isRegistered(address);
}

export async function prepareConfidentialRuntime(params: {
  address: string;
  passphrase: string;
  mode: "create" | "unlock" | "import";
  backup?: string;
  confirmReplace?: () => boolean | Promise<boolean>;
  authorization?: SmartAccountAuthorization;
}): Promise<{
  runtime: ConfidentialRuntime;
  registration?: ConfidentialTxReceipt;
  admission?: ConfidentialAdmissionResult;
}> {
  if (!validAddress(params.address)) throw new Error("Only a valid Stellar G or C address can use the live confidential wallet.");
  if (StrKey.isValidContract(params.address) && !params.authorization) {
    throw new Error("Reconnect the passkey smart account before opening its confidential identity.");
  }
  if (!params.passphrase) throw new Error("Enter a recovery passphrase before creating or unlocking the identity.");
  const admission =
    params.authorization && StrKey.isValidContract(params.address)
      ? await ensureConfidentialAccountAdmission(params.address)
      : undefined;
  const client = makeClient(params.authorization);
  let allowed: boolean;
  try {
    allowed = await isAllowed(client, CONFIDENTIAL_ALLOWLIST_ID, params.address);
  } catch {
    throw new Error("Contract/network mismatch: could not read the deployed confidential-token allowlist on Stellar Testnet.");
  }
  if (!allowed) {
    throw new Error(
      StrKey.isValidContract(params.address)
        ? "This passkey smart-account C address is not on the deployed confidential-token allowlist. The token administrator must allow this C address before it can register or hold USDC."
        : "This Stellar account is not on the deployed confidential-token allowlist.",
    );
  }

  let registeredAccount: { spendingKey: unknown; viewingPublicKey: unknown } | null;
  try {
    registeredAccount = await client.confidentialBalance(params.address);
  } catch {
    throw new Error("Contract/network mismatch: could not read this account from the deployed confidential-token contract.");
  }
  if (params.mode === "create" && registeredAccount) {
    throw new Error("This Stellar account is already registered; unlock or import its original confidential identity backup.");
  }

  let root: Uint8Array;
  if (params.mode === "create") {
    root = crypto.getRandomValues(new Uint8Array(32));
    await saveEncryptedIdentity(params.address, root, params.passphrase);
  } else if (params.mode === "import") {
    root = parseIdentityBackup(params.backup || "");
  } else {
    root = await loadEncryptedIdentity(params.address, params.passphrase);
  }

  if (registeredAccount) {
    const keys = keysForRegisteredAccount(root, params.address, registeredAccount);
    const stagedStore = params.mode === "import" ? new StagedStateStore() : undefined;
    const runtime = runtimeFromRoot(params.address, keys, params.passphrase, stagedStore, params.authorization);
    try {
      await runtime.engine.sync();
    } catch (error) {
      throw eventRecoveryError(error);
    }
    if (params.mode !== "import") return { runtime, admission };

    if (hasEncryptedConfidentialRecord(params.address)) {
      if (!params.confirmReplace) {
        throw new Error("Recovery confirmation is required before replacing the existing encrypted confidential record.");
      }
      if (!(await params.confirmReplace())) {
        throw new Error("Recovery cancelled; the existing encrypted confidential record was preserved.");
      }
    }
    const recoveredState = await stagedStore!.load(params.address);
    if (!recoveredState) {
      throw new Error("Event recovery failure: no recovered confidential state was produced.");
    }
    await commitRecoveredIdentity(params.address, root, recoveredState, params.passphrase);
    return {
      runtime: runtimeFromRoot(params.address, keys, params.passphrase, undefined, params.authorization),
      admission,
    };
  }

  const derived = deriveSk(root, CONFIDENTIAL_TOKEN_ID, params.address);
  const runtime = runtimeFromRoot(
    params.address,
    deriveKeys(derived.sk, derived.addrF),
    params.passphrase,
    undefined,
    params.authorization,
  );

  const witness = buildRegisterWitness(runtime.keys, params.address);
  const proof = await proveAndVerify("register", witness.inputs);
  const result = await submitRegister(client, runtime.signer, params.address, 0, witness, proof.proof);
  if (params.mode === "import") await saveEncryptedIdentity(params.address, root, params.passphrase);
  return {
    runtime,
    admission,
    registration: {
      label: "Register confidential identity",
      hash: result.hash,
      ledger: await transactionLedger(client, result.hash),
      proofVerified: proof.verified,
    },
  };
}

export async function refreshConfidentialRuntime(
  runtime: ConfidentialRuntime,
): Promise<ConfidentialSnapshot> {
  let allowed: boolean;
  let state: AccountState;
  try {
    allowed = await isAllowed(runtime.client, CONFIDENTIAL_ALLOWLIST_ID, runtime.address);
  } catch (error) {
    throw new Error("Contract/network mismatch: could not verify this account's allowlist status.");
  }
  try {
    state = await runtime.engine.sync();
  } catch (error) {
    throw eventRecoveryError(error);
  }
  const [publicRead, backingRead] = await Promise.allSettled([
    readPublicUsdc(runtime.address, runtime.client),
    readBackingUsdc(runtime.client),
  ]);
  const balanceReadErrors: string[] = [];
  const publicUsdc = publicRead.status === "fulfilled" ? publicRead.value : null;
  const backingUsdc = backingRead.status === "fulfilled" ? backingRead.value : null;
  if (publicRead.status === "rejected") {
    balanceReadErrors.push("Public USDC balance retrieval failed; Horizon did not return a verified balance.");
  }
  if (backingRead.status === "rejected") {
    balanceReadErrors.push("Backing SAC balance retrieval failed; Soroban RPC did not return a verified balance.");
  }
  return {
    allowed,
    registered: state.registered,
    publicUsdc,
    backingUsdc,
    spendableUsdc: state.spendable.v,
    receivingUsdc: state.receiving.v,
    syncedLedger: state.syncedLedger,
    consistencyVerified: true,
    balanceReadErrors,
  };
}

export async function depositConfidentialUsdc(
  runtime: ConfidentialRuntime,
  amount: string | number,
): Promise<{ receipts: ConfidentialTxReceipt[]; snapshot: ConfidentialSnapshot }> {
  const units = toUnits(amount);
  const before = await readPublicUsdc(runtime.address, runtime.client);
  if (before < units) throw new Error("The connected Stellar account does not have enough public USDC for this deposit.");
  const deposit = await submitDeposit(runtime.client, runtime.signer, runtime.address, runtime.address, units);
  const merge = await submitMerge(runtime.client, runtime.signer, runtime.address);
  return {
    receipts: [
      {
        label: `Deposit ${Number(units) / Number(USDC_SCALE)} USDC`,
        hash: deposit.hash,
        ledger: await transactionLedger(runtime.client, deposit.hash),
        proofVerified: false,
      },
      {
        label: "Merge receiving balance",
        hash: merge.hash,
        ledger: await transactionLedger(runtime.client, merge.hash),
        proofVerified: false,
      },
    ],
    snapshot: await refreshConfidentialRuntime(runtime),
  };
}

export async function mergeConfidentialUsdc(
  runtime: ConfidentialRuntime,
): Promise<{ receipt: ConfidentialTxReceipt; snapshot: ConfidentialSnapshot }> {
  const result = await submitMerge(runtime.client, runtime.signer, runtime.address);
  return {
    receipt: {
      label: "Merge receiving balance",
      hash: result.hash,
      ledger: await transactionLedger(runtime.client, result.hash),
      proofVerified: false,
    },
    snapshot: await refreshConfidentialRuntime(runtime),
  };
}

export async function transferConfidentialUsdc(
  runtime: ConfidentialRuntime,
  recipientAddress: string,
  amount: string | number,
): Promise<{ receipt: ConfidentialTxReceipt; snapshot: ConfidentialSnapshot }> {
  if (!validAddress(recipientAddress)) throw new Error("Recipient must be a valid Stellar G or C address.");
  const units = toUnits(amount);
  const recipient = await runtime.client.confidentialBalance(recipientAddress);
  if (!recipient) throw new Error("The recipient is not registered with this confidential token.");
  const allowed = await isAllowed(runtime.client, CONFIDENTIAL_ALLOWLIST_ID, recipientAddress);
  if (!allowed) throw new Error("The recipient is not on the deployed confidential-token allowlist.");
  const opening = await runtime.engine.spendableForProof();
  const auditorKey = await runtime.client.auditorKey(0);
  const witness = buildTransferWitness({
    keys: runtime.keys,
    v: opening.v,
    r: opening.r,
    amount: units,
    pvkB: recipient.viewingPublicKey,
    kAudR: auditorKey,
    kAudS: auditorKey,
  });
  const proof = await proveAndVerify("transfer", witness.inputs);
  const result = await submitTransfer(
    runtime.client,
    runtime.signer,
    runtime.address,
    recipientAddress,
    witness,
    proof.proof,
  );
  return {
    receipt: {
      label: `Confidential transfer ${Number(units) / Number(USDC_SCALE)} USDC`,
      hash: result.hash,
      ledger: await transactionLedger(runtime.client, result.hash),
      proofVerified: proof.verified,
    },
    snapshot: await refreshConfidentialRuntime(runtime),
  };
}

export async function withdrawConfidentialUsdc(
  runtime: ConfidentialRuntime,
  amount: string | number,
): Promise<{ receipt: ConfidentialTxReceipt; snapshot: ConfidentialSnapshot }> {
  const units = toUnits(amount);
  const opening = await runtime.engine.spendableForProof();
  const auditorKey = await runtime.client.auditorKey(0);
  const witness = buildWithdrawWitness({
    keys: runtime.keys,
    v: opening.v,
    r: opening.r,
    amount: units,
    kAudS: auditorKey,
  });
  const proof = await proveAndVerify("withdraw", witness.inputs);
  const result = await submitWithdraw(
    runtime.client,
    runtime.signer,
    runtime.address,
    runtime.address,
    units,
    witness,
    proof.proof,
  );
  return {
    receipt: {
      label: `Withdraw ${Number(units) / Number(USDC_SCALE)} USDC`,
      hash: result.hash,
      ledger: await transactionLedger(runtime.client, result.hash),
      proofVerified: proof.verified,
    },
    snapshot: await refreshConfidentialRuntime(runtime),
  };
}

export function formatUsdc(units: bigint): string {
  return (Number(units) / Number(USDC_SCALE)).toFixed(7);
}

export function publicKeyFingerprint(keys: KeyPair): string {
  return pointFingerprint(keys.PVK);
}
