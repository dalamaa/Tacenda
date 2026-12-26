"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  chainTxUrl,
  formatMuxedAddress,
  randomTxHash,
  settleInboundRelayer,
} from "@/lib/stellar";
import {
  connectInjectedEvm,
  connectInjectedSolana,
} from "@/lib/walletPersistence";
import { SettlementRail } from "@/lib/types";

const CLIENT_CHAINS: { id: SettlementRail; label: string; badge: string }[] = [
  { id: "solana", label: "Solana Devnet", badge: "Phantom" },
  { id: "base", label: "Base Sepolia", badge: "MetaMask / OKX" },
  { id: "arbitrum", label: "Arbitrum Sepolia", badge: "MetaMask / OKX" },
  { id: "bnb", label: "BNB Testnet", badge: "MetaMask / OKX" },
  { id: "stellar", label: "Stellar Testnet", badge: "Freighter" },
];

export default function InvoicePaymentPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();

  const muxedId = Number(params?.id || 1);
  const amountUsdc = Number(searchParams.get("amount") || 10);
  const memo = searchParams.get("memo") || `Tacenda Invoice #${muxedId}`;
  const muxedAddress =
    searchParams.get("addr") || formatMuxedAddress(muxedId);

  const [selectedChain, setSelectedChain] = useState<SettlementRail>("base");
  const [connectedPayer, setConnectedPayer] = useState<string | null>(null);
  const [clientTxHash, setClientTxHash] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    stellarTxHash: string;
    stellarExplorerUrl: string;
    inboundTxHash: string;
    verifiedOnSourceChain: boolean;
  } | null>(null);

  const handleConnectPayerWallet = async () => {
    setError(null);
    try {
      if (selectedChain === "solana") {
        const sol = await connectInjectedSolana();
        setConnectedPayer(sol || "Phantom not detected — paste tx hash below");
      } else if (selectedChain !== "stellar") {
        const evm = await connectInjectedEvm(selectedChain);
        setConnectedPayer(evm || "MetaMask/OKX not detected — paste tx hash");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not connect browser wallet"
      );
    }
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const inboundTx = clientTxHash.trim() || `sim_${randomTxHash()}`;
      const res = await settleInboundRelayer({
        muxedId,
        muxedAddress,
        amountUsdc,
        sourceChain: selectedChain,
        inboundTxHash: inboundTx,
        receiptCommitment: muxedAddress.slice(0, 32),
      });
      setResult({
        stellarTxHash: res.stellarTxHash,
        stellarExplorerUrl: res.stellarExplorerUrl,
        inboundTxHash: inboundTx,
        verifiedOnSourceChain: res.verifiedOnSourceChain,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090A0D] px-4 py-8 text-slate-100">
      <div className="mx-auto max-w-lg">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Tacenda Vault
        </Link>

        <div className="rounded-2xl border border-white/[0.1] bg-[#111318] p-6 shadow-2xl">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-white">
                  Tacenda Private Invoice #{muxedId}
                </h1>
                <p className="text-xs text-slate-400">{memo}</p>
              </div>
            </div>
            <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-slate-300">
              No Stellar Wallet Needed
            </span>
          </div>

          <div className="mb-5 rounded-xl border border-white/[0.08] bg-[#090A0D] p-4 text-center">
            <div className="text-[11px] uppercase tracking-wider text-slate-500">
              Amount Due
            </div>
            <div className="mt-1 font-mono text-3xl font-semibold tabular-nums text-white">
              ${amountUsdc.toFixed(2)}{" "}
              <span className="text-sm font-normal text-slate-400">USDC</span>
            </div>
            <div className="mt-2 truncate font-mono text-[11px] text-slate-500">
              Muxed Vault: {muxedAddress}
            </div>
          </div>

          {result ? (
            <div className="space-y-4 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.07] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Shielded on Stellar Testnet
              </div>
              <p className="text-xs text-slate-300">
                The gas-sponsored relayer verified your {selectedChain} payment
                and credited the recipient&apos;s isolated ZK commitment on{" "}
                <code className="text-emerald-300">private_shield</code>.
              </p>
              <div className="space-y-2 rounded-lg border border-white/[0.08] bg-[#090A0D] p-3 font-mono text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Source Chain Tx</span>
                  <a
                    href={chainTxUrl(selectedChain, result.inboundTxHash)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-sky-400 hover:underline"
                  >
                    {result.inboundTxHash.slice(0, 12)}…
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Stellar Testnet Tx</span>
                  <a
                    href={result.stellarExplorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                  >
                    {result.stellarTxHash.slice(0, 12)}…
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handlePay} className="space-y-4">
              <div>
                <label className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Pay From Any Chain (Direct Browser Wallet)
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {CLIENT_CHAINS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedChain(c.id);
                        setConnectedPayer(null);
                      }}
                      className={`flex min-h-[46px] items-center justify-between rounded-lg border px-3 py-2 text-left transition ${
                        selectedChain === c.id
                          ? "border-sky-500/60 bg-sky-500/10 text-white"
                          : "border-white/[0.08] bg-[#090A0D] text-slate-400 hover:border-white/20"
                      }`}
                    >
                      <span className="text-xs font-medium">{c.label}</span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {c.badge}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {selectedChain !== "stellar" && (
                <div className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-2.5">
                  <div className="truncate font-mono text-[11px] text-slate-300">
                    {connectedPayer ||
                      `Connect ${
                        selectedChain === "solana"
                          ? "Phantom (window.solana)"
                          : "MetaMask / OKX (window.ethereum)"
                      }`}
                  </div>
                  <button
                    type="button"
                    onClick={handleConnectPayerWallet}
                    className="ml-2 inline-flex shrink-0 items-center gap-1.5 rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-300 hover:bg-sky-500/20"
                  >
                    <Wallet className="h-3 w-3" />
                    Connect
                  </button>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Testnet Payment Tx Hash{" "}
                  <span className="normal-case text-slate-500">
                    (leave blank to simulate instant Testnet relay)
                  </span>
                </label>
                <input
                  type="text"
                  value={clientTxHash}
                  onChange={(e) => setClientTxHash(e.target.value)}
                  placeholder="0x... or Solana/Stellar tx hash"
                  className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-2 font-mono text-xs text-white outline-none focus:border-sky-500/60"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {submitting
                  ? "Verifying & Shielding on Stellar Testnet…"
                  : `Pay $${amountUsdc.toFixed(2)} USDC via ${
                      CLIENT_CHAINS.find((c) => c.id === selectedChain)?.label
                    }`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
