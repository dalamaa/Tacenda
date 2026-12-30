"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, Filter, Fuel, RefreshCw, Wallet } from "lucide-react";
import { getDiscoveredAssetUsdValue, getSessionAssetBalances } from "@/lib/walletPersistence";
import { NativeGasStatus, WalletSession, DiscoveredAsset } from "@/lib/types";
import type { EvmGasPreflightResult } from "@/lib/gasPreflight";

interface ConnectedWalletAssetsProps {
  session: WalletSession;
  onConnect: () => void;
  onSwitch: () => void;
  onDisconnect: () => void;
  onRefuel: () => void;
  gasPreflight?: EvmGasPreflightResult | null;
  hasSessionDeductions?: boolean;
  onResetDemoDeductions?: () => void;
}

/** Review fixtures exercise 3, 10 and 20 network groups without appearing as customer balances. */
export const ASSET_NETWORK_GROUP_FIXTURE_COUNTS = Object.freeze([3, 10, 20] as const);

type AssetFilter = "all" | "supported";

interface NetworkGroup {
  id: string;
  label: string;
  assets: DiscoveredAsset[];
  nativeGas?: NativeGasStatus;
}

function shortAddress(value: string): string {
  return value ? `${value.slice(0, 6)}…${value.slice(-4)}` : "Not connected";
}

function formatNativeUnits(units: string | undefined, decimals: number): string {
  if (!units) return "Unknown";
  try {
    const raw = BigInt(units);
    const divisor = 10n ** BigInt(decimals);
    const whole = raw / divisor;
    const fraction = (raw % divisor).toString().padStart(decimals, "0").replace(/0+$/, "");
    return fraction ? `${whole}.${fraction}` : whole.toString();
  } catch {
    return "Unknown";
  }
}

function formatTokenBalance(asset: DiscoveredAsset): string {
  if (asset.balanceUnits && /^\d+$/.test(asset.balanceUnits)) return formatNativeUnits(asset.balanceUnits, asset.decimals);
  return Number.isFinite(asset.balance) ? asset.balance.toFixed(Math.min(asset.decimals, 6)) : "Unknown";
}

function isSupportedFunding(asset: DiscoveredAsset): boolean {
  return asset.symbol.toUpperCase() === "USDC" && (asset.chainId === "base" || asset.chainId === "arbitrum");
}

function groupTone(group: NetworkGroup, filter: AssetFilter): string {
  return filter === "supported" || group.assets.some(isSupportedFunding)
    ? "border-sky-500/20 bg-sky-500/[0.035]"
    : "border-white/[0.08] bg-[#090A0D]";
}

function readinessFor(group: NetworkGroup, gasPreflight: EvmGasPreflightResult | null | undefined) {
  const chain = group.id === "base" || group.id === "arbitrum"
    ? gasPreflight?.chains.find((item) => item.chain === group.id)
    : undefined;
  if (!chain) return { label: "Not assessed", tone: "text-slate-500", detail: "Review the exact operation for a buffered gas estimate." };
  if (chain.readiness === "ready" && chain.bufferedCostWei !== null) {
    return { label: "Sufficient", tone: "text-emerald-300", detail: `Required ${formatNativeUnits(chain.bufferedCostWei.toString(), 18)} ETH buffered` };
  }
  if (chain.readiness === "insufficient") return { label: "Insufficient", tone: "text-red-300", detail: chain.reason || "The exact operation needs more native ETH." };
  return { label: "Not assessed", tone: "text-slate-500", detail: chain.reason || "Native gas could not be verified for this operation." };
}

function networkIcon(id: string): string {
  if (id === "arbitrum") return "A";
  if (id === "base") return "B";
  if (id === "stellar") return "✦";
  return "•";
}

export function ConnectedWalletAssets({
  session,
  onConnect,
  onSwitch,
  onDisconnect,
  onRefuel,
  gasPreflight,
  hasSessionDeductions = false,
  onResetDemoDeductions,
}: ConnectedWalletAssetsProps) {
  const [assetFilter, setAssetFilter] = useState<AssetFilter>("all");
  const [expandedNetworks, setExpandedNetworks] = useState<Set<string>>(() => new Set());
  const assetBalances = getSessionAssetBalances(session);
  const discoveredAssets = session.discoveredAssets ?? [];
  const activeAddress = session.evmAddress || session.solanaAddress || session.smartAccountAddress;
  const nativeGas = session.nativeGas ?? [];

  const assets = useMemo(() => {
    if (discoveredAssets.length > 0) return discoveredAssets;
    if (!session.isSampleWallet) return [];
    return (["base", "arbitrum"] as const)
      .filter((chain) => (assetBalances[chain] ?? 0) > 0)
      .map((chain) => ({
        chainId: chain,
        chainLabel: chain === "base" ? "Base Sepolia" : "Arbitrum Sepolia",
        symbol: "USDC",
        name: "USD Coin",
        contractAddress: "fixture",
        balance: assetBalances[chain] ?? 0,
        decimals: 6,
        balanceUnits: (assetBalances[chain] ?? 0).toFixed(6),
        usdValue: assetBalances[chain] ?? 0,
      } satisfies DiscoveredAsset));
  }, [assetBalances, discoveredAssets, session.isSampleWallet]);

  const groups = useMemo(() => {
    const map = new Map<string, NetworkGroup>();
    const ensure = (id: string, label: string): NetworkGroup => {
      const existing = map.get(id);
      if (existing) return existing;
      const created = { id, label, assets: [] } satisfies NetworkGroup;
      map.set(id, created);
      return created;
    };
    for (const asset of assets) ensure(String(asset.chainId), asset.chainLabel).assets.push(asset);
    for (const gas of nativeGas) ensure(gas.chainId, gas.chainLabel).nativeGas = gas;
    const order = ["arbitrum", "base", "stellar", "eth-sepolia", "xlayer", "bnb", "solana"];
    return Array.from(map.values())
      .filter((group) => assetFilter === "all" || group.assets.some(isSupportedFunding))
      .sort((left, right) => {
        const leftIndex = order.indexOf(left.id);
        const rightIndex = order.indexOf(right.id);
        return (leftIndex < 0 ? 99 : leftIndex) - (rightIndex < 0 ? 99 : rightIndex) || left.label.localeCompare(right.label);
      });
  }, [assetFilter, assets, nativeGas]);

  const stablecoins = assets.filter((asset) => asset.symbol.toUpperCase() === "USDC");
  const supportedStablecoins = stablecoins.filter(isSupportedFunding);
  const totalStablecoinUsdc = stablecoins.reduce((sum, asset) => sum + getDiscoveredAssetUsdValue(asset), 0);
  const toggleNetwork = (id: string) => setExpandedNetworks((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#111318] p-4" data-testid="connected-wallet-assets">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-300"><Wallet className="h-4 w-4" /></div>
          <div className="min-w-0"><h2 className="text-sm font-semibold text-white">Connected Wallet Assets</h2><p className="mt-0.5 truncate text-[11px] text-slate-400">{session.connected ? `${session.walletLabel || session.provider} · ${shortAddress(activeAddress)}` : "Connect a wallet to inspect funding balances"}</p></div>
        </div>
        {session.connected && <div className="shrink-0 text-right"><span className="block font-mono text-sm font-semibold tabular-nums text-white">${totalStablecoinUsdc.toFixed(2)}</span><span className="block text-[10px] text-slate-500">discovered stablecoins</span></div>}
      </div>

      {!session.connected ? (
        <div className="mt-4 rounded-lg border border-dashed border-white/[0.12] bg-[#090A0D] p-4 text-center"><p className="text-[11px] leading-5 text-slate-400">Wallet assets are available here without unlocking the private Vault.</p><button type="button" onClick={onConnect} className="mt-3 min-h-[40px] rounded-lg bg-sky-500 px-3.5 text-[11px] font-semibold text-slate-950 transition hover:bg-sky-400"><Wallet className="mr-1.5 inline-block h-3.5 w-3.5" />Connect wallet</button></div>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[10px] text-slate-400">{session.evmAddress && <span className="rounded-md border border-white/[0.08] bg-[#090A0D] px-2 py-1">EVM {shortAddress(session.evmAddress)}</span>}{session.solanaAddress && <span className="rounded-md border border-white/[0.08] bg-[#090A0D] px-2 py-1">Solana {shortAddress(session.solanaAddress)}</span>}</div>
          <div className="mt-3 flex items-center justify-between gap-3"><div className="flex items-center gap-1.5 text-[10px] text-slate-500"><Filter className="h-3 w-3" />Asset view</div><div className="inline-flex rounded-md border border-white/[0.08] bg-[#090A0D] p-0.5">{(["all", "supported"] as const).map((filter) => <button key={filter} type="button" onClick={() => setAssetFilter(filter)} className={`rounded px-2 py-1 text-[10px] font-medium ${assetFilter === filter ? "bg-white/10 text-white" : "text-slate-500 hover:text-slate-300"}`}>{filter === "all" ? "All discovered" : "Supported funding"}</button>)}</div></div>
          <div className="mt-2 flex items-center justify-between gap-3 text-[10px] text-slate-500"><span>{supportedStablecoins.length} supported USDC balance{supportedStablecoins.length === 1 ? "" : "s"}</span><span>{assets.length} discovered asset{assets.length === 1 ? "" : "s"}</span></div>

          {groups.length > 0 ? <div className="mt-2 max-h-[28rem] space-y-1.5 overflow-y-auto pr-0.5">
            {groups.map((group) => {
              const expanded = expandedNetworks.has(group.id);
              const visibleAssets = group.assets.filter((asset) => assetFilter === "all" || isSupportedFunding(asset));
              const nativeAsset = visibleAssets.find((asset) => ["ETH", "XLM"].includes(asset.symbol.toUpperCase()));
              const tokenAssets = visibleAssets.filter((asset) => asset !== nativeAsset);
              const readiness = readinessFor(group, gasPreflight);
              const stableValue = group.assets.filter((asset) => asset.symbol.toUpperCase() === "USDC").reduce((sum, asset) => sum + getDiscoveredAssetUsdValue(asset), 0);
              return <div key={group.id} className={`rounded-lg border ${groupTone(group, assetFilter)}`}>
                <button type="button" aria-expanded={expanded} onClick={() => toggleNetwork(group.id)} className="flex min-h-[48px] w-full items-center gap-2.5 px-3 py-2 text-left"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/[0.1] bg-white/[0.04] text-[10px] font-semibold text-slate-300">{networkIcon(group.id)}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium text-white">{group.label}</span><span className="block text-[10px] text-slate-500">{stableValue > 0 ? `$${stableValue.toFixed(2)} USDC` : `${group.assets.length} discovered asset${group.assets.length === 1 ? "" : "s"}`}</span></span><span className="text-[10px] text-slate-500">{expanded ? "Hide" : "Details"}</span><ChevronDown className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform ${expanded ? "rotate-180" : ""}`} /></button>
                {expanded && <div className="space-y-1 border-t border-white/[0.08] px-2.5 py-2">
                  {nativeAsset && <div className="rounded-md border border-white/[0.06] bg-[#090A0D] px-2.5 py-2"><div className="flex items-center justify-between gap-3 text-[11px]"><span className="font-medium text-slate-200">Native {nativeAsset.symbol.toUpperCase()}</span><span className="font-mono tabular-nums text-slate-200">{formatTokenBalance(nativeAsset)}</span></div><div className="mt-1 flex items-center justify-between gap-3 text-[10px]"><span className="text-slate-500">Operation gas readiness</span><span className={readiness.tone}>{readiness.label}</span></div><div className="mt-1 text-[10px] leading-4 text-slate-500">{group.id === "stellar" && group.nativeGas?.availableUnits ? `${formatNativeUnits(group.nativeGas.availableUnits, 7)} XLM spendable after reserve. ` : ""}{readiness.detail}</div>{group.id === "arbitrum" && <button type="button" onClick={onRefuel} className="mt-2 min-h-[32px] rounded-md border border-amber-400/30 bg-amber-400/10 px-2.5 text-[10px] font-semibold text-amber-100 transition hover:bg-amber-400/20"><Fuel className="mr-1 inline-block h-3 w-3" />Refuel Arbitrum</button>}{group.id === "base" && <div className="mt-2 text-[10px] text-slate-500">Refuel unavailable on Base Sepolia.</div>}</div>}
                  {!nativeAsset && group.nativeGas && <div className="rounded-md border border-white/[0.06] bg-[#090A0D] px-2.5 py-2"><div className="flex items-center justify-between gap-3 text-[11px]"><span className="font-medium text-slate-200">Native {group.nativeGas.symbol}</span><span className="font-mono tabular-nums text-slate-300">{formatNativeUnits(group.nativeGas.balanceUnits, group.nativeGas.symbol === "XLM" ? 7 : 18)}</span></div><div className="mt-1 text-[10px] text-slate-500">Operation gas readiness: <span className={readiness.tone}>{readiness.label}</span></div></div>}
                  {tokenAssets.map((asset) => <div key={`${asset.chainId}-${asset.contractAddress}-${asset.symbol}`} className="flex items-center justify-between gap-3 rounded-md border border-white/[0.06] bg-[#090A0D] px-2.5 py-2"><div className="min-w-0"><div className="truncate text-[11px] font-medium text-slate-200">{asset.symbol.toUpperCase()} <span className="font-normal text-slate-500">· {asset.name}</span></div><div className={`text-[10px] ${isSupportedFunding(asset) ? "text-sky-300" : "text-slate-500"}`}>{isSupportedFunding(asset) ? "Supported funding" : "Observed read-only asset · not spendable through Tacenda"}</div></div><span className="shrink-0 font-mono text-[11px] tabular-nums text-slate-200">{formatTokenBalance(asset)} {asset.symbol.toUpperCase()}</span></div>)}
                  {tokenAssets.length === 0 && !nativeAsset && !group.nativeGas && <p className="px-1 py-1 text-[10px] text-slate-500">No asset details were returned for this network.</p>}
                </div>}
              </div>;
            })}
          </div> : <p className="mt-3 rounded-lg border border-dashed border-white/[0.1] px-3 py-5 text-center text-[11px] text-slate-500">No assets match this view. Refresh the connected wallet to scan again.</p>}

          <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-amber-400/15 bg-amber-400/[0.03] px-3 py-2.5"><div><div className="text-[11px] font-medium text-amber-100">Gas Station</div><div className="mt-0.5 text-[10px] text-slate-500">Stellar Testnet → Arbitrum Sepolia only</div></div><button type="button" onClick={onRefuel} className="min-h-[34px] rounded-md border border-amber-400/30 px-2.5 text-[10px] font-semibold text-amber-100 transition hover:bg-amber-400/10"><Fuel className="mr-1 inline-block h-3 w-3" />Open</button></div>
          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">{hasSessionDeductions && onResetDemoDeductions && <button type="button" onClick={onResetDemoDeductions} className="min-h-[36px] rounded-lg border border-amber-500/20 px-2.5 text-[10px] font-medium text-amber-300 transition hover:bg-amber-500/10">Reset demo balances</button>}<button type="button" onClick={onSwitch} className="min-h-[36px] rounded-lg border border-white/[0.1] px-2.5 text-[10px] font-semibold text-sky-200 transition hover:bg-white/[0.05]"><RefreshCw className="mr-1 inline-block h-3 w-3" />Switch wallet</button><button type="button" onClick={onDisconnect} className="min-h-[36px] rounded-lg border border-white/[0.08] px-2.5 text-[10px] text-slate-400 transition hover:text-slate-200">Disconnect</button></div>
        </>
      )}
    </section>
  );
}
