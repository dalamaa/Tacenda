"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, ExternalLink, ShieldCheck, Wallet } from "lucide-react";
import {
  CCTP_EVM_TESTNET_ROUTES,
  CCTP_STELLAR_DOMAIN,
  describeRuntimeFailure,
  executeEvmToStellarReceiving,
  fetchCctpFees,
  grossUpForBps,
  selectCctpFeeQuote,
  validateReviewedEvmSource,
  type CctpExecutionProgress,
  type CctpExecutionReceipt,
  type EvmSourceReview,
} from "@/lib/cctp-runtime";
import { selectEvmProvider } from "@/lib/cctp-runtime";
import { decodePublicReceivingRequest, type PublicReceivingRequest } from "@/lib/receivingRequest";

type Quote = { feeBps: number; finalityThreshold: number; expectedGrossUsdc: string; maximumGrossUsdc: string; cctpFeeUsdc: string };

function errorMessage(error: unknown): string {
  const details = describeRuntimeFailure(error);
  const message = details.message.trim();
  const suffix = [
    details.code !== undefined ? `wallet/RPC code ${String(details.code)}` : "",
    details.transactionHash ? `transaction ${details.transactionHash}` : "",
  ].filter(Boolean).join("; ");
  if (message && message !== "[object Object]") return suffix ? `${message} (${suffix})` : message;
  return "The payment checkout could not continue. The wallet did not provide a usable error; no retry was submitted.";
}
function formatSixDecimalUnits(units: bigint): string { return `${units / 1_000_000n}.${(units % 1_000_000n).toString().padStart(6, "0")}`; }
function formatSevenDecimalUnits(units: bigint): string { return `${units / 10_000_000n}.${(units % 10_000_000n).toString().padStart(7, "0")}`; }
function formatFeePercent(feeBps: number): string { return `${(feeBps / 100).toFixed(4).replace(/0+$/, "").replace(/\.$/, "")}%`; }
function shortAddress(value: string): string { return `${value.slice(0, 8)}…${value.slice(-8)}`; }
function parseSixDecimalUnits(value: string): bigint {
  const [whole, fraction = ""] = value.trim().split(".");
  return BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6, "0"));
}

export function ReceivingCheckout({ encodedRequest }: { encodedRequest: string }) {
  const [request, setRequest] = useState<PublicReceivingRequest | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [payerReview, setPayerReview] = useState<EvmSourceReview | null>(null);
  const [payerBalance, setPayerBalance] = useState<string | null>(null);
  const [validated, setValidated] = useState(false);
  const [receipt, setReceipt] = useState<CctpExecutionReceipt | null>(null);
  const [progress, setProgress] = useState<CctpExecutionProgress | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [authorizationBlocked, setAuthorizationBlocked] = useState(false);

  useEffect(() => {
    try {
      setRequest(decodePublicReceivingRequest(encodedRequest));
      setRequestError(null);
    } catch (nextError) {
      setRequest(null);
      setRequestError(errorMessage(nextError));
    }
  }, [encodedRequest]);

  useEffect(() => {
    if (!request) return undefined;
    let cancelled = false;
    setQuote(null); setQuoteError(null); setValidated(false); setPayerReview(null);
    void fetchCctpFees(CCTP_EVM_TESTNET_ROUTES[request.sourceChain].domain, CCTP_STELLAR_DOMAIN)
      .then((fees) => {
        if (cancelled) return;
        const selected = selectCctpFeeQuote(fees, true);
        const targetUnits = BigInt(request.amountUnits6);
        const grossUnits = grossUpForBps(targetUnits, selected.minimumFeeBps);
        setQuote({ feeBps: selected.minimumFeeBps, finalityThreshold: selected.finalityThreshold, expectedGrossUsdc: formatSixDecimalUnits(grossUnits), maximumGrossUsdc: formatSixDecimalUnits(grossUnits), cctpFeeUsdc: formatSixDecimalUnits(grossUnits - targetUnits) });
      })
      .catch((nextError) => { if (!cancelled) setQuoteError(errorMessage(nextError)); });
    return () => { cancelled = true; };
  }, [request]);

  const reviewPayer = async (): Promise<void> => {
    if (!request || !quote) { setError("Wait for a fresh quote before reviewing the payer wallet."); return; }
    setBusy("review"); setError(null);
    try {
      const selection = selectEvmProvider("metamask");
      const provider = selection.provider;
      let accounts = await provider.request({ method: "eth_accounts" });
      if (!Array.isArray(accounts) || !accounts[0]) accounts = await provider.request({ method: "eth_requestAccounts" });
      const payerAddress = Array.isArray(accounts) ? String(accounts[0] || "") : "";
      if (!/^0x[0-9a-f]{40}$/i.test(payerAddress)) throw new Error("Connect the payer’s EVM wallet before reviewing this payment.");
      const route = CCTP_EVM_TESTNET_ROUTES[request.sourceChain];
      await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: `0x${route.chainId.toString(16)}` }] });
      const chainIdResult = await provider.request({ method: "eth_chainId" });
      if (Number(BigInt(String(chainIdResult))) !== route.chainId) throw new Error(`Switch the payer wallet to ${route.label}; no transaction was submitted.`);
      const result = await provider.request({ method: "eth_call", params: [{ to: route.usdc, data: `0x70a08231${payerAddress.slice(2).padStart(64, "0")}` }, "latest"] });
      if (typeof result !== "string" || !/^0x[0-9a-f]+$/i.test(result)) throw new Error("The payer wallet returned no usable native USDC balance.");
      const review: EvmSourceReview = { provider, providerIdentity: selection.identity, payerAddress, chainId: route.chainId, usdcContract: route.usdc, balanceUnits6: BigInt(result).toString(), grossDebitUnits6: parseSixDecimalUnits(quote.expectedGrossUsdc).toString() };
      setPayerReview(review); setPayerBalance(formatSixDecimalUnits(BigInt(review.balanceUnits6))); setValidated(false);
      setAuthorizationBlocked(false);
    } catch (nextError) { setError(errorMessage(nextError)); }
    finally { setBusy(null); }
  };

  const validatePayer = async (): Promise<void> => {
    if (!request || !quote || !payerReview) { setError("Review the payer wallet before validation."); return; }
    setBusy("validate"); setError(null);
    try {
      await validateReviewedEvmSource({ sourceChain: request.sourceChain, amountUsdc: formatSixDecimalUnits(BigInt(request.amountUnits6)), approvedGrossAmountUsdc: quote.expectedGrossUsdc, approvedMaximumGrossAmountUsdc: quote.maximumGrossUsdc, approvedBalanceUnits6: payerReview.balanceUnits6, approvedFeeBps: String(quote.feeBps), reviewedSource: payerReview, walletProvider: "metamask", walletProviderKey: payerReview.providerIdentity.stableKey });
      setValidated(true); setAuthorizationBlocked(false);
    } catch (nextError) { setValidated(false); setAuthorizationBlocked(true); setError(errorMessage(nextError)); }
    finally { setBusy(null); }
  };

  const authorizePayment = async (): Promise<void> => {
    if (!request || !quote || !payerReview || !validated) { setError("Complete the read-only wallet review and validation first."); return; }
    setBusy("authorize"); setError(null); setProgress(null);
    try {
      const next = await executeEvmToStellarReceiving({ sourceChain: request.sourceChain, sourceId: request.requestId, amountUsdc: formatSixDecimalUnits(BigInt(request.amountUnits6)), approvedGrossAmountUsdc: quote.expectedGrossUsdc, approvedMaximumGrossAmountUsdc: quote.maximumGrossUsdc, approvedBalanceUnits6: payerReview.balanceUnits6, approvedFeeBps: String(quote.feeBps), reviewedSource: payerReview, receivingStellarAddress: request.receivingAddress, walletProvider: "metamask", walletProviderKey: payerReview.providerIdentity.stableKey, onProgress: setProgress });
      setReceipt(next);
    } catch (nextError) { setValidated(false); setAuthorizationBlocked(true); setError(errorMessage(nextError)); }
    finally { setBusy(null); }
  };

  if (requestError || !request) {
    return <main className="mx-auto max-w-2xl px-4 py-10"><section className="rounded-xl border border-rose-400/20 bg-[#111318] p-5"><h1 className="text-base font-semibold text-white">Payment link unavailable</h1><p className="mt-2 text-sm leading-6 text-rose-200">{requestError || "The request is not ready."}</p><p className="mt-3 text-xs text-slate-500">Ask the receiver to create a fresh request link. No wallet connection or transaction was attempted.</p></section></main>;
  }

  const requestedUnits = BigInt(request.amountUnits6);
  const expectedVaultCredit = requestedUnits > 100n ? formatSevenDecimalUnits(requestedUnits * 10n - 1000n) : "—";

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6" data-testid="receiving-checkout">
      <section className="rounded-xl border border-sky-400/20 bg-[#111318] p-4 sm:p-6">
        <div className="flex items-start gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-400/25 bg-sky-400/10 text-sky-300"><ShieldCheck className="h-4 w-4" /></div><div><div className="text-[11px] font-medium text-sky-300">Tacenda payment checkout</div><h1 className="mt-1 text-lg font-semibold text-white">Pay the receiving request</h1><p className="mt-1 text-xs leading-5 text-slate-400">Use your own supported EVM wallet to send native Circle USDC through Tacenda. No Stellar wallet, XLM or receiver Vault credentials are required.</p></div></div>
        <div className="mt-5 rounded-lg border border-amber-400/20 bg-amber-400/[0.05] p-3 text-[11px] leading-5 text-amber-100"><strong>Verify before authorizing.</strong> This shared request is unsigned public transport data, not an authenticated invoice. Confirm the request and recipient with the receiver through a trusted channel. Tacenda will still verify the selected network, native USDC contract, exact amount, CCTP destination and request-bound Stellar address before submitting.</div>
        <div className="mt-4 grid gap-2 text-[11px] sm:grid-cols-2"><div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><span className="block text-slate-500">Requested arrival</span><span className="mt-1 block font-mono text-base font-semibold tabular-nums text-white">{formatSixDecimalUnits(requestedUnits)} USDC</span></div><div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><span className="block text-slate-500">Network and asset</span><span className="mt-1 block text-white">{CCTP_EVM_TESTNET_ROUTES[request.sourceChain].label} · native USDC</span></div><div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><span className="block text-slate-500">Reference</span><span className="mt-1 block text-slate-200">{request.memo || "No reference"}</span></div><div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><span className="block text-slate-500">Request ID</span><span className="mt-1 block truncate font-mono text-slate-200">{request.requestId}</span></div></div>
        <details className="mt-3 rounded-lg border border-white/[0.08] bg-[#090A0D] p-3"><summary className="cursor-pointer text-[11px] font-medium text-slate-300">Review recipient details</summary><div className="mt-2 text-[11px] leading-5 text-slate-400">Independent Stellar receiving address: <span className="font-mono text-slate-200">{shortAddress(request.receivingAddress)}</span><p className="mt-1 text-slate-500">This is the public receiving address used by the verified CCTP hook. It is not the receiver’s protected Vault owner.</p></div></details>
        {quote && <div className="mt-4 rounded-lg border border-sky-400/15 bg-sky-400/[0.04] p-3 text-[11px] text-slate-300"><div className="flex items-center justify-between"><span>Fresh quote</span><span className="text-sky-200">{quote.finalityThreshold === 2000 ? "Standard" : "Fast"} · {formatFeePercent(quote.feeBps)}</span></div><div className="mt-2 grid gap-1 sm:grid-cols-2"><span>Expected total debit <strong className="font-mono text-white">{quote.expectedGrossUsdc} USDC</strong></span><span>Maximum authorized debit <strong className="font-mono text-white">{quote.maximumGrossUsdc} USDC</strong></span><span>CCTP fee reserve <strong className="font-mono text-white">{quote.cctpFeeUsdc} USDC</strong></span><span>Expected Vault credit <strong className="font-mono text-white">{expectedVaultCredit} USDC</strong></span></div><p className="mt-2 text-[10px] text-slate-500">Native EVM gas is separate and is paid by your connected wallet. The quote is refreshed and checked again immediately before authorization.</p></div>}
        {quoteError && <div role="alert" className="mt-3 flex gap-2 rounded-lg border border-amber-400/20 bg-amber-400/[0.05] p-3 text-[11px] text-amber-200"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{quoteError}</div>}
        {!receipt && <div className="mt-4 space-y-3"><button type="button" onClick={() => void reviewPayer()} disabled={busy !== null || !quote} className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-sky-400/30 px-3 text-xs font-semibold text-sky-100 hover:bg-sky-400/10 disabled:opacity-40"><Wallet className="h-4 w-4" />{busy === "review" ? "Reading wallet without signing…" : "Connect wallet and review"}</button>{payerReview && quote && <div className="rounded-lg border border-white/[0.08] bg-[#090A0D] p-3 text-[11px] text-slate-400"><div className="flex justify-between gap-3"><span>Connected wallet</span><span className="font-mono text-slate-200">{shortAddress(payerReview.payerAddress)}</span></div><div className="mt-1 flex justify-between gap-3"><span>Live native USDC</span><span className="font-mono text-white">{payerBalance} USDC</span></div><div className="mt-1 flex justify-between gap-3"><span>Required debit</span><span className="font-mono text-white">{quote.expectedGrossUsdc} USDC</span></div><button type="button" onClick={() => void validatePayer()} disabled={busy !== null} className="mt-3 min-h-[40px] w-full rounded-lg border border-emerald-400/30 px-3 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-400/10 disabled:opacity-40">{busy === "validate" ? "Rechecking balance and quote…" : validated ? "Validated — revalidate" : "Validate payment without signing"}</button>{validated && <button type="button" onClick={() => void authorizePayment()} disabled={busy !== null} className="mt-2 min-h-[44px] w-full rounded-lg bg-sky-400 px-3 text-[11px] font-semibold text-slate-950 hover:bg-sky-300 disabled:opacity-40">{busy === "authorize" ? "Waiting for explicit wallet authorization…" : "Authorize payment"}</button>}</div>}</div>}
        {authorizationBlocked && <div role="status" className="mt-3 rounded-lg border border-amber-400/20 bg-amber-400/[0.05] p-3 text-[11px] leading-5 text-amber-100">Retry is paused until the same wallet, network and request are revalidated. No new approval or burn authorization will be requested from this failed state.</div>}
        {progress && <div className="mt-4 rounded-lg border border-white/[0.08] bg-[#090A0D] p-3 text-[11px] text-slate-300"><div className="font-medium text-sky-100">{progress.label}</div><div className="mt-2 flex justify-between gap-3 text-slate-500"><span>Stage</span><span className="font-mono text-slate-300">{progress.stage}</span></div><div className="mt-1 flex justify-between gap-3 text-slate-500"><span>Wallet authorization</span><span className="text-slate-300">{progress.requiresWalletAuthorization ? "required" : "none pending"}</span></div></div>}
        {receipt && <div className="mt-4 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.05] p-3 text-[11px] text-emerald-100"><div className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-4 w-4" />Payment reached the receiver’s Stellar address</div><p className="mt-2 leading-5 text-emerald-100/80">The public funding leg is complete. The receiver must import the source burn hash in their own browser before shielding the arrival into their Private Vault.</p><div className="mt-3 space-y-1.5 font-mono text-[10px] text-slate-300"><a className="flex items-center justify-between gap-2 hover:text-white" href={`${CCTP_EVM_TESTNET_ROUTES[request.sourceChain].explorerTx}${receipt.sourceTxHash}`} target="_blank" rel="noreferrer"><span>Source burn</span><span className="truncate">{receipt.sourceTxHash}</span><ExternalLink className="h-3 w-3 shrink-0" /></a>{receipt.destinationTxHash && <a className="flex items-center justify-between gap-2 hover:text-white" href={`https://stellar.expert/explorer/testnet/tx/${receipt.destinationTxHash}`} target="_blank" rel="noreferrer"><span>Stellar arrival</span><span className="truncate">{receipt.destinationTxHash}</span><ExternalLink className="h-3 w-3 shrink-0" /></a>}</div></div>}
        {error && <div role="alert" className="mt-3 flex gap-2 rounded-lg border border-rose-400/20 bg-rose-400/[0.05] p-3 text-[11px] text-rose-200"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{error}</div>}
        <div className="mt-4 border-t border-white/[0.08] pt-3 text-[10px] leading-4 text-slate-500">No receiver Vault unlock, protected identity, private note, browser storage or Stellar wallet is used on this checkout. CCTP is an internal transport step; a direct ERC-20 transfer to a Stellar address is not a valid payment.</div>
      </section>
    </main>
  );
}
