import {
  getAddress,
  isConnected,
  requestAccess,
  signTransaction,
} from "@stellar/freighter-api";
import {
  AuthProvider,
  DiscoveredAsset,
  SettlementRail,
  WalletAssetBalances,
  WalletSession,
} from "./types";
import { createPasskeySmartAccount, connectPasskeySmartAccount } from "./smartAccountAdapter";
import {
  listDiscoveredEvmProviders,
  requestEip6963Providers,
  selectDiscoveredEvmProvider,
  type DiscoveredEvmProvider,
} from "./evmWalletDiscovery";

const SESSION_STORAGE_KEY = "tacenda_wallet_session_v1";
const SESSION_DEDUCTIONS_STORAGE_KEY = "tacenda_session_deductions_v1";
const SESSION_SETTLEMENTS_STORAGE_KEY = "tacenda_session_settlements_v1";
export const TESTNET_NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";

export interface SessionDeduction {
  chainId: string;
  symbol: string;
  amountUsdc: number;
}

export const SAMPLE_FRAGMENTED_BALANCES: WalletAssetBalances = {
  stellar: 0.0,
  base: 4.0,
  arbitrum: 3.0,
  bnb: 0.0,
  solana: 5.0,
};

export const CHAIN_ASSET_METADATA: {
  id: keyof WalletAssetBalances;
  label: string;
  network: string;
}[] = [
  { id: "stellar", label: "Stellar Testnet", network: "Stellar" },
  { id: "ethSepolia", label: "Ethereum Sepolia", network: "EVM (Circle CCTP)" },
  { id: "base", label: "Base Sepolia", network: "EVM (Circle CCTP)" },
  { id: "arbitrum", label: "Arbitrum Sepolia", network: "EVM (Circle CCTP)" },
  { id: "bnb", label: "BNB Testnet", network: "BNB Chain" },
  { id: "solana", label: "Solana Devnet", network: "Solana" },
];

export function getSessionAssetBalances(
  session: WalletSession
): WalletAssetBalances {
  if (session.balances) return session.balances;
  return {
    stellar: 0,
    base: 0,
    arbitrum: 0,
    bnb: 0,
    solana: 0,
  };
}

export const EVM_CHAIN_HEX: Record<"eth-sepolia" | "base" | "arbitrum" | "bnb", string> = {
  "eth-sepolia": "0xaa36a7", // Ethereum Sepolia (11155111)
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
  isSampleWallet: false,
  walletLabel: undefined,
  discoveredAssets: [],
};

interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  isMetaMask?: boolean;
  providers?: Eip1193Provider[];
}

interface SolanaProvider {
  connect: () => Promise<{ publicKey?: { toString: () => string } }>;
  isPhantom?: boolean;
}

type InjectedWindow = {
  okxwallet?: Eip1193Provider & { solana?: SolanaProvider };
  ethereum?: Eip1193Provider;
  phantom?: { solana?: SolanaProvider; ethereum?: Eip1193Provider };
  solana?: SolanaProvider;
};

type WalletConnectionDiagnosticPhase =
  | "start"
  | "discovery"
  | "provider-selected"
  | "connected"
  | "failed";

interface WalletConnectionDiagnostic {
  at: string;
  phase: WalletConnectionDiagnosticPhase;
  requestedProvider: AuthProvider;
  discovered?: Array<{
    brand: string;
    name: string;
    discoveryPath: string;
    providerIndex: number | null;
    key: string;
    uuid?: string;
    rdns?: string;
    isMetaMask: boolean;
  }>;
  selected?: {
    brand: string;
    name: string;
    discoveryPath: string;
    providerIndex: number | null;
    key: string;
    uuid?: string;
    rdns?: string;
    isMetaMask: boolean;
  };
  error?: {
    name: string;
    code?: string | number;
    message: string;
  };
}

interface WalletConnectionDiagnosticsSnapshot {
  version: 1;
  history: WalletConnectionDiagnostic[];
}

function sanitizedConnectionError(error: unknown): NonNullable<WalletConnectionDiagnostic["error"]> {
  const candidate = error && typeof error === "object" ? error as { name?: unknown; code?: unknown; message?: unknown } : {};
  const rawMessage = typeof error === "string" ? error : candidate.message;
  const message = String(rawMessage || "Wallet connection failed")
    .replace(/0x[0-9a-f]{40,}/gi, "[redacted]")
    .slice(0, 240);
  return {
    name: String(candidate.name || "Error").slice(0, 80),
    ...(typeof candidate.code === "string" || typeof candidate.code === "number"
      ? { code: candidate.code }
      : {}),
    message,
  };
}

function publishWalletConnectionDiagnostic(
  diagnostic: Omit<WalletConnectionDiagnostic, "at">,
): void {
  if (typeof window === "undefined") return;
  const current = window.__tacendaWalletDiagnosticsV1 as WalletConnectionDiagnosticsSnapshot | undefined;
  const next: WalletConnectionDiagnosticsSnapshot = {
    version: 1,
    history: [...(current?.history || []), { ...diagnostic, at: new Date().toISOString() }].slice(-20),
  };
  window.__tacendaWalletDiagnosticsV1 = next;
}

function selectedProviderDiagnostic(item: DiscoveredEvmProvider) {
  return {
    brand: item.brand,
    name: item.name,
    discoveryPath: item.discoveryPath,
    providerIndex: item.providerIndex,
    key: item.key,
    ...(item.uuid ? { uuid: item.uuid } : {}),
    ...(item.rdns ? { rdns: item.rdns } : {}),
    isMetaMask: item.provider.isMetaMask === true,
  };
}

declare global {
  interface Window {
    __tacendaWalletDiagnosticsV1?: WalletConnectionDiagnosticsSnapshot;
  }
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

function isEvmProvider(provider: AuthProvider | undefined): provider is "okx" | "metamask" {
  return provider === "okx" || provider === "metamask";
}

/** Merge a newly connected signer into the existing independent wallet roles. */
export function mergeWalletSessions(current: WalletSession, incoming: WalletSession): WalletSession {
  const smartAccountAddress = incoming.smartAccountAddress || current.smartAccountAddress;
  const evmAddress = incoming.evmAddress || current.evmAddress || null;
  const solanaAddress = incoming.solanaAddress || current.solanaAddress || null;
  const stellarWalletLabel = incoming.smartAccountAddress
    ? incoming.stellarWalletLabel || incoming.walletLabel
    : current.stellarWalletLabel || (current.smartAccountAddress ? "Freighter (Varial)" : undefined);
  const evmProvider = incoming.evmProvider || current.evmProvider || (isEvmProvider(current.provider) ? current.provider : undefined);
  const evmProviderName = incoming.evmAddress
    ? incoming.evmProviderName || incoming.walletLabel
    : current.evmProviderName || (current.evmAddress ? current.walletLabel : undefined);
  const labels = [stellarWalletLabel, evmProviderName].filter((label): label is string => Boolean(label));
  const provider = evmAddress
    ? evmProvider || (incoming.evmAddress ? incoming.provider : current.provider)
    : smartAccountAddress
      ? (incoming.smartAccountAddress ? incoming.provider : current.provider)
      : incoming.provider;

  return {
    ...current,
    ...incoming,
    connected: Boolean(smartAccountAddress || evmAddress || solanaAddress),
    provider,
    walletLabel: labels.join(" + ") || incoming.walletLabel || current.walletLabel,
    stellarWalletLabel,
    smartAccountAddress,
    evmAddress,
    evmProvider,
    evmProviderKey: incoming.evmAddress ? incoming.evmProviderKey : current.evmProviderKey,
    evmProviderName,
    solanaAddress,
    isRealWallet: Boolean(current.isRealWallet || incoming.isRealWallet),
    isSampleWallet: false,
    balances: current.connected ? current.balances : incoming.balances,
    discoveredAssets: current.connected ? current.discoveredAssets : incoming.discoveredAssets,
    nativeGas: current.connected ? current.nativeGas : incoming.nativeGas,
  };
}

export function clearPersistedSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function normalizeAssetSymbol(symbol?: string): string {
  return (symbol || "").normalize("NFKC").replace(/₮/g, "T").toUpperCase();
}

export function getDiscoveredAssetUsdValue(asset: DiscoveredAsset): number {
  if (typeof asset.usdValue === "number") return Math.max(0, asset.usdValue);
  return normalizeAssetSymbol(asset.symbol) === "XLM" ? 0 : Math.max(0, asset.balance);
}

export function loadSessionDeductions(): SessionDeduction[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(SESSION_DEDUCTIONS_STORAGE_KEY) || "[]"
    ) as SessionDeduction[];
    return Array.isArray(parsed)
      ? parsed.filter(
          (item) =>
            item &&
            typeof item.chainId === "string" &&
            typeof item.symbol === "string" &&
            Number.isFinite(item.amountUsdc) &&
            item.amountUsdc > 0
        )
      : [];
  } catch {
    return [];
  }
}

export function saveSessionDeductions(deductions: SessionDeduction[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      SESSION_DEDUCTIONS_STORAGE_KEY,
      JSON.stringify(deductions.filter((item) => item.amountUsdc > 0))
    );
  } catch {
    // Ignore quota/private-mode storage errors.
  }
}

export function clearSessionDeductions(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSION_DEDUCTIONS_STORAGE_KEY);
    window.localStorage.removeItem(SESSION_SETTLEMENTS_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function recordSessionSettlement(paymentId: string): boolean {
  if (typeof window === "undefined" || !paymentId) return true;
  try {
    const current = JSON.parse(
      window.localStorage.getItem(SESSION_SETTLEMENTS_STORAGE_KEY) || "[]"
    ) as unknown;
    const settlements = Array.isArray(current)
      ? current.filter((item): item is string => typeof item === "string")
      : [];
    if (settlements.includes(paymentId)) return false;
    settlements.push(paymentId);
    window.localStorage.setItem(
      SESSION_SETTLEMENTS_STORAGE_KEY,
      JSON.stringify(settlements.slice(-100))
    );
    return true;
  } catch {
    // If storage is unavailable, the successful receipt still remains the source of truth.
    return true;
  }
}

export function recordSessionDeductions(
  current: SessionDeduction[],
  next: SessionDeduction[]
): SessionDeduction[] {
  const merged = current.map((item) => ({ ...item }));
  for (const deduction of next) {
    const match = merged.find(
      (item) =>
        item.chainId === deduction.chainId &&
        normalizeAssetSymbol(item.symbol) === normalizeAssetSymbol(deduction.symbol)
    );
    if (match) match.amountUsdc += deduction.amountUsdc;
    else merged.push({ ...deduction });
  }
  return merged;
}

/** Applies session deductions to a fresh portfolio snapshot without mutating it. */
export function applySessionDeductions(
  session: WalletSession,
  deductions: SessionDeduction[]
): WalletSession {
  if (deductions.length === 0) return session;

  const remaining = deductions.map((item) => ({ ...item }));
  const balances = { ...getSessionAssetBalances(session) };
  const balanceKeyByChain: Record<string, keyof WalletAssetBalances | undefined> = {
    stellar: "stellar",
    base: "base",
    arbitrum: "arbitrum",
    bnb: "bnb",
    solana: "solana",
    "eth-sepolia": "ethSepolia",
    xlayer: "xlayer",
  };

  const updatedAssets = (session.discoveredAssets || []).map((asset) => {
    const match = remaining.find(
      (item) =>
        item.chainId === asset.chainId &&
        normalizeAssetSymbol(item.symbol) === normalizeAssetSymbol(asset.symbol) &&
        item.amountUsdc > 0
    );
    if (!match || normalizeAssetSymbol(asset.symbol) === "XLM") return asset;

    const deduction = Math.min(match.amountUsdc, getDiscoveredAssetUsdValue(asset));
    match.amountUsdc -= deduction;
    return {
      ...asset,
      balance: Math.max(0, asset.balance - deduction),
      usdValue:
        typeof asset.usdValue === "number"
          ? Math.max(0, asset.usdValue - deduction)
          : Math.max(0, asset.balance - deduction),
    };
  });

  for (const deduction of deductions) {
    const key = balanceKeyByChain[deduction.chainId];
    if (key) balances[key] = Math.max(0, (balances[key] || 0) - deduction.amountUsdc);
  }

  return {
    ...session,
    balances,
    discoveredAssets: updatedAssets,
  };
}

export function disconnectWallet(): WalletSession {
  clearPersistedSession();
  clearSessionDeductions();
  return {
    ...DISCONNECTED_SESSION,
    discoveredAssets: [],
  };
}

const EVM_ASSET_CHAIN_IDS = new Set(["eth-sepolia", "base", "arbitrum", "bnb", "xlayer", "op-sepolia", "polygon-amoy"]);

function clearDisconnectedRoleAssets(session: WalletSession, role: "stellar" | "evm"): WalletSession {
  const shouldRemove = (chainId: string) => role === "stellar" ? chainId === "stellar" : EVM_ASSET_CHAIN_IDS.has(chainId);
  const balances: WalletAssetBalances = {
    stellar: session.balances?.stellar || 0,
    base: session.balances?.base || 0,
    arbitrum: session.balances?.arbitrum || 0,
    bnb: session.balances?.bnb || 0,
    solana: session.balances?.solana || 0,
    ethSepolia: session.balances?.ethSepolia || 0,
    xlayer: session.balances?.xlayer || 0,
  };
  if (role === "stellar") balances.stellar = 0;
  else {
    balances.base = 0;
    balances.arbitrum = 0;
    balances.bnb = 0;
    balances.ethSepolia = 0;
    balances.xlayer = 0;
  }
  return {
    ...session,
    balances,
    discoveredAssets: (session.discoveredAssets || []).filter((asset) => !shouldRemove(String(asset.chainId))),
    nativeGas: (session.nativeGas || []).filter((item) => !shouldRemove(item.chainId)),
  };
}

function normalizeRemainingWalletLabel(session: WalletSession): WalletSession {
  const hasStellar = Boolean(session.smartAccountAddress);
  const hasEvm = Boolean(session.evmAddress);
  if (!hasStellar && !hasEvm && !session.solanaAddress) {
    return { ...DISCONNECTED_SESSION, discoveredAssets: [], nativeGas: [] };
  }
  const labels = [
    hasStellar ? session.stellarWalletLabel || "Freighter (Varial)" : undefined,
    hasEvm ? session.evmProviderName || (session.evmProvider === "okx" ? "OKX Wallet" : "EVM Wallet") : undefined,
  ].filter((label): label is string => Boolean(label));
  return {
    ...session,
    connected: true,
    provider: hasEvm ? session.evmProvider || session.provider : session.smartAccountAddress ? "freighter" : session.provider,
    walletLabel: labels.join(" + ") || session.walletLabel,
  };
}

export function disconnectStellarWallet(session: WalletSession): WalletSession {
  return normalizeRemainingWalletLabel(clearDisconnectedRoleAssets({
    ...session,
    smartAccountAddress: "",
    stellarWalletLabel: undefined,
  }, "stellar"));
}

export function disconnectEvmWallet(session: WalletSession): WalletSession {
  return normalizeRemainingWalletLabel(clearDisconnectedRoleAssets({
    ...session,
    evmAddress: null,
    evmProvider: undefined,
    evmProviderKey: undefined,
    evmProviderName: undefined,
  }, "evm"));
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
async function connectEvmProvider(
  eth: Eip1193Provider | undefined,
  chain?: Exclude<SettlementRail, "stellar" | "solana">
): Promise<string | null> {
  if (!eth?.request) return null;

  // Read the already-authorized account first. A separate permissions request
  // followed by `eth_requestAccounts` is redundant for a connected wallet and
  // can make an injected extension show a disconnect/reconnect prompt during a
  // normal route change. The explicit connect action still requests access
  // when no account is exposed.
  let accounts = await eth.request({ method: "eth_accounts" });
  if (!Array.isArray(accounts) || !accounts[0]) {
    accounts = await eth.request({ method: "eth_requestAccounts" });
  }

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

  const account = Array.isArray(accounts) ? accounts[0] : null;
  return typeof account === "string" ? account : null;
}

async function connectExplicitEvmWallet(
  requestedProvider: "okx" | "metamask",
  label: string,
): Promise<{ address: string; selection: DiscoveredEvmProvider }> {
  // Keep the displayed discovery list and the strict selection decision tied
  // to one immutable snapshot. This prevents a diagnostic from describing a
  // different provider set than the predicate that rejected it.
  const discovered = listDiscoveredEvmProviders();
  const selection = selectDiscoveredEvmProvider(requestedProvider, undefined, true, discovered);
  if (!selection) {
    const available = discovered
      .map((item) => `${item.name} (${item.discoveryPath})`)
      .join(", ");
    const suffix = available ? ` Discovered providers: ${available}.` : " No compatible provider was announced.";
    const error = new Error(
      `${label} was not found. Keep the intended extension enabled and retry its explicit wallet selection.${suffix}`,
    );
    publishWalletConnectionDiagnostic({
      phase: "failed",
      requestedProvider,
      error: sanitizedConnectionError(error),
    });
    throw error;
  }

  publishWalletConnectionDiagnostic({
    phase: "provider-selected",
    requestedProvider,
    selected: selectedProviderDiagnostic(selection),
  });

  try {
    const address = await connectEvmProvider(selection.provider);
    if (!address) {
      throw new Error(`${label} did not expose an EVM account after connection.`);
    }
    publishWalletConnectionDiagnostic({
      phase: "connected",
      requestedProvider,
      selected: selectedProviderDiagnostic(selection),
    });
    return { address, selection };
  } catch (error) {
    const details = sanitizedConnectionError(error);
    publishWalletConnectionDiagnostic({
      phase: "failed",
      requestedProvider,
      selected: selectedProviderDiagnostic(selection),
      error: details,
    });
    const message = details.message || "The wallet rejected the connection request.";
    const wrapped = new Error(
      `${label} connection failed: ${message} Re-select ${label} to retry; no payment transaction was submitted.`,
    );
    if (details.code !== undefined) Object.assign(wrapped, { code: details.code });
    throw wrapped;
  }
}

async function connectSolanaProvider(
  sol: SolanaProvider | undefined
): Promise<string | null> {
  if (!sol?.connect) return null;
  const res = await sol.connect();
  return res?.publicKey?.toString() || null;
}

function getPhantomSolanaProvider(win: InjectedWindow): SolanaProvider | undefined {
  if (win.phantom?.solana) return win.phantom.solana;
  if (win.solana?.isPhantom) return win.solana;
  return undefined;
}

export async function connectInjectedEvm(
  chain?: Exclude<SettlementRail, "stellar" | "solana">
): Promise<string | null> {
  if (typeof window === "undefined") return null;
  await requestEip6963Providers();
  return connectEvmProvider(selectDiscoveredEvmProvider(undefined, undefined, false)?.provider, chain);
}

/**
 * Connects Phantom Solana directly via `window.phantom?.solana` (never OKX).
 */
export async function connectInjectedSolana(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const win = window as unknown as InjectedWindow;
  return connectSolanaProvider(getPhantomSolanaProvider(win));
}

/**
 * Unified wallet connector supporting:
 * - Stellar: Freighter (Varial) via `@stellar/freighter-api` & Passkey Smart Account
 * - EVM (`window.ethereum`): MetaMask / OKX (Ethereum Sepolia, Base Sepolia, Arbitrum Sepolia, BNB Testnet)
 * - Solana (`window.solana`): Phantom (Solana Devnet)
 */
export async function connectWalletWithPersistence(
  provider: AuthProvider,
  options?: { chain?: SettlementRail; label?: string },
  existingSession?: WalletSession,
): Promise<WalletSession> {
  let smartAccountAddress = "";
  let resolvedLabel = options?.label || "Passkey Smart Account";
  let detectedEvm: string | null = null;
  let detectedSolana: string | null = null;
  let passkeyCredentialId: string | undefined;
  let selectedEvmProvider: DiscoveredEvmProvider | null = null;
  let activeChain: SettlementRail = options?.chain || "stellar";
  let isRealWallet = false;

  publishWalletConnectionDiagnostic({ phase: "start", requestedProvider: provider });
  await requestEip6963Providers();
  publishWalletConnectionDiagnostic({
    phase: "discovery",
    requestedProvider: provider,
    discovered: listDiscoveredEvmProviders().map(selectedProviderDiagnostic),
  });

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
  } else if (provider === "okx") {
    activeChain = "base";
    const connected = await connectExplicitEvmWallet("okx", "OKX Wallet");
    selectedEvmProvider = connected.selection;
    detectedEvm = connected.address;
    isRealWallet = true;
    resolvedLabel = options?.label || "OKX Wallet";
  } else if (provider === "metamask") {
    activeChain = "base";
    const connected = await connectExplicitEvmWallet("metamask", "MetaMask");
    selectedEvmProvider = connected.selection;
    detectedEvm = connected.address;
    isRealWallet = true;
    resolvedLabel = options?.label || "MetaMask";
  } else if (provider === "reown") {
    const evmChain: Exclude<SettlementRail, "stellar" | "solana"> =
      options?.chain === "eth-sepolia" || options?.chain === "arbitrum" || options?.chain === "bnb"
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
      // Fallback if no injected EVM wallet
    }

    resolvedLabel = options?.label || "MetaMask / OKX";
  } else if (provider === "phantom") {
    activeChain = "solana";
    const win =
      typeof window !== "undefined"
        ? (window as unknown as InjectedWindow)
        : {};
    const [solRes, evmRes] = await Promise.allSettled([
      connectSolanaProvider(getPhantomSolanaProvider(win)),
      connectEvmProvider(win.phantom?.ethereum),
    ]);
    if (solRes.status === "fulfilled" && solRes.value) {
      detectedSolana = solRes.value;
      isRealWallet = true;
    }
    if (evmRes.status === "fulfilled" && evmRes.value) {
      detectedEvm = evmRes.value;
      isRealWallet = true;
    }
    resolvedLabel = options?.label || "Phantom";
  } else {
    activeChain = "stellar";
    let smartAccount: { address: string; credentialId: string } | null = null;
    try {
      smartAccount = await connectPasskeySmartAccount(false);
    } catch {
      // No locally stored passkey session: the explicit setup action creates one.
    }
    smartAccount ||= await createPasskeySmartAccount();
    smartAccountAddress = smartAccount.address;
    resolvedLabel = "Passkey Smart Account";
    isRealWallet = true;
    passkeyCredentialId = smartAccount.credentialId;
  }

  if (!isRealWallet) return { ...DISCONNECTED_SESSION };

  const session: WalletSession = {
    connected: true,
    provider,
    walletLabel: resolvedLabel,
    stellarWalletLabel: smartAccountAddress ? resolvedLabel : undefined,
    ...(selectedEvmProvider ? {
      evmProviderKey: selectedEvmProvider.key,
      evmProviderName: selectedEvmProvider.name,
      evmProvider: selectedEvmProvider.brand === "okx" || selectedEvmProvider.brand === "metamask" ? selectedEvmProvider.brand : undefined,
    } : {}),
    smartAccountAddress,
    evmAddress: detectedEvm,
    solanaAddress: detectedSolana,
    activeChain,
    isRealWallet,
    isSampleWallet: false,
    balances: {
      stellar: 0,
      base: 0,
      arbitrum: 0,
      bnb: 0,
      solana: 0,
    },
  };

  const merged = existingSession?.connected && !existingSession.isSampleWallet
    ? mergeWalletSessions(existingSession, session)
    : session;
  savePersistedSession(merged);
  return merged;
}

/** Restores the kit's verified local passkey session without starting a ceremony. */
export async function restorePasskeySmartAccount(): Promise<{
  address: string;
  credentialId: string;
} | null> {
  try {
    const restored = await connectPasskeySmartAccount(false);
    return restored;
  } catch {
    return null;
  }
}

/**
 * Queries `/api/portfolio` to auto-discover live non-zero stablecoin balances
 * across Ethereum Sepolia, Base Sepolia, Arbitrum Sepolia, X Layer Testnet,
 * Solana Devnet, and Stellar Testnet.
 */
export async function fetchDiscoveredPortfolio(
  session: WalletSession
): Promise<WalletSession> {
  if (!session.connected || session.isSampleWallet) return session;

  const params = new URLSearchParams();
  if (session.evmAddress) params.set("evm", session.evmAddress);
  if (session.solanaAddress) params.set("solana", session.solanaAddress);
  if (session.smartAccountAddress?.startsWith("G")) {
    params.set("stellar", session.smartAccountAddress);
  }

  if (!params.toString()) return session;

  try {
    params.set("t", String(Date.now()));
    const res = await fetch(`/api/portfolio?${params.toString()}`, {
      cache: "no-store",
    });
    if (!res.ok) return session;
    const data = await res.json();
    if (!data?.ok) return session;

    const updated: WalletSession = {
      ...session,
      balances: {
        stellar: data.summary?.stellar ?? 0,
        base: data.summary?.base ?? 0,
        arbitrum: data.summary?.arbitrum ?? 0,
        bnb: data.summary?.bnb ?? 0,
        solana: data.summary?.solana ?? 0,
        ethSepolia: data.summary?.ethSepolia ?? 0,
        xlayer: data.summary?.xlayer ?? 0,
      },
      discoveredAssets: Array.isArray(data.assets) ? data.assets : [],
      nativeGas: Array.isArray(data.nativeGas) ? data.nativeGas : [],
    };
    savePersistedSession(updated);
    return updated;
  } catch {
    return session;
  }
}

/**
 * Optionally links a Phantom Solana wallet (`window.phantom?.solana`)
 * to an existing connected session and refreshes `/api/portfolio`.
 */
export async function linkSolanaToSession(
  session: WalletSession
): Promise<WalletSession> {
  if (typeof window === "undefined" || !session.connected) return session;
  const win = window as unknown as InjectedWindow;
  try {
    const sol = await connectSolanaProvider(getPhantomSolanaProvider(win));
    if (!sol) return session;
    const updated: WalletSession = {
      ...session,
      solanaAddress: sol,
      isRealWallet: true,
    };
    savePersistedSession(updated);
    return await fetchDiscoveredPortfolio(updated);
  } catch {
    return session;
  }
}

/**
 * Connects a pre-funded Sample Fragmented Wallet ($4.00 Base Sepolia +
 * $3.00 Arbitrum Sepolia + $5.00 Solana Devnet) for immediate Auto-Combine
 * $5 / $10 checkout testing on Testnet without pre-funded multi-chain wallets.
 */
export function connectSampleFragmentedWallet(): WalletSession {
  const session: WalletSession = {
    connected: true,
    provider: "sample",
    walletLabel: "Sample Fragmented Wallet",
    smartAccountAddress: "GDSAMPLEFRAGMENTEDWALLET2026TACENDAPRIVACY777",
    evmAddress: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
    solanaAddress: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    activeChain: "base",
    isRealWallet: false,
    isSampleWallet: true,
    balances: { ...SAMPLE_FRAGMENTED_BALANCES },
  };

  savePersistedSession(session);
  return session;
}
