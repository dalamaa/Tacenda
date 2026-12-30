"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, Clock3, ExternalLink, History, RefreshCw } from "lucide-react";

const ACTIVE_PAYMENT_STORAGE_KEY = "tacenda:cctp:active-payment:v1";
const COMPLETED_PAYMENT_HISTORY_STORAGE_KEY = "tacenda:cctp:completed-history:v1";
const CANCELLED_PAYMENT_HISTORY_STORAGE_KEY = "tacenda:cctp:cancelled-history:v1";
const GAS_STATION_STORAGE_KEY = "tacenda:gas-station:state:v1";

type ActivityPayment = {
  startedAt?: number;
  completedAt?: number;
  amountUsdc?: string;
  merchantAddress?: string;
  destinationChain?: string;
  paymentMethod?: string;
  settlementMode?: string;
  progress?: { stage?: string; label?: string; error?: string; transactionHash?: string } | null;
  completedReceipts?: Array<{ sourceTxHash?: string; destinationTxHash?: string; stellarTxHash?: string; transactionHash?: string }>;
};

type ActivityGasStation = {
  id?: string;
  sourceAccount?: string;
  recipient?: string;
  amountWei?: string;
  requestedAt?: number;
  status?: string;
  statusMessage?: string;
  expectedTotalStroops?: string;
  maximumAuthorizedStroops?: string;
  sourceTxHash?: string;
  destinationTxHash?: string;
};

function readActivity(): { unresolved: ActivityPayment | null; completed: ActivityPayment[]; interrupted: ActivityPayment[]; gas: ActivityGasStation[] } {
  if (typeof window === "undefined") return { unresolved: null, completed: [], interrupted: [], gas: [] };
  try {
    const active = JSON.parse(window.localStorage.getItem(ACTIVE_PAYMENT_STORAGE_KEY) || "null") as ActivityPayment | null;
    const history = JSON.parse(window.localStorage.getItem(COMPLETED_PAYMENT_HISTORY_STORAGE_KEY) || "[]") as ActivityPayment[];
    const cancelled = JSON.parse(window.localStorage.getItem(CANCELLED_PAYMENT_HISTORY_STORAGE_KEY) || "[]") as ActivityPayment[];
    const gasState = JSON.parse(window.localStorage.getItem(GAS_STATION_STORAGE_KEY) || "{}") as { active?: ActivityGasStation | null; history?: ActivityGasStation[] };
    const completed = Array.isArray(history) ? history.filter((item) => item && item.completedAt) : [];
    const interrupted = Array.isArray(cancelled) ? cancelled.filter((item) => item && !item.completedAt).slice().reverse() : [];
    const gas = [gasState.active, ...(Array.isArray(gasState.history) ? gasState.history.slice().reverse() : [])].filter((item): item is ActivityGasStation => Boolean(item));
    return { unresolved: active && !active.completedAt ? active : null, completed: completed.slice().reverse(), interrupted, gas };
  } catch {
    return { unresolved: null, completed: [], interrupted: [], gas: [] };
  }
}

export function getUnresolvedActivityCount(): number {
  const activity = readActivity();
  return (activity.unresolved ? 1 : 0) + (activity.gas.some((item) => !["exact-native-credit-received", "failed", "unexpected-discrepancy", "excess-native-credit", "insufficient-native-credit"].includes(item.status || "")) ? 1 : 0);
}

function shortAddress(value?: string): string {
  if (!value) return "Recipient unavailable";
  return `${value.slice(0, 8)}…${value.slice(-6)}`;
}

function chainLabel(chain?: string): string {
  return chain === "arbitrum" ? "Arbitrum Sepolia" : chain === "base" ? "Base Sepolia" : chain || "Unknown network";
}

function modeLabel(payment: ActivityPayment): string {
  return payment.paymentMethod === "standard" || payment.settlementMode === "standard" ? "Standard" : "Private";
}

function statusLabel(payment: ActivityPayment, unresolved: boolean): string {
  if (!unresolved) return "Completed";
  const stage = payment.progress?.stage || "recovery";
  if (stage === "paused") return "Paused — action required";
  if (stage === "failed") return "Needs recovery";
  return payment.progress?.label || "In progress — action required";
}

function receiptHashes(payment: ActivityPayment): string[] {
  const hashes = (payment.completedReceipts || []).flatMap((receipt) => [receipt.sourceTxHash, receipt.destinationTxHash, receipt.stellarTxHash, receipt.transactionHash]);
  if (payment.progress?.transactionHash) hashes.push(payment.progress.transactionHash);
  return Array.from(new Set(hashes.filter((hash): hash is string => Boolean(hash))));
}

function ActivityRow({ payment, unresolved, onResume }: { payment: ActivityPayment; unresolved: boolean; onResume?: () => void }) {
  const tone = unresolved ? "border-amber-500/25 bg-amber-500/[0.05]" : "border-white/[0.08] bg-[#090A0D]";
  return (
    <details className={`rounded-lg border p-3 ${tone}`} open={unresolved}>
      <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
        <span className="min-w-0"><span className="flex items-center gap-2 text-xs font-semibold text-white">{unresolved ? <AlertTriangle className="h-3.5 w-3.5 text-amber-300" /> : <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />}{statusLabel(payment, unresolved)}</span><span className="mt-1 block truncate text-[11px] text-slate-400">{modeLabel(payment)} · {payment.amountUsdc || "—"} USDC · {chainLabel(payment.destinationChain)}</span></span>
        <ChevronDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
      </summary>
      <div className="mt-3 space-y-1.5 text-[11px] text-slate-400">
        <div className="flex justify-between gap-3"><span>Recipient</span><span className="font-mono text-slate-200">{shortAddress(payment.merchantAddress)}</span></div>
        <div className="flex justify-between gap-3"><span>Date</span><span className="text-slate-300">{new Date(payment.completedAt || payment.startedAt || Date.now()).toLocaleString()}</span></div>
        <div className="flex justify-between gap-3"><span>Network</span><span className="text-slate-300">{chainLabel(payment.destinationChain)}</span></div>
        {payment.progress?.error && <p className="pt-1 leading-5 text-amber-200">{payment.progress.error}</p>}
        {receiptHashes(payment).length > 0 && <div className="mt-2 border-t border-white/[0.08] pt-2"><div className="mb-1 text-[10px] text-slate-500">Receipt details</div>{receiptHashes(payment).map((hash) => <div key={hash} className="flex items-center gap-2 font-mono text-[10px] text-slate-400"><span className="truncate">{hash}</span><ExternalLink className="h-3 w-3 shrink-0" /></div>)}</div>}
        {unresolved && onResume && <button type="button" onClick={onResume} className="mt-2 min-h-[40px] rounded-lg bg-sky-500 px-3.5 text-[11px] font-semibold text-slate-950 transition hover:bg-sky-400">Open recovery in Pay</button>}
      </div>
    </details>
  );
}

function GasStationRow({ receipt }: { receipt: ActivityGasStation }) {
  return <details className="rounded-lg border border-amber-500/15 bg-[#090A0D] p-3"><summary className="flex cursor-pointer list-none items-start justify-between gap-3"><span><span className="block text-xs font-semibold text-white">Gas Station · {receipt.status || "pending"}</span><span className="mt-1 block text-[11px] text-slate-400">Stellar Testnet → Arbitrum Sepolia · {receipt.amountWei || "—"} wei ETH</span></span><ChevronDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" /></summary><div className="mt-3 space-y-1.5 text-[11px] text-slate-400"><div>{receipt.statusMessage || "Gas Station record preserved for verification."}</div><div className="flex justify-between gap-3"><span>Expected XLM</span><span className="font-mono text-slate-200">{receipt.expectedTotalStroops || "—"}</span></div><div className="flex justify-between gap-3"><span>Maximum XLM</span><span className="font-mono text-slate-200">{receipt.maximumAuthorizedStroops || "—"}</span></div>{receipt.sourceTxHash && <div className="truncate font-mono text-[10px]">Source {receipt.sourceTxHash}</div>}{receipt.destinationTxHash && <div className="truncate font-mono text-[10px]">Delivery {receipt.destinationTxHash}</div>}</div></details>;
}

export function ActivityPanel({ onResume }: { onResume: () => void }) {
  const [activity, setActivity] = useState(readActivity);
  const refresh = () => setActivity(readActivity());

  useEffect(() => {
    const update = () => refresh();
    window.addEventListener("storage", update);
    window.addEventListener("tacenda:activity-changed", update);
    return () => { window.removeEventListener("storage", update); window.removeEventListener("tacenda:activity-changed", update); };
  }, []);

  return (
    <section className="mx-auto max-w-4xl rounded-xl border border-white/[0.08] bg-[#111318] p-4 sm:p-5" data-testid="activity-panel">
      <div className="flex items-start justify-between gap-3"><div className="flex items-center gap-2.5"><History className="h-4 w-4 text-sky-300" /><div><h1 className="text-base font-semibold text-white">Activity</h1><p className="mt-0.5 text-[11px] text-slate-400">Unresolved payments first, then completed receipts stored on this browser origin.</p></div></div><button type="button" onClick={refresh} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/[0.1] px-2.5 text-[10px] font-semibold text-slate-300 transition hover:bg-white/[0.05]"><RefreshCw className="h-3.5 w-3.5" />Refresh</button></div>
      {activity.unresolved && <div className="mt-4"><div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-amber-200"><Clock3 className="h-3.5 w-3.5" />Needs attention</div><ActivityRow payment={activity.unresolved} unresolved onResume={onResume} /></div>}
      {activity.interrupted.length > 0 && <div className="mt-5"><div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Interrupted and recoverable</div><div className="space-y-2">{activity.interrupted.map((payment, index) => <ActivityRow key={`${payment.startedAt}-${payment.merchantAddress}-${index}`} payment={payment} unresolved={true} onResume={onResume} />)}</div></div>}
      <div className="mt-5"><div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Completed</div>{activity.completed.length > 0 ? <div className="space-y-2">{activity.completed.map((payment, index) => <ActivityRow key={`${payment.completedAt}-${payment.merchantAddress}-${index}`} payment={payment} unresolved={false} />)}</div> : <div className="rounded-lg border border-dashed border-white/[0.1] px-3 py-8 text-center text-[11px] text-slate-500">No completed payments on this browser origin.</div>}</div>
      {activity.gas.length > 0 && <div className="mt-5"><div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Gas Station</div><div className="space-y-2">{activity.gas.map((receipt, index) => <GasStationRow key={`${receipt.id || receipt.requestedAt}-${index}`} receipt={receipt} />)}</div></div>}
    </section>
  );
}
