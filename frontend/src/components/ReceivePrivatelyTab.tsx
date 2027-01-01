"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Clipboard, ExternalLink, LockKeyhole, RefreshCw, ShieldCheck } from "lucide-react";
import {
  CCTP_EVM_TESTNET_ROUTES,
  CCTP_STELLAR_DOMAIN,
  executeEvmToSppReceiving,
  fetchCctpFees,
  grossUpForBps,
  recoverCctpInboundBurn,
  selectCctpFeeQuote,
  type CctpExecutionProgress,
} from "@/lib/cctp-runtime";
import {
  ensureManagedIdentityReady,
  freshPayoutIdentityBinding,
  hasPayoutIdentity,
  hasReceivingIdentity,
  loadOrCreateReceivingIdentity,
  unlockFreshPayoutIdentity,
  unlockFundingIdentity,
  unlockPayoutIdentity,
} from "@/lib/payoutIdentity";
import { openSppReceivingRuntime, openSppRuntime, sppVaultSnapshot, type SppReceivingRuntime, type SppVaultAccess } from "@/lib/spp";
import { VERIFIED_SPP_PRIMARY_ADDRESS } from "@/components/SppVaultPanel";
import { NetworkMode } from "@/lib/types";
import { TransactionConfirmationModal } from "@/components/TransactionConfirmationModal";
import { isExecutableReceivingNetwork, NETWORK_REGISTRY } from "@/lib/networkRegistry";
import {
  createSppReceivingRequest,
  encodePublicReceivingRequest,
  loadSppReceivingRequests,
  saveSppReceivingRequest,
  type PersistedSppReceivingRequest,
  type ReceivingRequestStatus,
  type ReceivingSourceChain,
} from "@/lib/receivingRequest";

interface ReceivePrivatelyTabProps {
  networkMode: NetworkMode;
  sppVaultAccess: SppVaultAccess | null;
  onVaultAccessChange: (access: SppVaultAccess | null) => void;
  onVaultBalanceChange: (balanceUsdc: number) => void;
  onOpenActivity?: () => void;
}

type Quote = {
  feeBps: number;
  finalityThreshold: number;
  expectedGrossUsdc: string;
  maximumGrossUsdc: string;
  cctpFeeUsdc: string;
  draftKey: string;
};

const RECEIVING_NETWORKS = (["base", "arbitrum", "eth-sepolia"] as const).filter(isExecutableReceivingNetwork);
const STATUS_LABELS: Record<ReceivingRequestStatus, string> = {
  draft: "Draft", "preparing-receiver": "Preparing receiver", "awaiting-payment": "Awaiting payment", "source-submitted": "Payment submitted", attestation: "Verifying payment", "arrived-stellar": "Arrived on Stellar", shielding: "Shielding into Vault", complete: "Complete", interrupted: "Interrupted — recoverable", failed: "Failed — review required",
};

function errorMessage(error: unknown): string { return error instanceof Error ? error.message : "The receiving request could not be completed."; }
function parseSixDecimalUnits(value: string): bigint | null {
  const normalized = value.trim();
  if (!/^\d+(\.\d{1,6})?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  const units = BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6, "0") || "0");
  return units > 0n ? units : null;
}
function formatSixDecimalUnits(units: bigint): string { return `${units / 1_000_000n}.${(units % 1_000_000n).toString().padStart(6, "0")}`; }
function formatSevenDecimalUnits(units: bigint): string { return `${units / 10_000_000n}.${(units % 10_000_000n).toString().padStart(7, "0")}`; }
function shortAddress(value: string): string { return `${value.slice(0, 8)}…${value.slice(-8)}`; }
function formatFeePercent(feeBps: number): string { return `${(feeBps / 100).toFixed(4).replace(/0+$/, "").replace(/\.$/, "")}%`; }
function draftKeyFor(sourceChain: ReceivingSourceChain, amountUnits: bigint): string { return `${sourceChain}:${amountUnits.toString()}`; }
function newRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return `receive-${crypto.randomUUID()}`;
  return `receive-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
function sourceLabel(chain: ReceivingSourceChain): string { return NETWORK_REGISTRY[chain].label; }
function progressStatus(stage: string): ReceivingRequestStatus {
  if (["burn-submitted", "burn-observation", "source-burned"].includes(stage)) return "source-submitted";
  if (stage === "attestation") return "attestation";
  if (["stellar-forward", "destination-mint", "stellar-arrival-confirmed"].includes(stage)) return "arrived-stellar";
  if (["confidential-deposit", "shielded"].includes(stage)) return "shielding";
  return "awaiting-payment";
}

async function fetchDraftQuote(sourceChain: ReceivingSourceChain, targetUnits: bigint, draftKey: string): Promise<Quote> {
  const fees = await fetchCctpFees(CCTP_EVM_TESTNET_ROUTES[sourceChain].domain, CCTP_STELLAR_DOMAIN);
  const selected = selectCctpFeeQuote(fees, true);
  const grossUnits = grossUpForBps(targetUnits, selected.minimumFeeBps);
  return {
    feeBps: selected.minimumFeeBps,
    finalityThreshold: selected.finalityThreshold,
    expectedGrossUsdc: formatSixDecimalUnits(grossUnits),
    maximumGrossUsdc: formatSixDecimalUnits(grossUnits),
    cctpFeeUsdc: formatSixDecimalUnits(grossUnits - targetUnits),
    draftKey,
  };
}

export function ReceivePrivatelyTab({ networkMode, sppVaultAccess, onVaultAccessChange, onVaultBalanceChange, onOpenActivity }: ReceivePrivatelyTabProps) {
  const [amountInput, setAmountInput] = useState("");
  const [referenceInput, setReferenceInput] = useState("");
  const [sourceChain, setSourceChain] = useState<ReceivingSourceChain>("base");
  const [vaultPassphrase, setVaultPassphrase] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [requests, setRequests] = useState<PersistedSppReceivingRequest[]>([]);
  const [currentRequest, setCurrentRequest] = useState<PersistedSppReceivingRequest | null>(null);
  const [sourceHashInput, setSourceHashInput] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState("Create a request for an independent Stellar receiving address.");
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [lastQuoteCheckedAt, setLastQuoteCheckedAt] = useState<number | null>(null);
  const [lastRequestsCheckedAt, setLastRequestsCheckedAt] = useState<number | null>(null);
  const [confirmationRequest, setConfirmationRequest] = useState<PersistedSppReceivingRequest | null>(null);
  const quoteGeneration = useRef(0);
  const copiedResetTimer = useRef<number | null>(null);

  useEffect(() => {
    const refresh = () => {
      const saved = loadSppReceivingRequests();
      setRequests(saved);
      setCurrentRequest((current) => current ? saved.find((item) => item.requestId === current.requestId) || null : null);
      setLastRequestsCheckedAt(Date.now());
    };
    refresh();
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key === "tacenda:receiving:requests:v1") refresh();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("tacenda:activity-changed", refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("tacenda:activity-changed", refresh);
    };
  }, []);

  useEffect(() => () => {
    if (copiedResetTimer.current !== null) window.clearTimeout(copiedResetTimer.current);
  }, []);

  useEffect(() => {
    const targetUnits = parseSixDecimalUnits(amountInput);
    const generation = ++quoteGeneration.current;
    if (!targetUnits || !isExecutableReceivingNetwork(sourceChain)) {
      setQuote(null);
      setQuoteError(null);
      setQuoteLoading(false);
      return;
    }
    const draftKey = draftKeyFor(sourceChain, targetUnits);
    setQuote(null);
    setQuoteError(null);
    setQuoteLoading(true);
    void fetchDraftQuote(sourceChain, targetUnits, draftKey)
      .then((nextQuote) => {
        if (generation !== quoteGeneration.current) return;
        setQuote(nextQuote);
        setLastQuoteCheckedAt(Date.now());
      })
      .catch((nextError) => {
        if (generation !== quoteGeneration.current) return;
        setQuote(null);
        setQuoteError(errorMessage(nextError));
      })
      .finally(() => {
        if (generation === quoteGeneration.current) setQuoteLoading(false);
      });
  }, [amountInput, sourceChain]);

  const targetUnits = parseSixDecimalUnits(amountInput);
  const draftKey = targetUnits ? draftKeyFor(sourceChain, targetUnits) : null;
  const quoteMatchesDraft = Boolean(quote && draftKey && quote.draftKey === draftKey);

  const refreshDraftQuote = async (): Promise<void> => {
    if (!targetUnits || !draftKey) {
      setQuote(null);
      setQuoteError("Enter a positive USDC amount before refreshing the quote.");
      return;
    }
    const generation = ++quoteGeneration.current;
    setQuote(null);
    setQuoteError(null);
    setQuoteLoading(true);
    try {
      const nextQuote = await fetchDraftQuote(sourceChain, targetUnits, draftKey);
      if (generation !== quoteGeneration.current) return;
      setQuote(nextQuote);
      setLastQuoteCheckedAt(Date.now());
    } catch (nextError) {
      if (generation === quoteGeneration.current) {
        setQuote(null);
        setQuoteError(errorMessage(nextError));
      }
    } finally {
      if (generation === quoteGeneration.current) setQuoteLoading(false);
    }
  };

  const persist = (next: PersistedSppReceivingRequest, select = false): void => {
    saveSppReceivingRequest(next);
    setRequests((current) => [next, ...current.filter((item) => item.requestId !== next.requestId)]);
    setCurrentRequest((current) => select || current?.requestId === next.requestId ? next : current);
  };

  const refreshRequests = (): void => {
    if (busy) return;
    setBusy("refresh-requests");
    const saved = loadSppReceivingRequests();
    setRequests(saved);
    setCurrentRequest((current) => current ? saved.find((item) => item.requestId === current.requestId) || null : null);
    setLastRequestsCheckedAt(Date.now());
    setStatus("Receiving requests refreshed. No transaction was submitted.");
    setBusy(null);
  };

  const startNewRequest = (): void => {
    setCurrentRequest(null);
    setSourceHashInput("");
    setAmountInput("");
    setReferenceInput("");
    setSourceChain("base");
    quoteGeneration.current += 1;
    setQuote(null);
    setQuoteError(null);
    setError(null);
    setStatus("Create a request for an independent Stellar receiving address.");
  };

  const selectRequest = (request: PersistedSppReceivingRequest): void => {
    setCurrentRequest(request);
    setSourceHashInput(request.sourceTxHash || "");
    setError(null);
    setStatus(`Viewing ${request.amountUsdc} USDC ${sourceLabel(request.sourceChain)} request.`);
  };

  const readVault = async (access: SppVaultAccess): Promise<SppVaultAccess> => {
    const snapshot = await sppVaultSnapshot(access.runtime);
    return { ...access, balanceUnits7: snapshot.balanceUnits7, noteCount: snapshot.notes.length, notes: snapshot.notes, synchronizedAt: Date.now() };
  };

  const unlockVault = async (): Promise<void> => {
    setBusy("unlock-vault"); setError(null);
    try {
      if (networkMode !== "testnet") throw new Error("Switch to Stellar Testnet before opening the private Vault.");
      if (!vaultPassphrase) throw new Error("Enter the existing Vault recovery passphrase.");
      const fundingIdentity = await unlockFundingIdentity(vaultPassphrase);
      if (fundingIdentity.address !== VERIFIED_SPP_PRIMARY_ADDRESS) throw new Error("The saved Private Vault identity does not match the verified receiving note owner.");
      const binding = freshPayoutIdentityBinding();
      const fresh = binding && binding.status !== "completed" ? binding : null;
      const payoutIdentity = fresh ? await unlockFreshPayoutIdentity(vaultPassphrase, fresh) : hasPayoutIdentity() ? await unlockPayoutIdentity(vaultPassphrase) : (() => { throw new Error("No saved Private Vault withdrawal signer is available; no replacement was created."); })();
      if (payoutIdentity.address === fundingIdentity.address) throw new Error("The Private Vault owner and withdrawal signer must remain independent.");
      const runtime = await openSppRuntime({ identity: fundingIdentity, payoutIdentity, passphrase: vaultPassphrase, storageMode: "existing" });
      if (runtime.registrationRequired) { await runtime.stop(); throw new Error("The existing Private Vault identity is not registered on Testnet; no registration transaction was submitted."); }
      const next = await readVault({ passphrase: vaultPassphrase, fundingIdentity, payoutIdentity, payoutIdentityIsFresh: Boolean(fresh), runtime, balanceUnits7: 0n, noteCount: 0, notes: [], synchronizedAt: 0 });
      onVaultAccessChange(next); onVaultBalanceChange(Number(next.balanceUnits7) / 10_000_000); setVaultPassphrase("");
      setStatus("Private Vault unlocked and synchronized. The receiver and payer remain separate workflows.");
    } catch (nextError) { setError(errorMessage(nextError)); } finally { setBusy(null); }
  };

  const createRequest = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault(); setError(null);
    const draftTargetUnits = parseSixDecimalUnits(amountInput);
    if (!draftTargetUnits) { setError("Enter a positive USDC amount with at most six decimals."); return; }
    if (draftTargetUnits <= 100n) { setError("The requested amount must exceed the deployed 0.0001000-USDC SPP pool fee."); return; }
    if (!sppVaultAccess) { setError("Unlock the existing Private Vault before creating a receiving request."); return; }
    if (!quote || !quoteMatchesDraft || quote.draftKey !== draftKey) { setError("Wait for a fresh quote for this exact amount and network before creating the request."); return; }
    const requestId = newRequestId(); const now = new Date().toISOString();
    const draftAmountUsdc = formatSixDecimalUnits(draftTargetUnits);
    let draft: PersistedSppReceivingRequest = { version: 1, requestId, amountUsdc: draftAmountUsdc, memo: referenceInput.trim(), receivingAddress: "", createdAt: now, updatedAt: now, sourceChain, status: "preparing-receiver", expectedGrossUsdc: quote.expectedGrossUsdc, maximumGrossUsdc: quote.maximumGrossUsdc, cctpFeeUsdc: quote.cctpFeeUsdc, cctpFeeBps: String(quote.feeBps), expectedStellarUsdc: draftAmountUsdc, sppFeeUsdc: "0.0001000", expectedVaultCreditUsdc: formatSevenDecimalUnits(draftTargetUnits * 10n - 1000n) };
    persist(draft, true); setBusy("create-request"); setStatus("Preparing a fresh independent Stellar receiving account. No payer transaction has started.");
    try {
      const receivingIdentity = await loadOrCreateReceivingIdentity({ requestId, passphrase: sppVaultAccess.passphrase, mode: hasReceivingIdentity(requestId) ? "unlock" : "create" });
      draft = { ...draft, receivingAddress: receivingIdentity.address, updatedAt: new Date().toISOString() }; persist(draft, true);
      await ensureManagedIdentityReady(receivingIdentity);
      const request = createSppReceivingRequest({ requestId, amountUsdc: draft.amountUsdc, memo: draft.memo, receivingIdentity, createdAt: draft.createdAt });
      draft = { ...draft, ...request, status: "awaiting-payment", updatedAt: new Date().toISOString() }; persist(draft, true);
      setAmountInput(""); setReferenceInput(""); setSourceHashInput(""); setQuote(null); setQuoteError(null);
      setStatus("Request ready. Share the public payment link with the payer; their browser will not receive Vault credentials.");
    } catch (nextError) {
      draft = { ...draft, status: "failed", error: errorMessage(nextError), updatedAt: new Date().toISOString() }; persist(draft, true); setError(errorMessage(nextError));
    } finally { setBusy(null); }
  };

  const copyPaymentLink = async (): Promise<void> => {
    if (!currentRequest?.receivingAddress || !navigator.clipboard) { setError("This browser cannot copy the payment link. Use a supported browser clipboard or share the public request data manually."); return; }
    try {
      const encoded = encodePublicReceivingRequest(currentRequest);
      const link = `${window.location.origin}/receive-checkout?request=${encodeURIComponent(encoded)}`;
      await navigator.clipboard.writeText(link);
      setCopied(true); setError(null); setStatus("Public payment link copied. It contains no Vault credential or protected identity.");
      if (copiedResetTimer.current !== null) window.clearTimeout(copiedResetTimer.current);
      copiedResetTimer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch (nextError) { setError(errorMessage(nextError)); }
  };

  const importPaymentEvidence = async (): Promise<void> => {
    if (!currentRequest?.receivingAddress) { setError("Prepare the receiving address before importing payment evidence."); return; }
    const sourceTxHash = sourceHashInput.trim();
    const expectedGrossUnits6 = currentRequest.expectedGrossUsdc ? parseSixDecimalUnits(currentRequest.expectedGrossUsdc) : undefined;
    setBusy("import-evidence"); setError(null);
    try {
      const evidence = await recoverCctpInboundBurn({ sourceChain: currentRequest.sourceChain, sourceTxHash, expectedStellarRecipient: currentRequest.receivingAddress, expectedGrossUnits6: expectedGrossUnits6 ?? undefined });
      const next: PersistedSppReceivingRequest = { ...currentRequest, status: evidence.isNonceUsed ? "arrived-stellar" : "source-submitted", sourceTxHash: evidence.sourceTxHash, stellarTxHash: evidence.stellarMintTxHash || currentRequest.stellarTxHash, updatedAt: new Date().toISOString(), lastProgress: evidence.isNonceUsed ? "Confirmed CCTP burn and existing Stellar mint. Ready to shield into the Private Vault." : "Confirmed CCTP burn and request-bound recipient. Circle attestation is verified." };
      persist(next); setSourceHashInput(evidence.sourceTxHash); setStatus(next.lastProgress || "Payment evidence verified read-only. No transaction was submitted.");
    } catch (nextError) { setError(errorMessage(nextError)); }
    finally { setBusy(null); }
  };

  const shieldIntoVault = async (): Promise<void> => {
    if (!currentRequest || !sppVaultAccess || !currentRequest.sourceTxHash) { setError("Unlock the Private Vault and import a confirmed payer burn before shielding."); return; }
    setBusy("shield"); setError(null); let runtime: SppReceivingRuntime | null = null;
    try {
      const receivingIdentity = await loadOrCreateReceivingIdentity({ requestId: currentRequest.requestId, passphrase: sppVaultAccess.passphrase, mode: "unlock" });
      runtime = await openSppReceivingRuntime({ primaryIdentity: sppVaultAccess.fundingIdentity, receivingIdentity, passphrase: sppVaultAccess.passphrase, storageMode: "existing" });
      const updateProgress = (progress: CctpExecutionProgress): void => { persist({ ...currentRequest, status: progressStatus(progress.stage), lastProgress: progress.label, sourceTxHash: progress.transactionHash || currentRequest.sourceTxHash, updatedAt: new Date().toISOString() }); setStatus(progress.label); };
      const receipt = await executeEvmToSppReceiving({ sourceChain: currentRequest.sourceChain, sourceId: currentRequest.requestId, amountUsdc: currentRequest.amountUsdc, approvedGrossAmountUsdc: currentRequest.expectedGrossUsdc, approvedMaximumGrossAmountUsdc: currentRequest.maximumGrossUsdc, approvedFeeBps: currentRequest.cctpFeeBps, receivingStellarAddress: receivingIdentity.address, sppRuntime: runtime, walletProvider: "metamask", resumeSourceTxHash: currentRequest.sourceTxHash, onProgress: updateProgress });
      const completed: PersistedSppReceivingRequest = { ...currentRequest, status: "complete", sourceTxHash: receipt.sourceTxHash, stellarTxHash: receipt.destinationTxHash, sppDepositTxHash: receipt.privateSettlementTxHash || receipt.confidentialDepositTxHash, updatedAt: new Date().toISOString(), lastProgress: "Payment shielded into the Private Vault." };
      persist(completed); const refreshed = await readVault(sppVaultAccess); onVaultAccessChange(refreshed); onVaultBalanceChange(Number(refreshed.balanceUnits7) / 10_000_000); setStatus("Complete. The verified payment was shielded into the Private Vault."); setConfirmationRequest(completed);
    } catch (nextError) { const message = errorMessage(nextError); persist({ ...currentRequest, status: currentRequest.sourceTxHash ? "interrupted" : "failed", error: message, updatedAt: new Date().toISOString() }); setError(message); }
    finally { if (runtime) await runtime.stop().catch(() => undefined); setBusy(null); }
  };

  const active = Boolean(currentRequest && !["complete", "failed"].includes(currentRequest.status));
  const draftIsValid = Boolean(targetUnits && targetUnits > 100n);
  const viewingExistingRequest = Boolean(currentRequest);
  const activeRequestCount = requests.filter((request) => !["complete", "failed"].includes(request.status)).length;
  const checkedLabel = lastRequestsCheckedAt ? new Date(lastRequestsCheckedAt).toLocaleTimeString() : "Not checked yet";

  return (
    <>
    {confirmationRequest && <TransactionConfirmationModal
      open
      status="success"
      amount={confirmationRequest.amountUsdc}
      asset="USDC"
      recipient={confirmationRequest.receivingAddress}
      destination="Stellar Testnet · Private Vault"
      paymentType="Receive privately"
      fee={confirmationRequest.cctpFeeUsdc ? `${confirmationRequest.cctpFeeUsdc} USDC CCTP fee reserve${confirmationRequest.sppFeeUsdc ? ` · ${confirmationRequest.sppFeeUsdc} USDC Vault fee` : ""}` : undefined}
      message="The payment was verified and shielded into the Private Vault. The receipt is saved in Activity."
      links={[
        ...(confirmationRequest.sourceTxHash ? [{ label: "Source transaction", hash: confirmationRequest.sourceTxHash, url: `${CCTP_EVM_TESTNET_ROUTES[confirmationRequest.sourceChain].explorerTx}${confirmationRequest.sourceTxHash}` }] : []),
        ...(confirmationRequest.stellarTxHash ? [{ label: "Stellar arrival", hash: confirmationRequest.stellarTxHash, url: `https://stellar.expert/explorer/testnet/tx/${confirmationRequest.stellarTxHash}` }] : []),
        ...(confirmationRequest.sppDepositTxHash ? [{ label: "Vault settlement", hash: confirmationRequest.sppDepositTxHash, url: `https://stellar.expert/explorer/testnet/tx/${confirmationRequest.sppDepositTxHash}` }] : []),
      ]}
      technicalDetails={["Confirmation is shown only after the source payment, Stellar arrival and Vault shielding stages completed."]}
      onViewReceipt={() => { setConfirmationRequest(null); onOpenActivity?.(); }}
      onDone={() => setConfirmationRequest(null)}
    />}
    <div className="mx-auto max-w-5xl space-y-3" data-testid="receive-privately">
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
        <section className="rounded-xl border border-white/[0.08] bg-[#111318] p-2.5">
          <div className="flex items-start gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-400/25 bg-emerald-400/10 text-emerald-300"><ShieldCheck className="h-4 w-4" /></div><div><h1 className="text-base font-semibold text-white">Receive privately</h1><p className="mt-1 text-xs leading-5 text-slate-400">Receive USDC into your Private Vault without sharing your primary wallet address.</p></div></div>
          {viewingExistingRequest && <div className="mt-4 flex items-start justify-between gap-3 rounded-lg border border-sky-400/15 bg-sky-400/[0.04] p-3 text-[11px] text-sky-100"><span>Viewing an existing request. The composer below is a separate new-request draft and cannot edit this request.</span><button type="button" onClick={startNewRequest} className="shrink-0 font-semibold text-sky-300 hover:text-sky-200">Back to new request</button></div>}
          <form onSubmit={(event) => void createRequest(event)} className="mt-4 space-y-2.5">
            <div className="grid gap-2 sm:grid-cols-2"><label className="block text-[11px] font-medium text-slate-400">Requested amount (USDC)<input aria-label="Receive amount" type="text" inputMode="decimal" value={amountInput} onChange={(event) => { quoteGeneration.current += 1; setAmountInput(event.target.value); setQuote(null); setQuoteError(null); }} placeholder="0.00" className="mt-1.5 min-h-[40px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 font-mono text-[13px] tabular-nums text-white outline-none transition focus:border-sky-400/60 lg:min-h-[32px]" /></label><label className="block text-[11px] font-medium text-slate-400">Supported sender network<select aria-label="Sender network" value={sourceChain} onChange={(event) => { quoteGeneration.current += 1; setSourceChain(event.target.value as ReceivingSourceChain); setQuote(null); setQuoteError(null); }} className="mt-1.5 min-h-[40px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 text-[13px] text-white outline-none focus:border-sky-400/60 lg:min-h-[32px]">{RECEIVING_NETWORKS.map((chain) => <option key={chain} value={chain}>{sourceLabel(chain)}</option>)}</select></label></div>
            <label className="block text-[11px] font-medium text-slate-400">Payment reference <span className="font-normal text-slate-600">optional</span><input aria-label="Payment reference" type="text" value={referenceInput} onChange={(event) => setReferenceInput(event.target.value)} placeholder="Optional order reference" className="mt-1.5 min-h-[40px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 text-[13px] text-white outline-none focus:border-sky-400/60 lg:min-h-[32px]" /></label>
            <div className="rounded-lg border border-white/[0.07] bg-[#090A0D] p-3 text-[11px] text-slate-400"><div className="flex items-center justify-between gap-3"><span>Private Vault destination</span><span className={sppVaultAccess ? "text-emerald-300" : "text-amber-300"}>{sppVaultAccess ? "Unlocked" : "Unlock required"}</span></div><div className="mt-1 text-slate-500">The protected Vault owner stays local and is never placed in a payment link.</div></div>
            {quoteMatchesDraft && quote && targetUnits && <div className="rounded-lg border border-sky-400/15 bg-sky-400/[0.04] p-3 text-[11px] text-slate-300"><div className="flex items-center justify-between gap-3"><span>Fresh CCTP quote</span><span className="text-right text-sky-200">{quote.finalityThreshold === 2000 ? "Standard" : "Fast"} · {formatFeePercent(quote.feeBps)}{lastQuoteCheckedAt ? ` · ${new Date(lastQuoteCheckedAt).toLocaleTimeString()}` : ""}</span></div><div className="mt-2 grid gap-1 sm:grid-cols-2"><span>Requested Stellar arrival <strong className="font-mono text-white">{formatSixDecimalUnits(targetUnits)} USDC</strong></span><span>Expected payer debit <strong className="font-mono text-white">{quote.expectedGrossUsdc} USDC</strong></span><span>Maximum payer debit <strong className="font-mono text-white">{quote.maximumGrossUsdc} USDC</strong></span><span>CCTP fee reserve <strong className="font-mono text-white">{quote.cctpFeeUsdc} USDC</strong></span><span>Expected Vault credit <strong className="font-mono text-white">{draftIsValid ? formatSevenDecimalUnits(targetUnits * 10n - 1000n) : "—"} USDC</strong></span></div><p className="mt-2 text-[10px] text-slate-500">The requested Stellar arrival and net Vault credit are different because the deployed SPP deposit fee is deducted during shielding.</p><button type="button" onClick={() => void refreshDraftQuote()} disabled={busy !== null || quoteLoading} className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-sky-400/25 px-2.5 text-[10px] font-semibold text-sky-100 hover:bg-sky-400/10 disabled:opacity-40"><RefreshCw className={quoteLoading ? "h-3 w-3 animate-spin" : "h-3 w-3"} />{quoteLoading ? "Refreshing quote…" : "Refresh quote"}</button></div>}
            {quoteLoading && !quoteMatchesDraft && targetUnits && <div className="rounded-lg border border-sky-400/15 bg-sky-400/[0.04] p-3 text-[11px] text-sky-100">Refreshing a quote for this exact amount and network…</div>}
            {quoteError && <div className="flex gap-2 rounded-lg border border-amber-400/20 bg-amber-400/[0.05] p-3 text-[11px] text-amber-200"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{quoteError}</div>}
            <button type="submit" disabled={busy !== null || !sppVaultAccess || !draftIsValid || !quoteMatchesDraft} className="min-h-[44px] w-full rounded-lg bg-emerald-400 px-4 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 lg:min-h-[36px]">{busy === "create-request" ? "Preparing private receiving address…" : "Create payment request"}</button>
          </form>
          {!sppVaultAccess && <div className="mt-4 rounded-lg border border-amber-400/20 bg-amber-400/[0.04] p-3"><div className="flex items-center gap-2 text-xs font-semibold text-amber-100"><LockKeyhole className="h-3.5 w-3.5" />Unlock your Private Vault</div><p className="mt-1 text-[11px] leading-5 text-slate-400">This unlocks only the encrypted Vault identity already saved on this origin. It does not create a replacement or authorize a payer transaction.</p><input type="password" value={vaultPassphrase} onChange={(event) => setVaultPassphrase(event.target.value)} placeholder="Vault recovery passphrase" autoComplete="current-password" className="mt-3 min-h-[40px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 text-sm text-white outline-none focus:border-amber-300/60" /><button type="button" onClick={() => void unlockVault()} disabled={busy !== null || !vaultPassphrase} className="mt-2 min-h-[40px] rounded-lg border border-amber-300/30 px-3 text-[11px] font-semibold text-amber-100 hover:bg-amber-300/10 disabled:opacity-40">{busy === "unlock-vault" ? "Synchronizing Vault…" : "Unlock and sync Vault"}</button></div>}
        </section>

        <section className="rounded-xl border border-white/[0.08] bg-[#111318] p-2.5">
          <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2"><Clipboard className="h-4 w-4 text-sky-300" /><h2 className="text-sm font-semibold text-white">{currentRequest ? "Receiving request details" : "New request preview"}</h2></div><div className="flex items-center gap-2">{currentRequest && <span className="rounded-md bg-white/[0.06] px-2 py-1 text-[10px] text-slate-400">{STATUS_LABELS[currentRequest.status]}</span>}{currentRequest && <button type="button" onClick={startNewRequest} className="min-h-[32px] rounded-md border border-sky-400/25 px-2.5 text-[10px] font-semibold text-sky-100 hover:bg-sky-400/10">New request</button>}</div></div>
          <p className="mt-2 text-[11px] leading-5 text-slate-400">{currentRequest ? "This request is selected explicitly. Its link, accounting and reconciliation state are isolated from the new-request composer." : "Enter an amount to preview the payer debit and expected Vault credit. No request or payment link exists until you create one."}</p>
          {currentRequest ? <div className="mt-4 space-y-3 text-[11px]">
            <div className="rounded-lg border border-white/[0.07] bg-[#090A0D] p-3"><div className="flex justify-between gap-3"><span className="text-slate-500">Request</span><span className="font-mono text-slate-300">{currentRequest.requestId.slice(0, 20)}…</span></div><div className="mt-1 flex justify-between gap-3"><span className="text-slate-500">Amount</span><span className="font-mono text-white">{currentRequest.amountUsdc} USDC</span></div><div className="mt-1 flex justify-between gap-3"><span className="text-slate-500">Network</span><span className="text-slate-300">{sourceLabel(currentRequest.sourceChain)}</span></div>{currentRequest.memo && <div className="mt-1 flex justify-between gap-3"><span className="text-slate-500">Reference</span><span className="text-right text-slate-300">{currentRequest.memo}</span></div>}{currentRequest.receivingAddress && <div className="mt-1 flex justify-between gap-3"><span className="text-slate-500">Private receiving address</span><span className="font-mono text-slate-300">{shortAddress(currentRequest.receivingAddress)}</span></div>}</div>
            {currentRequest.receivingAddress && <button type="button" onClick={() => void copyPaymentLink()} disabled={busy !== null || ["preparing-receiver", "failed"].includes(currentRequest.status)} className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-sky-400/30 px-3 text-[11px] font-semibold text-sky-100 hover:bg-sky-400/10 disabled:opacity-40">{copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" /> : <Clipboard className="h-3.5 w-3.5" />}{copied ? "Payment link copied" : "Copy payment link"}</button>}
            {active && currentRequest.receivingAddress && <div className="rounded-lg border border-white/[0.07] bg-[#090A0D] p-3"><div className="font-medium text-slate-300">Verify received payment</div><p className="mt-1 leading-5 text-slate-500">The payer’s browser does not share localStorage with this browser. Import the confirmed source burn hash from their receipt; Tacenda verifies the chain, native USDC, CCTP destination, recipient, amount, attestation, nonce and replay state before shielding.</p><label className="mt-3 block text-[10px] text-slate-500">Payer transaction hash<input aria-label="Payer transaction hash" value={sourceHashInput} onChange={(event) => setSourceHashInput(event.target.value)} placeholder="0x confirmed source burn hash" className="mt-1 min-h-[40px] w-full rounded-lg border border-white/[0.1] bg-[#111318] px-3 font-mono text-[11px] text-white outline-none focus:border-sky-400/60" /></label><button type="button" onClick={() => void importPaymentEvidence()} disabled={busy !== null || !sourceHashInput.trim()} className="mt-2 min-h-[40px] w-full rounded-lg border border-sky-400/30 px-3 text-[11px] font-semibold text-sky-100 hover:bg-sky-400/10 disabled:opacity-40">{busy === "import-evidence" ? "Verifying public payment…" : "Verify received payment"}</button>{currentRequest.sourceTxHash && <button type="button" onClick={() => void shieldIntoVault()} disabled={busy !== null || !sppVaultAccess || currentRequest.status === "complete"} className="mt-2 min-h-[42px] w-full rounded-lg bg-emerald-400 px-3 text-[11px] font-semibold text-slate-950 hover:bg-emerald-300 disabled:opacity-40">{busy === "shield" ? "Shielding into Private Vault…" : sppVaultAccess ? "Shield verified payment into Vault" : "Unlock Vault to shield payment"}</button>}</div>}
            <div className="rounded-lg border border-white/[0.06] p-3 text-slate-500"><div className="font-medium text-slate-300">Request status</div><div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">{(["preparing-receiver", "awaiting-payment", "source-submitted", "attestation", "arrived-stellar", "shielding", "complete"] as ReceivingRequestStatus[]).map((stage) => <span key={stage} className={currentRequest.status === stage ? "text-sky-200" : ""}>{STATUS_LABELS[stage]}</span>)}</div><details className="mt-3 border-t border-white/[0.07] pt-2"><summary className="cursor-pointer text-[11px] text-sky-300">Technical request details</summary><p className="mt-2 leading-5">The public link contains only a versioned unsigned request: request identifier, Testnet native USDC, exact amount, source network, independent receiving G address and optional reference. It never contains the protected Vault identity, passphrase or browser storage. An unsigned link is not an authenticated invoice; confirm the request with the receiver through a trusted channel before authorization.</p>{currentRequest.sourceTxHash && <a className="mt-2 inline-flex items-center gap-1 text-sky-300 hover:text-sky-200" href={`${CCTP_EVM_TESTNET_ROUTES[currentRequest.sourceChain].explorerTx}${currentRequest.sourceTxHash}`} target="_blank" rel="noreferrer">Open source transaction <ExternalLink className="h-3 w-3" /></a>}</details></div>
          </div> : quoteMatchesDraft && quote && targetUnits ? <div className="mt-5 rounded-lg border border-sky-400/15 bg-sky-400/[0.04] p-3 text-[11px] text-slate-300"><div className="font-medium text-sky-100">Current draft preview</div><div className="mt-3 space-y-1.5"><div className="flex justify-between gap-3"><span className="text-slate-500">Requested arrival</span><span className="font-mono text-white">{formatSixDecimalUnits(targetUnits)} USDC</span></div><div className="flex justify-between gap-3"><span className="text-slate-500">Sender network</span><span className="text-slate-200">{sourceLabel(sourceChain)}</span></div><div className="flex justify-between gap-3"><span className="text-slate-500">Expected payer debit</span><span className="font-mono text-white">{quote.expectedGrossUsdc} USDC</span></div><div className="flex justify-between gap-3"><span className="text-slate-500">Expected Vault credit</span><span className="font-mono text-white">{draftIsValid ? formatSevenDecimalUnits(targetUnits * 10n - 1000n) : "—"} USDC</span></div>{referenceInput.trim() && <div className="flex justify-between gap-3"><span className="text-slate-500">Reference</span><span className="text-right text-slate-200">{referenceInput.trim()}</span></div>}</div><p className="mt-3 text-[10px] leading-4 text-slate-500">Create the request to generate its independent receiving address and payment link.</p></div> : <div className="mt-5 rounded-lg border border-dashed border-white/[0.1] px-3 py-5 text-center text-[11px] text-slate-500">Enter a positive amount and select a supported sender network to preview receiving instructions and exact draft accounting.</div>}
        </section>
      </div>
      {error && <div role="alert" className="flex gap-2 rounded-lg border border-rose-400/20 bg-rose-400/[0.05] p-3 text-xs text-rose-200"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}
      <div className="flex items-start justify-between gap-3 rounded-lg border border-white/[0.07] bg-[#0d0f13] px-3 py-2.5 text-[11px] text-slate-400"><span>{status}</span><span className="shrink-0 text-slate-600">No automatic wallet authorization</span></div>
      {requests.length > 0 && <section className="rounded-xl border border-white/[0.08] bg-[#111318] p-3"><div className="mb-3 flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold text-white">Active receiving requests</h2><p className="mt-0.5 text-[11px] text-slate-500">Saved in this browser; public links contain no passphrases or private keys. Completed receipts remain in Activity.</p></div><button type="button" onClick={refreshRequests} disabled={busy !== null} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/[0.1] px-2.5 text-[10px] font-semibold text-slate-300 hover:bg-white/[0.05] disabled:opacity-40"><RefreshCw className={busy === "refresh-requests" ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />{busy === "refresh-requests" ? "Refreshing…" : "Refresh"}</button></div><div className="mb-3 text-[10px] text-slate-600">{activeRequestCount} active · last checked {checkedLabel}</div><div className="space-y-2">{requests.slice(0, 5).map((request) => <button key={request.requestId} type="button" onClick={() => selectRequest(request)} className={`w-full rounded-lg border p-3 text-left transition hover:bg-white/[0.03] ${currentRequest?.requestId === request.requestId ? "border-sky-400/30 bg-sky-400/[0.04]" : "border-white/[0.07] bg-[#090A0D]"}`}><div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-xs font-medium text-white">{request.status === "complete" ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" /> : <RefreshCw className="h-3.5 w-3.5 text-sky-300" />}{request.amountUsdc} USDC · {sourceLabel(request.sourceChain)}</span><span className="text-[10px] text-slate-500">{STATUS_LABELS[request.status]}</span></div><div className="mt-1 text-[11px] text-slate-500">{request.memo || "No reference"} · {new Date(request.updatedAt).toLocaleString()}</div></button>)}</div></section>}
    </div>
    </>
  );
}
