import { CCTP_EVM_TESTNET_ROUTES, CCTP_STELLAR_TESTNET } from "./cctp.mjs";

export type CapabilityStatus = "verified" | "implemented" | "unverified" | "unsupported";
export type EvmNetworkId = "eth-sepolia" | "base" | "arbitrum";

export interface NetworkCapabilities {
  standardPayment: CapabilityStatus;
  crossChainFunding: CapabilityStatus;
  privateSettlement: CapabilityStatus;
  privateReceiving: CapabilityStatus;
  gasStation: CapabilityStatus;
  gasEstimation: CapabilityStatus;
  recovery: CapabilityStatus;
}

export interface NetworkDescriptor {
  id: string;
  label: string;
  family: "evm" | "stellar";
  nativeGasToken: "ETH" | "XLM";
  nativeDecimals: number;
  stablecoin: { symbol: "USDC"; decimals: number; contractOrIssuer: string };
  rpcUrl: string;
  explorerTx: string;
  walletAdapter: "eip1193" | "freighter";
  transportAdapter: "circle-cctp-v2" | "stellar-soroban";
  cctpDomain?: number;
  capabilities: NetworkCapabilities;
  environment: "testnet";
}

/** One capability view for discovery, funding eligibility and customer-facing explanations. */
export const NETWORK_REGISTRY = Object.freeze({
  "eth-sepolia": {
    id: "eth-sepolia", label: CCTP_EVM_TESTNET_ROUTES["eth-sepolia"].label, family: "evm", nativeGasToken: "ETH", nativeDecimals: 18,
    stablecoin: { symbol: "USDC", decimals: 6, contractOrIssuer: CCTP_EVM_TESTNET_ROUTES["eth-sepolia"].usdc }, rpcUrl: CCTP_EVM_TESTNET_ROUTES["eth-sepolia"].rpcUrl, explorerTx: CCTP_EVM_TESTNET_ROUTES["eth-sepolia"].explorerTx,
    walletAdapter: "eip1193", transportAdapter: "circle-cctp-v2", cctpDomain: CCTP_EVM_TESTNET_ROUTES["eth-sepolia"].domain,
    capabilities: { standardPayment: "implemented", crossChainFunding: "implemented", privateSettlement: "implemented", privateReceiving: "implemented", gasStation: "unsupported", gasEstimation: "implemented", recovery: "implemented" }, environment: "testnet",
  },
  base: {
    id: "base", label: CCTP_EVM_TESTNET_ROUTES.base.label, family: "evm", nativeGasToken: "ETH", nativeDecimals: 18,
    stablecoin: { symbol: "USDC", decimals: 6, contractOrIssuer: CCTP_EVM_TESTNET_ROUTES.base.usdc }, rpcUrl: CCTP_EVM_TESTNET_ROUTES.base.rpcUrl, explorerTx: CCTP_EVM_TESTNET_ROUTES.base.explorerTx,
    walletAdapter: "eip1193", transportAdapter: "circle-cctp-v2", cctpDomain: CCTP_EVM_TESTNET_ROUTES.base.domain,
    capabilities: { standardPayment: "verified", crossChainFunding: "verified", privateSettlement: "verified", privateReceiving: "verified", gasStation: "unsupported", gasEstimation: "verified", recovery: "verified" }, environment: "testnet",
  },
  arbitrum: {
    id: "arbitrum", label: CCTP_EVM_TESTNET_ROUTES.arbitrum.label, family: "evm", nativeGasToken: "ETH", nativeDecimals: 18,
    stablecoin: { symbol: "USDC", decimals: 6, contractOrIssuer: CCTP_EVM_TESTNET_ROUTES.arbitrum.usdc }, rpcUrl: CCTP_EVM_TESTNET_ROUTES.arbitrum.rpcUrl, explorerTx: CCTP_EVM_TESTNET_ROUTES.arbitrum.explorerTx,
    walletAdapter: "eip1193", transportAdapter: "circle-cctp-v2", cctpDomain: CCTP_EVM_TESTNET_ROUTES.arbitrum.domain,
    capabilities: { standardPayment: "verified", crossChainFunding: "verified", privateSettlement: "verified", privateReceiving: "verified", gasStation: "verified", gasEstimation: "verified", recovery: "verified" }, environment: "testnet",
  },
  stellar: {
    id: "stellar", label: "Stellar Testnet", family: "stellar", nativeGasToken: "XLM", nativeDecimals: 7,
    stablecoin: { symbol: "USDC", decimals: 7, contractOrIssuer: CCTP_STELLAR_TESTNET.usdcIssuer }, rpcUrl: "https://soroban-testnet.stellar.org", explorerTx: "https://stellar.expert/explorer/testnet/tx/",
    walletAdapter: "freighter", transportAdapter: "stellar-soroban", cctpDomain: CCTP_STELLAR_TESTNET.domain,
    capabilities: { standardPayment: "implemented", crossChainFunding: "implemented", privateSettlement: "verified", privateReceiving: "verified", gasStation: "verified", gasEstimation: "unverified", recovery: "verified" }, environment: "testnet",
  },
} satisfies Record<string, NetworkDescriptor>);

export const EXECUTABLE_EVM_NETWORKS = Object.freeze(["eth-sepolia", "base", "arbitrum"] as const);
export const EXECUTABLE_RECEIVING_NETWORKS = Object.freeze(["base", "arbitrum", "eth-sepolia"] as const);

export function isExecutableEvmNetwork(value: unknown): value is EvmNetworkId {
  return typeof value === "string" && (EXECUTABLE_EVM_NETWORKS as readonly string[]).includes(value);
}

export function isExecutableReceivingNetwork(value: unknown): value is EvmNetworkId {
  return typeof value === "string" && (EXECUTABLE_RECEIVING_NETWORKS as readonly string[]).includes(value);
}

export function isSupportedUsdcFundingAsset(asset: { chainId?: string; symbol?: string; contractAddress?: string }): boolean {
  if (!isExecutableEvmNetwork(asset.chainId) || asset.symbol?.toUpperCase() !== "USDC") return false;
  return asset.contractAddress?.toLowerCase() === NETWORK_REGISTRY[asset.chainId].stablecoin.contractOrIssuer.toLowerCase();
}
