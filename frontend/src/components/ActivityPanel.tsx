"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, Clock3, ExternalLink, History, RefreshCw } from "lucide-react";
import { loadSppReceivingRequests, type PersistedSppReceivingRequest } from "@/lib/receivingRequest";
import { formatWei } from "@/lib/gasStation";
import { cancelOrphanedPaymentIfSafe, cancelPersistedPaymentIfSafe, readPaymentLifecycle, type PaymentLifecycleBinding } from "@/lib/paymentLifecycle";
import { reconcileActivePayment, reconcileOrphanedPayment } from "@/lib/paymentReconciliation";

const GAS_STATION_STORAGE_KEY = "tacenda:gas-station:state:v1";
const GASLESS_REQUEST_STORAGE_KEY = "tacenda:gasless-usdc:request:v1";

type ActivityPayment = {
  startedAt?: number;
  completedAt?: number;
  cancelledAt?: number;
  amountUsdc?: string;
  merchantAddress?: string;
  destinationChain?: string;
  paymentMethod?: string;
  settlementMode?: string;
  progress?: { stage?: string; label?: string; error?: string; transactionHash?: string } | null;
  completedReceipts?: Array<{
    sourceTxHash?: string;
    sourceExplorerUrl?: string;
    approvalTxHash?: string;
    destinationTxHash?: string;
    destinationExplorerUrl?: string;
    stellarTxHash?: string;
    transactionHash?: string;
  }>;
};

type ActivityGasStation = {
  id?: string;
  routeId?: string;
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

type ActivityGasless = {
  request?: {
    id?: string;
    state?: string;
    customerAddress?: string;
    collectionAddress?: string;
    chargeUnits?: string;
    refillWei?: string;
    collectionTxHash?: string;
    stellarSourceTxHash?: string;
    gasStationReceipt?: {
      destinationTxHash?: string;
      guid?: string;
      maximumAuthorizedStroops?: string;
      nativeBalanceDeltaWei?: string;
    };
    failure?: string;
  };
};

type ActivityRecoveryIssue = {
  binding: PaymentLifecycleBinding;
  payoutAddress?: string | null;
  payoutStorageKey?: string | null;
};

function readActivity(): { unresolved: ActivityPayment | null; completed: ActivityPayment[]; cancelled: ActivityPayment[]; interrupted: ActivityPayment[]; gas: ActivityGasStation[]; receiving: PersistedSppReceivingRequest[]; recoveryIssue: ActivityRecoveryIssue | null } {
  if (typeof window === "undefined") return { unresolved: null, completed: [], cancelled: [], interrupted: [], gas: [], receiving: [], recoveryIssue: null };
  try {
    const lifecycle = readPaymentLifecycle();
    const active = lifecycle.active as ActivityPayment | null;
    const history = lifecycle.completed as ActivityPayment[];
    const cancelled = lifecycle.cancelled as ActivityPayment[];
    const gasState = JSON.parse(window.localStorage.getItem(GAS_STATION_STORAGE_KEY) || "{}") as { active?: ActivityGasStation | null; history?: ActivityGasStation[] };
    const completed = Array.isArray(history) ? history.filter((item) => item && item.completedAt) : [];
    const cancelledItems = Array.isArray(cancelled) ? cancelled.filter((item) => item && item.cancelledAt).slice().reverse() : [];
    const interrupted = Array.isArray(cancelled) ? cancelled.filter((item) => item && !item.completedAt && !item.cancelledAt).slice().reverse() : [];
    const gas = [gasState.active, ...(Array.isArray(gasState.history) ? gasState.history.slice().reverse() : [])].filter((item): item is ActivityGasStation => Boolean(item));
    return {
      unresolved: active && !active.completedAt ? active : null,
      completed: completed.slice().reverse(),
      cancelled: cancelledItems,
      interrupted,
      gas,
      receiving: loadSppReceivingRequests(),
      recoveryIssue: lifecycle.recovery.visible && !active
        ? { binding: lifecycle.binding, payoutAddress: lifecycle.payout.address, payoutStorageKey: lifecycle.payout.storageKey }
        : null,
    };
  } catch {
    return { unresolved: null, completed: [], cancelled: [], interrupted: [], gas: [], receiving: [], recoveryIssue: null };
  }
}

export function getUnresolvedActivityCount(): number {
  const activity = readActivity();
  return (activity.unresolved || activity.recoveryIssue ? 1 : 0) + (activity.gas.some((item) => !["exact-native-credit-received", "failed", "unexpected-discrepancy", "excess-native-credit", "insufficient-native-credit"].includes(item.status || "")) ? 1 : 0);
}

function shortAddress(value?: string): string {
  if (!value) return "Recipient unavailable";
  return `${value.slice(0, 8)}…${value.slice(-6)}`;
}

function gasRouteLabel(routeId?: string): { destination: string; asset: string } {
  return routeId === "bnb-testnet"
    ? { destination: "BNB Chain Testnet", asset: "tBNB" }
    : { destination: "Arbitrum Sepolia", asset: "ETH" };
}

function gasStatusLabel(status?: string): string {
  return status === "exact-native-credit-received" ? "Refill completed" : status || "Pending";
}

function gaslessStatusLabel(status?: string): string {
  return status === "settled" ? "Refill completed" : status === "refunded" ? "USDC refunded" : status ? status.replaceAll("-", " ") : "Pending";
}

function chainLabel(chain?: string): string {
  return chain === "eth-sepolia" ? "Ethereum Sepolia" : chain === "arbitrum" ? "Arbitrum Sepolia" : chain === "base" ? "Base Sepolia" : chain || "Unknown network";
}

function modeLabel(payment: ActivityPayment): string {
  return payment.paymentMethod === "standard" || payment.settlementMode === "standard" ? "Standard" : "Private";
}

function statusLabel(payment: ActivityPayment, unresolved: boolean): string {
  if (payment.cancelledAt) return "Cancelled — no funds moved";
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

function receiptDetails(payment: ActivityPayment): Array<{ label: string; hash: string; url?: string }> {
  const details: Array<{ label: string; hash: string; url?: string }> = [];
  const add = (label: string, hash?: string, url?: string) => {
    if (!hash || details.some((item) => item.hash === hash)) return;
    details.push({ label, hash, url });
  };
  for (const receipt of payment.completedReceipts || []) {
    add("Approval", receipt.approvalTxHash);
    add("Source transaction", receipt.sourceTxHash, receipt.sourceExplorerUrl);
    add("Destination transaction", receipt.destinationTxHash, receipt.destinationExplorerUrl);
    add("Stellar transaction", receipt.stellarTxHash, receipt.stellarTxHash ? `https://stellar.expert/explorer/testnet/tx/${receipt.stellarTxHash}` : undefined);
    add("Transaction", receipt.transactionHash);
  }
  if (payment.progress?.transactionHash) add("Latest transaction", payment.progress.transactionHash);
  if (details.length === 0) receiptHashes(payment).forEach((hash) => add("Transaction", hash));
  return details;
}

function ActivityRow({ payment, unresolved, onResume, onRefresh, onCancel, canCancel }: { payment: ActivityPayment; unresolved: boolean; onResume?: () => void; onRefresh?: () => void; onCancel?: () => void; canCancel?: boolean }) {
  const tone = unresolved ? "border-amber-500/25 bg-amber-500/[0.05]" : "border-white/[0.08] bg-[#090A0D]";
  return (
    <details className={`rounded-lg border p-2.5 ${tone}`} open={unresolved}>
      <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
        <span className="min-w-0"><span className="flex items-center gap-2 text-xs font-semibold text-white">{unresolved ? <AlertTriangle className="h-3.5 w-3.5 text-amber-300" /> : <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />}{statusLabel(payment, unresolved)}</span><span className="mt-1 block truncate text-[11px] text-slate-400">{modeLabel(payment)} · {payment.amountUsdc || "—"} USDC · {chainLabel(payment.destinationChain)}</span></span>
        <ChevronDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
      </summary>
      <div className="mt-3 space-y-1.5 text-[11px] text-slate-400">
        <div className="flex justify-between gap-3"><span>Recipient</span><span className="font-mono text-slate-200">{shortAddress(payment.merchantAddress)}</span></div>
        <div className="flex justify-between gap-3"><span>Date</span><span className="text-slate-300">{new Date(payment.completedAt || payment.startedAt || Date.now()).toLocaleString()}</span></div>
        <div className="flex justify-between gap-3"><span>Network</span><span className="text-slate-300">{chainLabel(payment.destinationChain)}</span></div>
        {payment.progress?.error && <p className="pt-1 leading-5 text-amber-200">{payment.progress.error}</p>}
        {receiptDetails(payment).length > 0 && <div className="mt-2 border-t border-white/[0.08] pt-2"><div className="mb-1 text-[10px] text-slate-500">Receipt details</div>{receiptDetails(payment).map((detail) => detail.url ? <a key={`${detail.label}-${detail.hash}`} href={detail.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-mono text-[10px] text-slate-400 hover:text-white"><span className="w-32 shrink-0 font-sans text-slate-500">{detail.label}</span><span className="truncate">{detail.hash}</span><ExternalLink className="h-3 w-3 shrink-0" /></a> : <div key={`${detail.label}-${detail.hash}`} className="flex items-center gap-2 font-mono text-[10px] text-slate-400"><span className="w-32 shrink-0 font-sans text-slate-500">{detail.label}</span><span className="truncate">{detail.hash}</span></div>)}</div>}
        {unresolved && <div className="mt-2 flex flex-wrap gap-2">
          {onResume && <button type="button" onClick={onResume} className="min-h-[40px] rounded-lg bg-sky-500 px-3.5 text-[11px] font-semibold text-slate-950 transition hover:bg-sky-400">Continue payment</button>}
          {onRefresh && <button type="button" onClick={(event) => { event.preventDefault(); event.stopPropagation(); onRefresh(); }} className="min-h-[40px] rounded-lg border border-white/[0.12] px-3.5 text-[11px] font-semibold text-slate-300 transition hover:bg-white/[0.05]">Refresh payment status</button>}
          {canCancel && onCancel && <button type="button" onClick={(event) => { event.preventDefault(); event.stopPropagation(); onCancel(); }} className="min-h-[40px] rounded-lg border border-white/[0.12] px-3.5 text-[11px] font-semibold text-slate-400 transition hover:bg-white/[0.05]">Cancel payment</button>}
        </div>}
      </div>
    </details>
  );
}

function GasStationRow({ receipt }: { receipt: ActivityGasStation }) {
  const route = gasRouteLabel(receipt.routeId);
  return <details className="rounded-lg border border-amber-500/15 bg-[#090A0D] p-3"><summary className="flex cursor-pointer list-none items-start justify-between gap-3"><span><span className="block text-xs font-semibold text-white">Gas Station · {gasStatusLabel(receipt.status)}</span><span className="mt-1 block text-[11px] text-slate-400">Stellar Testnet → {route.destination} · {receipt.amountWei ? formatWei(receipt.amountWei) : "—"} {route.asset}</span></span><ChevronDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" /></summary><div className="mt-3 space-y-1.5 text-[11px] text-slate-400"><div>{receipt.statusMessage || "Gas Station record preserved for verification."}</div><div className="flex justify-between gap-3"><span>Expected XLM</span><span className="font-mono text-slate-200">{receipt.expectedTotalStroops || "—"}</span></div><div className="flex justify-between gap-3"><span>Maximum XLM</span><span className="font-mono text-slate-200">{receipt.maximumAuthorizedStroops || "—"}</span></div><details className="border-t border-white/[0.08] pt-2"><summary className="cursor-pointer text-[10px] text-slate-500">Technical details</summary><div className="mt-1.5 space-y-1 font-mono text-[10px] text-slate-500"><div>Internal status: {receipt.status || "pending"}</div><div>Exact amount: {receipt.amountWei || "—"} wei {route.asset}</div></div></details>{receipt.sourceTxHash && <div className="truncate font-mono text-[10px]">Source {receipt.sourceTxHash}</div>}{receipt.destinationTxHash && <div className="truncate font-mono text-[10px]">Delivery {receipt.destinationTxHash}</div>}</div></details>;
}

function GaslessRow({ response }: { response: ActivityGasless }) {
  const request = response.request;
  if (!request) return null;
  const receipt = request.gasStationReceipt;
  const addLink = (label: string, hash?: string, url?: string) => hash && <a href={url} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-mono text-[10px] text-slate-400 hover:text-white"><span className="w-32 shrink-0 font-sans text-slate-500">{label}</span><span className="truncate">{hash}</span><ExternalLink className="h-3 w-3 shrink-0" /></a>;
  return <details className="rounded-lg border border-sky-500/15 bg-[#090A0D] p-3"><summary className="flex cursor-pointer list-none items-start justify-between gap-3"><span><span className="block text-xs font-semibold text-white">USDC-funded gas refill · {gaslessStatusLabel(request.state)}</span><span className="mt-1 block text-[11px] text-slate-400">Arbitrum Sepolia · {request.refillWei ? formatWei(request.refillWei) : "—"} ETH · {request.chargeUnits ? `${(Number(request.chargeUnits) / 1_000_000).toFixed(6)} USDC` : "—"}</span></span><ChevronDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" /></summary><div className="mt-3 space-y-1.5 text-[11px] text-slate-400"><div>Customer-funded USDC was reconciled against the fixed native-gas refill.</div>{request.failure && <p className="text-amber-200">{request.failure}</p>}<details className="border-t border-white/[0.08] pt-2"><summary className="cursor-pointer text-[10px] text-slate-500">Technical details</summary><div className="mt-1.5 space-y-1 font-mono text-[10px] text-slate-500"><div>Request: {request.id || "—"}</div><div>Internal status: {request.state || "pending"}</div><div>Customer: {request.customerAddress || "—"}</div><div>Service wallet: {request.collectionAddress || "—"}</div><div>Maximum XLM: {receipt?.maximumAuthorizedStroops || "—"} stroops</div><div>GUID: {receipt?.guid || "—"}</div><div>ETH delta: {receipt?.nativeBalanceDeltaWei || "—"} wei</div>{addLink("USDC collection", request.collectionTxHash, request.collectionTxHash ? `https://sepolia.arbiscan.io/tx/${request.collectionTxHash}` : undefined)}{addLink("Stellar source", request.stellarSourceTxHash, request.stellarSourceTxHash ? `https://stellar.expert/explorer/testnet/tx/${request.stellarSourceTxHash}` : undefined)}{addLink("Arbitrum delivery", receipt?.destinationTxHash, receipt?.destinationTxHash ? `https://sepolia.arbiscan.io/tx/${receipt.destinationTxHash}` : undefined)}</div></details></div></details>;
}

function ReceivingRow({ request }: { request: PersistedSppReceivingRequest }) {
  const status = request.status === "complete" ? "Complete" : request.status === "failed" ? "Failed" : request.status === "interrupted" ? "Interrupted — recoverable" : "In progress";
  return <details className={`rounded-lg border p-3 ${request.status === "complete" ? "border-white/[0.08] bg-[#090A0D]" : "border-amber-500/20 bg-amber-500/[0.04]"}`} open={request.status === "interrupted"}><summary className="flex cursor-pointer list-none items-start justify-between gap-3"><span><span className="block text-xs font-semibold text-white">Private receiving · {status}</span><span className="mt-1 block text-[11px] text-slate-400">{request.amountUsdc} USDC · {chainLabel(request.sourceChain)} · {request.memo || "No reference"}</span></span><ChevronDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" /></summary><div className="mt-3 space-y-1.5 text-[11px] text-slate-400"><div>Stage: <span className="text-slate-200">{request.lastProgress || request.status}</span></div>{request.expectedGrossUsdc && <div className="flex justify-between gap-3"><span>Expected payer debit</span><span className="font-mono text-slate-200">{request.expectedGrossUsdc} USDC</span></div>}{request.expectedVaultCreditUsdc && <div className="flex justify-between gap-3"><span>Expected Vault credit</span><span className="font-mono text-slate-200">{request.expectedVaultCreditUsdc} USDC</span></div>}{request.receivingAddress && <div className="truncate font-mono text-[10px]">Receiver {request.receivingAddress}</div>}{request.sourceTxHash && <div className="truncate font-mono text-[10px]">Source {request.sourceTxHash}</div>}{request.error && <p className="pt-1 text-amber-200">{request.error}</p>}</div></details>;
}

export function ActivityPanel({ onResume }: { onResume: () => void }) {
  const [activity, setActivity] = useState(readActivity);
  const [gasless, setGasless] = useState<ActivityGasless | null>(null);
  const [recoveryMessage, setRecoveryMessage] = useState<string | null>(null);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const refresh = () => setActivity(readActivity());
  const requestCancel = () => setCancelConfirmOpen(true);
  const cancel = async () => {
    if (cancelBusy) return;
    setCancelBusy(true);
    try {
      const lifecycle = readPaymentLifecycle();
      const reconciliation = lifecycle.active && !lifecycle.active.completedAt
        ? await reconcileActivePayment({
            paymentId: String(lifecycle.active.startedAt),
            destinationChain: lifecycle.active.destinationChain as "eth-sepolia" | "base" | "arbitrum",
            merchantAddress: String(lifecycle.active.merchantAddress || ""),
            sources: Array.isArray(lifecycle.active.sources) ? lifecycle.active.sources as Array<{ id: string; chainId: "eth-sepolia" | "base" | "arbitrum"; amountUsdc: string; grossAmountUsdc?: string; payerAddress?: string }> : [],
          })
        : await reconcileOrphanedPayment();
      if (reconciliation.status !== "no-submission-confirmed") {
        setRecoveryMessage(reconciliation.message || "The payment remains unresolved. No cancellation was performed.");
        return;
      }
      const safeReconciliation = { status: "no-submission-confirmed" as const, checkedAt: reconciliation.checkedAt, paymentId: reconciliation.paymentId, payoutAddress: reconciliation.payoutAddress, message: reconciliation.message, evidence: reconciliation.evidence };
      const result = lifecycle.active && !lifecycle.active.completedAt
        ? cancelPersistedPaymentIfSafe(safeReconciliation)
        : cancelOrphanedPaymentIfSafe(safeReconciliation);
      setRecoveryMessage(result.ok ? "Payment cancelled safely after read-only reconciliation. Its encrypted payout record was preserved and retired; no transaction was submitted." : result.reason);
      refresh();
    } finally {
      setCancelBusy(false);
      setCancelConfirmOpen(false);
    }
  };
  const refreshGasless = async () => {
    if (typeof window === "undefined") return;
    const requestId = window.localStorage.getItem(GASLESS_REQUEST_STORAGE_KEY);
    if (!requestId) {
      setGasless(null);
      return;
    }
    try {
      const response = await fetch(`/api/gasless/status?requestId=${encodeURIComponent(requestId)}`, { cache: "no-store" });
      if (!response.ok) throw new Error("USDC-funded gas-refill receipt unavailable");
      setGasless(await response.json() as ActivityGasless);
    } catch {
      setGasless(null);
    }
  };

  useEffect(() => {
    const update = () => { refresh(); void refreshGasless(); };
    window.addEventListener("storage", update);
    window.addEventListener("tacenda:activity-changed", update);
    void refreshGasless();
    return () => { window.removeEventListener("storage", update); window.removeEventListener("tacenda:activity-changed", update); };
  }, []);

  return (
    <section className="mx-auto max-w-4xl rounded-xl border border-white/[0.08] bg-[#111318] p-2.5 sm:p-3" data-testid="activity-panel">
      {activity.unresolved && <div className="mt-3"><div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-amber-200"><Clock3 className="h-3.5 w-3.5" />Needs attention</div><ActivityRow payment={activity.unresolved} unresolved onResume={onResume} onRefresh={refresh} onCancel={requestCancel} canCancel={readPaymentLifecycle().recovery.canCancel} /></div>}
      <div className="flex items-start justify-between gap-3"><div className="flex items-center gap-2.5"><History className="h-4 w-4 text-sky-300" /><div><h1 className="text-base font-semibold text-white">Activity</h1><p className="mt-0.5 text-[11px] text-slate-400">Unresolved payments first, then completed receipts saved on this device.</p></div></div><button type="button" onClick={() => { refresh(); void refreshGasless(); }} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/[0.1] px-2.5 text-[10px] font-semibold text-slate-300 transition hover:bg-white/[0.05]"><RefreshCw className="h-3.5 w-3.5" />Refresh</button></div>
      {recoveryMessage && <div className="mt-3 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-2 text-[11px] text-slate-300" role="status">{recoveryMessage}</div>}
      {cancelConfirmOpen && <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-500/[0.08] p-3" role="dialog" aria-modal="true" aria-labelledby="activity-cancel-title"><div className="flex items-start gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" /><div><h2 id="activity-cancel-title" className="text-xs font-semibold text-amber-100">Confirm cancellation</h2><p className="mt-1 text-[11px] leading-5 text-amber-100/80">Tacenda will verify the source chains and Stellar read-only before retiring the payment. No wallet authorization or transaction will occur.</p></div></div><div className="mt-3 flex justify-end gap-2"><button type="button" onClick={() => setCancelConfirmOpen(false)} disabled={cancelBusy} className="min-h-[38px] rounded-lg border border-white/[0.12] px-3 text-[11px] font-semibold text-slate-300 disabled:opacity-50">Keep payment</button><button type="button" onClick={() => void cancel()} disabled={cancelBusy} className="min-h-[38px] rounded-lg bg-amber-300 px-3 text-[11px] font-semibold text-slate-950 disabled:opacity-50">{cancelBusy ? "Reconciling…" : "Confirm cancel payment"}</button></div></div>}
      {activity.recoveryIssue && !activity.unresolved && <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/[0.06] p-3" role="status" aria-live="polite"><div className="flex items-center gap-2 text-xs font-semibold text-amber-100"><AlertTriangle className="h-3.5 w-3.5" />Payment recovery requires reconciliation</div><p className="mt-1.5 text-[11px] leading-5 text-amber-100/75">A saved payout identity is still marked active, but this browser origin has no matching unfinished payment record. Tacenda can revalidate the recorded Payment #2 identity and offer cancellation only if the read-only result proves that no funding or authorization exists.</p><div className="mt-2 text-[10px] text-slate-500">Reconciliation status: <span className="font-mono text-slate-300">{activity.recoveryIssue.binding}</span></div><div className="mt-2 flex flex-wrap gap-2"><button type="button" onClick={onResume} className="min-h-[40px] rounded-lg bg-sky-500 px-3.5 text-[11px] font-semibold text-slate-950 transition hover:bg-sky-400">Open recovery in Pay</button><button type="button" onClick={requestCancel} disabled={!readPaymentLifecycle().recovery.canCancel} className="min-h-[40px] rounded-lg border border-amber-300/40 px-3.5 text-[11px] font-semibold text-amber-100 transition hover:bg-amber-300/10 disabled:opacity-50">Cancel payment</button><button type="button" onClick={refresh} className="min-h-[40px] rounded-lg border border-white/[0.12] px-3.5 text-[11px] font-semibold text-slate-300 transition hover:bg-white/[0.05]">Refresh payment status</button></div></div>}
      {activity.interrupted.length > 0 && <div className="mt-4"><div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Interrupted and recoverable</div><div className="space-y-1.5">{activity.interrupted.map((payment, index) => <ActivityRow key={`${payment.startedAt}-${payment.merchantAddress}-${index}`} payment={payment} unresolved={true} onResume={onResume} onRefresh={refresh} />)}</div></div>}
      {activity.cancelled.length > 0 && <div className="mt-4"><div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Cancelled</div><div className="space-y-1.5">{activity.cancelled.map((payment, index) => <ActivityRow key={`${payment.cancelledAt}-${payment.startedAt}-${index}`} payment={payment} unresolved={false} />)}</div></div>}
      <div className="mt-4"><div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Completed</div>{activity.completed.length > 0 ? <div className="space-y-1.5">{activity.completed.map((payment, index) => <ActivityRow key={`${payment.completedAt}-${payment.merchantAddress}-${index}`} payment={payment} unresolved={false} />)}</div> : <div className="rounded-lg border border-dashed border-white/[0.1] px-3 py-6 text-center text-[11px] text-slate-500">No completed payments on this device yet.</div>}</div>
      {activity.receiving.length > 0 && <div className="mt-4"><div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Private receiving</div><div className="space-y-1.5">{activity.receiving.map((request) => <ReceivingRow key={request.requestId} request={request} />)}</div></div>}
      {activity.gas.length > 0 && <div className="mt-4"><div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Gas Station</div><div className="space-y-1.5">{activity.gas.map((receipt, index) => <GasStationRow key={`${receipt.id || receipt.requestedAt}-${index}`} receipt={receipt} />)}</div></div>}
      {gasless && <div className="mt-4"><div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">USDC-funded gas refill</div><GaslessRow response={gasless} /></div>}
    </section>
  );
}
