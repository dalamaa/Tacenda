"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  ClipboardPaste,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Target,
  Wallet,
} from "lucide-react";
import {
  BurnerPaymentReceipt,
  NetworkMode,
  PocketSource,
  SettlementRail,
  WalletSession,
} from "@/lib/types";
import {
  DEPLOYER_SPONSOR_ADDRESS,
  executePrivateCheckout,
} from "@/lib/stellar";
import { ChainTokenBadge } from "@/components/ChainTokenBadge";
import { getDiscoveredAssetUsdValue } from "@/lib/walletPersistence";

interface SpendPrivatelyTabProps {
  vaultBalanceUsdc: number;
  session: WalletSession;
  onOpenWalletPicker: () => void;
  onBurnerPaid: (stellarUsedUsdc: number, receipt: BurnerPaymentReceipt) => void;
  receipts: BurnerPaymentReceipt[];
  networkMode: NetworkMode;
  onRefreshPortfolio?: () => Promise<void>;
}

const DESTINATION_CHAINS: {
  id: SettlementRail;
  label: string;
  placeholder: string;
  defaultAddress: string;
}[] = [
  {
    id: "stellar",
    label: "Stellar Testnet",
    placeholder: "Enter Stellar address (G...)",
    defaultAddress: DEPLOYER_SPONSOR_ADDRESS,
  },
  {
    id: "solana",
    label: "Solana Devnet",
    placeholder: "Enter Solana address (e.g. 7xKXtg2CW87d97...)",
    defaultAddress: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
  },
  {
    id: "base",
    label: "Base Sepolia",
    placeholder: "Enter Base address (0x...)",
    defaultAddress: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
  },
  {
    id: "arbitrum",
    label: "Arbitrum Sepolia",
    placeholder: "Enter Arbitrum address (0x...)",
    defaultAddress: "0xAb5801a7D398351b8bE11C439e05C5B3259aeC9B",
  },
  {
    id: "bnb",
    label: "BNB Testnet",
    placeholder: "Enter BEP-20 address (0x...)",
    defaultAddress: "0x8Ba1f109551bD432803012645Ac136ddd64DBA72",
  },
];

export function SpendPrivatelyTab({
  vaultBalanceUsdc,
  session,
  onOpenWalletPicker,
  onBurnerPaid,
  receipts,
  networkMode,
  onRefreshPortfolio,
}: SpendPrivatelyTabProps) {
  const [destinationChain, setDestinationChain] =
    useState<SettlementRail>("stellar");
  const [merchantAddress, setMerchantAddress] = useState(
    DESTINATION_CHAINS[0].defaultAddress
  );
  const [checkoutAmount, setCheckoutAmount] = useState("5.00");

  // Routing Mode: Auto-Combine (default) vs Single-Chain (intentional pick)
  const [routingMode, setRoutingMode] = useState<
    "auto-combine" | "single-chain"
  >("auto-combine");
  const [singleChainSource, setSingleChainSource] =
    useState<PocketSource["id"]>("solana");
  const [disabledSourceIds, setDisabledSourceIds] = useState<string[]>([]);

  // Private Memo for Audit (never shared on-chain with the merchant)
  const [privateMemo, setPrivateMemo] = useState("");

  const [paying, setPaying] = useState(false);
  const [payStepLabel, setPayStepLabel] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [fundingXlm, setFundingXlm] = useState(false);
  const [friendbotMessage, setFriendbotMessage] = useState<string | null>(null);

  // Read-only Fragmented Balance Scanner (wallet untouched until checkout)
  const scannedPockets: PocketSource[] = useMemo(() => {
    const hasDiscovered =
      session.connected &&
      !session.isSampleWallet &&
      Array.isArray(session.discoveredAssets) &&
      session.discoveredAssets.length > 0;

    if (hasDiscovered && session.discoveredAssets) {
      const seenContracts = new Set<string>();
      const seenAmounts = new Set<string>();
      const dedupedAssets = session.discoveredAssets.filter((asset) => {
        const contractKey = asset.contractAddress
          ? `${asset.chainId}-${asset.contractAddress.toLowerCase()}`
          : null;
        const amountKey = `${asset.chainId}-${asset.symbol.toUpperCase()}-${Number(
          asset.balance
        ).toFixed(2)}`;
        if (
          (contractKey && seenContracts.has(contractKey)) ||
          seenAmounts.has(amountKey)
        ) {
          return false;
        }
        if (contractKey) seenContracts.add(contractKey);
        seenAmounts.add(amountKey);
        return true;
      });

      const dynamicPockets: PocketSource[] = dedupedAssets.map(
        (asset, idx) => ({
          id: `${asset.chainId}-${asset.symbol}-${idx}`,
          chainId: asset.chainId,
          symbol: asset.symbol,
          label: `${asset.chainLabel} ${asset.symbol}`,
          chain: asset.chainLabel,
          balanceUsdc: getDiscoveredAssetUsdValue(asset),
          assetBalance: asset.balance,
          selected: false,
          pullAmountUsdc: 0,
        })
      );
      if (vaultBalanceUsdc > 0) {
        dynamicPockets.push({
          id: "stellar-vault",
          chainId: "stellar",
          symbol: "USDC",
          label: "Stellar Confidential Vault",
          chain: "Shielded Balance",
          balanceUsdc: vaultBalanceUsdc,
          assetBalance: vaultBalanceUsdc,
          selected: false,
          pullAmountUsdc: 0,
        });
      }
      return dynamicPockets;
    }

    if (session.connected && !session.isSampleWallet && networkMode === "testnet") {
      const pockets: PocketSource[] = [
        {
          id: "stellar-vault",
          chainId: "stellar",
          symbol: "USDC",
          label: "Stellar Confidential Vault",
          chain: "Shielded Balance",
          balanceUsdc: vaultBalanceUsdc,
          assetBalance: vaultBalanceUsdc,
          selected: false,
          pullAmountUsdc: 0,
        },
      ];
      if (session.smartAccountAddress?.startsWith("G")) {
        pockets.push({
          id: "stellar-xlm",
          chainId: "stellar",
          symbol: "XLM",
          label: "Stellar Testnet XLM",
          chain: "Stellar Testnet",
          balanceUsdc: 0,
          assetBalance: 0,
          selected: false,
          pullAmountUsdc: 0,
        });
      }
      return pockets;
    }

    const useSampleOrConnected =
      session.connected && (session.isSampleWallet || networkMode === "testnet");
    const bal = useSampleOrConnected ? session.balances : undefined;

    return [
      {
        id: "solana",
        chainId: "solana",
        symbol: "USDC",
        label: "Solana Devnet USDC",
        chain: "Phantom / Devnet",
        balanceUsdc: bal ? bal.solana : 3.0,
        assetBalance: bal ? bal.solana : 3.0,
        selected: false,
        pullAmountUsdc: 0,
      },
      {
        id: "base",
        chainId: "base",
        symbol: "USDC",
        label: "Base Sepolia USDC",
        chain: "Circle CCTP",
        balanceUsdc: bal ? bal.base : 18.5,
        assetBalance: bal ? bal.base : 18.5,
        selected: false,
        pullAmountUsdc: 0,
      },
      {
        id: "arbitrum",
        chainId: "arbitrum",
        symbol: "USDC",
        label: "Arbitrum Sepolia USDC",
        chain: "Circle CCTP",
        balanceUsdc: bal ? bal.arbitrum : 24.0,
        assetBalance: bal ? bal.arbitrum : 24.0,
        selected: false,
        pullAmountUsdc: 0,
      },
      {
        id: "bnb",
        chainId: "bnb",
        symbol: "USDC",
        label: "BNB Testnet USDC",
        chain: "BNB Chain",
        balanceUsdc: bal ? bal.bnb : 8.0,
        assetBalance: bal ? bal.bnb : 8.0,
        selected: false,
        pullAmountUsdc: 0,
      },
      {
        id: "stellar-vault",
        chainId: "stellar",
        symbol: "USDC",
        label: "Stellar Confidential Vault",
        chain: "Shielded Balance",
        balanceUsdc: vaultBalanceUsdc,
        assetBalance: vaultBalanceUsdc,
        selected: false,
        pullAmountUsdc: 0,
      },
    ];
  }, [
    networkMode,
    session.balances,
    session.connected,
    session.discoveredAssets,
    session.isSampleWallet,
    vaultBalanceUsdc,
  ]);

  const targetAmount = useMemo(() => {
    const v = parseFloat(checkoutAmount);
    return isNaN(v) || v < 0 ? 0 : v;
  }, [checkoutAmount]);

  const spendablePockets = useMemo(
    () =>
      scannedPockets.filter(
        (p) => (p.symbol || "USDC").toUpperCase() !== "XLM" && p.balanceUsdc > 0
      ),
    [scannedPockets]
  );

  useEffect(() => {
    if (!spendablePockets.some((p) => p.id === singleChainSource)) {
      setSingleChainSource(spendablePockets[0]?.id || "");
    }
  }, [singleChainSource, spendablePockets]);

  // Compute exact split automatically based on routing mode
  const computedSources = useMemo(() => {
    if (targetAmount <= 0) return [];

    if (routingMode === "single-chain") {
      const chosen = spendablePockets.find(
        (p) => p.id === singleChainSource && !disabledSourceIds.includes(p.id)
      );
      if (!chosen || chosen.balanceUsdc < targetAmount) return [];
      return [
        {
          id: chosen.id,
          chainId: chosen.chainId,
          symbol: chosen.symbol,
          label: chosen.label,
          amountUsdc: Number(targetAmount.toFixed(2)),
        },
      ];
    }

    // Dust-sweep: smallest fragments first, while honoring source toggles.
    let remaining = targetAmount;
    const plan: {
      id: PocketSource["id"];
      chainId?: string | number;
      symbol?: string;
      label: string;
      amountUsdc: number;
    }[] = [];

    const sortedSources = spendablePockets
      .filter((p) => !disabledSourceIds.includes(p.id))
      .sort((a, b) => a.balanceUsdc - b.balanceUsdc);

    for (const pocket of sortedSources) {
      if (remaining <= 0) break;
      if (pocket.balanceUsdc <= 0) continue;
      const take = Math.min(pocket.balanceUsdc, remaining);
      if (take > 0) {
        plan.push({
          id: pocket.id,
          chainId: pocket.chainId,
          symbol: pocket.symbol,
          label: pocket.label,
          amountUsdc: Number(take.toFixed(2)),
        });
        remaining = Number((remaining - take).toFixed(2));
      }
    }
    return remaining <= 0.001 ? plan : [];
  }, [disabledSourceIds, routingMode, scannedPockets, singleChainSource, spendablePockets, targetAmount]);

  const totalUnifiedBalance = useMemo(
    () => scannedPockets.reduce((sum, p) => sum + p.balanceUsdc, 0),
    [scannedPockets]
  );

  const canSettle =
    computedSources.length > 0 &&
    targetAmount > 0 &&
    merchantAddress.trim().length > 0 &&
    (session.connected || networkMode === "simulator");

  const activeDestConfig =
    DESTINATION_CHAINS.find((c) => c.id === destinationChain) ??
    DESTINATION_CHAINS[0];

  const handleSelectChain = (chainId: SettlementRail) => {
    setDestinationChain(chainId);
    const next = DESTINATION_CHAINS.find((c) => c.id === chainId);
    if (next) setMerchantAddress(next.defaultAddress);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text?.trim()) setMerchantAddress(text.trim());
    } catch {
      // Clipboard API may be blocked in non-HTTPS or denied permissions
    }
  };

  const connectedStellarAddress = session.smartAccountAddress?.startsWith("G")
    ? session.smartAccountAddress
    : null;
  const xlmPocket = scannedPockets.find(
    (p) => (p.symbol || "").toUpperCase() === "XLM"
  );
  const canRequestXlm = Boolean(connectedStellarAddress && (xlmPocket?.assetBalance ?? 0) <= 0);

  const handleGetFreeXlm = async () => {
    if (!connectedStellarAddress) return;
    setFundingXlm(true);
    setFriendbotMessage(null);
    try {
      const res = await fetch(
        `https://friendbot.stellar.org?addr=${encodeURIComponent(connectedStellarAddress)}`
      );
      if (!res.ok) throw new Error("Friendbot could not fund this Stellar address.");
      setFriendbotMessage("Funded with Testnet XLM. Refreshing the scanner…");
      await onRefreshPortfolio?.();
      setFriendbotMessage("Testnet XLM added to the connected Stellar address.");
    } catch (err) {
      setFriendbotMessage(
        err instanceof Error ? err.message : "Friendbot request failed."
      );
    } finally {
      setFundingXlm(false);
    }
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSettle) return;

    setPaying(true);
    setPayError(null);
    try {
      setPayStepLabel("Step 1/2: Submitting real Stellar Testnet shield tx…");
      const receipt = await executePrivateCheckout({
        merchantAddress: merchantAddress.trim(),
        destinationChain,
        totalUsdc: targetAmount,
        sources: computedSources.map((s) => ({
          id: s.id,
          chainId: s.chainId,
          symbol: s.symbol,
          label: s.label,
          amountUsdc: s.amountUsdc,
        })),
        privateMemo: privateMemo.trim() || "Private Payment",
        memoHashSeed: JSON.stringify({
          memo: privateMemo.trim() || "Private Payment",
          receiptCount: receipts.length,
          merchant: merchantAddress.trim(),
          destinationChain,
          amount: targetAmount,
          sources: computedSources.map((source) => [source.id, source.amountUsdc]),
        }),
      });

      setPayStepLabel(
        `Step 2/2: Submitting real Ephemeral Burner tx → ${activeDestConfig.label}…`
      );

      const stellarUsed = computedSources
        .filter((s) => s.label.toLowerCase().includes("confidential vault"))
        .reduce((sum, s) => sum + s.amountUsdc, 0);

      onBurnerPaid(stellarUsed, receipt);
    } catch (err) {
      setPayError(err instanceof Error ? err.message : "Burner checkout failed");
    } finally {
      setPaying(false);
      setPayStepLabel(null);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Vendor Checkout + Fragmented Balance Scanner + 2-Step Routing */}
      <div className="lg:col-span-7">
        <form
          onSubmit={handlePay}
          className="rounded-xl border border-white/[0.08] bg-[#111318] p-5"
        >
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Shop &amp; Online Checkout (Identity Separation)
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Your wallet stays untouched until checkout. The relayer anchors
                the exact amount on Stellar Testnet with hash-only memos, then
                exits from a single-use Ephemeral Burner.
              </p>
            </div>
            {!session.connected && (
              <button
                type="button"
                onClick={onOpenWalletPicker}
                className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-sky-500/20"
              >
                <Wallet className="h-3.5 w-3.5" />
                Connect Wallet
              </button>
            )}
          </div>

          {/* Read-Only Fragmented Balance Scanner */}
          <div className="mb-5 rounded-lg border border-white/[0.08] bg-[#090A0D] p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Fragmented Balance Scanner (Read-Only)
                </span>
                {routingMode === "auto-combine" && (
                  <span className="ml-2 text-[10px] text-sky-300">
                    Dust-sweep · smallest first
                  </span>
                )}
              </div>
              <span className="font-mono text-xs font-semibold tabular-nums text-emerald-400">
                Total: ${totalUnifiedBalance.toFixed(2)} USD
              </span>
            </div>
            {session.connected || networkMode === "simulator" ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {scannedPockets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={!spendablePockets.some((source) => source.id === p.id)}
                    aria-pressed={!disabledSourceIds.includes(p.id)}
                    onClick={() => {
                      if (!spendablePockets.some((source) => source.id === p.id)) return;
                      setDisabledSourceIds((current) =>
                        current.includes(p.id)
                          ? current.filter((id) => id !== p.id)
                          : [...current, p.id]
                      );
                    }}
                    className={`flex items-center gap-2.5 rounded-md border px-2.5 py-2 text-left transition active:scale-[0.98] ${
                      (p.symbol || "USDC").toUpperCase() === "XLM"
                        ? "cursor-default border-white/[0.06] bg-[#111318]"
                        : disabledSourceIds.includes(p.id)
                        ? "border-white/[0.05] bg-[#0d0f13] opacity-55"
                        : "border-sky-500/30 bg-sky-500/[0.06] hover:border-sky-500/55"
                    }`}
                  >
                    <ChainTokenBadge
                      chainId={p.chainId ?? p.id}
                      chainName={p.chain || p.label}
                      symbol={p.symbol ?? "USDC"}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[10px] text-slate-400">
                        {p.label.replace(" Confidential", "")}
                      </div>
                      <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-white">
                        {(p.symbol || "USDC").toUpperCase() === "XLM"
                          ? `${(p.assetBalance ?? 0).toFixed(2)} XLM`
                          : `$${p.balanceUsdc.toFixed(2)}`}
                      </div>
                    </div>
                    {(p.symbol || "USDC").toUpperCase() === "XLM" ? (
                      <span className="text-[10px] text-slate-500">Native</span>
                    ) : (
                      <Check
                        className={`h-3.5 w-3.5 shrink-0 ${
                          disabledSourceIds.includes(p.id)
                            ? "text-slate-600"
                            : "text-sky-300"
                        }`}
                      />
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500">
                Connect a wallet or switch to Demo Simulator to scan multi-chain
                USDC balances.
              </div>
            )}
            {canRequestXlm && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-500/20 bg-amber-500/[0.05] px-3 py-2">
                <div className="text-[11px] text-amber-200/80">
                  This Stellar address has no XLM for Testnet fees.
                </div>
                <button
                  type="button"
                  onClick={handleGetFreeXlm}
                  disabled={fundingXlm}
                  className="rounded-md border border-amber-400/30 bg-amber-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-400/20 disabled:cursor-wait disabled:opacity-60"
                >
                  {fundingXlm ? "Requesting…" : "Get Free Testnet XLM"}
                </button>
              </div>
            )}
            {friendbotMessage && (
              <p className="mt-2 text-[11px] text-slate-400" role="status">
                {friendbotMessage}
              </p>
            )}
          </div>

          {/* Reason for Payment (Private Memo for Audit) */}
          <div className="mb-5 rounded-lg border border-emerald-500/20 bg-[#090A0D] p-3.5">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="private-audit-memo"
                className="text-[11px] font-medium uppercase tracking-wider text-slate-300"
              >
                Reason for Payment (Private Memo for Audit)
              </label>
              <span className="rounded border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                Private • Not Shared On-Chain
              </span>
            </div>
            <input
              id="private-audit-memo"
              type="text"
              value={privateMemo}
              onChange={(e) => setPrivateMemo(e.target.value)}
              placeholder='e.g. "Design contractor payout", "Cloud hosting", "Family support"'
              className="min-h-[40px] w-full rounded-lg border border-white/[0.1] bg-[#111318] px-3 py-2 text-xs text-white outline-none focus:border-emerald-500/60"
            />
            <p className="mt-1.5 text-[11px] text-slate-400">
              Stored privately in your{" "}
              <span className="text-slate-200">Privacy Audit Receipt</span> and{" "}
              <span className="text-slate-200">Auditor View Key</span> — never
              broadcast on-chain or shared with the merchant.
            </p>
          </div>

          {/* Merchant Destination Network Selector */}
          <div className="mb-4">
            <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Merchant Destination Network
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {DESTINATION_CHAINS.map((chain) => (
                <button
                  key={chain.id}
                  type="button"
                  onClick={() => handleSelectChain(chain.id)}
                  className={`min-h-[40px] rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    destinationChain === chain.id
                      ? "border-sky-500/60 bg-sky-500/15 text-sky-200"
                      : "border-white/[0.08] bg-[#090A0D] text-slate-400 hover:border-white/20 hover:text-white"
                  }`}
                >
                  {chain.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Merchant {activeDestConfig.label} Address
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={merchantAddress}
                  onChange={(e) => setMerchantAddress(e.target.value)}
                  placeholder={activeDestConfig.placeholder}
                  className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-2 font-mono text-xs text-white outline-none focus:border-sky-500/60"
                />
                <button
                  type="button"
                  onClick={handlePaste}
                  className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#181B22] px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
                  title="Paste merchant address from clipboard"
                >
                  <ClipboardPaste className="h-3.5 w-3.5 text-sky-400" />
                  Paste
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Amount (USDC)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={checkoutAmount}
                onChange={(e) => setCheckoutAmount(e.target.value)}
                className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-2 font-mono text-sm font-semibold tabular-nums text-white outline-none focus:border-sky-500/60"
              />
            </div>
          </div>

          {/* Routing Mode Toggle right below payment amount */}
          <div className="mt-4 rounded-lg border border-white/[0.08] bg-[#090A0D] p-3.5">
            <div className="mb-2.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Funding Routing Mode
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setRoutingMode("auto-combine")}
                className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition ${
                  routingMode === "auto-combine"
                    ? "border-sky-500/60 bg-sky-500/10"
                    : "border-white/[0.08] bg-[#111318] hover:border-white/20"
                }`}
              >
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <div>
                  <div className="text-xs font-semibold text-white">
                    Auto-Combine Balances
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Automatically splits across chains to cover exact amount
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRoutingMode("single-chain")}
                className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition ${
                  routingMode === "single-chain"
                    ? "border-sky-500/60 bg-sky-500/10"
                    : "border-white/[0.08] bg-[#111318] hover:border-white/20"
                }`}
              >
                <Target className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <div>
                  <div className="text-xs font-semibold text-white">
                    Single-Chain Mode
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Pull 100% from one intentional source chain
                  </div>
                </div>
              </button>
            </div>

            {routingMode === "single-chain" && (
              <div className="mt-3">
                <label className="mb-1.5 block text-[11px] text-slate-400">
                  Select Source Chain (100% of ${targetAmount.toFixed(2)} USDC)
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {spendablePockets.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSingleChainSource(p.id)}
                      className={`rounded-md border px-2 py-1.5 text-left text-[11px] transition ${
                        singleChainSource === p.id
                          ? "border-emerald-500/60 bg-emerald-500/15 text-white"
                          : "border-white/[0.08] bg-[#111318] text-slate-400 hover:border-white/20"
                      }`}
                    >
                      <div className="truncate font-medium">
                        {p.label.split(" ")[0]}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        ${p.balanceUsdc.toFixed(2)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Computed Split Preview */}
            <div className="mt-3 border-t border-white/[0.06] pt-2.5 text-xs">
              {computedSources.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2 text-emerald-400">
                  <span className="text-[11px] text-slate-400">
                    Exact 2-Step Route:
                  </span>
                  <span className="font-mono text-[11px]">
                    {computedSources
                      .map((s) => `$${s.amountUsdc.toFixed(2)} ${s.label}`)
                      .join(" + ")}{" "}
                    → private_shield → Burner → {activeDestConfig.label}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-[11px] text-amber-300">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                  Insufficient balance in selected mode for $
                  {targetAmount.toFixed(2)} USDC.
                </div>
              )}
            </div>
          </div>

          {payError && (
            <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {payError}
            </div>
          )}

          <button
            type="submit"
            disabled={!canSettle || paying}
            className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Flame className="h-4 w-4" />
            {paying
              ? payStepLabel || "Processing 2-Step Shielded Checkout…"
              : !session.connected && networkMode === "testnet"
              ? "Connect Wallet to Pay on Live Testnet"
              : `Shield & Pay $${targetAmount.toFixed(2)} via Ephemeral Burner`}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>

      {/* Right: Privacy Audit Receipt */}
      <div className="lg:col-span-5">
        <div className="rounded-xl border border-white/[0.08] bg-[#111318] p-5">
          <h2 className="mb-3 text-sm font-semibold text-white">
            Privacy Audit Receipt ({receipts.length})
          </h2>
          {receipts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-white/[0.08] bg-[#090A0D] p-6 text-center text-xs text-slate-500">
              Execute a checkout on the left to run the 2-step shielded flow
              and generate a{" "}
              <strong className="text-slate-300">Privacy Audit Receipt</strong>.
            </div>
          ) : (
            <div className="space-y-4">
              {receipts.map((r, idx) => (
                <div
                  key={idx}
                  className="space-y-3 rounded-xl border border-emerald-500/25 bg-[#090A0D] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                      <ShieldCheck className="h-4 w-4" />
                      {r.privateMemo}
                    </span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-white">
                      ${r.totalUsdc.toFixed(2)} USDC
                    </span>
                  </div>

                  {/* Merchant View */}
                  <div className="rounded-lg border border-white/[0.08] bg-[#111318] p-3">
                    <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                      <Eye className="h-3.5 w-3.5" />
                      Merchant View (Public On-Chain)
                    </div>
                    <div className="space-y-1 font-mono text-[11px] text-slate-300">
                      <div className="truncate">
                        Sender: {r.burnerAddress} (1-time burner)
                      </div>
                      <div>
                        Remaining Burner Balance: $0.00 {r.settlementAsset || "USDC"}
                      </div>
                      <div>Prior Tx History: 0 transactions</div>
                      <div className="text-slate-400">
                        Reason / Identity On-Chain: None (Private)
                      </div>
                    </div>
                  </div>

                  {/* Protected Private Data */}
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.05] p-3">
                    <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                      <EyeOff className="h-3.5 w-3.5" />
                      Protected Private Data (Unlinked)
                    </div>
                    <ul className="space-y-1 text-[11px] text-slate-300">
                      <li>
                        • Audit Memo (View Key only):{" "}
                        <span className="font-medium text-white">
                          {r.privateMemo}
                        </span>
                      </li>
                      <li>• Main Stellar &amp; EVM/Solana wallets: Hidden</li>
                      <li>
                        • Total shielded vault balance: Hidden (••••••)
                      </li>
                      <li>• Client income &amp; invoice history: Unlinkable</li>
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-mono text-[11px]">
                    {r.inboundShieldExplorerUrl && (
                      <a
                        href={r.inboundShieldExplorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-sky-400 hover:underline"
                      >
                        1. Shield Tx
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <a
                      href={r.stellarExplorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                    >
                      2. Burner Tx
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <a
                      href={r.outboundExplorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-slate-300 hover:underline"
                    >
                      {r.outboundLabel || `${r.destinationChain.toUpperCase()} Receipt`}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-2 text-[10px] text-slate-500">
                    {r.ledger ? <span>Ledger #{r.ledger.toLocaleString()}</span> : null}
                    {r.settlementAsset ? <span>• Settled in {r.settlementAsset}</span> : null}
                    {r.destinationChain !== "stellar" && (
                      <span>• Bridge leg is verified on Stellar Testnet</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
