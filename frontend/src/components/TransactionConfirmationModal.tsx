"use client";

import React from "react";
import { CheckCircle2, Clock3, ExternalLink, XCircle } from "lucide-react";

export type TransactionConfirmationStatus = "success" | "pending" | "failure";

export interface TransactionConfirmationLink {
  label: string;
  hash: string;
  url?: string;
}

interface TransactionConfirmationModalProps {
  open: boolean;
  status: TransactionConfirmationStatus;
  amount: string;
  asset: string;
  recipient: string;
  destination: string;
  paymentType: string;
  fee?: string;
  message?: string;
  links?: TransactionConfirmationLink[];
  technicalDetails?: string[];
  onViewReceipt: () => void;
  onDone: () => void;
}

const STATUS_COPY: Record<TransactionConfirmationStatus, { title: string; icon: React.ReactNode; tone: string }> = {
  success: {
    title: "Payment confirmed",
    icon: <CheckCircle2 className="h-5 w-5" />,
    tone: "border-emerald-400/30 bg-emerald-400/[0.06] text-emerald-100",
  },
  pending: {
    title: "Payment is still processing",
    icon: <Clock3 className="h-5 w-5" />,
    tone: "border-amber-400/30 bg-amber-400/[0.06] text-amber-100",
  },
  failure: {
    title: "Payment was not completed",
    icon: <XCircle className="h-5 w-5" />,
    tone: "border-rose-400/30 bg-rose-400/[0.06] text-rose-100",
  },
};

export function TransactionConfirmationModal({
  open,
  status,
  amount,
  asset,
  recipient,
  destination,
  paymentType,
  fee,
  message,
  links = [],
  technicalDetails = [],
  onViewReceipt,
  onDone,
}: TransactionConfirmationModalProps) {
  if (!open) return null;
  const copy = STATUS_COPY[status];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]" role="presentation">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-confirmation-title"
        className="flex max-h-[calc(100dvh-48px)] w-full max-w-[720px] min-w-0 flex-col overflow-hidden rounded-xl border border-white/[0.12] bg-[#111318] p-4 shadow-2xl"
      >
        <div className={`flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2.5 text-[13px] font-semibold ${copy.tone}`}>
          {copy.icon}
          <h2 id="transaction-confirmation-title">{copy.title}</h2>
        </div>
        <div className="tacenda-scrollbar min-h-0 flex-1 overflow-y-auto py-3">
          <p className="text-[13px] leading-5 text-slate-400">
            {message || (status === "success" ? "The recipient received the requested amount." : "Keep this receipt for recovery and verification.")}
          </p>

          <dl className="mt-3 grid gap-2 text-[13px] sm:grid-cols-2">
            <div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><dt className="text-slate-500">Amount</dt><dd className="mt-1 font-mono font-semibold tabular-nums text-white">{amount} {asset}</dd></div>
            <div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><dt className="text-slate-500">Destination</dt><dd className="mt-1 text-white">{destination}</dd></div>
            <div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><dt className="text-slate-500">Recipient</dt><dd className="mt-1 break-all font-mono text-[10px] text-white">{recipient}</dd></div>
            <div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><dt className="text-slate-500">Payment type</dt><dd className="mt-1 text-white">{paymentType}</dd></div>
            {fee && <div className="rounded-lg bg-[#090A0D] px-3 py-2.5 sm:col-span-2"><dt className="text-slate-500">Fees</dt><dd className="mt-1 font-mono text-white">{fee}</dd></div>}
          </dl>

          {(links.length > 0 || technicalDetails.length > 0) && (
            <details className="mt-3 border-t border-white/[0.08] pt-3">
              <summary className="cursor-pointer text-[13px] font-medium text-slate-300">Transaction details</summary>
              <div className="mt-2 space-y-2 text-[10px] text-slate-400">
                {links.map((link) => link.url ? (
                  <a key={`${link.label}-${link.hash}`} href={link.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-mono hover:text-white">
                    <span className="w-32 shrink-0 font-sans text-slate-500">{link.label}</span><span className="truncate">{link.hash}</span><ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  <div key={`${link.label}-${link.hash}`} className="flex items-center gap-2 font-mono"><span className="w-32 shrink-0 font-sans text-slate-500">{link.label}</span><span className="truncate">{link.hash}</span></div>
                ))}
                {technicalDetails.map((detail) => <div key={detail} className="break-words font-mono text-slate-500">{detail}</div>)}
              </div>
            </details>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-white/[0.08] pt-3">
          <button type="button" onClick={onViewReceipt} className="min-h-[40px] rounded-lg border border-sky-400/35 px-3.5 text-[13px] font-semibold text-sky-100 transition hover:bg-sky-400/10">View receipt</button>
          <button type="button" onClick={onDone} className="min-h-[40px] rounded-lg bg-sky-500 px-4 text-[13px] font-semibold text-slate-950 transition hover:bg-sky-400">Done</button>
        </div>
      </section>
    </div>
  );
}
