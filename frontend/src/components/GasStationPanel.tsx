"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, ExternalLink, Fuel, ShieldAlert, X } from "lucide-react";
import { NetworkMode } from "@/lib/types";
import { TransactionConfirmationModal } from "@/components/TransactionConfirmationModal";
import { GaslessUsdcFlow } from "@/components/GaslessUsdcFlow";
import {
  getGasStationPresets,
  GasStationExecutionRouteId,
  GasStationQuote,
  GasStationReceipt,
  formatWei,
  formatXlmStroops,
  inspectGasStationDelivery,
  loadGasStationState,
  persistGasStationReceipt,
  quoteGasStation,
  submitGasStationQuote,
} from "@/lib/gasStation";
import {
  GAS_STATION_ROUTES,
  GasStationRouteId,
  getGasStationRoute,
} from "@/lib/gasStationRoutes";

interface GasStationPanelProps {
  open: boolean;
  networkMode: NetworkMode;
  sourceAddress: string | null;
  destinationAddress: string | null;
  evmProviderKey?: string;
  evmProvider?: "okx" | "metamask";
  protectedStellarAddress?: string;
  requiredGasWei?: string;
  onConnectStellar: () => Promise<void>;
  onOpenWalletPicker: () => void;
  onClose: () => void;
  onReturnToPay?: () => void;
  onRefreshPortfolio?: () => Promise<void>;
  onOpenActivity?: () => void;
}

type RefillPreset = "emergency" | "smallReserve" | "custom";

function parseWei(value: string): string | null {
  const trimmed = value.trim();
  if (!/^\d+(?:\.\d{1,18})?$/.test(trimmed)) return null;
  const [whole, fraction = ""] = trimmed.split(".");
  const units = BigInt(whole) * 1_000_000_000_000_000_000n + BigInt(fraction.padEnd(18, "0"));
  return units > 0n ? units.toString() : null;
}

function shortAddress(value: string | null | undefined): string {
  if (!value) return "Not connected";
  return `${value.slice(0, 8)}…${value.slice(-6)}`;
}

function statusTone(status: GasStationReceipt["status"]): string {
  if (status === "exact-native-credit-received") return "border-emerald-500/30 bg-emerald-500/[0.07] text-emerald-100";
  if (status === "failed" || status === "unexpected-discrepancy" || status === "excess-native-credit" || status === "insufficient-native-credit") return "border-amber-500/30 bg-amber-500/[0.07] text-amber-100";
  return "border-sky-500/25 bg-sky-500/[0.06] text-sky-100";
}

export function GasStationPanel({
  open,
  networkMode,
  sourceAddress,
  destinationAddress,
  evmProviderKey,
  evmProvider,
  protectedStellarAddress,
  requiredGasWei = "0",
  onConnectStellar,
  onOpenWalletPicker,
  onClose,
  onReturnToPay,
  onRefreshPortfolio,
  onOpenActivity,
}: GasStationPanelProps) {
  const [preset, setPreset] = useState<RefillPreset>("smallReserve");
  const [customAmount, setCustomAmount] = useState("0.000025");
  const [selectedRouteId, setSelectedRouteId] = useState<GasStationRouteId>("arbitrum-sepolia");
  const [quote, setQuote] = useState<GasStationQuote | null>(null);
  const [receipt, setReceipt] = useState<GasStationReceipt | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationReceipt, setConfirmationReceipt] = useState<GasStationReceipt | null>(null);
  const [fundingMode, setFundingMode] = useState<"stellar" | "usdc">("stellar");

  const requiredWei = useMemo(() => {
    try { return BigInt(requiredGasWei || "0"); } catch { return 0n; }
  }, [requiredGasWei]);
  const selectedRoute = getGasStationRoute(selectedRouteId);
  const selectedPresets = selectedRoute.executable
    ? getGasStationPresets(selectedRouteId as GasStationExecutionRouteId)
    : getGasStationPresets("arbitrum-sepolia");
  const receiptRoute = getGasStationRoute(receipt?.routeId ?? selectedRouteId);
  const recommendedWei = requiredWei > selectedPresets.smallReserve ? requiredWei : selectedPresets.smallReserve;

  useEffect(() => {
    if (!open) {
      setQuote(null);
      setError(null);
      return undefined;
    }
    setQuote(null);
    setError(null);
  }, [destinationAddress, open, requiredGasWei, selectedRouteId, sourceAddress]);

  useEffect(() => {
    if (!open) return undefined;
    const state = loadGasStationState();
    if (state.active) {
      setReceipt(state.active);
      if (state.active.status === "exact-native-credit-received") setConfirmationReceipt(state.active);
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, onClose, open]);

  useEffect(() => {
    if (!open || !receipt || ["exact-native-credit-received", "failed", "unexpected-discrepancy", "excess-native-credit", "insufficient-native-credit"].includes(receipt.status)) return undefined;
    let cancelled = false;
    const check = async () => {
      try {
        const next = await inspectGasStationDelivery(receipt);
        if (cancelled) return;
        setReceipt(next);
        persistGasStationReceipt(next);
        if (next.status === "exact-native-credit-received") {
          setConfirmationReceipt(next);
          await onRefreshPortfolio?.();
        }
      } catch (nextError) {
        if (!cancelled) setError(nextError instanceof Error ? nextError.message : "Delivery status could not be checked.");
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), 8_000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [open, onRefreshPortfolio, receipt?.id, receipt?.status]);

  const selectedWei = (): string | null => {
    if (preset === "emergency") return selectedPresets.emergency.toString();
    if (preset === "smallReserve") return selectedPresets.smallReserve.toString();
    return parseWei(customAmount);
  };

  const handleQuote = async (): Promise<void> => {
    setError(null);
    if (!selectedRoute.executable) {
      setQuote(null);
      setError(`${selectedRoute.label} is unavailable. ${selectedRoute.reason}`);
      return;
    }
    if (networkMode !== "testnet") {
      setError("Gas Station is available on Stellar Testnet routes only. Switch from Demo Simulator first.");
      return;
    }
    if (!sourceAddress) {
      setError("Connect a public Stellar signer before quoting the refill.");
      return;
    }
    if (protectedStellarAddress && sourceAddress === protectedStellarAddress) {
      setError("The protected SPP note-owner identity cannot fund public Gas Station activity. Connect a separate public Stellar account.");
      return;
    }
    if (!destinationAddress) {
      setError("Connect the destination EVM wallet first; Gas Station sends only to that reviewed wallet.");
      return;
    }
    const amountWei = selectedWei();
    if (!amountWei) {
      setError(`Enter a positive custom ${selectedRoute.nativeAsset} amount with at most 18 decimals.`);
      return;
    }
    setBusy(true);
    try {
      setQuote(await quoteGasStation({ sourceAccount: sourceAddress, recipient: destinationAddress, amountWei, routeId: selectedRouteId as GasStationExecutionRouteId }));
    } catch (nextError) {
      setQuote(null);
      setError(nextError instanceof Error ? nextError.message : "The state-aware Gas Station quote failed; no transaction was created.");
    } finally {
      setBusy(false);
    }
  };

  const handleAuthorize = async (): Promise<void> => {
    if (!quote || quote.status !== "ready") return;
    setBusy(true);
    setError(null);
    try {
      const submitted = await submitGasStationQuote(quote);
      const next: GasStationReceipt = {
        version: 1,
        id: `${submitted.sourceTxHash}:${submitted.quote.fingerprint}`,
        routeId: submitted.quote.routeId,
        sourceAccount: submitted.quote.sourceAccount,
        recipient: submitted.quote.recipient,
        amountWei: submitted.quote.amountWei,
        requestedAt: Date.now(),
        sourceTxHash: submitted.sourceTxHash,
        nativeBalanceBeforeWei: submitted.quote.recipientBalanceBeforeWei,
        status: "submitted",
        statusMessage: "Signed and submitted on Stellar; waiting for source confirmation.",
        expectedTotalStroops: submitted.quote.expectedTotalStroops,
        maximumAuthorizedStroops: submitted.quote.maximumAuthorizedStroops,
        quoteFingerprint: submitted.quote.fingerprint,
      };
      setReceipt(next);
      persistGasStationReceipt(next);
      setQuote(null);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "The customer-controlled Stellar authorization failed; no retry was submitted.");
    } finally {
      setBusy(false);
    }
  };

  const handleRefresh = async (): Promise<void> => {
    if (!receipt || busy) return;
    setBusy(true);
    setError(null);
    try {
      const next = await inspectGasStationDelivery(receipt);
      setReceipt(next);
      persistGasStationReceipt(next);
      if (next.status === "exact-native-credit-received") {
        setConfirmationReceipt(next);
        await onRefreshPortfolio?.();
      }
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Delivery verification failed closed.");
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <>
    {confirmationReceipt && <TransactionConfirmationModal
      open
      status="success"
      amount={formatWei(confirmationReceipt.amountWei)}
      asset={receiptRoute.nativeAsset}
      recipient={confirmationReceipt.recipient}
      destination={receiptRoute.label}
      paymentType="Gas Station refill"
      fee={`Expected XLM ${formatXlmStroops(confirmationReceipt.expectedTotalStroops)}; maximum authorized XLM ${formatXlmStroops(confirmationReceipt.maximumAuthorizedStroops)}`}
      message="The exact native gas amount was delivered once and the destination receipt was verified."
      links={[
        ...(confirmationReceipt.sourceTxHash ? [{ label: "Stellar source", hash: confirmationReceipt.sourceTxHash, url: `https://stellar.expert/explorer/testnet/tx/${confirmationReceipt.sourceTxHash}` }] : []),
        ...(confirmationReceipt.destinationTxHash ? [{ label: `${receiptRoute.label} delivery`, hash: confirmationReceipt.destinationTxHash, url: `${receiptRoute.explorerUrl}/${confirmationReceipt.destinationTxHash}` }] : []),
      ]}
      technicalDetails={["Receiver event and GUID consumption were verified before this success message.", ...(confirmationReceipt.guid ? [`LayerZero GUID: ${confirmationReceipt.guid}`] : [])]}
      onViewReceipt={() => { setConfirmationReceipt(null); onClose(); onOpenActivity?.(); }}
      onDone={() => setConfirmationReceipt(null)}
    />}
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-[12vh] backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="gas-station-title">
      <div className="max-h-[calc(100dvh-24px)] w-full max-w-[720px] overflow-y-auto rounded-2xl border border-white/[0.1] bg-[#111318] p-2.5 shadow-2xl lg:max-h-[calc(100dvh-32px)]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-400/10 text-amber-300">
              <Fuel className="h-4 w-4" />
            </div>
            <div>
              <h2 id="gas-station-title" className="text-sm font-semibold text-white">Refuel {fundingMode === "usdc" ? "Arbitrum Sepolia" : selectedRoute.label}</h2>
              <p className="mt-0.5 text-[11px] text-slate-400">{fundingMode === "usdc" ? "Customer-authorized native USDC → 0.000005 ETH through Tacenda's Stellar treasury." : <>Customer-funded XLM → native {selectedRoute.nativeAsset}, settled through the configured Stellar route.</>}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close Gas Station" className="rounded-md p-1.5 text-slate-500 transition hover:bg-white/[0.06] hover:text-white disabled:opacity-40"><X className="h-4 w-4" /></button>
        </div>

        <div className="mt-3 grid grid-cols-2 rounded-lg border border-white/[0.08] bg-[#090A0D] p-1" role="tablist" aria-label="Gas Station funding method">
          <button type="button" role="tab" aria-selected={fundingMode === "stellar"} onClick={() => setFundingMode("stellar")} className={`min-h-[36px] rounded-md px-3 text-[11px] font-semibold transition lg:min-h-[32px] ${fundingMode === "stellar" ? "bg-white/[0.1] text-white" : "text-slate-500 hover:text-slate-300"}`}>Fund with XLM</button>
          <button type="button" role="tab" aria-selected={fundingMode === "usdc"} onClick={() => setFundingMode("usdc")} className={`min-h-[36px] rounded-md px-3 text-[11px] font-semibold transition lg:min-h-[32px] ${fundingMode === "usdc" ? "bg-sky-400/15 text-sky-100" : "text-slate-500 hover:text-slate-300"}`}>Fund with USDC · no ETH</button>
        </div>

        {fundingMode === "usdc" ? <GaslessUsdcFlow
          networkMode={networkMode}
          customerAddress={destinationAddress}
          evmProviderKey={evmProviderKey}
          evmProvider={evmProvider}
          onOpenWalletPicker={onOpenWalletPicker}
        /> : <>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-2">
            <label htmlFor="gas-station-destination" className="text-[10px] uppercase tracking-wide text-slate-500">Destination network</label>
            <select id="gas-station-destination" aria-label="Destination network" value={selectedRouteId} disabled={busy || Boolean(receipt)} onChange={(event) => {
              const nextId = event.target.value as GasStationRouteId;
              const nextRoute = getGasStationRoute(nextId);
              setSelectedRouteId(nextId);
              setQuote(null);
              setError(nextRoute.executable ? null : `${nextRoute.label} is unavailable. ${nextRoute.reason}`);
            }} className="mt-1 w-full bg-transparent text-xs font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 disabled:opacity-60">
              {GAS_STATION_ROUTES.map((route) => <option key={route.id} value={route.id} disabled={!route.executable} className="bg-[#111318] text-white">{route.label} — {route.executable ? "verified" : "unavailable"}</option>)}
            </select>
            <div className={`mt-1 text-[10px] ${selectedRoute.executable ? "text-emerald-300" : "text-amber-200"}`}>{selectedRoute.executable ? "Executable route" : selectedRoute.status.replaceAll("-", " ")}</div>
          </div>
          <div className="rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-2"><div className="text-[10px] uppercase tracking-wide text-slate-500">Destination wallet</div><div className="mt-1 truncate font-mono text-[11px] text-white">{shortAddress(destinationAddress)}</div></div>
        </div>

        {!selectedRoute.executable && <div className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/[0.06] p-3 text-[11px] leading-5 text-amber-100" role="status"><div className="font-semibold">Route unavailable for authorization</div><p className="mt-1 text-amber-100/75">{selectedRoute.reason}</p></div>}

        {!sourceAddress ? (
          <div className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/[0.06] p-3 text-[11px] leading-5 text-amber-100">
            <div className="font-semibold">A public Stellar funding signer is required</div>
            <p className="mt-1 text-amber-100/75">Tacenda will ask Freighter to sign from your own G-account. It will not use the protected SPP note owner, a deployer, a server secret or a sponsor.</p>
            <button type="button" onClick={() => void onConnectStellar()} disabled={busy} className="mt-3 min-h-[40px] rounded-lg bg-sky-500 px-3.5 py-2 text-[11px] font-semibold text-slate-950 transition hover:bg-sky-400 active:scale-[0.98] disabled:opacity-40">Connect public Stellar signer</button>
          </div>
        ) : (
          <div className="mt-3 rounded-lg border border-white/[0.08] bg-[#090A0D] p-2.5">
            <div className="flex items-center justify-between gap-3"><span className="text-[10px] uppercase tracking-wide text-slate-500">XLM funding identity</span><span className="font-mono text-[11px] text-emerald-200">{shortAddress(sourceAddress)}</span></div>
            {protectedStellarAddress && sourceAddress === protectedStellarAddress && <p className="mt-2 text-[11px] text-amber-200">This address is the protected SPP note owner and cannot be used here.</p>}
          </div>
        )}

        {!receipt && <>
          <div className="mt-3 flex items-center justify-between gap-3"><div><div className="text-xs font-semibold text-white">Choose refill amount</div><div className="mt-0.5 text-[11px] text-slate-500">Emergency and Small reserve use measured {selectedRoute.nativeAsset} route costs.</div></div><span className="font-mono text-[11px] text-amber-200">Required: {formatWei(requiredWei)} {selectedRoute.nativeAsset}</span></div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {(["emergency", "smallReserve", "custom"] as const).map((item) => {
              const label = item === "emergency" ? "Emergency" : item === "smallReserve" ? "Small reserve" : "Custom";
              const amount = item === "emergency" ? selectedPresets.emergency : item === "smallReserve" ? selectedPresets.smallReserve : null;
              return <button key={item} type="button" onClick={() => setPreset(item)} className={`min-h-[48px] rounded-lg border px-2 text-left transition ${preset === item ? "border-amber-400/60 bg-amber-400/10 text-amber-100" : "border-white/[0.08] bg-[#090A0D] text-slate-300 hover:border-white/[0.18]"}`}><span className="block text-[11px] font-semibold">{label}</span><span className="mt-1 block font-mono text-[10px] text-slate-500">{amount ? `${formatWei(amount)} ${selectedRoute.nativeAsset}` : "Enter amount"}</span></button>;
            })}
          </div>
          {preset === "custom" && <input value={customAmount} onChange={(event) => setCustomAmount(event.target.value)} inputMode="decimal" aria-label={`Custom ${selectedRoute.nativeAsset} refill amount`} className="mt-2 min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 font-mono text-xs text-white outline-none focus:border-amber-400/60" placeholder={`0.000025 ${selectedRoute.nativeAsset}`} />}
          {requiredWei > selectedPresets.smallReserve && <p className="mt-2 text-[11px] text-amber-200">This payment needs more than the Small reserve preset. Use Custom with at least {formatWei(recommendedWei)} {selectedRoute.nativeAsset}; the quote will recheck the exact operation.</p>}
          <div className="mt-3 flex gap-2"><button type="button" onClick={() => void handleQuote()} disabled={busy || !selectedRoute.executable || !sourceAddress || !destinationAddress || (protectedStellarAddress ? sourceAddress === protectedStellarAddress : false)} className="min-h-[42px] flex-1 rounded-lg border border-amber-300/40 bg-amber-300/10 px-3 text-[11px] font-semibold text-amber-100 transition hover:bg-amber-300/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Fresh quote and simulation…" : "Get fresh XLM quote"}</button><button type="button" onClick={onOpenWalletPicker} disabled={busy} className="min-h-[42px] rounded-lg border border-white/[0.1] px-3 text-[11px] font-semibold text-slate-300 transition hover:bg-white/[0.05] disabled:opacity-40">Wallets</button></div>
        </>}

        {quote && !receipt && <section className="mt-4 rounded-lg border border-sky-500/25 bg-sky-500/[0.05] p-3" aria-live="polite"><div className="flex items-center justify-between gap-3"><div className="text-xs font-semibold text-sky-100">Refill review</div><span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${quote.status === "ready" ? "bg-emerald-400/10 text-emerald-200" : "bg-amber-400/10 text-amber-200"}`}>{quote.status === "ready" ? "Ready" : "Insufficient XLM"}</span></div><div className="mt-3 space-y-2 text-[11px] text-slate-300"><div className="flex justify-between gap-3"><span>Native gas delivered</span><span className="font-mono tabular-nums text-white">{formatWei(quote.amountWei)} {selectedRoute.nativeAsset}</span></div><div className="flex justify-between gap-3"><span>Expected XLM expenditure</span><span className="font-mono tabular-nums text-white">{formatXlmStroops(quote.expectedTotalStroops)} XLM</span></div><div className="flex justify-between gap-3"><span>Maximum authorized XLM</span><span className="font-mono tabular-nums text-amber-100">{formatXlmStroops(quote.maximumAuthorizedStroops)} XLM</span></div><div className="flex justify-between gap-3"><span>Spendable XLM above reserve</span><span className="font-mono tabular-nums text-white">{formatXlmStroops(quote.availableAboveReserveStroops)} XLM</span></div></div><p className="mt-3 text-[10px] leading-4 text-slate-500">Quote expires in {Math.max(0, Math.ceil((quote.expiresAt - Date.now()) / 1000))}s. It is bound to this source, destination, amount, LayerZero fee, Soroban resource fee and reviewed envelope; any security-field or account-sequence change blocks signing.</p><button type="button" onClick={() => void handleAuthorize()} disabled={busy || quote.status !== "ready"} className="mt-3 min-h-[42px] w-full rounded-lg bg-sky-500 px-3 py-2 text-[11px] font-semibold text-slate-950 transition hover:bg-sky-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Validating reviewed transaction…" : "Authorize Stellar refill"}</button></section>}

        {receipt && <section className={`mt-4 rounded-lg border p-3 ${statusTone(receipt.status)}`} role="status" aria-live="polite"><div className="flex items-start justify-between gap-3"><div className="flex items-center gap-2 text-xs font-semibold">{receipt.status === "exact-native-credit-received" ? <Check className="h-4 w-4" /> : <Fuel className="h-4 w-4" />}{receipt.status === "exact-native-credit-received" ? "Refill completed" : "Gas Station tracking"}</div></div><p className="mt-2 text-[11px] leading-5 opacity-85">{receipt.statusMessage}</p><div className="mt-3 grid gap-1.5 text-[11px] opacity-90 sm:grid-cols-2"><span>Destination gas <strong className="ml-1 font-mono">{formatWei(receipt.amountWei)} {receiptRoute.nativeAsset}</strong></span><span>Maximum XLM <strong className="ml-1 font-mono">{formatXlmStroops(receipt.maximumAuthorizedStroops)}</strong></span><span>Source <strong className="ml-1 font-mono">{shortAddress(receipt.sourceAccount)}</strong></span><span>Recipient <strong className="ml-1 font-mono">{shortAddress(receipt.recipient)}</strong></span></div><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => void handleRefresh()} disabled={busy || receipt.status === "exact-native-credit-received"} className="min-h-[40px] rounded-lg border border-current/30 px-3 text-[11px] font-semibold transition hover:bg-white/[0.06] disabled:opacity-40">{busy ? "Checking evidence…" : "Refresh delivery"}</button>{onReturnToPay && <button type="button" onClick={onReturnToPay} className="min-h-[40px] rounded-lg border border-white/[0.15] px-3 text-[11px] font-semibold text-slate-200 transition hover:bg-white/[0.06]">Return to Pay</button>}</div><details className="mt-3 border-t border-current/20 pt-2"><summary className="cursor-pointer text-[11px] font-medium">Transaction evidence</summary><div className="mt-2 space-y-1.5 font-mono text-[10px]"><div>Internal status: {receipt.status}</div><div>Exact amount: {receipt.amountWei} wei {receiptRoute.nativeAsset}</div><div>GUID: {receipt.guid || "awaiting source confirmation"}</div>{receipt.sourceTxHash && <a className="flex items-center gap-1.5 hover:underline" href={`https://stellar.expert/explorer/testnet/tx/${receipt.sourceTxHash}`} target="_blank" rel="noreferrer">Stellar source <ExternalLink className="h-3 w-3" /></a>}{receipt.destinationTxHash && <a className="flex items-center gap-1.5 hover:underline" href={`${receiptRoute.explorerUrl}/${receipt.destinationTxHash}`} target="_blank" rel="noreferrer">{receiptRoute.label} delivery <ExternalLink className="h-3 w-3" /></a>}</div></details></section>}

        {error && <div className="mt-3 flex gap-2 rounded-lg border border-red-500/30 bg-red-500/[0.08] p-3 text-[11px] leading-5 text-red-200" role="alert"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}
        <div className="mt-4 flex items-start gap-2 border-t border-white/[0.08] pt-3 text-[10px] leading-4 text-slate-500"><ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" /><span>Public Stellar-to-{selectedRoute.label} funding creates a visible cross-chain relationship. It is gas utility, not a privacy proof. Automatic resend, refund and payment execution are disabled.</span></div>
        </>}
      </div>
    </div>
    </>
  );
}
