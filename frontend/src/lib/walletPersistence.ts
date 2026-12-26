import {
  getAddress,
  isConnected,
  requestAccess,
  signTransaction,
} from "@stellar/freighter-api";
import { AuthProvider, SettlementRail, WalletSession } from "./types";

const SESSION_STORAGE_KEY = "tacenda_wallet_session_v1";
export const TESTNET_NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";

export const EVM_CHAIN_HEX: Record<"base" | "arbitrum" | "bnb", string> = {
  base: "0x14a34", // Base Sepolia (84532)
  arbitrum: "0x66eee", // Arbitrum Sepolia (421614)
  bnb: "0x61", // BNB Testnet (97)
};

export const DISCONNECTED_SESSION: WalletSession = {
  connected: false,
  provider: "freighter",
  smartAccountAddress: "",
  evmAddress: null,
  solanaAddress: null,
  activeChain: "stellar",
  isRealWallet: false,
  walletLabel: undefined,
};

interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

interface SolanaProvider {
  connect: () => Promise<{ publicKey?: { toString: () => string } }>;
  isPhantom?: boolean;
}

export function loadPersistedSession(): WalletSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WalletSession;
    return parsed?.connected ? parsed : null;
  } catch {
    return null;
  }
}

export function savePersistedSession(session: WalletSession): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore quota/private-mode storage errors
  }
}

export function clearPersistedSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Signs a Stellar Testnet XDR transaction via Freighter (Varial) when installed.
 */
export async function signWithFreighter(xdr: string): Promise<string | null> {
  try {
    const connectedRes = await isConnected();
    if (!connectedRes?.isConnected) return null;
    const signed = await signTransaction(xdr, {
      networkPassphrase: TESTNET_NETWORK_PASSPHRASE,
    });
    return signed?.signedTxXdr || null;
  } catch {
    return null;
  }
}

/**
 * Connects MetaMask / OKX directly via `window.ethereum` and switches to the
 * requested Testnet chain (Base Sepolia 84532, Arbitrum Sepolia 421614, BNB Testnet 97).
 */
export async function connectInjectedEvm(
  chain?: Exclude<SettlementRail, "stellar" | "solana">
): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const eth = (window as unknown as { ethereum?: Eip1193Provider }).ethereum;
  if (!eth?.request) return null;

  const accounts = (await eth.request({
    method: "eth_requestAccounts",
  })) as string[];

  if (chain) {
    try {
      await eth.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: EVM_CHAIN_HEX[chain] }],
      });
    } catch {
      // User may reject chain switch or need to add the testnet manually
    }
  }

  return accounts?.[0] || null;
}

/**
 * Connects Phantom directly via `window.solana.connect()`.
 */
export async function connectInjectedSolana(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const sol = (window as unknown as { solana?: SolanaProvider }).solana;
  if (!sol?.connect) return null;
  const res = await sol.connect();
  return res?.publicKey?.toString() || null;
}

/**
 * Unified wallet connector supporting:
 * - Stellar: Freighter (Varial) via `@stellar/freighter-api` & Passkey Smart Account
 * - EVM (`window.ethereum`): MetaMask / OKX (Base Sepolia, Arbitrum Sepolia, BNB Testnet)
 * - Solana (`window.solana`): Phantom (Solana Devnet)
 */
export async function connectWalletWithPersistence(
  provider: AuthProvider,
  options?: { chain?: SettlementRail; label?: string }
): Promise<WalletSession> {
  let smartAccountAddress = "CB7XPASSKEYSMARTACCOUNT2026TACENDAPRIVACY777";
  let resolvedLabel = options?.label || "Passkey Smart Account";
  let detectedEvm: string | null = null;
  let detectedSolana: string | null = null;
  let activeChain: SettlementRail = options?.chain || "stellar";
  let isRealWallet = false;

  if (provider === "freighter" || provider === "varial") {
    activeChain = "stellar";
    try {
      const conn = await isConnected();
      if (conn?.isConnected) {
        const access = await requestAccess();
        const addrRes = await getAddress();
        const pubkey = addrRes?.address || access?.address;
        if (pubkey) {
          smartAccountAddress = pubkey;
          resolvedLabel = "Freighter (Varial)";
          isRealWallet = true;
        }
      } else {
        resolvedLabel = "Passkey (Freighter fallback)";
      }
    } catch {
      resolvedLabel = "Passkey (Freighter fallback)";
    }
  } else if (provider === "reown") {
    const evmChain: Exclude<SettlementRail, "stellar" | "solana"> =
      options?.chain === "arbitrum" || options?.chain === "bnb"
        ? options.chain
        : "base";
    activeChain = evmChain;
    try {
      const evm = await connectInjectedEvm(evmChain);
      if (evm) {
        detectedEvm = evm;
        isRealWallet = true;
      }
    } catch {
      // Fallback if user rejects or no injected wallet
    }
    if (!detectedEvm) {
      detectedEvm = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";
    }
    resolvedLabel = options?.label || "MetaMask / OKX";
  } else if (provider === "phantom") {
    activeChain = "solana";
    try {
      const sol = await connectInjectedSolana();
      if (sol) {
        detectedSolana = sol;
        isRealWallet = true;
      }
    } catch {
      // Fallback if Phantom is not installed
    }
    if (!detectedSolana) {
      detectedSolana = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU";
    }
    resolvedLabel = options?.label || "Phantom (Solana Devnet)";
  } else {
    // Passkey Smart Account
    activeChain = "stellar";
    resolvedLabel = "Passkey Smart Account";
  }

  const session: WalletSession = {
    connected: true,
    provider,
    walletLabel: resolvedLabel,
    smartAccountAddress,
    evmAddress: detectedEvm,
    solanaAddress: detectedSolana,
    activeChain,
    isRealWallet,
  };

  savePersistedSession(session);
  return session;
}
