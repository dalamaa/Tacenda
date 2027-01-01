"use client";

export interface DiscoveredEvmProvider {
  provider: Eip1193Provider;
  brand: "metamask" | "okx" | "unknown";
  /** How strongly the extension identified itself to the discovery layer. */
  identitySource: "eip6963" | "explicit-injected" | "legacy-compatibility" | "unknown";
  key: string;
  name: string;
  discoveryPath: string;
  providerIndex: number | null;
  uuid?: string;
  rdns?: string;
}

export interface Eip1193Provider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
  isMetaMask?: boolean;
  providers?: Eip1193Provider[];
}

interface Eip6963ProviderInfo {
  uuid?: string;
  name?: string;
  rdns?: string;
  icon?: string;
}

interface Eip6963AnnounceDetail {
  info?: Eip6963ProviderInfo;
  provider?: Eip1193Provider;
}

interface InjectedWindow {
  ethereum?: Eip1193Provider;
  okxwallet?: Eip1193Provider;
}

const eip6963Providers = new Map<string, DiscoveredEvmProvider>();
let eip6963ListenerInstalled = false;
const EIP6963_ANNOUNCEMENT_WAIT_MS = 250;

function classifyProvider(
  provider: Eip1193Provider,
  info: Eip6963ProviderInfo | undefined,
  path: string,
): "metamask" | "okx" | "unknown" {
  const name = (info?.name || "").trim().toLowerCase();
  const rdns = (info?.rdns || "").trim().toLowerCase();
  // Some OKX EIP-1193 wrappers expose `isMetaMask` for compatibility. The
  // explicit OKX identity is stronger than that compatibility flag and must
  // win, otherwise explicit OKX selection can reject both OKX snapshots while
  // the error still displays their human-readable name as "OKX Wallet".
  if (path === "window.okxwallet" || name.includes("okx") || name.includes("okex") || rdns.includes("okx") || rdns.includes("okex")) return "okx";
  // `isMetaMask` is only a legacy fallback. Rabby and other extensions can
  // expose it for compatibility, so an EIP-6963 provider is MetaMask only
  // when its own announcement identifies it as MetaMask.
  if (name === "metamask" || rdns === "io.metamask") return "metamask";
  if (path === "window.ethereum" && provider.isMetaMask) return "metamask";
  return "unknown";
}

function identitySource(
  provider: Eip1193Provider,
  info: Eip6963ProviderInfo | undefined,
  path: string,
): DiscoveredEvmProvider["identitySource"] {
  if (path.startsWith("eip6963:")) return "eip6963";
  if (path === "window.okxwallet") return "explicit-injected";
  if (path === "window.ethereum" && provider.isMetaMask) return "legacy-compatibility";
  if (info?.name || info?.rdns) return "explicit-injected";
  return "unknown";
}

function providerKey(info: Eip6963ProviderInfo, provider: Eip1193Provider, path: string, index: number | null): string {
  if (info.uuid) return `eip6963:${info.uuid}`;
  if (info.rdns) return `eip6963:${info.rdns}`;
  if (path === "window.okxwallet") return "window.okxwallet";
  if (path === "window.ethereum.providers" && index !== null) return `window.ethereum.providers:${index}`;
  if (path === "window.ethereum") return provider.isMetaMask ? "window.ethereum:metamask" : "window.ethereum";
  return `${path}:${index ?? "direct"}`;
}

function registerProvider(
  provider: Eip1193Provider,
  info: Eip6963ProviderInfo | undefined,
  path: string,
  index: number | null,
): DiscoveredEvmProvider {
  const key = providerKey(info || {}, provider, path, index);
  const discovered: DiscoveredEvmProvider = {
    provider,
    brand: classifyProvider(provider, info, path),
    identitySource: identitySource(provider, info, path),
    key,
    name: info?.name || (path === "window.okxwallet" ? "OKX Wallet" : provider.isMetaMask ? "MetaMask" : "Injected EVM wallet"),
    discoveryPath: path,
    providerIndex: index,
    ...(info?.uuid ? { uuid: info.uuid } : {}),
    ...(info?.rdns ? { rdns: info.rdns } : {}),
  };
  if (path.startsWith("eip6963:")) eip6963Providers.set(key, discovered);
  return discovered;
}

function installEip6963Listener(): void {
  if (typeof window === "undefined" || eip6963ListenerInstalled) return;
  eip6963ListenerInstalled = true;
  window.addEventListener("eip6963:announceProvider", (event) => {
    const detail = (event as CustomEvent<Eip6963AnnounceDetail>).detail;
    if (!detail?.provider?.request) return;
    registerProvider(detail.provider, detail.info, "eip6963:announceProvider", null);
  });
}

/** Ask installed extensions to announce their EIP-6963 provider without opening a wallet prompt. */
export async function requestEip6963Providers(): Promise<void> {
  if (typeof window === "undefined") return;
  installEip6963Listener();
  // Announcements are not a durable connection state. Refresh the cache on
  // every explicit discovery pass so a disabled/re-enabled extension cannot
  // leave a stale provider object selected, while direct injected providers
  // remain available as a fallback in listDiscoveredEvmProviders().
  eip6963Providers.clear();
  window.dispatchEvent(new Event("eip6963:requestProvider"));
  await new Promise<void>((resolve) => window.setTimeout(resolve, EIP6963_ANNOUNCEMENT_WAIT_MS));
}

export function listDiscoveredEvmProviders(): DiscoveredEvmProvider[] {
  if (typeof window === "undefined") return [];
  installEip6963Listener();
  const injected = window as unknown as InjectedWindow;
  const providers: DiscoveredEvmProvider[] = [...eip6963Providers.values()];
  const seen = new Set<Eip1193Provider>(providers.map((item) => item.provider));
  const add = (provider: Eip1193Provider | undefined, path: string, index: number | null): void => {
    if (!provider?.request || seen.has(provider)) return;
    seen.add(provider);
    providers.push(registerProvider(provider, undefined, path, index));
  };
  add(injected.okxwallet, "window.okxwallet", null);
  if (injected.ethereum?.providers) {
    injected.ethereum.providers.forEach((provider, index) => add(provider, "window.ethereum.providers", index));
  }
  add(injected.ethereum, "window.ethereum", null);
  return providers;
}

export function selectDiscoveredEvmProvider(
  preferred?: "metamask" | "okx",
  preferredKey?: string,
  requirePreferred = false,
  candidates?: DiscoveredEvmProvider[],
): DiscoveredEvmProvider | null {
  const providers = candidates || listDiscoveredEvmProviders();
  if (preferredKey) {
    const exact = providers.find((item) => item.key === preferredKey);
    if (exact) return exact;
    // A persisted provider key is an explicit wallet binding. Falling back to
    // another injected provider here can open the wrong extension during
    // recovery (for example Phantom/MetaMask instead of the selected OKX
    // provider). The caller must reconnect the intended wallet instead.
    return null;
  }
  if (preferred) {
    const explicitMatching = providers.find(
      (item) => item.brand === preferred && item.identitySource !== "legacy-compatibility",
    );
    if (explicitMatching) return explicitMatching;
    // Once EIP-6963 has announced providers, a bare `isMetaMask` flag is not
    // enough to identify MetaMask. Do not select a Rabby-compatible injected
    // object merely because no explicit MetaMask announcement was found.
    const hasEip6963Providers = providers.some((item) => item.discoveryPath === "eip6963:announceProvider");
    if (preferred === "metamask" && hasEip6963Providers) {
      if (requirePreferred) return null;
      return providers[0] || null;
    }
    const matching = providers.find((item) => item.brand === preferred);
    if (matching) return matching;
    if (requirePreferred) return null;
  }
  return providers[0] || null;
}

/**
 * Resolve a persisted provider binding after a page reload.
 *
 * EIP-6963 UUIDs are normally stable, but an extension can expose the same
 * wallet through a newly-created provider object or a different discovery
 * path after refresh.  A stale key is never enough to select another wallet.
 * The only repair allowed here is an explicit same-brand provider that
 * independently reports the already-bound account through eth_accounts.
 */
export async function resolveDiscoveredEvmProvider(
  preferred?: "metamask" | "okx",
  preferredKey?: string,
  requirePreferred = false,
  expectedAccount?: string,
  candidates?: DiscoveredEvmProvider[],
): Promise<DiscoveredEvmProvider | null> {
  const providers = candidates || listDiscoveredEvmProviders();
  if (!preferredKey) return selectDiscoveredEvmProvider(preferred, undefined, requirePreferred, providers);

  const exact = providers.find((item) => item.key === preferredKey);
  if (exact) return exact;

  // A stale persisted key may be repaired only when the session already
  // identifies both the intended wallet brand and the expected EVM account.
  // Account matching alone is insufficient because multiple extensions can
  // expose the same account, and brand matching alone is insufficient because
  // an extension can expose multiple accounts.
  if (!preferred || !/^0x[0-9a-f]{40}$/i.test(expectedAccount || "")) return null;
  const normalizedAccount = expectedAccount!.toLowerCase();
  const hasEip6963Providers = providers.some((item) => item.discoveryPath === "eip6963:announceProvider");
  const sameBrand = providers.filter(
    (item) => item.brand === preferred && (!hasEip6963Providers || item.identitySource !== "legacy-compatibility"),
  );
  const matches: DiscoveredEvmProvider[] = [];
  for (const item of sameBrand) {
    try {
      const accounts = await item.provider.request({ method: "eth_accounts" });
      if (Array.isArray(accounts) && accounts.some(
        (account) => typeof account === "string" && account.toLowerCase() === normalizedAccount,
      )) {
        matches.push(item);
      }
    } catch {
      // An unavailable provider is not a valid repair candidate.
    }
  }
  if (matches.length === 0) return null;

  // Multiple same-brand wrappers can legitimately point at the same wallet.
  // Prefer the explicit EIP-6963 announcement, but never cross the brand or
  // account boundary to make the review succeed.
  return matches.find((item) => item.discoveryPath === "eip6963:announceProvider") || matches[0];
}
