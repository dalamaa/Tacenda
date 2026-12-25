export type NetworkMode = "simulator" | "testnet";

export type AuthProvider = "passkey" | "freighter" | "varial";

export interface WalletSession {
  connected: boolean;
  provider: AuthProvider;
  smartAccountAddress: string;
  evmAddress: string | null;
  passkeyCredentialId?: string;
}

export interface MuxedInvoice {
  muxedId: number;
  muxedAddress: string;
  amountUsdc: number;
  memo: string;
  paid: boolean;
  paidVia?: "stellar-usdc" | "cctp-base" | "cctp-arbitrum";
  txHash?: string;
  receiptCommitment: string;
  viewKey: string;
  viewKeyHash: string;
  createdAt: string;
}

export interface AuditorProof {
  muxedId: number;
  muxedAddress: string;
  amountUsdc: number;
  memo: string;
  receiptCommitment: string;
  viewKey: string;
  viewKeyHash: string;
  verifiedOnChain: boolean;
  verifiedAt: string;
}

export interface PocketSource {
  id: "stellar" | "base" | "arbitrum";
  label: string;
  chain: string;
  balanceUsdc: number;
  selected: boolean;
  pullAmountUsdc: number;
}

export interface BurnerPaymentReceipt {
  burnerAddress: string;
  merchantAddress: string;
  totalUsdc: number;
  sources: { label: string; amountUsdc: number }[];
  txHash: string;
  timestamp: string;
}
