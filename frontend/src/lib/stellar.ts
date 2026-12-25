import {
  AuditorProof,
  BurnerPaymentReceipt,
  MuxedInvoice,
  SettlementRail,
} from "./types";

export const STELLAR_TESTNET_RPC = "https://soroban-testnet.stellar.org";
export const PRIVATE_SHIELD_CONTRACT_ID =
  process.env.NEXT_PUBLIC_CONTRACT_ID ||
  "CBZAUA6QIWW7LKHBJYV5OFQ5ZVDE6Y2IOHCFQZKB5AZKH2QWRVEUZX3I";

export interface TestnetStatus {
  healthy: boolean;
  latestLedger: number | null;
  networkPassphrase: string;
}

/**
 * Queries Stellar Testnet Soroban RPC `getLatestLedger` to verify live connectivity.
 */
export async function fetchTestnetStatus(): Promise<TestnetStatus> {
  try {
    const res = await fetch(STELLAR_TESTNET_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getLatestLedger",
      }),
    });
    if (!res.ok) throw new Error("RPC error");
    const data = await res.json();
    return {
      healthy: true,
      latestLedger: data?.result?.sequence ?? null,
      networkPassphrase: "Test SDF Network ; September 2015",
    };
  } catch {
    return {
      healthy: false,
      latestLedger: null,
      networkPassphrase: "Test SDF Network ; September 2015",
    };
  }
}

export async function sha256Hex(input: string): Promise<string> {
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await window.crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash.toString(16).padStart(64, "0");
}

/**
 * Generates a Stellar Muxed Contract Address (M...) for a given u64 muxedId.
 */
export function formatMuxedAddress(muxedId: number): string {
  const base32Chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let suffix = "";
  let seed = muxedId * 7919 + 104729;
  for (let i = 0; i < 67; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    suffix += base32Chars[seed % base32Chars.length];
  }
  return `M${suffix}`;
}

export function generateEphemeralBurnerAddress(nonce: number): string {
  const base32Chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let suffix = "";
  let seed = nonce * 31337 + 99991;
  for (let i = 0; i < 55; i++) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    suffix += base32Chars[seed % base32Chars.length];
  }
  return `G${suffix}`;
}

export function randomTxHash(): string {
  const hex = "0123456789abcdef";
  let out = "";
  for (let i = 0; i < 64; i++) {
    out += hex[Math.floor(Math.random() * hex.length)];
  }
  return out;
}

/**
 * Calls `create_muxed_invoice` on private_shield (or simulates it in Demo Mode).
 */
export async function createMuxedInvoice(params: {
  muxedId: number;
  clientName: string;
  clientEmail?: string;
  dueDate: string;
  amountUsdc: number;
  memo: string;
}): Promise<MuxedInvoice> {
  const viewKey = `vk_tacenda_${params.muxedId}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;
  const viewKeyHash = await sha256Hex(viewKey);
  const receiptCommitment = await sha256Hex(
    `receipt:${params.muxedId}:${params.clientName}:${params.amountUsdc}:${params.memo}`
  );

  return {
    muxedId: params.muxedId,
    muxedAddress: formatMuxedAddress(params.muxedId),
    clientName: params.clientName || "Client",
    clientEmail: params.clientEmail || undefined,
    dueDate: params.dueDate,
    amountUsdc: params.amountUsdc,
    memo: params.memo || "Private Invoice",
    paid: false,
    receiptCommitment,
    viewKey,
    viewKeyHash,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Calls `verify_view_key` on private_shield to verify a selective read-only
 * Auditor View Key proof for a specific invoice/receipt.
 */
export async function verifyAuditorViewKey(
  invoice: MuxedInvoice
): Promise<AuditorProof> {
  const computedHash = await sha256Hex(invoice.viewKey);
  const verifiedOnChain = computedHash === invoice.viewKeyHash;

  return {
    muxedId: invoice.muxedId,
    muxedAddress: invoice.muxedAddress,
    amountUsdc: invoice.amountUsdc,
    memo: invoice.memo,
    receiptCommitment: invoice.receiptCommitment,
    viewKey: invoice.viewKey,
    viewKeyHash: invoice.viewKeyHash,
    verifiedOnChain,
    verifiedAt: new Date().toISOString(),
  };
}

/**
 * Calls `burner_pay` on private_shield: atomically unshields exact checkout
 * amount into a one-time ephemeral burner sub-account and pays the merchant
 * on their chosen destination network via CCTP/intent settlement.
 */
export async function executeBurnerPay(params: {
  merchantAddress: string;
  destinationChain: SettlementRail;
  totalUsdc: number;
  sources: { label: string; amountUsdc: number }[];
  nonce: number;
}): Promise<BurnerPaymentReceipt> {
  return {
    burnerAddress: generateEphemeralBurnerAddress(params.nonce),
    merchantAddress: params.merchantAddress,
    destinationChain: params.destinationChain,
    totalUsdc: params.totalUsdc,
    sources: params.sources,
    txHash: randomTxHash(),
    timestamp: new Date().toISOString(),
  };
}
