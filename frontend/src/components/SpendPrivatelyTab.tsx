"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ExternalLink,
  Info,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { ConfidentialRuntime } from "@/lib/confidentialWallet";
import {
  CCTP_EVM_TESTNET_ROUTES,
  CCTP_STELLAR_DOMAIN,
  CctpExecutionReceipt,
  executeConfidentialToEvm,
  executeEvmToConfidentialVault,
  fetchCctpFees,
  grossUpForBps,
} from "@/lib/cctp-runtime";
import { NetworkMode, PocketSource, WalletSession } from "@/lib/types";
import { getDiscoveredAssetUsdValue } from "@/lib/walletPersistence";
import { ChainTokenBadge } from "@/components/ChainTokenBadge";
import {
  buildAdaptiveDustSweepPlan,
  DustSweepPreferences,
  loadDustSweepPreferences,
  saveDustSweepPreferences,
} from "@/lib/dustSweep";

interface SpendPrivatelyTabProps {
  vaultBalanceUsdc: number;
  session: WalletSession;
  confidentialRuntime: ConfidentialRuntime | null;
  onOpenWalletPicker: () => void;
  onOpenVault: () => void;
  networkMode: NetworkMode;
  onRefreshPortfolio?: () => Promise<void>;
}

const DESTINATIONS = ["base", "arbitrum"] as const;
type DestinationChain = (typeof DESTINATIONS)[number];
type FundingPriority = "smallest" | "largest";

function units6(value: string): bigint | null {
  if (!/^\d+(\.\d{0,6})?$/.test(value.trim())) return null;
  const [whole, fraction = ""] = value.trim().split(".");
  return BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6, "0") || "0");
}

function addressLooksValid(value: string): boolean {
  return /^0x[0-9a-f]{40}$/i.test(value.trim());
}

export function SpendPrivatelyTab({
  vaultBalanceUsdc,
  session,
  confidentialRuntime,
  onOpenWalletPicker,
  onOpenVault,
  networkMode,
  onRefreshPortfolio,
}: SpendPrivatelyTabProps) {
  const [destinationChain, setDestinationChain] = useState<DestinationChain>("base");
  const [merchantAddress, setMerchantAddress] = useState("");
  const [checkoutAmount, setCheckoutAmount] = useState("0.10");
  const [dustPreferences, setDustPreferences] = useState<DustSweepPreferences>({
    fundingPriority: "smallest",
    utilizationPercent: 100,
    adaptiveIncrease: false,
  });
  const [dustPreferencesReady, setDustPreferencesReady] = useState(false);
  const [disabledSourceIds, setDisabledSourceIds] = useState<string[]>([]);
  const [quotes, setQuotes] = useState<{ destinationBps: number | null; sourceBps: Record<string, number>; error?: string }>({ destinationBps: null, sourceBps: {} });
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payStep, setPayStep] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [receipts, setReceipts] = useState<CctpExecutionReceipt[]>([]);

  useEffect(() => {
    setDustPreferences(loadDustSweepPreferences());
    setDustPreferencesReady(true);
  }, []);

  useEffect(() => {
    if (dustPreferencesReady) saveDustSweepPreferences(dustPreferences);
  }, [dustPreferences, dustPreferencesReady]);

  const scannedPockets: PocketSource[] = useMemo(() => {
    const sources: PocketSource[] = [];
    const add = (source: PocketSource) => {
      if (source.balanceUsdc > 0) sources.push(source);
    };

    if (session.isSampleWallet) {
      add({ id: "base", chainId: "base", symbol: "USDC", label: "Base Sepolia", chain: "Circle CCTP", balanceUsdc: session.balances?.base ?? 0, assetBalance: session.balances?.base ?? 0, selected: true, pullAmountUsdc: 0 });
      add({ id: "arbitrum", chainId: "arbitrum", symbol: "USDC", label: "Arbitrum Sepolia", chain: "Circle CCTP", balanceUsdc: session.balances?.arbitrum ?? 0, assetBalance: session.balances?.arbitrum ?? 0, selected: true, pullAmountUsdc: 0 });
    } else if (session.discoveredAssets?.length) {
      for (const asset of session.discoveredAssets) {
        if ((asset.chainId !== "base" && asset.chainId !== "arbitrum") || asset.symbol.toUpperCase() !== "USDC") continue;
        add({ id: `${asset.chainId}-${asset.contractAddress.toLowerCase()}`, chainId: asset.chainId, symbol: asset.symbol, label: `${asset.chainLabel} USDC`, chain: "Circle CCTP", balanceUsdc: getDiscoveredAssetUsdValue(asset), assetBalance: asset.balance, selected: true, pullAmountUsdc: 0 });
      }
    }

    if (vaultBalanceUsdc > 0) {
      add({ id: "stellar-vault", chainId: "stellar", symbol: "USDC", label: "Stellar confidential vault", chain: "Private settlement", balanceUsdc: vaultBalanceUsdc, assetBalance: vaultBalanceUsdc, selected: true, pullAmountUsdc: 0 });
    }
    return sources;
  }, [session.balances, session.discoveredAssets, session.isSampleWallet, vaultBalanceUsdc]);

  const targetUnits = units6(checkoutAmount);
  const destinationBps = quotes.destinationBps;
  const requiredConfidentialUnits = targetUnits !== null && destinationBps !== null ? grossUpForBps(targetUnits, destinationBps) : targetUnits;
  const requiredConfidentialUsdc = requiredConfidentialUnits === null ? 0 : Number(requiredConfidentialUnits) / 1_000_000;

  useEffect(() => {
    let cancelled = false;
    async function loadQuotes() {
      if (networkMode !== "testnet" || !targetUnits) {
        setQuotes({ destinationBps: null, sourceBps: {} });
        return;
      }
      setQuoteLoading(true);
      try {
        const destination = await fetchCctpFees(CCTP_STELLAR_DOMAIN, CCTP_EVM_TESTNET_ROUTES[destinationChain].domain);
        const standardDestination = destination.find((quote) => quote.finalityThreshold === 2000);
        if (!standardDestination) throw new Error("Circle did not return a Standard Transfer fee for the selected destination.");
        const externalSources = Array.from(new Set(scannedPockets.filter((item) => item.chainId === "base" || item.chainId === "arbitrum").map((item) => String(item.chainId))));
        const sourceEntries = await Promise.all(externalSources.map(async (chain) => {
          const source = await fetchCctpFees(CCTP_EVM_TESTNET_ROUTES[chain as "base" | "arbitrum"].domain, CCTP_STELLAR_DOMAIN);
          const standard = source.find((quote) => quote.finalityThreshold === 2000);
          if (!standard) throw new Error(`Circle did not return a Standard Transfer fee for ${chain}.`);
          return [chain, standard.minimumFeeBps] as const;
        }));
        if (!cancelled) setQuotes({ destinationBps: standardDestination.minimumFeeBps, sourceBps: Object.fromEntries(sourceEntries) });
      } catch (error) {
        if (!cancelled) setQuotes({ destinationBps: null, sourceBps: {}, error: error instanceof Error ? error.message : "CCTP fee quote unavailable." });
      } finally {
        if (!cancelled) setQuoteLoading(false);
      }
    }
    void loadQuotes();
    return () => { cancelled = true; };
  }, [destinationChain, networkMode, scannedPockets, targetUnits]);

  const dustSweepResult = useMemo(() => {
    const eligibleSources = scannedPockets
      .filter((source) => !disabledSourceIds.includes(source.id))
      .map((source) => ({ ...source, chainId: source.chainId ?? source.id }));
    return buildAdaptiveDustSweepPlan({
      sources: eligibleSources,
      requiredUnits: requiredConfidentialUnits,
      sourceFeesBps: quotes.sourceBps,
      priority: dustPreferences.fundingPriority,
      utilizationPercent: dustPreferences.utilizationPercent,
      adaptiveIncrease: dustPreferences.adaptiveIncrease,
    });
  }, [disabledSourceIds, dustPreferences, quotes.sourceBps, requiredConfidentialUnits, scannedPockets]);

  const computedSources = dustSweepResult.plan;
  const effectiveUtilizationPercent = dustSweepResult.effectiveUtilizationPercent;

  const plannedSourceDebit = computedSources.reduce((sum, source) => sum + source.amountUsdc, 0);
  const plannedSettlementAmount = computedSources.reduce((sum, source) => sum + source.netAmountUsdc, 0);
  const enoughBalance = computedSources.length > 0 && plannedSettlementAmount >= requiredConfidentialUsdc - 0.000001;
  const executable = networkMode === "testnet" && !session.isSampleWallet && Boolean(confidentialRuntime) && enoughBalance && addressLooksValid(merchantAddress) && !quoteLoading && destinationBps !== null;
  const needsVaultSetup = !confidentialRuntime;

  const handlePay = async (event: React.FormEvent) => {
    event.preventDefault();
    setPayError(null);
    if (networkMode === "simulator" || session.isSampleWallet) {
      setPayError("The Demo Simulator is isolated. No bridge, wallet authorization or balance deduction was performed.");
      return;
    }
    if (!confidentialRuntime) {
      setPayError("Open Vault and unlock the verified confidential identity before starting a private payment.");
      return;
    }
    if (!executable) {
      setPayError("The payment plan is incomplete. Confirm the merchant address, live CCTP fee quote and available sources.");
      return;
    }
    setPaying(true);
    setPayStep("Preparing exact funding plan…");
    try {
      for (const source of computedSources) {
        if (source.chainId !== "base" && source.chainId !== "arbitrum") continue;
        const receipt = await executeEvmToConfidentialVault({ sourceChain: source.chainId, amountUsdc: source.netAmountUsdc.toFixed(6), runtime: confidentialRuntime, onStep: setPayStep });
        setReceipts((current) => [...current, receipt]);
      }
      const receipt = await executeConfidentialToEvm({ destinationChain, merchantAddress: merchantAddress.trim(), amountUsdc: checkoutAmount, runtime: confidentialRuntime, onStep: setPayStep });
      setReceipts((current) => [...current, receipt]);
      setPayStep("Payment settled and destination receipt confirmed.");
      await onRefreshPortfolio?.();
    } catch (error) {
      setPayError(error instanceof Error ? error.message : "The payment stopped before settlement confirmation.");
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form onSubmit={handlePay} className="space-y-4 rounded-xl border border-sky-500/25 bg-[#111318] p-5 lg:col-span-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-300">Pay Privately</div><h2 className="mt-1 text-lg font-semibold text-white">Pay a merchant from your real balances</h2><p className="mt-1 text-xs leading-5 text-slate-400">Tacenda uses Stellar confidential settlement, then delivers native USDC to the merchant’s requested chain.</p></div>
          {!session.connected && <button type="button" onClick={onOpenWalletPicker} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 text-xs font-semibold text-sky-200"><Wallet className="h-3.5 w-3.5" />Connect wallet</button>}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-400">Merchant destination</label><div className="grid grid-cols-2 gap-2">{DESTINATIONS.map((chain) => <button key={chain} type="button" onClick={() => setDestinationChain(chain)} className={`min-h-[42px] rounded-lg border px-3 text-left text-xs font-semibold transition active:scale-[0.98] ${destinationChain === chain ? "border-sky-500/60 bg-sky-500/10 text-sky-200" : "border-white/[0.08] bg-[#090A0D] text-slate-400 hover:border-white/20"}`}>{CCTP_EVM_TESTNET_ROUTES[chain].label}<span className="mt-0.5 block text-[10px] font-normal text-slate-500">CCTP domain {CCTP_EVM_TESTNET_ROUTES[chain].domain}</span></button>)}</div></div>
          <div><label htmlFor="merchant-address" className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-400">Merchant address</label><input id="merchant-address" value={merchantAddress} onChange={(event) => setMerchantAddress(event.target.value)} placeholder="0x…" className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-2 font-mono text-xs text-white outline-none focus:border-sky-500/60" /><p className="mt-1 text-[10px] text-slate-500">Used exactly as entered; never replaced with your connected wallet.</p></div>
        </div>

        <div><label htmlFor="merchant-amount" className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-400">Amount to merchant (USDC)</label><input id="merchant-amount" type="text" inputMode="decimal" value={checkoutAmount} onChange={(event) => setCheckoutAmount(event.target.value)} className="min-h-[46px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-2 font-mono text-lg font-semibold tabular-nums text-white outline-none focus:border-sky-500/60" /></div>

          <div className="rounded-lg border border-white/[0.08] bg-[#090A0D] p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400"><Layers className="h-3.5 w-3.5 text-sky-400" />Funding sources</div><select value={dustPreferences.fundingPriority} onChange={(event) => setDustPreferences((current) => ({ ...current, fundingPriority: event.target.value as FundingPriority }))} aria-label="Funding priority" className="rounded-md border border-white/[0.1] bg-[#111318] px-2 py-1.5 text-[11px] text-slate-300 outline-none focus:border-sky-500/60"><option value="smallest">Smallest balances first</option><option value="largest">Largest balances first</option></select></div>
          {scannedPockets.length === 0 ? <p className="text-xs text-slate-500">Connect a live wallet and refresh balances to discover executable USDC sources.</p> : <div className="space-y-2">{scannedPockets.map((source) => { const disabled = disabledSourceIds.includes(source.id); const plan = computedSources.find((item) => item.id === source.id); return <button key={source.id} type="button" onClick={() => setDisabledSourceIds((current) => current.includes(source.id) ? current.filter((id) => id !== source.id) : [...current, source.id])} className={`flex min-h-[48px] w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition active:scale-[0.98] ${disabled ? "border-white/[0.05] bg-[#111318] opacity-50" : "border-sky-500/20 bg-sky-500/[0.04] hover:border-sky-500/45"}`}><ChainTokenBadge chainId={source.chainId ?? source.id} chainName={source.chain} symbol="USDC" /><span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium text-white">{source.label}</span><span className="block font-mono text-[11px] tabular-nums text-slate-400">Available ${source.balanceUsdc.toFixed(6)}{plan ? ` · plan $${plan.amountUsdc.toFixed(6)}` : ""}</span></span>{disabled ? <span className="text-[10px] text-slate-500">Excluded</span> : <Check className="h-4 w-4 shrink-0 text-sky-300" />}</button>; })}</div>}
          <div className="mt-3 grid gap-2 border-t border-white/[0.06] pt-3 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <label htmlFor="dust-utilization" className="text-[11px] font-medium text-slate-300">Dust-Sweep utilization ceiling</label>
              <p className="mt-0.5 text-[10px] leading-4 text-slate-500">Limits each selected source. Preferences persist in this browser.</p>
            </div>
            <select id="dust-utilization" value={dustPreferences.utilizationPercent} onChange={(event) => setDustPreferences((current) => ({ ...current, utilizationPercent: Number(event.target.value) }))} className="rounded-md border border-white/[0.1] bg-[#111318] px-2 py-1.5 text-[11px] text-slate-300 outline-none focus:border-sky-500/60">
              {[25, 50, 75, 100].map((percent) => <option key={percent} value={percent}>{percent}% of each source</option>)}
            </select>
            <label className="flex items-start gap-2 text-[11px] text-slate-400 sm:col-span-2">
              <input type="checkbox" checked={dustPreferences.adaptiveIncrease} onChange={(event) => setDustPreferences((current) => ({ ...current, adaptiveIncrease: event.target.checked }))} className="mt-0.5 accent-sky-400" />
              <span>Adaptive increase in 5-point steps when the strict ceiling cannot cover the requested amount (never above 100%).</span>
            </label>
            {effectiveUtilizationPercent > dustPreferences.utilizationPercent && <p className="text-[10px] text-amber-300 sm:col-span-2">Planner raised utilization to {effectiveUtilizationPercent}% to cover the requested amount.</p>}
          </div>
          <div className="mt-3 border-t border-white/[0.06] pt-3 text-xs">{quoteLoading ? <span className="text-slate-500">Loading the current Circle fee quote…</span> : destinationBps === null ? <span className="inline-flex items-center gap-1.5 text-amber-300"><ShieldAlert className="h-3.5 w-3.5" />{quotes.error || "A live CCTP fee quote is required before execution."}</span> : <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-slate-400">Required from confidential settlement</span><span className="font-mono font-semibold tabular-nums text-white">${requiredConfidentialUsdc.toFixed(6)} USDC <span className="text-[10px] font-normal text-slate-500">after {destinationBps / 100}% max fee</span></span></div>}</div>
        </div>

        <details className="group rounded-lg border border-white/[0.08] bg-[#090A0D] p-3"><summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-semibold text-slate-300"><span className="flex items-center gap-2"><Info className="h-3.5 w-3.5 text-slate-500" />Advanced route details</span><ChevronDown className="h-3.5 w-3.5 text-slate-500 transition group-open:rotate-180" /></summary><div className="mt-3 space-y-1.5 text-[11px] leading-5 text-slate-400"><p>External sources burn native USDC on Base or Arbitrum, wait for Circle attestation, forward to the verified Stellar account, and deposit into the confidential vault before settlement.</p><p>Final settlement burns public Stellar USDC and submits the attested mint on the merchant’s selected EVM chain. Every step is independently observable; timing and amounts can still correlate the graph.</p><p>The official passkey adapter is wired for Testnet account authorization and fee-only relaying. A newly deployed C address still requires the deployed confidential-token allowlist before this route can register or hold confidential USDC. Solana, BNB and USDT remain unsupported.</p></div></details>
        {payError && <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs leading-5 text-red-200">{payError}</div>}{payStep && <div role="status" className="rounded-lg border border-sky-500/20 bg-sky-500/[0.06] px-3 py-2 text-xs text-sky-200">{payStep}</div>}
        {needsVaultSetup && session.connected && (session.evmAddress || session.solanaAddress) && <div className="rounded-lg border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2 text-[11px] leading-5 text-amber-100/80">Your external wallet is connected for source balances. Set up the Stellar confidential signer before this route can request any payment authorization.</div>}
        <button type={needsVaultSetup ? "button" : "submit"} onClick={needsVaultSetup ? onOpenVault : undefined} disabled={paying || (!needsVaultSetup && !executable)} className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-3 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40">{paying ? "Waiting for wallet and chain confirmations…" : needsVaultSetup ? "Set up private payments" : "Review and pay privately"}<ArrowRight className="h-4 w-4" /></button>
      </form>

      <aside className="space-y-4 lg:col-span-5"><div className="rounded-xl border border-white/[0.08] bg-[#111318] p-5"><div className="flex items-center gap-2 text-sm font-semibold text-white"><ShieldCheck className="h-4 w-4 text-emerald-400" />What the merchant receives</div><div className="mt-3 space-y-2 text-xs text-slate-400"><div className="flex justify-between gap-3"><span>Amount</span><span className="font-mono tabular-nums text-white">${Number(checkoutAmount || 0).toFixed(6)} USDC</span></div><div className="flex justify-between gap-3"><span>Destination</span><span className="text-right text-slate-200">{CCTP_EVM_TESTNET_ROUTES[destinationChain].label}</span></div><div className="flex justify-between gap-3"><span>Settlement amount</span><span className="font-mono tabular-nums text-white">${plannedSettlementAmount.toFixed(6)} USDC</span></div><div className="flex justify-between gap-3"><span>Source debit</span><span className="font-mono tabular-nums text-white">${plannedSourceDebit.toFixed(6)} USDC</span></div></div><div className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/[0.05] p-3 text-[11px] leading-5 text-amber-100/80">Privacy is a graph-reduction property, not a promise of anonymity. Source burns, Stellar deposits/withdrawals, timing, amounts and destination minting remain public and may be correlated.</div></div><div className="rounded-xl border border-white/[0.08] bg-[#111318] p-5"><h2 className="text-sm font-semibold text-white">Payment evidence ({receipts.length})</h2>{receipts.length === 0 ? <p className="mt-3 rounded-lg border border-dashed border-white/[0.08] bg-[#090A0D] p-4 text-xs leading-5 text-slate-500">Confirmed source, Stellar and destination hashes will appear here after the wallet-authorized route completes.</p> : <div className="mt-3 space-y-2">{receipts.map((receipt, index) => <div key={`${receipt.sourceTxHash}-${index}`} className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] p-3 text-[11px]"><div className="flex items-center justify-between gap-2"><span className="font-medium text-emerald-200">{receipt.stage === "shielded" ? "Funded and shielded" : "Settled to merchant"}</span><span className="font-mono text-white">{receipt.amountUsdc} USDC</span></div><div className="mt-2 space-y-1 font-mono text-slate-400"><a href={receipt.sourceExplorerUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-white">Source {receipt.sourceTxHash.slice(0, 12)}… <ExternalLink className="h-3 w-3" /></a>{receipt.destinationExplorerUrl && <a href={receipt.destinationExplorerUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-white">Destination {receipt.destinationTxHash?.slice(0, 12)}… <ExternalLink className="h-3 w-3" /></a>}</div></div>)}</div>}</div></aside>
    </div>
  );
}
