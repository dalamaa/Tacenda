export type NetworkMode = "simulator" | "testnet";

export type AuthProvider = "passkey" | "freighter" | "varial" | "reown" | "phantom";

export type SettlementRail =
  | "solana"
  | "base"
  | "arbitrum"
  | "bnb"
  | "stellar";

export interface WalletSession {
  connected: boolean;
  provider: AuthProvider;
  smartAccountAddress: string;
  evmAddress: string | null;
  solanaAddress?: string | null;
  activeChain?: SettlementRail;
  isRealWallet?: boolean;
  walletLabel?: string;
  passkeyCredentialId?: string;
}

export interface MuxedInvoice {
  muxedId: number;
  muxedAddress: string;
  amountUsdc: number;
  memo: string;
  paid: boolean;
  paidVia?: SettlementRail;
  inboundTxHash?: string;
  stellarTxHash?: string;
  stellarExplorerUrl?: string;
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
  id: "base" | "arbitrum" | "solana" | "bnb" | "stellar";
  label: string;
  chain: string;
  balanceUsdc: number;
  selected: boolean;
  pullAmountUsdc: number;
}

export interface OrderDetails {
  customerName: string;
  contact: string;
  deliveryAddress: string;
  merchantItem: string;
}

export interface BurnerPaymentReceipt {
  burnerAddress: string;
  merchantAddress: string;
  destinationChain: SettlementRail;
  totalUsdc: number;
  sources: { label: string; amountUsdc: number }[];
  inboundShieldTxHash?: string;
  inboundShieldExplorerUrl?: string;
  stellarTxHash: string;
  stellarExplorerUrl: string;
  outboundTxHash: string;
  outboundExplorerUrl: string;
  zkSpendProof: string;
  orderDetails: OrderDetails;
  timestamp: string;
}
