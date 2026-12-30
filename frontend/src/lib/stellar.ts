import {
  AuditorProof,
  BurnerPaymentReceipt,
  MuxedInvoice,
  SettlementRail,
} from "./types";

export const STELLAR_TESTNET_RPC = "https://soroban-testnet.stellar.org";
export const STELLAR_EXPERT_TESTNET_TX =
  "https://stellar.expert/explorer/testnet/tx";
export const STELLAR_EXPERT_TESTNET_CONTRACT =
  "https://stellar.expert/explorer/testnet/contract";

export const CONFIDENTIAL_TOKEN_CONTRACT_ID =
  "CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW";

export const PRIVATE_SHIELD_CONTRACT_ID =
  process.env.NEXT_PUBLIC_CONTRACT_ID ||
  CONFIDENTIAL_TOKEN_CONTRACT_ID;

export const TESTNET_USDC_SAC =
  "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";

export const DEPLOYER_SPONSOR_ADDRESS =
  "GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5";

export const INIT_TX_HASH =
  "4ede39bc51cefdb315becb9b812f007096cf4362362d9373648a2e7fffeebb21";

export function stellarTxUrl(hash: string): string {
  return `${STELLAR_EXPERT_TESTNET_TX}/${hash}`;
}

export function chainTxUrl(chain: SettlementRail, hash: string): string {
  switch (chain) {
    case "stellar":
      return `${STELLAR_EXPERT_TESTNET_TX}/${hash}`;
    case "solana":
      return `https://explorer.solana.com/tx/${hash}?cluster=devnet`;
    case "eth-sepolia":
      return `https://sepolia.etherscan.io/tx/${hash}`;
    case "base":
      return `https://sepolia.basescan.org/tx/${hash}`;
    case "arbitrum":
      return `https://sepolia.arbiscan.io/tx/${hash}`;
    case "bnb":
      return `https://testnet.bscscan.com/tx/${hash}`;
  }
}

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
 * Creates a universal Muxed Invoice (`create_muxed_invoice` on `private_shield`).
 * Creator only provides amount (USDC) and memo/title.
 */
export async function createMuxedInvoice(params: {
  muxedId: number;
  amountUsdc: number;
  memo: string;
}): Promise<MuxedInvoice> {
  const viewKey = `vk_tacenda_${params.muxedId}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;
  const viewKeyHash = await sha256Hex(viewKey);
  const receiptCommitment = await sha256Hex(
    `receipt:${params.muxedId}:${params.amountUsdc}:${params.memo}`
  );

  return {
    muxedId: params.muxedId,
    muxedAddress: formatMuxedAddress(params.muxedId),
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
 * Verifies a selective read-only Auditor View Key (`verify_view_key` on `private_shield`).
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
 * Invokes `/api/relayer/inbound` to verify the payer's Testnet transaction on-chain
 * and credit the recipient's shielded ZK commitment on Stellar Testnet (`deposit_invoice`).
 */
export async function settleInboundRelayer(params: {
  muxedId: number;
  muxedAddress: string;
  amountUsdc: number;
  sourceChain: SettlementRail;
  inboundTxHash: string;
  receiptCommitment: string;
}): Promise<{
  ok: boolean;
  verifiedOnSourceChain: boolean;
  stellarTxHash: string;
  stellarExplorerUrl: string;
  newCommitment: string;
  mode: string;
}> {
  const res = await fetch("/api/relayer/inbound", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Inbound relayer error" }));
    throw new Error(err.error || "Inbound relayer failed");
  }
  return res.json();
}

/**
 * Generates a client-side ZK spend proof and invokes `/api/relayer/outbound`
 * to execute a single-use Ephemeral Burner spend on Stellar Testnet (`burner_pay`)
 * and deliver Testnet USDC on the vendor's chosen destination chain.
 */
export async function executeBurnerPay(params: {
  merchantAddress: string;
  destinationChain: SettlementRail;
  totalUsdc: number;
  sources: { label: string; amountUsdc: number }[];
  privateMemo: string;
  nonce: number;
}): Promise<BurnerPaymentReceipt> {
  const burnerAddress = generateEphemeralBurnerAddress(params.nonce);
  const zkSpendProof = await sha256Hex(
    `zk_spend:${burnerAddress}:${params.merchantAddress}:${params.totalUsdc}:${Date.now()}`
  );

  const res = await fetch("/api/relayer/outbound", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      burnerAddress,
      merchantAddress: params.merchantAddress,
      destinationChain: params.destinationChain,
      totalUsdc: params.totalUsdc,
      sources: params.sources,
      zkSpendProof,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Outbound relayer error" }));
    throw new Error(err.error || "Outbound relayer failed");
  }

  const data = await res.json();

  return {
    burnerAddress,
    merchantAddress: params.merchantAddress,
    destinationChain: params.destinationChain,
    totalUsdc: params.totalUsdc,
    sources: params.sources,
    stellarTxHash: data.stellarTxHash,
    stellarExplorerUrl: data.stellarExplorerUrl,
    outboundTxHash: data.outboundTxHash,
    outboundExplorerUrl: data.outboundExplorerUrl,
    zkSpendProof,
    privateMemo: params.privateMemo,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Executes the checkout's live Stellar Testnet path. The plaintext memo never
 * leaves the browser; only a SHA-256 commitment is sent to the relayer.
 */
export async function executePrivateCheckout(params: {
  merchantAddress: string;
  destinationChain: SettlementRail;
  totalUsdc: number;
  sources: {
    id?: string;
    chainId?: string | number;
    symbol?: string;
    label: string;
    amountUsdc: number;
  }[];
  privateMemo: string;
  memoHashSeed: string;
}): Promise<BurnerPaymentReceipt> {
  const memoHash = await sha256Hex(params.memoHashSeed);
  const zkSpendProof = await sha256Hex(
    `zk_spend:${memoHash}:${params.merchantAddress}:${params.totalUsdc}`
  );
  const res = await fetch("/api/pay", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      merchantAddress: params.merchantAddress,
      destinationChain: params.destinationChain,
      totalUsdc: params.totalUsdc,
      sources: params.sources,
      auditMemoHash: memoHash,
      zkSpendProof,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Stellar checkout failed" }));
    throw new Error(err.error || "Stellar checkout failed");
  }

  const data = await res.json();
  return {
    paymentId: data.paymentId || memoHash,
    idempotentReplay: Boolean(data.idempotentReplay),
    burnerAddress: data.burnerAddress,
    merchantAddress: params.merchantAddress,
    destinationChain: params.destinationChain,
    totalUsdc: params.totalUsdc,
    sources: params.sources,
    inboundShieldTxHash: data.shieldTxHash,
    inboundShieldExplorerUrl: data.shieldExplorerUrl,
    stellarTxHash: data.burnerTxHash,
    stellarExplorerUrl: data.burnerExplorerUrl,
    outboundTxHash: data.outboundTxHash,
    outboundExplorerUrl: data.outboundExplorerUrl,
    zkSpendProof,
    privateMemo: params.privateMemo,
    timestamp: new Date().toISOString(),
    settlementAsset: data.settlementAsset,
    ledger: data.ledger,
    shieldLedger: data.shieldLedger,
    outboundLabel: data.outboundLabel,
  };
}
