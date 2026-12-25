"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  FileKey2,
  QrCode,
  Shield,
  X,
} from "lucide-react";
import { AuditorProof, MuxedInvoice, NetworkMode } from "@/lib/types";
import {
  createMuxedInvoice,
  randomTxHash,
  verifyAuditorViewKey,
} from "@/lib/stellar";

interface ReceivePrivatelyTabProps {
  invoices: MuxedInvoice[];
  onInvoiceCreated: (invoice: MuxedInvoice) => void;
  onInvoicePaid: (
    muxedId: number,
    paidVia: "stellar-usdc" | "cctp-base" | "cctp-arbitrum",
    txHash: string
  ) => void;
  networkMode: NetworkMode;
}

export function ReceivePrivatelyTab({
  invoices,
  onInvoiceCreated,
  onInvoicePaid,
  networkMode,
}: ReceivePrivatelyTabProps) {
  const [amountInput, setAmountInput] = useState("125.00");
  const [memoInput, setMemoInput] = useState("Design Retainer #104");
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Client Checkout Drawer state
  const [checkoutInvoice, setCheckoutInvoice] = useState<MuxedInvoice | null>(
    null
  );
  const [checkoutRail, setCheckoutRail] = useState<
    "stellar-usdc" | "cctp-base" | "cctp-arbitrum"
  >("stellar-usdc");
  const [settling, setSettling] = useState(false);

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

  const handleCopy = (text: string, id: number) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleSettle = async () => {
    if (!checkoutInvoice) return;
    setSettling(true);
    await new Promise((r) => setTimeout(r, 650));
    onInvoicePaid(checkoutInvoice.muxedId, checkoutRail, randomTxHash());
    setSettling(false);
    setCheckoutInvoice(null);
  };

  const handleExportViewKey = async (inv: MuxedInvoice) => {
    const proof = await verifyAuditorViewKey(inv);
    setAuditorProof(proof);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Create Muxed Invoice */}
      <div className="lg:col-span-5">
        <div className="rounded-xl border border-white/[0.08] bg-[#111318] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Create Muxed Invoice
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Generates a disposable <code className="text-sky-300">M…</code>{" "}
                deposit address. Your main Stellar address stays hidden.
              </p>
            </div>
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
                className="w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-2 font-mono text-sm tabular-nums text-white outline-none transition focus:border-sky-500/60"
                placeholder="125.00"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Label / Memo
              </label>
              <input
                type="text"
                value={memoInput}
                onChange={(e) => setMemoInput(e.target.value)}
                className="w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-2 text-sm text-white outline-none transition focus:border-sky-500/60"
                placeholder="e.g. Sprint 3 Consulting"
              />
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full rounded-lg bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
            >
              {creating
                ? "Generating Muxed Address…"
                : "Generate Muxed Invoice (M…)"}
            </button>
          </form>

          <div className="mt-4 rounded-lg border border-white/[0.06] bg-[#090A0D] p-3 text-[11px] text-slate-400">
            <span className="font-medium text-slate-300">Mode:</span>{" "}
            {networkMode === "simulator"
              ? "Live Demo Simulator (instant local state)"
              : "Stellar Testnet RPC (private_shield::create_muxed_invoice)"}
          </div>
        </div>
      </div>

      {/* Right: Muxed Invoices List */}
      <div className="lg:col-span-7">
        <div className="rounded-xl border border-white/[0.08] bg-[#111318] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              Muxed Invoices ({invoices.length})
            </h2>
            <span className="text-[11px] text-slate-500">
              Isolated per-user encrypted vault credits
            </span>
          </div>

          <div className="space-y-3">
            {invoices.map((inv) => (
              <div
                key={inv.muxedId}
                className="rounded-lg border border-white/[0.08] bg-[#090A0D] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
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
                          handleCopy(inv.muxedAddress, inv.muxedId)
                        }
                        className="inline-flex items-center gap-1 text-slate-400 hover:text-white"
                      >
                        <Copy className="h-3 w-3" />
                        {copiedId === inv.muxedId ? "Copied" : "Copy M…"}
                      </button>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-base font-semibold tabular-nums text-white">
                      ${inv.amountUsdc.toFixed(2)}{" "}
                      <span className="text-xs font-normal text-slate-400">
                        USDC
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-end gap-2">
                      {!inv.paid ? (
                        <button
                          type="button"
                          onClick={() => setCheckoutInvoice(inv)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-white/15"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          Client Checkout
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleExportViewKey(inv)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                        >
                          <FileKey2 className="h-3.5 w-3.5" />
                          Export Auditor View Key
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Client Checkout Drawer/Modal */}
      {checkoutInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-white/[0.1] bg-[#111318] p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Client Checkout
                </h3>
                <p className="text-xs text-slate-400">
                  {checkoutInvoice.memo} • Muxed #{checkoutInvoice.muxedId}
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
                Select Payment Rail
              </div>
              {(
                [
                  {
                    id: "stellar-usdc",
                    label: "Stellar Testnet USDC",
                    sub: "Direct Soroban deposit_invoice",
                  },
                  {
                    id: "cctp-base",
                    label: "Circle CCTP (Base Sepolia → Stellar)",
                    sub: "1-step cross-chain USDC burn & mint",
                  },
                  {
                    id: "cctp-arbitrum",
                    label: "Circle CCTP (Arbitrum Sepolia → Stellar)",
                    sub: "1-step cross-chain USDC burn & mint",
                  },
                ] as const
              ).map((rail) => (
                <button
                  key={rail.id}
                  type="button"
                  onClick={() => setCheckoutRail(rail.id)}
                  className={`flex w-full items-center justify-between rounded-lg border p-3 text-left transition ${
                    checkoutRail === rail.id
                      ? "border-sky-500/60 bg-sky-500/10"
                      : "border-white/[0.08] bg-[#090A0D] hover:border-white/20"
                  }`}
                >
                  <div>
                    <div className="text-xs font-medium text-white">
                      {rail.label}
                    </div>
                    <div className="text-[11px] text-slate-400">{rail.sub}</div>
                  </div>
                  <div
                    className={`h-3.5 w-3.5 rounded-full border ${
                      checkoutRail === rail.id
                        ? "border-sky-400 bg-sky-400"
                        : "border-slate-600"
                    }`}
                  />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSettle}
              disabled={settling}
              className="w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {settling
                ? "Settling & Shielding into Vault…"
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
                  handleCopy(JSON.stringify(auditorProof, null, 2), 9999)
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {copiedId === 9999 ? "Copied JSON" : "Copy Proof JSON"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
