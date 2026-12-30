export type NetworkMode = "simulator" | "testnet";

export type AuthProvider =
  | "passkey"
  | "freighter"
  | "varial"
  | "reown"
  | "okx"
  | "metamask"
  | "phantom"
  | "sample";

export interface WalletAssetBalances {
  stellar: number;
  base: number;
  arbitrum: number;
  bnb: number;
  solana: number;
  ethSepolia?: number;
  xlayer?: number;
}

export interface DiscoveredAsset {
  chainId:
    | "eth-sepolia"
    | "base"
    | "arbitrum"
    | "xlayer"
    | "bnb"
    | "solana"
    | "stellar"
    | "op-sepolia"
    | "polygon-amoy";
  chainLabel: string;
  symbol: string;
  name: string;
  contractAddress: string;
  balance: number;
  decimals: number;
  /** Raw token base units when supplied by the live portfolio scanner. */
  balanceUnits?: string;
  /** USD value used for Available / checkout totals. Native XLM is 0 here. */
  usdValue?: number;
}

export type SettlementRail =
  | "solana"
  | "eth-sepolia"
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
  isSampleWallet?: boolean;
  walletLabel?: string;
  /** Human-readable label for the independently connected Stellar signer. */
  stellarWalletLabel?: string;
  /** Stable in-memory/injected-provider key used to keep review and execution on the selected EVM wallet. */
  evmProviderKey?: string;
  evmProviderName?: string;
  /** Provider brand bound to the independently connected EVM signer. */
  evmProvider?: "okx" | "metamask";
  passkeyCredentialId?: string;
  balances?: WalletAssetBalances;
  discoveredAssets?: DiscoveredAsset[];
  /** Native gas reads are separate from stablecoin holdings and may be unknown. */
  nativeGas?: NativeGasStatus[];
}

export interface NativeGasStatus {
  chainId: "eth-sepolia" | "base" | "arbitrum" | "stellar";
  chainLabel: string;
  symbol: "ETH" | "XLM";
  status: "available" | "unknown";
  balanceUnits?: string;
  availableUnits?: string;
  reserveUnits?: string;
  accountExists?: boolean;
  reason?: string;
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
  id: string;
  chainId?: string | number;
  symbol?: string;
  label: string;
  chain: string;
  balanceUsdc: number;
  balanceUnits?: string;
  assetBalance?: number;
  /** False means the source is visible but its balance is not verified yet. */
  balanceKnown?: boolean;
  selected: boolean;
  pullAmountUsdc: number;
}

export interface BurnerPaymentReceipt {
  paymentId?: string;
  idempotentReplay?: boolean;
  burnerAddress: string;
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
  inboundShieldTxHash?: string;
  inboundShieldExplorerUrl?: string;
  stellarTxHash: string;
  stellarExplorerUrl: string;
  outboundTxHash: string;
  outboundExplorerUrl: string;
  zkSpendProof: string;
  privateMemo: string;
  timestamp: string;
  settlementAsset?: "USDC" | "XLM";
  ledger?: number;
  shieldLedger?: number;
  outboundLabel?: string;
}
