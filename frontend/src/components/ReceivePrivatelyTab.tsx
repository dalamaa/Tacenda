"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  FileKey2,
  Link2,
  MessageCircle,
  QrCode,
  Shield,
  X,
} from "lucide-react";
import {
  AuditorProof,
  MuxedInvoice,
  NetworkMode,
  SettlementRail,
} from "@/lib/types";
import {
  createMuxedInvoice,
  randomTxHash,
  settleInboundRelayer,
  verifyAuditorViewKey,
} from "@/lib/stellar";

interface ReceivePrivatelyTabProps {
  invoices: MuxedInvoice[];
  onInvoiceCreated: (invoice: MuxedInvoice) => void;
  onInvoicePaid: (
    muxedId: number,
    paidVia: SettlementRail,
    inboundTxHash: string,
    stellarTxHash: string,
    stellarExplorerUrl: string
  ) => void;
  networkMode: NetworkMode;
}

const CHECKOUT_RAILS: { id: SettlementRail; label: string; sub: string }[] = [
  {
    id: "solana",
    label: "Solana Devnet USDC",
    sub: "No Stellar wallet needed — relayed & shielded on Stellar Testnet",
  },
  {
    id: "base",
    label: "Base Sepolia USDC",
    sub: "1-step Circle CCTP → shielded Stellar vault",
  },
  {
    id: "arbitrum",
    label: "Arbitrum Sepolia USDC",
    sub: "1-step Circle CCTP → shielded Stellar vault",
  },
  {
    id: "bnb",
    label: "BNB Testnet USDC",
    sub: "Relayed into shielded Stellar vault",
  },
  {
    id: "stellar",
    label: "Stellar Testnet USDC",
    sub: "Direct Soroban deposit_invoice",
  },
];

export function ReceivePrivatelyTab({
  invoices,
  onInvoiceCreated,
  onInvoicePaid,
  networkMode,
}: ReceivePrivatelyTabProps) {
  const [amountInput, setAmountInput] = useState("10.00");
  const [memoInput, setMemoInput] = useState("UI Design Milestone");
  const [creating, setCreating] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Client Checkout Drawer state
  const [checkoutInvoice, setCheckoutInvoice] = useState<MuxedInvoice | null>(
    null
  );
  const [checkoutRail, setCheckoutRail] = useState<SettlementRail>("base");
  const [clientTxHash, setClientTxHash] = useState("");
  const [settling, setSettling] = useState(false);
  const [settleError, setSettleError] = useState<string | null>(null);

  // Auditor View Key Proof Modal state
  const [auditorProof, setAuditorProof] = useState<AuditorProof | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(amountInput);
    if (isNaN(parsed) || parsed <= 0) return;

    setCreating(true);
    try {
      const nextId = invoices.length + 1;
      const inv = await createMuxedInvoice({
        muxedId: nextId,
        amountUsdc: parsed,
        memo: memoInput.trim() || `Invoice #${nextId}`,
      });
      onInvoiceCreated(inv);
      setMemoInput("");
    } finally {
      setCreating(false);
    }
  };

  const getInvoicePath = (inv: MuxedInvoice) =>
    `/invoice/${inv.muxedId}?amount=${inv.amountUsdc}&memo=${encodeURIComponent(
      inv.memo
    )}&addr=${inv.muxedAddress}`;

  const getInvoiceUrl = (inv: MuxedInvoice) => {
    const path = getInvoicePath(inv);
    if (typeof window !== "undefined") {
      return `${window.location.origin}${path}`;
    }
    return `https://tacenda.app${path}`;
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleWhatsAppShare = (inv: MuxedInvoice) => {
    const url = getInvoiceUrl(inv);
    const text = `Tacenda Private Invoice #${inv.muxedId}: $${inv.amountUsdc.toFixed(
      2
    )} USDC (${inv.memo}). Pay from Solana, Base, Arbitrum, BNB, or Stellar: ${url}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleSettle = async () => {
    if (!checkoutInvoice) return;
    setSettling(true);
    setSettleError(null);
    try {
      const inboundTx = clientTxHash.trim() || `sim_${randomTxHash()}`;
      const res = await settleInboundRelayer({
        muxedId: checkoutInvoice.muxedId,
        muxedAddress: checkoutInvoice.muxedAddress,
        amountUsdc: checkoutInvoice.amountUsdc,
        sourceChain: checkoutRail,
        inboundTxHash: inboundTx,
        receiptCommitment: checkoutInvoice.receiptCommitment,
      });

      onInvoicePaid(
        checkoutInvoice.muxedId,
        checkoutRail,
        inboundTx,
        res.stellarTxHash,
        res.stellarExplorerUrl
      );
      setClientTxHash("");
      setCheckoutInvoice(null);
    } catch (err) {
      setSettleError(
        err instanceof Error ? err.message : "Failed to settle invoice"
      );
    } finally {
      setSettling(false);
    }
  };

  const handleExportViewKey = async (inv: MuxedInvoice) => {
    const proof = await verifyAuditorViewKey(inv);
    setAuditorProof(proof);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Universal Muxed Invoice Creator (Amount + Memo only) */}
      <div className="lg:col-span-5">
        <div className="rounded-xl border border-white/[0.08] bg-[#111318] p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-white">
              Universal Muxed Invoice
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Enter only the amount and memo. Payers settle from any chain; your
              Stellar vault receives shielded USDC with zero address exposure.
            </p>
          </div>

          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Amount (USDC)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-2 font-mono text-base tabular-nums text-white outline-none transition focus:border-sky-500/60"
                placeholder="10.00"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Memo / Title
              </label>
              <input
                type="text"
                required
                value={memoInput}
                onChange={(e) => setMemoInput(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-2 text-sm text-white outline-none transition focus:border-sky-500/60"
                placeholder="e.g. UI Design Milestone"
              />
            </div>

            <button
              type="submit"
              disabled={creating}
              className="min-h-[44px] w-full rounded-lg bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
            >
              {creating
                ? "Generating Muxed Address…"
                : "Generate Universal Invoice (M…)"}
            </button>
          </form>

          <div className="mt-4 rounded-lg border border-white/[0.06] bg-[#090A0D] p-3 text-[11px] text-slate-400">
            <span className="font-medium text-slate-300">Relayer:</span>{" "}
            {networkMode === "simulator"
              ? "Testnet Relayer + Ledger-Anchored Simulation"
              : "Live Stellar Testnet Soroban RPC"}
          </div>
        </div>
      </div>

      {/* Right: Muxed Invoices List */}
      <div className="lg:col-span-7">
        <div className="rounded-xl border border-white/[0.08] bg-[#111318] p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-white">
              Muxed Invoices ({invoices.length})
            </h2>
            <span className="text-[11px] text-slate-500">
              Share /invoice/[id] with any client
            </span>
          </div>

          <div className="space-y-3">
            {invoices.map((inv) => (
              <div
                key={inv.muxedId}
                className="rounded-lg border border-white/[0.08] bg-[#090A0D] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-white">
                        {inv.memo}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          inv.paid
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {inv.paid ? "Shielded & Paid" : "Awaiting Deposit"}
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center gap-2 font-mono text-[11px] text-slate-400">
                      <span>
                        {inv.muxedAddress.slice(0, 14)}…
                        {inv.muxedAddress.slice(-8)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(inv.muxedAddress, `addr-${inv.muxedId}`)
                        }
                        className="inline-flex items-center gap-1 text-slate-400 hover:text-white"
                      >
                        <Copy className="h-3 w-3" />
                        {copiedKey === `addr-${inv.muxedId}`
                          ? "Copied"
                          : "Copy M…"}
                      </button>
                    </div>

                    {inv.stellarExplorerUrl && (
                      <a
                        href={inv.stellarExplorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400 hover:underline"
                      >
                        Stellar Expert Tx
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-base font-semibold tabular-nums text-white">
                      ${inv.amountUsdc.toFixed(2)}{" "}
                      <span className="text-xs font-normal text-slate-400">
                        USDC
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
                      {!inv.paid ? (
                        <button
                          type="button"
                          onClick={() => setCheckoutInvoice(inv)}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-white/15"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          Client Checkout
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleExportViewKey(inv)}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                        >
                          <FileKey2 className="h-3.5 w-3.5" />
                          Export Auditor View Key
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Shareable Payment Link Actions */}
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
                  <Link
                    href={getInvoicePath(inv)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-300 transition hover:bg-sky-500/20"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open /invoice/{inv.muxedId}
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(getInvoiceUrl(inv), `link-${inv.muxedId}`)
                    }
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#111318] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-white/20 hover:text-white"
                  >
                    <Link2 className="h-3.5 w-3.5 text-sky-400" />
                    {copiedKey === `link-${inv.muxedId}`
                      ? "Link Copied"
                      : "Copy Link"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleWhatsAppShare(inv)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#111318] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-emerald-500/30 hover:text-emerald-300"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                    WhatsApp
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Client Checkout Drawer/Modal */}
      {checkoutInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl border border-white/[0.1] bg-[#111318] p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Client Checkout
                </h3>
                <p className="text-xs text-slate-400">
                  Invoice #{checkoutInvoice.muxedId} • {checkoutInvoice.memo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutInvoice(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-4 rounded-lg border border-white/[0.08] bg-[#090A0D] p-3 text-center">
              <div className="text-[11px] uppercase tracking-wider text-slate-500">
                Amount Due
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                ${checkoutInvoice.amountUsdc.toFixed(2)} USDC
              </div>
              <div className="mt-2 truncate font-mono text-[10px] text-slate-400">
                {checkoutInvoice.muxedAddress}
              </div>
            </div>

            <div className="mb-4 space-y-2">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Select Payment Network
              </div>
              {CHECKOUT_RAILS.map((rail) => (
                <button
                  key={rail.id}
                  type="button"
                  onClick={() => setCheckoutRail(rail.id)}
                  className={`flex min-h-[46px] w-full items-center justify-between rounded-lg border p-3 text-left transition ${
                    checkoutRail === rail.id
                      ? "border-sky-500/60 bg-sky-500/10"
                      : "border-white/[0.08] bg-[#090A0D] hover:border-white/20"
                  }`}
                >
                  <div className="pr-3">
                    <div className="text-xs font-medium text-white">
                      {rail.label}
                    </div>
                    <div className="text-[11px] text-slate-400">{rail.sub}</div>
                  </div>
                  <div
                    className={`h-3.5 w-3.5 shrink-0 rounded-full border ${
                      checkoutRail === rail.id
                        ? "border-sky-400 bg-sky-400"
                        : "border-slate-600"
                    }`}
                  />
                </button>
              ))}
            </div>

            <div className="mb-4">
              <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Source Tx Hash{" "}
                <span className="normal-case text-slate-500">
                  (optional — auto-simulated if blank)
                </span>
              </label>
              <input
                type="text"
                value={clientTxHash}
                onChange={(e) => setClientTxHash(e.target.value)}
                placeholder="0x... or Solana/Stellar tx hash"
                className="min-h-[40px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-2 font-mono text-xs text-white outline-none focus:border-sky-500/60"
              />
            </div>

            {settleError && (
              <div className="mb-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {settleError}
              </div>
            )}

            <button
              type="button"
              onClick={handleSettle}
              disabled={settling}
              className="min-h-[44px] w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {settling
                ? "Relaying & Shielding on Stellar Testnet…"
                : `Pay $${checkoutInvoice.amountUsdc.toFixed(2)} USDC`}
            </button>
          </div>
        </div>
      )}

      {/* Auditor View Key Proof Modal */}
      {auditorProof && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-emerald-500/30 bg-[#111318] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <h3 className="text-sm font-semibold text-white">
                  Auditor View Key Proof
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAuditorProof(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mb-3 text-xs text-slate-400">
              Selective read-only receipt verified against{" "}
              <code className="text-slate-200">
                private_shield::verify_view_key
              </code>
              . Total Confidential Vault balance remains hidden.
            </p>

            <div className="space-y-2 rounded-lg border border-white/[0.08] bg-[#090A0D] p-3 font-mono text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice</span>
                <span className="text-white">
                  #{auditorProof.muxedId} ({auditorProof.memo})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount</span>
                <span className="text-emerald-400">
                  ${auditorProof.amountUsdc.toFixed(2)} USDC
                </span>
              </div>
              <div>
                <div className="text-slate-500">View Key</div>
                <div className="truncate text-slate-300">
                  {auditorProof.viewKey}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Receipt Commitment</div>
                <div className="truncate text-slate-300">
                  {auditorProof.receiptCommitment}
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-500">On-Chain Proof</span>
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <Shield className="h-3 w-3" />
                  {auditorProof.verifiedOnChain ? "VERIFIED" : "FAILED"}
                </span>
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  handleCopy(JSON.stringify(auditorProof, null, 2), "proof-json")
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {copiedKey === "proof-json" ? "Copied JSON" : "Copy Proof JSON"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
