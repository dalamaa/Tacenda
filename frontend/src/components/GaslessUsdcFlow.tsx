"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ExternalLink, ShieldAlert, WalletCards } from "lucide-react";
import { GASLESS_MIN_AUTHORIZATION_HEADROOM_SECONDS, formatUsdcUnits, formatWei18, gaslessAuthorizationTypedData, recoverGaslessAuthorizationSigner, type GaslessResponse } from "@/lib/gaslessUsdc";
import { requestEip6963Providers, resolveDiscoveredEvmProvider } from "@/lib/evmWalletDiscovery";

interface GaslessUsdcFlowProps {
  networkMode: "simulator" | "testnet";
  customerAddress: string | null;
  evmProviderKey?: string;
  evmProvider?: "okx" | "metamask";
  onOpenWalletPicker: () => void;
}

const REQUEST_STORAGE_KEY = "tacenda:gasless-usdc:request:v1";

function shortAddress(value: string | undefined): string {
  if (!value) return "Not connected";
  return `${value.slice(0, 8)}…${value.slice(-6)}`;
}

function isTerminal(state: string): boolean {
  return state === "settled" || state === "refunded" || state === "expired";
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store", headers: { "Content-Type": "application/json", ...(init?.headers || {}) } });
  const body = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(body.error || "The USDC-funded Testnet gas refill failed.");
  return body;
}

export function GaslessUsdcFlow({ networkMode, customerAddress, evmProviderKey, evmProvider, onOpenWalletPicker }: GaslessUsdcFlowProps) {
  const [quote, setQuote] = useState<GaslessResponse | null>(null);
  const [current, setCurrent] = useState<GaslessResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = current?.request.id || quote?.request.id || null;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = window.localStorage.getItem(REQUEST_STORAGE_KEY);
    if (!stored) return;
    void requestJson<GaslessResponse>(`/api/gasless/status?requestId=${encodeURIComponent(stored)}`)
      .then(setCurrent)
      .catch(() => window.localStorage.removeItem(REQUEST_STORAGE_KEY));
  }, []);

  useEffect(() => {
    if (!requestId || isTerminal(current?.request.state || quote?.request.state || "")) return undefined;
    let cancelled = false;
    const poll = async () => {
      try {
        const next = await requestJson<GaslessResponse>(`/api/gasless/status?requestId=${encodeURIComponent(requestId)}`);
        if (!cancelled) setCurrent(next);
      } catch (nextError) {
        if (!cancelled) setError(nextError instanceof Error ? nextError.message : "The gasless status could not be checked.");
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 7_000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [current?.request.state, quote?.request.state, requestId]);

  const handleQuote = async (): Promise<void> => {
    setError(null);
    if (networkMode !== "testnet") {
      setError("USDC-funded gas refill is available on Arbitrum Sepolia Testnet only.");
      return;
    }
    if (!customerAddress) {
      setError("Connect the customer EVM wallet first. A Stellar wallet is not required for this route.");
      return;
    }
    setBusy(true);
    try {
      const next = await requestJson<GaslessResponse>("/api/gasless/quote", { method: "POST", body: JSON.stringify({ customerAddress }) });
      setQuote(next);
      setCurrent(null);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "The fixed USDC-funded gas refill quote failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleAuthorize = async (): Promise<void> => {
    if (!quote || !customerAddress) return;
    setError(null);
    setBusy(true);
    try {
      await requestEip6963Providers();
      const selection = await resolveDiscoveredEvmProvider(evmProvider, evmProviderKey, false, customerAddress);
      if (!selection) throw new Error("The selected EVM wallet is not available. Reconnect the reviewed customer wallet and retry.");
      const chainId = await selection.provider.request({ method: "eth_chainId" });
      if (Number(BigInt(String(chainId))) !== 421614) await selection.provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x66eee" }] });
      const confirmedChainId = await selection.provider.request({ method: "eth_chainId" });
      if (Number(BigInt(String(confirmedChainId))) !== 421614) throw new Error("The selected wallet is not on Arbitrum Sepolia; no authorization was submitted.");
      const activeAccounts = await selection.provider.request({ method: "eth_accounts" });
      const active = Array.isArray(activeAccounts) ? String(activeAccounts[0] || "") : "";
      if (active.toLowerCase() !== customerAddress.toLowerCase()) throw new Error("The reviewed customer wallet changed; no authorization was submitted.");
      const latestBlock = await selection.provider.request({ method: "eth_getBlockByNumber", params: ["latest", false] }) as { timestamp?: string } | null;
      const chainNow = latestBlock?.timestamp ? Number(BigInt(latestBlock.timestamp)) : NaN;
      if (!Number.isFinite(chainNow) || chainNow + GASLESS_MIN_AUTHORIZATION_HEADROOM_SECONDS >= Number(quote.request.validBefore)) {
        setQuote(null);
        throw new Error("This quote is expired or too close to expiry. Request a fresh quote before signing.");
      }
      const typedData = gaslessAuthorizationTypedData(quote.request);
      const signature = await selection.provider.request({ method: "eth_signTypedData_v4", params: [customerAddress, JSON.stringify(typedData)] });
      if (typeof signature !== "string" || !/^0x[0-9a-f]{130}$/i.test(signature)) throw new Error("The wallet returned an invalid EIP-3009 signature; no collection was submitted.");
      const recoveredSigner = await recoverGaslessAuthorizationSigner(quote.request, signature.toLowerCase() as `0x${string}`);
      if (recoveredSigner.toLowerCase() !== customerAddress.toLowerCase()) throw new Error(`The wallet signature recovered ${recoveredSigner}, not the reviewed customer; no collection was submitted.`);
      const collected = await requestJson<GaslessResponse>("/api/gasless/collect", { method: "POST", body: JSON.stringify({ requestId: quote.request.id, customerAddress, signature }) });
      setCurrent(collected);
      setQuote(null);
      window.localStorage.setItem(REQUEST_STORAGE_KEY, collected.request.id);
      setCurrent(await requestJson<GaslessResponse>("/api/gasless/advance", { method: "POST", body: JSON.stringify({ requestId: collected.request.id }) }));
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "The customer authorization failed; no second request was submitted.");
    } finally {
      setBusy(false);
    }
  };

  const handleRefund = async (): Promise<void> => {
    if (!current?.request.id) return;
    setBusy(true);
    setError(null);
    try {
      setCurrent(await requestJson<GaslessResponse>("/api/gasless/refund", { method: "POST", body: JSON.stringify({ requestId: current.request.id }) }));
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "The exact USDC refund could not be completed.");
    } finally {
      setBusy(false);
    }
  };

  const tracked = current?.request || quote?.request;
  const status = tracked?.state;
  const completed = status === "settled";
  const failed = status === "delivery-failed";

  return (
    <div className="mt-3 space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-sky-500/25 bg-sky-500/[0.05] px-3 py-2.5"><div className="text-[10px] uppercase tracking-wide text-slate-500">Customer funding</div><div className="mt-1 text-xs font-semibold text-white">Native USDC on Arbitrum Sepolia</div><div className="mt-1 text-[11px] text-slate-400">No Stellar wallet or ETH is required from the customer.</div></div>
        <div className="rounded-lg border border-amber-500/25 bg-amber-500/[0.05] px-3 py-2.5"><div className="text-[10px] uppercase tracking-wide text-slate-500">Fixed Testnet refill</div><div className="mt-1 font-mono text-xs font-semibold text-white">0.000005 ETH</div><div className="mt-1 text-[11px] text-slate-400">One request in flight · Testnet only</div></div>
      </div>

      {!tracked && <>
        <div className="rounded-lg border border-white/[0.08] bg-[#090A0D] p-3 text-[11px] leading-5 text-slate-300"><div className="flex items-center gap-2 text-xs font-semibold text-white"><WalletCards className="h-4 w-4 text-sky-300" />Connect the reviewed customer wallet</div><p className="mt-1 text-slate-400">Tacenda will quote the exact fixed USDC charge, then request one bounded EIP-3009 authorization to the service collection wallet.</p>{!customerAddress && <button type="button" onClick={onOpenWalletPicker} disabled={busy} className="mt-3 min-h-[40px] rounded-lg border border-sky-400/35 px-3 text-[11px] font-semibold text-sky-100 hover:bg-sky-400/10 disabled:opacity-40">Connect EVM wallet</button>}{customerAddress && <div className="mt-3 flex items-center justify-between gap-3 rounded-md border border-white/[0.08] px-2.5 py-2"><span className="text-slate-500">Customer address</span><span className="font-mono text-emerald-200">{shortAddress(customerAddress)}</span></div>}</div>
        <button type="button" onClick={() => void handleQuote()} disabled={busy || !customerAddress} className="min-h-[42px] w-full rounded-lg border border-sky-300/40 bg-sky-300/10 px-3 text-[11px] font-semibold text-sky-100 hover:bg-sky-300/20 disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Checking zero ETH, USDC and treasury quote…" : "Get fixed USDC gas-refill quote"}</button>
      </>}

      {quote && <section className="rounded-lg border border-sky-500/25 bg-sky-500/[0.05] p-3" aria-live="polite"><div className="flex items-center justify-between gap-3"><div className="text-xs font-semibold text-sky-100">USDC-funded gas-refill review</div><span className="rounded bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-200">Ready</span></div><div className="mt-3 space-y-2 text-[11px] text-slate-300"><div className="flex justify-between gap-3"><span>Native gas delivered</span><span className="font-mono text-white">{formatWei18(quote.request.refillWei)} ETH</span></div><div className="flex justify-between gap-3"><span>Expected USDC charge</span><span className="font-mono text-white">{formatUsdcUnits(quote.request.chargeUnits)} USDC</span></div><div className="flex justify-between gap-3"><span>Maximum USDC charge</span><span className="font-mono text-amber-100">{formatUsdcUnits(quote.request.chargeUnits)} USDC</span></div><div className="flex justify-between gap-3"><span>Maximum Stellar expenditure</span><span className="font-mono text-white">{quote.request.maxXlmStroops} stroops XLM</span></div></div><p className="mt-3 text-[10px] leading-4 text-slate-500">The service wallet is custodial for this Testnet proof. Your authorization is limited to the displayed charge, recipient, nonce and ten-minute expiry; it is not an unlimited USDC approval.</p><button type="button" onClick={() => void handleAuthorize()} disabled={busy} className="mt-3 min-h-[42px] w-full rounded-lg bg-sky-500 px-3 py-2 text-[11px] font-semibold text-slate-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Waiting for customer signature…" : "Authorize exact USDC charge"}</button></section>}

      {current && <section className={`rounded-lg border p-3 ${completed ? "border-emerald-500/30 bg-emerald-500/[0.07] text-emerald-100" : failed ? "border-amber-500/30 bg-amber-500/[0.07] text-amber-100" : "border-sky-500/25 bg-sky-500/[0.05] text-sky-100"}`} role="status" aria-live="polite"><div className="flex items-center gap-2 text-xs font-semibold">{completed ? <Check className="h-4 w-4" /> : <WalletCards className="h-4 w-4" />}{completed ? "Refill completed" : current.request.state === "refunded" ? "USDC refunded" : "USDC-funded gas-refill tracking"}</div><p className="mt-2 text-[11px] leading-5 opacity-85">{completed ? "The exact ETH amount was delivered once, and the Stellar source, receiver event, GUID consumption and balance delta were reconciled." : failed ? "Delivery did not reconcile to the reviewed amount. No resend was attempted; an explicit refund is available." : `Current state: ${current.request.state.replaceAll("-", " ")}.`}</p><div className="mt-3 grid gap-1.5 text-[11px] sm:grid-cols-2"><span>Destination gas <strong className="ml-1 font-mono">{formatWei18(current.request.refillWei)} ETH</strong></span><span>USDC charge <strong className="ml-1 font-mono">{formatUsdcUnits(current.request.chargeUnits)}</strong></span><span>Customer <strong className="ml-1 font-mono">{shortAddress(current.request.customerAddress)}</strong></span><span>Service wallet <strong className="ml-1 font-mono">{shortAddress(current.request.collectionAddress)}</strong></span></div>{failed && <button type="button" onClick={() => void handleRefund()} disabled={busy} className="mt-3 min-h-[40px] rounded-lg border border-amber-300/40 px-3 text-[11px] font-semibold text-amber-100 hover:bg-amber-300/10 disabled:opacity-40">{busy ? "Submitting exact refund…" : "Refund exact USDC charge"}</button>}<details className="mt-3 border-t border-current/20 pt-2"><summary className="cursor-pointer text-[11px] font-medium">Technical details</summary><div className="mt-2 space-y-1.5 break-all font-mono text-[10px]"><div>Request: {current.request.id}</div><div>Internal status: {current.request.state}</div><div>USDC contract: {current.request.usdcContract}</div><div>Nonce: {current.request.nonce}</div><div>Maximum XLM: {current.request.maxXlmStroops} stroops</div>{current.request.collectionTxHash && <a className="flex items-center gap-1.5 hover:underline" href={`https://sepolia.arbiscan.io/tx/${current.request.collectionTxHash}`} target="_blank" rel="noreferrer">USDC collection <ExternalLink className="h-3 w-3" /></a>}{current.request.stellarSourceTxHash && <a className="flex items-center gap-1.5 hover:underline" href={`https://stellar.expert/explorer/testnet/tx/${current.request.stellarSourceTxHash}`} target="_blank" rel="noreferrer">Stellar source <ExternalLink className="h-3 w-3" /></a>}{current.request.gasStationReceipt?.destinationTxHash && <a className="flex items-center gap-1.5 hover:underline" href={`https://sepolia.arbiscan.io/tx/${current.request.gasStationReceipt.destinationTxHash}`} target="_blank" rel="noreferrer">Arbitrum delivery <ExternalLink className="h-3 w-3" /></a>}{current.request.refundTxHash && <a className="flex items-center gap-1.5 hover:underline" href={`https://sepolia.arbiscan.io/tx/${current.request.refundTxHash}`} target="_blank" rel="noreferrer">USDC refund <ExternalLink className="h-3 w-3" /></a>}{current.request.failure && <div className="text-amber-200">Recovery note: {current.request.failure}</div>}</div></details></section>}

      {error && <div className="flex gap-2 rounded-lg border border-red-500/30 bg-red-500/[0.08] p-3 text-[11px] leading-5 text-red-200" role="alert"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}
      <div className="flex items-start gap-2 border-t border-white/[0.08] pt-3 text-[10px] leading-4 text-slate-500"><ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" /><span>Limited custodial Testnet proof: Tacenda temporarily controls the authorized USDC charge and the Stellar treasury. The two chains are not atomic, and this is not trustless or production-ready.</span></div>
    </div>
  );
}
