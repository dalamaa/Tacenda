/**
 * Read-only route capability inventory for the Stellar Gas Station.
 *
 * A LayerZero endpoint or chain metadata record is not enough to make a route
 * executable. `executable` is true only when a source peer, destination
 * receiver and exact-value delivery evidence are present.
 */
export type GasStationRouteId =
  | "arbitrum-sepolia"
  | "bnb-testnet"
  | "base-sepolia"
  | "solana-devnet"
  | "ethereum-sepolia"
  | "tron-testnet"
  | "polygon-amoy";

export type GasStationRouteStatus =
  | "verified-feasible"
  | "promising-but-unverified"
  | "blocked"
  | "deferred";

export type GasStationAddressKind = "evm" | "solana" | "tron";

export interface GasStationRouteDescriptor {
  readonly id: GasStationRouteId;
  readonly label: string;
  readonly nativeAsset: string;
  readonly nativeDecimals: number;
  readonly addressKind: GasStationAddressKind;
  readonly layerZeroEid: number;
  readonly chainId?: number;
  readonly endpoint?: string;
  readonly executor?: string;
  readonly destinationReceiver?: string;
  readonly sourcePeerConfigured: boolean;
  readonly status: GasStationRouteStatus;
  readonly executable: boolean;
  readonly reason: string;
  readonly rpcUrl: string;
  readonly explorerUrl: string;
  readonly evidence: readonly string[];
}

const ARBITRUM_ENDPOINT = "0x6edce65403992e310a62460808c4b910d972f10f";

export const GAS_STATION_ROUTES: readonly GasStationRouteDescriptor[] = Object.freeze([
  {
    id: "arbitrum-sepolia",
    label: "Arbitrum Sepolia",
    nativeAsset: "ETH",
    nativeDecimals: 18,
    addressKind: "evm",
    layerZeroEid: 40231,
    chainId: 421614,
    endpoint: ARBITRUM_ENDPOINT,
    destinationReceiver: "0xac83db8225735b98fbaaefe8a4d69c66cab55bbe",
    sourcePeerConfigured: true,
    status: "verified-feasible",
    executable: true,
    reason: "Verified Stellar value-forwarding adapter with configured peer and exact-once Testnet evidence.",
    rpcUrl: "https://sepolia-rollup.arbitrum.io/rpc",
    explorerUrl: "https://sepolia.arbiscan.io/tx",
    evidence: ["source-peer-40231", "destination-receiver", "exact-once-delivery"],
  },
  {
    id: "bnb-testnet",
    label: "BNB Chain Testnet",
    nativeAsset: "tBNB",
    nativeDecimals: 18,
    addressKind: "evm",
    layerZeroEid: 40102,
    chainId: 97,
    endpoint: ARBITRUM_ENDPOINT,
    destinationReceiver: "0x370915a84465069bdC3F9E506dFE3BA95353f407",
    sourcePeerConfigured: true,
    status: "verified-feasible",
    executable: true,
    reason: "Verified Stellar value-forwarding adapter with configured peer, exact native-value delivery and GUID replay proof on BNB Testnet.",
    rpcUrl: "https://bsc-testnet-dataseed.bnbchain.org",
    explorerUrl: "https://testnet.bscscan.com/tx",
    evidence: ["source-peer-40102", "destination-receiver", "exact-native-credit", "guid-consumed"],
  },
  {
    id: "base-sepolia",
    label: "Base Sepolia",
    nativeAsset: "ETH",
    nativeDecimals: 18,
    addressKind: "evm",
    layerZeroEid: 40245,
    chainId: 84532,
    endpoint: ARBITRUM_ENDPOINT,
    sourcePeerConfigured: false,
    status: "blocked",
    executable: false,
    reason: "The Base Sepolia endpoint was present, but read-only isSupportedEid(40600) returned false; no source peer or receiver is configured.",
    rpcUrl: "https://sepolia.base.org",
    explorerUrl: "https://sepolia.basescan.org/tx",
    evidence: ["layerzero-metadata", "endpoint-stellar-eid-check-failed", "source-peer-missing", "receiver-missing"],
  },
  {
    id: "solana-devnet",
    label: "Solana Devnet",
    nativeAsset: "SOL",
    nativeDecimals: 9,
    addressKind: "solana",
    layerZeroEid: 40168,
    endpoint: "76y77prsiCMvXMjuoZ5VRrhG5qYBrUMYTE5WgHqgjEn6",
    executor: "6doghB248px58JSSwG4qejQ46kFMW4AMj7vzJnWZHNZn",
    sourcePeerConfigured: false,
    status: "promising-but-unverified",
    executable: false,
    reason: "LayerZero Solana programs exist, but a Solana OApp/account path, recipient funding semantics, source peer, and exact lamport-delivery proof are not implemented.",
    rpcUrl: "https://api.devnet.solana.com",
    explorerUrl: "https://explorer.solana.com/tx?cluster=devnet",
    evidence: ["layerzero-solana-programs", "rent-read-only", "solana-adapter-missing", "source-peer-missing"],
  },
  {
    id: "ethereum-sepolia",
    label: "Ethereum Sepolia",
    nativeAsset: "ETH",
    nativeDecimals: 18,
    addressKind: "evm",
    layerZeroEid: 40161,
    chainId: 11155111,
    endpoint: ARBITRUM_ENDPOINT,
    sourcePeerConfigured: false,
    status: "promising-but-unverified",
    executable: false,
    reason: "LayerZero metadata exists, but the Gas Station source peer, receiver, quote and exact-once value path are not configured or proven.",
    rpcUrl: "https://ethereum-sepolia-rpc.publicnode.com",
    explorerUrl: "https://sepolia.etherscan.io/tx",
    evidence: ["layerzero-metadata", "source-peer-missing", "receiver-missing"],
  },
  {
    id: "tron-testnet",
    label: "Tron Nile Testnet",
    nativeAsset: "TRX",
    nativeDecimals: 6,
    addressKind: "tron",
    layerZeroEid: 40420,
    chainId: 2494104990,
    sourcePeerConfigured: false,
    status: "deferred",
    executable: false,
    reason: "The endpoint metadata is known, but TVM value forwarding, account activation, exact-once replay protection, and the Stellar peer are unproven.",
    rpcUrl: "https://nile.trongrid.io",
    explorerUrl: "https://nile.tronscan.org/#/transaction",
    evidence: ["layerzero-metadata", "tvm-adapter-missing", "source-peer-missing"],
  },
  {
    id: "polygon-amoy",
    label: "Polygon Amoy",
    nativeAsset: "POL",
    nativeDecimals: 18,
    addressKind: "evm",
    layerZeroEid: 40267,
    chainId: 80002,
    endpoint: ARBITRUM_ENDPOINT,
    sourcePeerConfigured: false,
    status: "deferred",
    executable: false,
    reason: "Polygon Amoy metadata exists, but current Stellar-EID support, a receiver, a source peer, and exact-value delivery evidence are not present.",
    rpcUrl: "https://polygon-amoy.drpc.org",
    explorerUrl: "https://amoy.polygonscan.com/tx",
    evidence: ["layerzero-metadata", "source-peer-missing", "receiver-missing"],
  },
]);

export function getGasStationRoute(id: GasStationRouteId): GasStationRouteDescriptor {
  const route = GAS_STATION_ROUTES.find((candidate) => candidate.id === id);
  if (!route) throw new Error(`Unknown Gas Station route: ${id}`);
  return route;
}

export function assertExecutableGasStationRoute(id: GasStationRouteId): GasStationRouteDescriptor {
  const route = getGasStationRoute(id);
  if (!route.executable || route.status !== "verified-feasible" || !route.sourcePeerConfigured) {
    throw new Error(`${route.label} is unavailable: ${route.reason}`);
  }
  return route;
}

export function isGasStationRecipientShapeValid(route: GasStationRouteDescriptor, address: string): boolean {
  if (route.addressKind === "evm") return /^0x[0-9a-f]{40}$/i.test(address);
  if (route.addressKind === "solana") return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
  return /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(address);
}
