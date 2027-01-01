"use client";

import {
  Account,
  Asset,
  BASE_FEE,
  Keypair,
  Networks,
  Operation,
  StrKey,
  Transaction,
  TransactionBuilder,
  rpc,
} from "@stellar/stellar-sdk";
import {
  ChainClient,
  keypairSigner,
  type Signer,
} from "stellar-confidential-token-sdk";
import {
  CONFIDENTIAL_AUDITOR_ID,
  CONFIDENTIAL_TOKEN_ID,
  CONFIDENTIAL_USDC_ISSUER,
  CONFIDENTIAL_USDC_SAC,
  decryptJson,
  encryptJson,
  parseEncryptedBlob,
  USDC_SCALE,
} from "./confidentialWallet";
import { STELLAR_TESTNET_RPC } from "./stellar";

export const PAYOUT_IDENTITY_STORAGE_KEY = "tacenda:payout-identity:v1";
export const FUNDING_IDENTITY_STORAGE_KEY = "tacenda:spp-funding-identity:v1";
export const FRESH_PAYOUT_IDENTITY_META_KEY = "tacenda:spp-fresh-payout-meta:v1";
const FRESH_PAYOUT_IDENTITY_PREFIX = "tacenda:spp-fresh-payout:v1:";
const RECEIVING_IDENTITY_PREFIX = "tacenda:spp-receiving-identity:v1:";
export const PAYOUT_IDENTITY_NETWORK_PASSPHRASE = Networks.TESTNET;
const HORIZON_TESTNET = "https://horizon-testnet.stellar.org";
const FRIENDBOT_TESTNET = "https://friendbot.stellar.org";
const PAYOUT_IDENTITY_VERSION = 1;

export type ManagedIdentityRole = "payout" | "funding";

interface EncryptedPayoutIdentity {
  version: 1;
  address: string;
  secret: string;
  createdAt: string;
  networkPassphrase: string;
}

export interface PayoutAccountSnapshot {
  address: string;
  funded: boolean;
  nativeXlm: string;
  usdc: bigint;
  hasUsdcTrustline: boolean;
}

export interface ManagedStellarIdentity {
  readonly address: string;
  readonly createdAt: string;
  /** Non-secret storage locator used to bind recovery to this exact identity. */
  readonly storageKey: string;
  readonly signer: Signer;
  readonly client: ChainClient;
  readonly keypair: Keypair;
}

export type PayoutIdentity = ManagedStellarIdentity;
export type FundingIdentity = ManagedStellarIdentity;
export type ReceivingIdentity = ManagedStellarIdentity;

function assertBrowser(): void {
  if (typeof window === "undefined" || typeof localStorage === "undefined") {
    throw new Error("The payout identity requires a browser with encrypted local storage.");
  }
}

function assertValidGAddress(address: string): void {
  if (!StrKey.isValidEd25519PublicKey(address)) {
    throw new Error("The payout identity is not a valid Stellar G address.");
  }
}

function makeManagedIdentity(secret: string, createdAt: string, storageKey: string): ManagedStellarIdentity {
  const keypair = Keypair.fromSecret(secret);
  const address = keypair.publicKey();
  assertValidGAddress(address);
  return {
    address,
    createdAt,
    storageKey,
    keypair,
    signer: keypairSigner(secret, PAYOUT_IDENTITY_NETWORK_PASSPHRASE),
    client: new ChainClient({
      rpcUrl: STELLAR_TESTNET_RPC,
      networkPassphrase: PAYOUT_IDENTITY_NETWORK_PASSPHRASE,
      contracts: {
        token: CONFIDENTIAL_TOKEN_ID,
        verifier: CONFIDENTIAL_TOKEN_ID,
        auditor: CONFIDENTIAL_AUDITOR_ID,
      },
    }),
  };
}

function storageKeyForRole(role: ManagedIdentityRole): string {
  return role === "payout" ? PAYOUT_IDENTITY_STORAGE_KEY : FUNDING_IDENTITY_STORAGE_KEY;
}

function roleLabel(role: ManagedIdentityRole): string {
  return role === "payout" ? "payout" : "SPP funding";
}

async function saveManagedIdentity(
  storageKey: string,
  identity: ManagedStellarIdentity,
  passphrase: string,
): Promise<void> {
  assertBrowser();
  const blob = await encryptJson(
    {
      version: PAYOUT_IDENTITY_VERSION,
      address: identity.address,
      secret: identity.keypair.secret(),
      createdAt: identity.createdAt,
      networkPassphrase: PAYOUT_IDENTITY_NETWORK_PASSPHRASE,
    } satisfies EncryptedPayoutIdentity,
    passphrase,
  );
  try {
    localStorage.setItem(storageKey, JSON.stringify(blob));
  } catch {
    throw new Error("Local storage failure: the managed Stellar identity was not saved.");
  }
}

type FreshPayoutIdentityStatus = "prepared" | "active" | "completed" | "retired";

function readFreshPayoutMeta(): { version: 1; storageKey: string; address: string; status: FreshPayoutIdentityStatus } | null {
  if (typeof localStorage === "undefined") return null;
  const raw = localStorage.getItem(FRESH_PAYOUT_IDENTITY_META_KEY);
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    if (
      value.version !== 1 ||
      typeof value.storageKey !== "string" ||
      !value.storageKey.startsWith(FRESH_PAYOUT_IDENTITY_PREFIX) ||
      typeof value.address !== "string" ||
      !["prepared", "active", "completed", "retired"].includes(String(value.status))
    ) return null;
    return value as { version: 1; storageKey: string; address: string; status: FreshPayoutIdentityStatus };
  } catch {
    return null;
  }
}

function writeFreshPayoutMeta(meta: { version: 1; storageKey: string; address: string; status: FreshPayoutIdentityStatus }): void {
  assertBrowser();
  localStorage.setItem(FRESH_PAYOUT_IDENTITY_META_KEY, JSON.stringify(meta));
}

export function hasPayoutIdentity(): boolean {
  return hasManagedIdentity("payout");
}

export function hasFundingIdentity(): boolean {
  return hasManagedIdentity("funding");
}

export function hasManagedIdentity(role: ManagedIdentityRole): boolean {
  return typeof localStorage !== "undefined" && Boolean(localStorage.getItem(storageKeyForRole(role)));
}

export async function createManagedIdentity(
  role: ManagedIdentityRole,
  passphrase: string,
): Promise<ManagedStellarIdentity> {
  assertBrowser();
  if (!passphrase) throw new Error(`A recovery passphrase is required for the ${roleLabel(role)} identity.`);
  if (hasManagedIdentity(role)) {
    throw new Error(`An app-managed ${roleLabel(role)} identity already exists; unlock it instead of creating another identity.`);
  }
  const storageKey = storageKeyForRole(role);
  const identity = makeManagedIdentity(Keypair.random().secret(), new Date().toISOString(), storageKey);
  await saveManagedIdentity(storageKey, identity, passphrase);
  return identity;
}

export async function unlockManagedIdentity(
  role: ManagedIdentityRole,
  passphrase: string,
): Promise<ManagedStellarIdentity> {
  assertBrowser();
  if (!passphrase) throw new Error(`A recovery passphrase is required for the ${roleLabel(role)} identity.`);
  const raw = localStorage.getItem(storageKeyForRole(role));
  if (!raw) throw new Error(`No encrypted app-managed ${roleLabel(role)} identity is saved in this browser.`);
  const record = await decryptJson<EncryptedPayoutIdentity>(
    parseEncryptedBlob(raw, `saved ${roleLabel(role)} identity`),
    passphrase,
  );
  if (
    record.version !== PAYOUT_IDENTITY_VERSION ||
    typeof record.address !== "string" ||
    typeof record.secret !== "string" ||
    typeof record.createdAt !== "string" ||
    record.networkPassphrase !== PAYOUT_IDENTITY_NETWORK_PASSPHRASE
  ) {
    throw new Error("Incompatible storage: the saved payout identity schema is unsupported.");
  }
  let identity: PayoutIdentity;
  try {
    identity = makeManagedIdentity(record.secret, record.createdAt, storageKeyForRole(role));
  } catch {
    throw new Error(`Incompatible storage: the saved ${roleLabel(role)} identity key is invalid.`);
  }
  if (identity.address !== record.address) {
    throw new Error("Identity mismatch: the saved payout key does not derive its recorded Stellar address.");
  }
  return identity;
}

export async function createPayoutIdentity(passphrase: string): Promise<PayoutIdentity> {
  return createManagedIdentity("payout", passphrase);
}

export async function unlockPayoutIdentity(passphrase: string): Promise<PayoutIdentity> {
  return unlockManagedIdentity("payout", passphrase);
}

export async function createFundingIdentity(passphrase: string): Promise<FundingIdentity> {
  return createManagedIdentity("funding", passphrase);
}

export async function unlockFundingIdentity(passphrase: string): Promise<FundingIdentity> {
  return unlockManagedIdentity("funding", passphrase);
}

function receivingStorageKey(requestId: string): string {
  if (!/^[A-Za-z0-9._~-]{1,128}$/.test(requestId)) {
    throw new Error("The receiving request identifier must be a stable, non-secret application identifier.");
  }
  return `${RECEIVING_IDENTITY_PREFIX}${requestId}`;
}

export function hasReceivingIdentity(requestId: string): boolean {
  return typeof localStorage !== "undefined" && Boolean(localStorage.getItem(receivingStorageKey(requestId)));
}

export async function createReceivingIdentity(
  requestId: string,
  passphrase: string,
): Promise<ReceivingIdentity> {
  assertBrowser();
  if (!passphrase) throw new Error("A recovery passphrase is required for the receiving identity.");
  const storageKey = receivingStorageKey(requestId);
  if (localStorage.getItem(storageKey)) {
    throw new Error("This payment request already has a receiving identity; unlock it instead of creating another one.");
  }
  const identity = makeManagedIdentity(Keypair.random().secret(), new Date().toISOString(), storageKey);
  await saveManagedIdentity(storageKey, identity, passphrase);
  return identity;
}

export async function unlockReceivingIdentity(
  requestId: string,
  passphrase: string,
): Promise<ReceivingIdentity> {
  assertBrowser();
  if (!passphrase) throw new Error("A recovery passphrase is required for the receiving identity.");
  return unlockManagedIdentityAtStorageKey(receivingStorageKey(requestId), undefined, passphrase);
}

export async function loadOrCreateReceivingIdentity(params: {
  requestId: string;
  passphrase: string;
  mode: "create" | "unlock";
}): Promise<ReceivingIdentity> {
  return params.mode === "create"
    ? createReceivingIdentity(params.requestId, params.passphrase)
    : unlockReceivingIdentity(params.requestId, params.passphrase);
}

export async function loadOrCreatePayoutIdentity(params: {
  passphrase: string;
  mode: "create" | "unlock";
}): Promise<PayoutIdentity> {
  return params.mode === "create"
    ? createPayoutIdentity(params.passphrase)
    : unlockPayoutIdentity(params.passphrase);
}

export async function loadOrCreateFundingIdentity(params: {
  passphrase: string;
  mode: "create" | "unlock";
}): Promise<FundingIdentity> {
  return params.mode === "create"
    ? createFundingIdentity(params.passphrase)
    : unlockFundingIdentity(params.passphrase);
}

export function hasFreshPayoutIdentity(): boolean {
  const meta = readFreshPayoutMeta();
  return Boolean(meta && typeof localStorage !== "undefined" && localStorage.getItem(meta.storageKey));
}

export function freshPayoutIdentityBinding(): { storageKey: string; address: string; status: FreshPayoutIdentityStatus } | null {
  const meta = readFreshPayoutMeta();
  return meta ? { storageKey: meta.storageKey, address: meta.address, status: meta.status } : null;
}

async function unlockManagedIdentityAtStorageKey(
  storageKey: string,
  expectedAddress: string | undefined,
  passphrase: string,
): Promise<ManagedStellarIdentity> {
  assertBrowser();
  if (!passphrase) throw new Error("A recovery passphrase is required for the payout identity.");
  const raw = localStorage.getItem(storageKey);
  if (!raw) throw new Error("The exact encrypted SPP payout identity is unavailable on this origin.");
  const record = await decryptJson<EncryptedPayoutIdentity>(
    parseEncryptedBlob(raw, "saved SPP payout identity"),
    passphrase,
  );
  if (
    record.version !== PAYOUT_IDENTITY_VERSION ||
    typeof record.address !== "string" ||
    typeof record.secret !== "string" ||
    typeof record.createdAt !== "string" ||
    record.networkPassphrase !== PAYOUT_IDENTITY_NETWORK_PASSPHRASE
  ) {
    throw new Error("Incompatible storage: the saved SPP payout identity schema is unsupported.");
  }
  let identity: ManagedStellarIdentity;
  try {
    identity = makeManagedIdentity(record.secret, record.createdAt, storageKey);
  } catch {
    throw new Error("Incompatible storage: the saved SPP payout identity key is invalid.");
  }
  if (identity.address !== record.address || (expectedAddress && identity.address !== expectedAddress)) {
    throw new Error("Identity mismatch: the saved SPP payout key does not derive its bound Stellar address.");
  }
  return identity;
}

/**
 * Creates or reopens the fresh payout identity reserved for the next payment.
 * Completed identities are never overwritten, so a later payment gets a new
 * encrypted record and cannot silently reuse a publicly exposed address.
 */
export async function loadOrCreateFreshPayoutIdentity(passphrase: string): Promise<PayoutIdentity> {
  assertBrowser();
  if (!passphrase) throw new Error("A recovery passphrase is required for the fresh payout identity.");
  const existing = readFreshPayoutMeta();
  if (existing?.status === "active") {
    throw new Error("A fresh SPP payout identity is bound to an existing payment; recover that payment before starting another.");
  }
  if (existing?.status === "prepared" && localStorage.getItem(existing.storageKey)) {
    return unlockManagedIdentityAtStorageKey(existing.storageKey, existing.address, passphrase);
  }
  const storageKey = `${FRESH_PAYOUT_IDENTITY_PREFIX}${crypto.randomUUID()}`;
  const identity = makeManagedIdentity(Keypair.random().secret(), new Date().toISOString(), storageKey);
  await saveManagedIdentity(storageKey, identity, passphrase);
  const restored = await unlockManagedIdentityAtStorageKey(storageKey, identity.address, passphrase);
  writeFreshPayoutMeta({ version: 1, storageKey, address: restored.address, status: "prepared" });
  return restored;
}

export async function unlockFreshPayoutIdentity(
  passphrase: string,
  binding?: { storageKey?: string; address?: string },
): Promise<PayoutIdentity> {
  const meta = readFreshPayoutMeta();
  const storageKey = binding?.storageKey || meta?.storageKey;
  const address = binding?.address || meta?.address;
  if (!storageKey || !address) throw new Error("No fresh SPP payout identity is available for recovery.");
  if (meta && (meta.storageKey !== storageKey || meta.address !== address)) {
    throw new Error("The pending payment is bound to a different SPP payout identity.");
  }
  return unlockManagedIdentityAtStorageKey(storageKey, address, passphrase);
}

export function markFreshPayoutIdentityActive(identity: PayoutIdentity): void {
  const meta = readFreshPayoutMeta();
  if (!meta || meta.storageKey !== identity.storageKey || meta.address !== identity.address) {
    throw new Error("The fresh SPP payout identity is not the current encrypted candidate.");
  }
  writeFreshPayoutMeta({ ...meta, status: "active" });
}

export function markFreshPayoutIdentityCompleted(identity: PayoutIdentity): void {
  const meta = readFreshPayoutMeta();
  if (!meta || meta.storageKey !== identity.storageKey || meta.address !== identity.address) return;
  writeFreshPayoutMeta({ ...meta, status: "completed" });
}

/**
 * Retire a prepared/active candidate after an explicit pre-funding
 * cancellation. The encrypted record is preserved, but it can never become
 * the fresh signer for a later payment.
 */
export function retireFreshPayoutIdentity(binding: { storageKey: string; address: string }): void {
  const meta = readFreshPayoutMeta();
  if (!meta || meta.storageKey !== binding.storageKey || meta.address !== binding.address) return;
  writeFreshPayoutMeta({ ...meta, status: "retired" });
}

export interface SppIdentityBackupVerification {
  fundingAddress: string;
  payoutAddress: string;
}

export interface SppReceivingIdentityBackupVerification {
  requestId: string;
  primaryAddress: string;
  receivingAddress: string;
}

interface SppIdentityBackupEnvelope {
  version: 1;
  createdAt: string;
  funding: { address: string; encrypted: string };
  payout: { address: string; encrypted: string };
}

interface SppReceivingIdentityBackupEnvelope {
  version: 1;
  requestId: string;
  createdAt: string;
  primary: { address: string; encrypted: string };
  receiving: { address: string; encrypted: string };
}

async function encryptedIdentityRecord(identity: ManagedStellarIdentity, passphrase: string): Promise<string> {
  const blob = await encryptJson({
    version: PAYOUT_IDENTITY_VERSION,
    address: identity.address,
    secret: identity.keypair.secret(),
    createdAt: identity.createdAt,
    networkPassphrase: PAYOUT_IDENTITY_NETWORK_PASSPHRASE,
  } satisfies EncryptedPayoutIdentity, passphrase);
  return JSON.stringify(blob);
}

export async function createSppIdentityBackup(
  fundingIdentity: FundingIdentity,
  payoutIdentity: PayoutIdentity,
  passphrase: string,
): Promise<string> {
  if (fundingIdentity.address === payoutIdentity.address) throw new Error("The SPP identity backup requires distinct funding and payout addresses.");
  const envelope: SppIdentityBackupEnvelope = {
    version: 1,
    createdAt: new Date().toISOString(),
    funding: { address: fundingIdentity.address, encrypted: await encryptedIdentityRecord(fundingIdentity, passphrase) },
    payout: { address: payoutIdentity.address, encrypted: await encryptedIdentityRecord(payoutIdentity, passphrase) },
  };
  await verifySppIdentityBackup(JSON.stringify(envelope), passphrase);
  return JSON.stringify(envelope);
}

export async function verifySppIdentityBackup(
  backup: string,
  passphrase: string,
): Promise<SppIdentityBackupVerification> {
  let envelope: SppIdentityBackupEnvelope;
  try {
    envelope = JSON.parse(backup) as SppIdentityBackupEnvelope;
  } catch {
    throw new Error("The SPP identity backup is not valid JSON.");
  }
  if (
    envelope?.version !== 1 ||
    typeof envelope.funding?.address !== "string" ||
    typeof envelope.funding?.encrypted !== "string" ||
    typeof envelope.payout?.address !== "string" ||
    typeof envelope.payout?.encrypted !== "string"
  ) throw new Error("The SPP identity backup has an unsupported shape.");
  const verify = async (entry: { address: string; encrypted: string }, label: string): Promise<string> => {
    const record = await decryptJson<EncryptedPayoutIdentity>(parseEncryptedBlob(entry.encrypted, `${label} SPP identity backup`), passphrase);
    const identity = makeManagedIdentity(record.secret, record.createdAt, `${FRESH_PAYOUT_IDENTITY_PREFIX}backup-${label}`);
    if (identity.address !== entry.address || record.address !== entry.address) throw new Error(`The ${label} SPP identity backup address does not match its key.`);
    return identity.address;
  };
  const fundingAddress = await verify(envelope.funding, "funding");
  const payoutAddress = await verify(envelope.payout, "payout");
  if (fundingAddress === payoutAddress) throw new Error("The SPP identity backup contains the same address for funding and payout.");
  return { fundingAddress, payoutAddress };
}

export async function restoreSppIdentityBackup(backup: string, passphrase: string): Promise<SppIdentityBackupVerification> {
  const existingMeta = readFreshPayoutMeta();
  const verified = await verifySppIdentityBackup(backup, passphrase);
  const envelope = JSON.parse(backup) as SppIdentityBackupEnvelope;
  if (existingMeta?.status === "active" || existingMeta?.status === "prepared") {
    if (existingMeta.address !== verified.payoutAddress) {
      throw new Error("Refusing to replace the fresh payout identity bound to an existing or prepared payment.");
    }
    await unlockFreshPayoutIdentity(passphrase, { storageKey: existingMeta.storageKey, address: existingMeta.address });
    if (localStorage.getItem(FUNDING_IDENTITY_STORAGE_KEY)) {
      const existingFunding = await unlockFundingIdentity(passphrase);
      if (existingFunding.address !== verified.fundingAddress) throw new Error("Refusing to replace a different existing SPP funding identity.");
    } else {
      localStorage.setItem(FUNDING_IDENTITY_STORAGE_KEY, envelope.funding.encrypted);
    }
    return verified;
  }
  const fundingRaw = localStorage.getItem(FUNDING_IDENTITY_STORAGE_KEY);
  if (fundingRaw) {
    const existing = await unlockFundingIdentity(passphrase);
    if (existing.address !== verified.fundingAddress) throw new Error("Refusing to overwrite a different existing SPP funding identity.");
  } else {
    localStorage.setItem(FUNDING_IDENTITY_STORAGE_KEY, envelope.funding.encrypted);
  }
  const storageKey = `${FRESH_PAYOUT_IDENTITY_PREFIX}${crypto.randomUUID()}`;
  localStorage.setItem(storageKey, envelope.payout.encrypted);
  writeFreshPayoutMeta({ version: 1, storageKey, address: verified.payoutAddress, status: "prepared" });
  await unlockFreshPayoutIdentity(passphrase, { storageKey, address: verified.payoutAddress });
  return verified;
}

/**
 * Back up the note owner together with the independent receiving signer. Both
 * records stay encrypted with the existing Vault passphrase; only the public
 * addresses and request binding are exposed in the envelope.
 */
export async function createSppReceivingIdentityBackup(
  primaryIdentity: FundingIdentity,
  receivingIdentity: ReceivingIdentity,
  requestId: string,
  passphrase: string,
): Promise<string> {
  receivingStorageKey(requestId);
  if (primaryIdentity.address === receivingIdentity.address) {
    throw new Error("The SPP receiving backup requires distinct note-owner and receiving addresses.");
  }
  const envelope: SppReceivingIdentityBackupEnvelope = {
    version: 1,
    requestId,
    createdAt: new Date().toISOString(),
    primary: { address: primaryIdentity.address, encrypted: await encryptedIdentityRecord(primaryIdentity, passphrase) },
    receiving: { address: receivingIdentity.address, encrypted: await encryptedIdentityRecord(receivingIdentity, passphrase) },
  };
  await verifySppReceivingIdentityBackup(JSON.stringify(envelope), passphrase);
  return JSON.stringify(envelope);
}

export async function verifySppReceivingIdentityBackup(
  backup: string,
  passphrase: string,
): Promise<SppReceivingIdentityBackupVerification> {
  let envelope: SppReceivingIdentityBackupEnvelope;
  try {
    envelope = JSON.parse(backup) as SppReceivingIdentityBackupEnvelope;
  } catch {
    throw new Error("The SPP receiving identity backup is not valid JSON.");
  }
  if (
    envelope?.version !== 1 ||
    typeof envelope.requestId !== "string" ||
    typeof envelope.primary?.address !== "string" ||
    typeof envelope.primary?.encrypted !== "string" ||
    typeof envelope.receiving?.address !== "string" ||
    typeof envelope.receiving?.encrypted !== "string"
  ) throw new Error("The SPP receiving identity backup has an unsupported shape.");
  receivingStorageKey(envelope.requestId);
  const verify = async (entry: { address: string; encrypted: string }, label: string): Promise<string> => {
    const record = await decryptJson<EncryptedPayoutIdentity>(parseEncryptedBlob(entry.encrypted, `${label} SPP receiving identity backup`), passphrase);
    const identity = makeManagedIdentity(record.secret, record.createdAt, `${RECEIVING_IDENTITY_PREFIX}backup-${label}`);
    if (identity.address !== entry.address || record.address !== entry.address) {
      throw new Error(`The ${label} SPP receiving identity backup address does not match its key.`);
    }
    return identity.address;
  };
  const primaryAddress = await verify(envelope.primary, "primary");
  const receivingAddress = await verify(envelope.receiving, "receiving");
  if (primaryAddress === receivingAddress) {
    throw new Error("The SPP receiving identity backup contains the same address for both roles.");
  }
  return { requestId: envelope.requestId, primaryAddress, receivingAddress };
}

export async function restoreSppReceivingIdentityBackup(
  backup: string,
  passphrase: string,
): Promise<SppReceivingIdentityBackupVerification> {
  assertBrowser();
  const verified = await verifySppReceivingIdentityBackup(backup, passphrase);
  const envelope = JSON.parse(backup) as SppReceivingIdentityBackupEnvelope;
  const existingPrimary = localStorage.getItem(FUNDING_IDENTITY_STORAGE_KEY);
  if (!existingPrimary) {
    throw new Error("Refusing to restore a receiving signer without the existing encrypted primary SPP identity.");
  }
  const primary = await unlockFundingIdentity(passphrase);
  if (primary.address !== verified.primaryAddress) {
    throw new Error("Refusing to replace a different existing primary SPP identity.");
  }
  const storageKey = receivingStorageKey(verified.requestId);
  const existingReceiving = localStorage.getItem(storageKey);
  if (existingReceiving) {
    const existing = await unlockReceivingIdentity(verified.requestId, passphrase);
    if (existing.address !== verified.receivingAddress) {
      throw new Error("Refusing to replace a different receiving identity bound to this payment request.");
    }
  } else {
    localStorage.setItem(storageKey, envelope.receiving.encrypted);
  }
  return verified;
}

export function buildPayoutAccountCreationTransaction(params: {
  fundingAddress: string;
  payoutAddress: string;
  startingBalanceXlm?: string;
  sequence: string;
  feeStroops?: string;
}): Transaction {
  assertValidGAddress(params.fundingAddress);
  assertValidGAddress(params.payoutAddress);
  if (params.fundingAddress === params.payoutAddress) {
    throw new Error("The payout identity must be independent from the funding account.");
  }
  const account = new Account(params.fundingAddress, params.sequence);
  return new TransactionBuilder(account, {
    fee: params.feeStroops || BASE_FEE,
    networkPassphrase: PAYOUT_IDENTITY_NETWORK_PASSPHRASE,
  })
    .addOperation(
      Operation.createAccount({
        destination: params.payoutAddress,
        startingBalance: params.startingBalanceXlm || "1",
      }),
    )
    .setTimeout(180)
    .build();
}

export async function buildPayoutTrustlineTransaction(
  identity: PayoutIdentity,
  params: { sequence?: string; feeStroops?: string } = {},
): Promise<Transaction> {
  const server = new rpc.Server(STELLAR_TESTNET_RPC);
  const account = params.sequence
    ? new Account(identity.address, params.sequence)
    : await server.getAccount(identity.address);
  return new TransactionBuilder(account, {
    fee: params.feeStroops || BASE_FEE,
    networkPassphrase: PAYOUT_IDENTITY_NETWORK_PASSPHRASE,
  })
    .addOperation(
      Operation.changeTrust({
        asset: new Asset("USDC", CONFIDENTIAL_USDC_ISSUER),
        source: identity.address,
      }),
    )
    .setTimeout(180)
    .build();
}

export function signPayoutTransaction(identity: PayoutIdentity, transaction: Transaction): string {
  transaction.sign(identity.keypair);
  return transaction.toXDR();
}

async function submitSignedXdr(signedXdr: string): Promise<{ hash: string; status: string }> {
  const server = new rpc.Server(STELLAR_TESTNET_RPC);
  const response = await server.sendTransaction(
    TransactionBuilder.fromXDR(signedXdr, PAYOUT_IDENTITY_NETWORK_PASSPHRASE),
  );
  if (response.status === "ERROR") {
    throw new Error(`The payout transaction was rejected: ${JSON.stringify(response.errorResult)}`);
  }
  for (let attempt = 0; attempt < 30; attempt += 1) {
    await new Promise((resolve) => window.setTimeout(resolve, 2_000));
    const result = await server.getTransaction(response.hash);
    if (result.status === rpc.Api.GetTransactionStatus.NOT_FOUND) continue;
    if (result.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new Error(`The payout transaction failed on Testnet (${response.hash}).`);
    }
    return { hash: response.hash, status: result.status };
  }
  throw new Error(`The payout transaction confirmation timed out (${response.hash}).`);
}

/**
 * Funds only the new account's XLM reserve from an existing customer-controlled
 * Stellar G signer, then creates the payout identity's USDC trustline with the
 * payout key itself. This is an explicit transaction function; it is never
 * called during identity creation or checkout initialization.
 */
export async function fundPayoutIdentityFromStellarG(params: {
  identity: PayoutIdentity;
  fundingAddress: string;
  fundingSigner: Signer;
  startingBalanceXlm?: string;
}): Promise<{ accountCreationHash: string; trustlineHash: string; snapshot: PayoutAccountSnapshot }> {
  assertValidGAddress(params.fundingAddress);
  if (params.fundingAddress === params.identity.address) {
    throw new Error("The payout identity cannot fund its own account creation from the same address.");
  }
  if (params.fundingSigner.publicKey !== params.fundingAddress) {
    throw new Error("The funding signer does not match the existing Stellar G address.");
  }
  const server = new rpc.Server(STELLAR_TESTNET_RPC);
  const source = await server.getAccount(params.fundingAddress);
  const create = new TransactionBuilder(source, {
    fee: BASE_FEE,
    networkPassphrase: PAYOUT_IDENTITY_NETWORK_PASSPHRASE,
  })
    .addOperation(
      Operation.createAccount({
        destination: params.identity.address,
        startingBalance: params.startingBalanceXlm || "2",
      }),
    )
    .setTimeout(180)
    .build();
  const signedCreate = await params.fundingSigner.sign(create.toXDR());
  const accountCreation = await submitSignedXdr(signedCreate);
  const trustline = await buildPayoutTrustlineTransaction(params.identity);
  const trustlineReceipt = await submitSignedXdr(signPayoutTransaction(params.identity, trustline));
  return {
    accountCreationHash: accountCreation.hash,
    trustlineHash: trustlineReceipt.hash,
    snapshot: await readPayoutAccount(params.identity),
  };
}

export async function submitSignedPayoutTransaction(
  identity: PayoutIdentity,
  transaction: Transaction,
): Promise<{ hash: string; status: string }> {
  const signedXdr = signPayoutTransaction(identity, transaction);
  return submitSignedXdr(signedXdr);
}

function parseSevenDecimalUnits(value: string): bigint {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,7})?$/.test(trimmed)) throw new Error("Stellar returned an invalid USDC balance.");
  const [whole, fraction = ""] = trimmed.split(".");
  return BigInt(whole) * USDC_SCALE + BigInt(fraction.padEnd(7, "0") || "0");
}

export async function readPayoutAccount(identity: PayoutIdentity): Promise<PayoutAccountSnapshot> {
  return readManagedIdentityAccount(identity);
}

export async function readManagedIdentityAccount(identity: ManagedStellarIdentity): Promise<PayoutAccountSnapshot> {
  const response = await fetch(`${HORIZON_TESTNET}/accounts/${encodeURIComponent(identity.address)}`, {
    cache: "no-store",
  });
  if (response.status === 404) {
    return {
      address: identity.address,
      funded: false,
      nativeXlm: "0",
      usdc: 0n,
      hasUsdcTrustline: false,
    };
  }
  if (!response.ok) throw new Error("Could not read the payout identity from Stellar Testnet.");
  const account = (await response.json()) as {
    balances?: Array<{
      asset_type?: string;
      asset_code?: string;
      asset_issuer?: string;
      balance?: string;
    }>;
  };
  const native = account.balances?.find((balance) => balance.asset_type === "native");
  const usdc = account.balances?.find(
    (balance) =>
      balance.asset_type === "credit_alphanum4" &&
      balance.asset_code === "USDC" &&
      balance.asset_issuer === CONFIDENTIAL_USDC_ISSUER,
  );
  return {
    address: identity.address,
    funded: true,
    nativeXlm: native?.balance || "0",
    usdc: usdc?.balance ? parseSevenDecimalUnits(usdc.balance) : 0n,
    hasUsdcTrustline: Boolean(usdc),
  };
}

/**
 * Testnet-only setup for an app-managed identity. Friendbot funds the account
 * directly, so funding and payout identities never send XLM to one another.
 * The key is encrypted before this function is called; it is only used in
 * browser memory to sign the identity's own trustline transaction.
 */
export async function ensureManagedIdentityReady(
  identity: ManagedStellarIdentity,
): Promise<{ trustlineHash?: string; snapshot: PayoutAccountSnapshot }> {
  let snapshot = await readManagedIdentityAccount(identity);
  let trustlineHash: string | undefined;
  if (!snapshot.funded) {
    const response = await fetch(`${FRIENDBOT_TESTNET}/?addr=${encodeURIComponent(identity.address)}`, {
      method: "GET",
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Testnet Friendbot could not fund the ${identity.address} identity.`);
    for (let attempt = 0; attempt < 30; attempt += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 2_000));
      snapshot = await readManagedIdentityAccount(identity);
      if (snapshot.funded) break;
    }
    if (!snapshot.funded) throw new Error("The app-managed Stellar identity was not visible after Friendbot funding.");
  }
  if (!snapshot.hasUsdcTrustline) {
    const trustline = await buildPayoutTrustlineTransaction(identity);
    const receipt = await submitSignedPayoutTransaction(identity, trustline);
    trustlineHash = receipt.hash;
    snapshot = await readManagedIdentityAccount(identity);
  }
  return { trustlineHash, snapshot };
}

export function payoutIdentityHasEnoughUsdc(snapshot: PayoutAccountSnapshot, amountUnits7: bigint): boolean {
  return snapshot.hasUsdcTrustline && snapshot.usdc >= amountUnits7;
}

export function payoutIdentityStorageKey(): string {
  return PAYOUT_IDENTITY_STORAGE_KEY;
}
