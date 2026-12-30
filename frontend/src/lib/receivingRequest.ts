import { StrKey } from "@stellar/stellar-sdk";
import type { ReceivingIdentity } from "./payoutIdentity";

export type ReceivingSourceChain = "eth-sepolia" | "base" | "arbitrum";

export type ReceivingRequestStatus =
  | "draft"
  | "preparing-receiver"
  | "awaiting-payment"
  | "source-submitted"
  | "attestation"
  | "arrived-stellar"
  | "shielding"
  | "complete"
  | "interrupted"
  | "failed";

export interface SppReceivingRequest {
  version: 1;
  requestId: string;
  amountUsdc: string;
  memo: string;
  receivingAddress: string;
  createdAt: string;
}

export interface PersistedSppReceivingRequest extends SppReceivingRequest {
  status: ReceivingRequestStatus;
  sourceChain: ReceivingSourceChain;
  updatedAt: string;
  primaryAddress?: string;
  payerAddress?: string;
  sourceBalanceUsdc?: string;
  expectedGrossUsdc?: string;
  maximumGrossUsdc?: string;
  cctpFeeUsdc?: string;
  cctpFeeBps?: string;
  expectedStellarUsdc?: string;
  sppFeeUsdc?: string;
  expectedVaultCreditUsdc?: string;
  sourceTxHash?: string;
  stellarTxHash?: string;
  sppDepositTxHash?: string;
  lastProgress?: string;
  error?: string;
}

/**
 * Public, unsigned transport data for a separate-device payer checkout. This
 * intentionally contains the independent receiving G address, never the
 * protected note owner or any encrypted identity material.
 */
export interface PublicReceivingRequest {
  version: 1;
  environment: "testnet";
  asset: "native-usdc";
  requestId: string;
  sourceChain: ReceivingSourceChain;
  amountUnits6: string;
  receivingAddress: string;
  memo: string;
}

export const RECEIVING_REQUESTS_STORAGE_KEY = "tacenda:receiving:requests:v1";

function assertRequestId(requestId: string): void {
  if (!/^[A-Za-z0-9._~-]{1,128}$/.test(requestId)) {
    throw new Error("The receiving request identifier must be a stable, non-secret application identifier.");
  }
}

function assertAmount(amountUsdc: string): string {
  const value = amountUsdc.trim();
  if (!/^\d+(\.\d{1,6})?$/.test(value) || Number(value) <= 0) {
    throw new Error("A receiving request needs a positive USDC amount with at most six decimals.");
  }
  return value;
}

function amountUnits6(amountUsdc: string): bigint {
  const normalized = assertAmount(amountUsdc);
  const [whole, fraction = ""] = normalized.split(".");
  return BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6, "0"));
}

/**
 * Creates only the application-layer request object. It never invents an M/W
 * address and never submits a Stellar or EVM transaction.
 */
export function createSppReceivingRequest(params: {
  requestId: string;
  amountUsdc: string;
  memo: string;
  receivingIdentity: ReceivingIdentity;
  createdAt?: string;
}): SppReceivingRequest {
  assertRequestId(params.requestId);
  const memo = params.memo.trim();
  if (!StrKey.isValidEd25519PublicKey(params.receivingIdentity.address)) {
    throw new Error("The receiving request requires a genuine Stellar G address.");
  }
  return {
    version: 1,
    requestId: params.requestId,
    amountUsdc: assertAmount(params.amountUsdc),
    memo,
    receivingAddress: params.receivingIdentity.address,
    createdAt: params.createdAt || new Date().toISOString(),
  };
}

export function toPublicReceivingRequest(request: PersistedSppReceivingRequest): PublicReceivingRequest {
  assertRequestId(request.requestId);
  if (!isSourceChain(request.sourceChain)) throw new Error("The receiving request source network is unsupported.");
  if (!StrKey.isValidEd25519PublicKey(request.receivingAddress)) {
    throw new Error("The public receiving request requires a genuine Stellar G address.");
  }
  return {
    version: 1,
    environment: "testnet",
    asset: "native-usdc",
    requestId: request.requestId,
    sourceChain: request.sourceChain,
    amountUnits6: amountUnits6(request.amountUsdc).toString(),
    receivingAddress: request.receivingAddress,
    memo: request.memo.trim(),
  };
}

function encodeBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(normalized);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodePublicReceivingRequest(request: PersistedSppReceivingRequest): string {
  return encodeBase64Url(JSON.stringify(toPublicReceivingRequest(request)));
}

export function decodePublicReceivingRequest(encoded: string): PublicReceivingRequest {
  if (!encoded || encoded.length > 8192) throw new Error("The payment request link is missing or too large.");
  let parsed: unknown;
  try {
    parsed = JSON.parse(decodeBase64Url(encoded));
  } catch {
    throw new Error("The payment request link is not valid JSON.");
  }
  if (!parsed || typeof parsed !== "object") throw new Error("The payment request payload is invalid.");
  const value = parsed as Record<string, unknown>;
  const requestId = String(value.requestId || "");
  assertRequestId(requestId);
  if (value.version !== 1 || value.environment !== "testnet" || value.asset !== "native-usdc") {
    throw new Error("The payment request version, environment or asset is unsupported.");
  }
  if (!isSourceChain(value.sourceChain)) throw new Error("The payment request source network is unsupported.");
  if (typeof value.amountUnits6 !== "string" || !/^\d+$/.test(value.amountUnits6) || BigInt(value.amountUnits6) <= 0n) {
    throw new Error("The payment request amount is invalid.");
  }
  if (typeof value.receivingAddress !== "string" || !StrKey.isValidEd25519PublicKey(value.receivingAddress)) {
    throw new Error("The payment request recipient is not a valid Stellar G address.");
  }
  if (typeof value.memo !== "string" || value.memo.length > 256) throw new Error("The payment request reference is invalid.");
  return {
    version: 1,
    environment: "testnet",
    asset: "native-usdc",
    requestId,
    sourceChain: value.sourceChain,
    amountUnits6: value.amountUnits6,
    receivingAddress: value.receivingAddress,
    memo: value.memo,
  };
}

function isReceivingStatus(value: unknown): value is ReceivingRequestStatus {
  return [
    "draft",
    "preparing-receiver",
    "awaiting-payment",
    "source-submitted",
    "attestation",
    "arrived-stellar",
    "shielding",
    "complete",
    "interrupted",
    "failed",
  ].includes(String(value));
}

function isSourceChain(value: unknown): value is ReceivingSourceChain {
  return value === "eth-sepolia" || value === "base" || value === "arbitrum";
}

export function loadSppReceivingRequests(): PersistedSppReceivingRequest[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECEIVING_REQUESTS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is PersistedSppReceivingRequest =>
      item && typeof item === "object" &&
      typeof item.requestId === "string" &&
      typeof item.amountUsdc === "string" &&
      typeof item.receivingAddress === "string" &&
      isSourceChain(item.sourceChain) &&
      isReceivingStatus(item.status),
    );
  } catch {
    return [];
  }
}

export function saveSppReceivingRequest(request: PersistedSppReceivingRequest): void {
  if (typeof window === "undefined") return;
  const current = loadSppReceivingRequests().filter((item) => item.requestId !== request.requestId);
  window.localStorage.setItem(
    RECEIVING_REQUESTS_STORAGE_KEY,
    JSON.stringify([request, ...current].slice(0, 50)),
  );
  window.dispatchEvent(new Event("tacenda:activity-changed"));
}
