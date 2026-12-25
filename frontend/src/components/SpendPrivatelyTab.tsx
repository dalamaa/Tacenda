"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  QrCode,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import {
  BurnerPaymentReceipt,
  NetworkMode,
  PocketSource,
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

export function SpendPrivatelyTab({
  vaultBalanceUsdc,
  evmAddress,
  onConnectEvm,
  onBurnerPaid,
  receipts,
  networkMode,
}: SpendPrivatelyTabProps) {
  const [merchantAddress, setMerchantAddress] = useState(
    "GDMERCHANT7X4K2P9Q8R5T6V3W2Y1Z4A5B6C7D8E9F0STELLAR"
  );
  const [checkoutAmount, setCheckoutAmount] = useState("15.00");
  const [paying, setPaying] = useState(false);

  const [pockets, setPockets] = useState<PocketSource[]>([
    {
      id: "base",
      label: "Base Sepolia USDC",
      chain: "Circle CCTP → Stellar",
      balanceUsdc: 18.5,
      selected: true,
      pullAmountUsdc: 3.0,
    },
    {
      id: "arbitrum",
      label: "Arbitrum Sepolia USDC",
      chain: "Circle CCTP → Stellar",
      balanceUsdc: 24.0,
      selected: true,
      pullAmountUsdc: 6.0,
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
      {/* Left: Burner Pay + Multi-Chain Pocket Selector */}
      <div className="lg:col-span-7">
        <form
          onSubmit={handlePay}
          className="rounded-xl border border-white/[0.08] bg-[#111318] p-5"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Ephemeral Burner Pay
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Unshield exact funds into a one-time burner sub-account and pay
                the merchant atomically.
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

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Merchant Stellar Address / QR
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={merchantAddress}
                  onChange={(e) => setMerchantAddress(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.1] bg-[#090A0D] py-2 pl-3 pr-9 font-mono text-xs text-white outline-none focus:border-sky-500/60"
                />
                <QrCode className="absolute right-3 top-2.5 h-4 w-4 text-slate-500" />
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
                className="w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-2 font-mono text-sm font-semibold tabular-nums text-white outline-none focus:border-sky-500/60"
              />
            </div>
          </div>

          {/* Multi-Chain Pocket Selector */}
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Just-in-Time Fragmented Pocket Selector
              </span>
              <span
                className={`font-mono text-xs tabular-nums ${
                  isExactMatch ? "text-emerald-400" : "text-amber-300"
                }`}
              >
                Selected: ${totalSelected.toFixed(2)} / $
                {targetAmount.toFixed(2)}
              </span>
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
                    <label className="flex cursor-pointer items-center gap-3">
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
                        className="w-24 rounded-md border border-white/[0.1] bg-[#111318] px-2.5 py-1 text-right font-mono text-xs tabular-nums text-white outline-none focus:border-sky-500/60 disabled:opacity-40"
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
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Flame className="h-4 w-4" />
            {paying
              ? "Executing Atomic Burner Pay…"
              : `Pay $${targetAmount.toFixed(2)} via One-Time Burner (${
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
              No burner payments executed yet. Select pockets on the left to
              pay a merchant with zero link to your main wallet.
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
                      Atomic Burner Settled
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
