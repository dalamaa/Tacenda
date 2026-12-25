"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  Flame,
  ShieldAlert,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  BurnerPaymentReceipt,
  NetworkMode,
  PocketSource,
  SettlementRail,
} from "@/lib/types";
import { executeBurnerPay } from "@/lib/stellar";

interface SpendPrivatelyTabProps {
  vaultBalanceUsdc: number;
  evmAddress: string | null;
  onConnectEvm: () => void;
  onBurnerPaid: (stellarUsedUsdc: number, receipt: BurnerPaymentReceipt) => void;
  receipts: BurnerPaymentReceipt[];
  networkMode: NetworkMode;
}

const DESTINATION_CHAINS: {
  id: SettlementRail;
  label: string;
  placeholder: string;
  defaultAddress: string;
}[] = [
  {
    id: "solana",
    label: "Solana",
    placeholder: "Enter Solana address (e.g. 7xKXtg2CW87d97...)",
    defaultAddress: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
  },
  {
    id: "bnb",
    label: "BNB Chain",
    placeholder: "Enter BEP-20 address (0x...)",
    defaultAddress: "0x8Ba1f109551bD432803012645Ac136ddd64DBA72",
  },
  {
    id: "base",
    label: "Base",
    placeholder: "Enter Base address (0x...)",
    defaultAddress: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
  },
  {
    id: "arbitrum",
    label: "Arbitrum",
    placeholder: "Enter Arbitrum address (0x...)",
    defaultAddress: "0xAb5801a7D398351b8bE11C439e05C5B3259aeC9B",
  },
  {
    id: "stellar",
    label: "Stellar",
    placeholder: "Enter Stellar address (G...)",
    defaultAddress: "GDMERCHANT7X4K2P9Q8R5T6V3W2Y1Z4A5B6C7D8E9F0STELLAR",
  },
];

export function SpendPrivatelyTab({
  vaultBalanceUsdc,
  evmAddress,
  onConnectEvm,
  onBurnerPaid,
  receipts,
  networkMode,
}: SpendPrivatelyTabProps) {
  const [destinationChain, setDestinationChain] =
    useState<SettlementRail>("solana");
  const [merchantAddress, setMerchantAddress] = useState(
    DESTINATION_CHAINS[0].defaultAddress
  );
  const [checkoutAmount, setCheckoutAmount] = useState("15.00");
  const [paying, setPaying] = useState(false);

  const [pockets, setPockets] = useState<PocketSource[]>([
    {
      id: "base",
      label: "Base Sepolia USDC",
      chain: "Circle CCTP → Burner",
      balanceUsdc: 18.5,
      selected: true,
      pullAmountUsdc: 3.0,
    },
    {
      id: "arbitrum",
      label: "Arbitrum Sepolia USDC",
      chain: "Circle CCTP → Burner",
      balanceUsdc: 24.0,
      selected: true,
      pullAmountUsdc: 6.0,
    },
    {
      id: "solana",
      label: "Solana USDC",
      chain: "CCTP / Intent → Burner",
      balanceUsdc: 12.0,
      selected: false,
      pullAmountUsdc: 0,
    },
    {
      id: "stellar",
      label: "Stellar Confidential Vault",
      chain: "Private Shielded Balance",
      balanceUsdc: vaultBalanceUsdc,
      selected: true,
      pullAmountUsdc: 6.0,
    },
  ]);

  const activeDestConfig =
    DESTINATION_CHAINS.find((c) => c.id === destinationChain) ??
    DESTINATION_CHAINS[0];

  const targetAmount = useMemo(() => {
    const v = parseFloat(checkoutAmount);
    return isNaN(v) || v < 0 ? 0 : v;
  }, [checkoutAmount]);

  const totalSelected = useMemo(
    () =>
      pockets
        .filter((p) => p.selected)
        .reduce((sum, p) => sum + (p.pullAmountUsdc || 0), 0),
    [pockets]
  );

  const isExactMatch =
    targetAmount > 0 && Math.abs(totalSelected - targetAmount) < 0.001;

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

  const handleAutoFillExact = () => {
    let remaining = targetAmount;
    setPockets((prev) =>
      prev.map((pocket) => {
        const avail =
          pocket.id === "stellar" ? vaultBalanceUsdc : pocket.balanceUsdc;
        if (remaining <= 0) {
          return { ...pocket, selected: false, pullAmountUsdc: 0 };
        }
        const take = Math.min(avail, remaining);
        remaining = Math.max(0, Number((remaining - take).toFixed(2)));
        return {
          ...pocket,
          selected: take > 0,
          pullAmountUsdc: Number(take.toFixed(2)),
        };
      })
    );
  };

  const togglePocket = (id: PocketSource["id"]) => {
    setPockets((prev) =>
      prev.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p))
    );
  };

  const updatePullAmount = (id: PocketSource["id"], val: string) => {
    const num = parseFloat(val);
    setPockets((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, pullAmountUsdc: isNaN(num) || num < 0 ? 0 : num }
          : p
      )
    );
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isExactMatch || !merchantAddress.trim()) return;

    setPaying(true);
    try {
      await new Promise((r) => setTimeout(r, 700));
      const activeSources = pockets
        .filter((p) => p.selected && p.pullAmountUsdc > 0)
        .map((p) => ({ label: p.label, amountUsdc: p.pullAmountUsdc }));

      const stellarUsed =
        pockets.find((p) => p.id === "stellar" && p.selected)
          ?.pullAmountUsdc ?? 0;

      const receipt = await executeBurnerPay({
        merchantAddress: merchantAddress.trim(),
        destinationChain,
        totalUsdc: targetAmount,
        sources: activeSources,
        nonce: receipts.length + 101,
      });

      onBurnerPaid(stellarUsed, receipt);
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Any-Chain Merchant Checkout + Multi-Chain Pocket Selector */}
      <div className="lg:col-span-7">
        <form
          onSubmit={handlePay}
          className="rounded-xl border border-white/[0.08] bg-[#111318] p-5"
        >
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Any-Chain Burner Checkout
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Route funds through a gas-sponsored Ephemeral Burner Smart
                Account + CCTP/intent settlement with zero link to your primary
                vault.
              </p>
            </div>
            {evmAddress ? (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#090A0D] px-2.5 py-1 font-mono text-[11px] text-slate-300">
                <Wallet className="h-3 w-3 text-sky-400" />
                {evmAddress.slice(0, 6)}…{evmAddress.slice(-4)}
              </span>
            ) : (
              <button
                type="button"
                onClick={onConnectEvm}
                className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-sky-500/20"
              >
                <Wallet className="h-3.5 w-3.5" />
                Connect EVM (0x…)
              </button>
            )}
          </div>

          {/* Merchant Destination Network Selector */}
          <div className="mb-4">
            <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Merchant Destination Network
            </label>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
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
                Checkout (USDC)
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

          {/* Multi-Chain Pocket Selector */}
          <div className="mt-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Fragmented Source Pockets
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleAutoFillExact}
                  className="inline-flex items-center gap-1 rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-1 text-[11px] font-medium text-sky-300 transition hover:bg-sky-500/20"
                >
                  <Sparkles className="h-3 w-3" />
                  Auto-Fill Exact Amount
                </button>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isExactMatch ? "text-emerald-400" : "text-amber-300"
                  }`}
                >
                  ${totalSelected.toFixed(2)} / ${targetAmount.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {pockets.map((pocket) => {
                const avail =
                  pocket.id === "stellar"
                    ? vaultBalanceUsdc
                    : pocket.balanceUsdc;
                return (
                  <div
                    key={pocket.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 transition ${
                      pocket.selected
                        ? "border-sky-500/40 bg-[#090A0D]"
                        : "border-white/[0.06] bg-[#090A0D]/50 opacity-60"
                    }`}
                  >
                    <label className="flex min-h-[36px] cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={pocket.selected}
                        onChange={() => togglePocket(pocket.id)}
                        className="h-4 w-4 rounded border-white/20 bg-transparent accent-sky-500"
                      />
                      <div>
                        <div className="text-xs font-medium text-white">
                          {pocket.label}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {pocket.chain} • Avail:{" "}
                          <span className="font-mono tabular-nums text-slate-300">
                            ${avail.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </label>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500">Pull</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max={avail}
                        disabled={!pocket.selected}
                        value={pocket.pullAmountUsdc}
                        onChange={(e) =>
                          updatePullAmount(pocket.id, e.target.value)
                        }
                        className="min-h-[36px] w-24 rounded-md border border-white/[0.1] bg-[#111318] px-2.5 py-1 text-right font-mono text-xs tabular-nums text-white outline-none focus:border-sky-500/60 disabled:opacity-40"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {!isExactMatch && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              Selected pocket pulls (${totalSelected.toFixed(2)}) must equal
              checkout amount (${targetAmount.toFixed(2)}).
            </div>
          )}

          <button
            type="submit"
            disabled={!isExactMatch || paying}
            className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Flame className="h-4 w-4" />
            {paying
              ? `Routing via Burner → ${activeDestConfig.label}…`
              : `Pay $${targetAmount.toFixed(2)} to ${activeDestConfig.label} via Burner (${
                  networkMode === "simulator" ? "Simulator" : "Testnet"
                })`}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>

      {/* Right: Burner Execution Receipts */}
      <div className="lg:col-span-5">
        <div className="rounded-xl border border-white/[0.08] bg-[#111318] p-5">
          <h2 className="mb-3 text-sm font-semibold text-white">
            Burner Payment Receipts ({receipts.length})
          </h2>
          {receipts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-white/[0.08] bg-[#090A0D] p-6 text-center text-xs text-slate-500">
              No burner payments executed yet. Choose a merchant chain and click
              Auto-Fill Exact Amount to test an atomic private payment.
            </div>
          ) : (
            <div className="space-y-3">
              {receipts.map((r, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-emerald-500/20 bg-[#090A0D] p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Settled on{" "}
                      <span className="uppercase">{r.destinationChain}</span>
                    </span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-white">
                      ${r.totalUsdc.toFixed(2)} USDC
                    </span>
                  </div>
                  <div className="mt-2 space-y-1 font-mono text-[11px] text-slate-400">
                    <div className="truncate">
                      Burner (1-time): {r.burnerAddress}
                    </div>
                    <div className="truncate">
                      Merchant: {r.merchantAddress}
                    </div>
                    <div className="truncate text-slate-500">
                      Tx: {r.txHash}
                    </div>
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
