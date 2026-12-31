"use client";

import { useRef, useState } from "react";
import {
  createSppReceivingIdentityBackup,
  ensureManagedIdentityReady,
  hasReceivingIdentity,
  loadOrCreateReceivingIdentity,
  unlockFundingIdentity,
  verifySppReceivingIdentityBackup,
  type FundingIdentity,
  type ReceivingIdentity,
} from "@/lib/payoutIdentity";
import { openSppReceivingRuntime, type SppReceivingRuntime } from "@/lib/spp";
import { CCTP_EVM_TESTNET_ROUTES, describeRuntimeFailure, executeEvmToSppReceiving, selectEvmProvider, validateReviewedEvmSource, type CctpExecutionProgress, type CctpExecutionReceipt, type EvmProviderComparison, type EvmProviderSelection, type EvmSourceBalanceCheck, type EvmSourceReview, type RuntimeFailureDetails } from "@/lib/cctp-runtime";

const STELLAR_NOTE_OWNER = "GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX";
const BASE_PAYER = "0xbAf228755E5D97112F6EfBf79E03d179eE534fdA";
const ARBITRUM_PAYER = "0x532647B5E7a59F53f531e0e2ae793db96C2aff98";
const MERCHANT = "0x9AF1473a4364E4BcA96bF8E4cAA7a1506100dB3f";
// Confirmed by Arbitrum Sepolia receipt and Circle Iris. This is a resume-only
// checkpoint for Client B; it never authorizes or resubmits an EVM transaction.
const CONFIRMED_CLIENT_B_BURN = "0x641c2f5a48c98f1cde9c2440d399381be2d7122dc1365bba7d71c61767dcc8c4";

type SourceChain = "base" | "arbitrum";
type BalanceReviews = Partial<Record<SourceChain, string>>;
type BalanceValidations = Partial<Record<SourceChain, boolean>>;
type LiveBalanceReview = Omit<EvmSourceReview, "grossDebitUnits6">;
type ReceiveFailure = RuntimeFailureDetails & {
  chain: SourceChain;
  approvalTxHash?: string;
  sourceTxHash?: string;
  lastProgress?: CctpExecutionProgress;
};
function metaMask(): EvmProviderSelection {
  return selectEvmProvider("metamask");
}

function formatSixDecimalUnits(raw: string): string {
  const units = BigInt(raw);
  return `${units / 1_000_000n}.${(units % 1_000_000n).toString().padStart(6, "0")}`;
}

async function readLiveSourceBalance(chain: SourceChain, expectedPayer: string): Promise<LiveBalanceReview> {
  const selection = metaMask();
  const provider = selection.provider;
  let accounts = await provider.request({ method: "eth_accounts" });
  if (!Array.isArray(accounts) || !accounts[0]) {
    accounts = await provider.request({ method: "eth_requestAccounts" });
  }
  const selected = Array.isArray(accounts) ? String(accounts[0] ?? "") : "";
  if (selected.toLowerCase() !== expectedPayer.toLowerCase()) {
    throw new Error(`Select ${expectedPayer} in MetaMask before continuing. Currently selected: ${selected || "none"}.`);
  }
  const route = CCTP_EVM_TESTNET_ROUTES[chain];
  await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: `0x${route.chainId.toString(16)}` }] });
  const chainIdResult = await provider.request({ method: "eth_chainId" });
  const chainId = Number(BigInt(String(chainIdResult)));
  if (chainId !== route.chainId) throw new Error(`MetaMask is on chain ${chainId}, not the reviewed ${route.chainId} source network.`);
  const result = await provider.request({
    method: "eth_call",
    params: [{
      to: route.usdc,
      data: `0x70a08231${expectedPayer.slice(2).padStart(64, "0")}`,
    }, "latest"],
  });
  if (typeof result !== "string" || !/^0x[0-9a-f]+$/i.test(result)) {
    throw new Error("The wallet returned no usable live USDC balance for the selected payer.");
  }
  return {
    provider,
    providerIdentity: selection.identity,
    payerAddress: selected,
    chainId,
    usdcContract: route.usdc,
    balanceUnits6: BigInt(result).toString(),
  };
}

export default function ReceiveTestPage() {
  const [passphrase, setPassphrase] = useState("");
  const [primary, setPrimary] = useState<FundingIdentity | null>(null);
  const [receivingA, setReceivingA] = useState<ReceivingIdentity | null>(null);
  const [receivingB, setReceivingB] = useState<ReceivingIdentity | null>(null);
  const [baseReceipt, setBaseReceipt] = useState<CctpExecutionReceipt | null>(null);
  const [arbitrumReceipt, setArbitrumReceipt] = useState<CctpExecutionReceipt | null>(null);
  const [baseSourceHash, setBaseSourceHash] = useState("");
  const [arbitrumSourceHash, setArbitrumSourceHash] = useState(CONFIRMED_CLIENT_B_BURN);
  const [balanceReviews, setBalanceReviews] = useState<BalanceReviews>({});
  const [balanceValidations, setBalanceValidations] = useState<BalanceValidations>({});
  const [balanceCheck, setBalanceCheck] = useState<EvmSourceBalanceCheck | null>(null);
  const [providerCheck, setProviderCheck] = useState<EvmProviderComparison | null>(null);
  const reviewBindings = useRef<Partial<Record<SourceChain, EvmSourceReview>>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState("Temporary local test page. No production state is changed by this page.");
  const [error, setError] = useState("");
  const [failure, setFailure] = useState<ReceiveFailure | null>(null);
  const [lastProgress, setLastProgress] = useState<CctpExecutionProgress | null>(null);

  const prepare = async (): Promise<void> => {
    setBusy("prepare");
    setError("");
    try {
      if (!passphrase) throw new Error("Enter the existing Vault/SPP recovery passphrase.");
      const funding = await unlockFundingIdentity(passphrase);
      if (funding.address !== STELLAR_NOTE_OWNER) {
        throw new Error(
          `The saved Stellar SPP note owner is ${funding.address}, not the verified note owner ${STELLAR_NOTE_OWNER}.`,
        );
      }
      const a = await loadOrCreateReceivingIdentity({ requestId: "receive-client-a", passphrase, mode: hasReceivingIdentity("receive-client-a") ? "unlock" : "create" });
      const b = await loadOrCreateReceivingIdentity({ requestId: "receive-client-b", passphrase, mode: hasReceivingIdentity("receive-client-b") ? "unlock" : "create" });
      if (a.address === b.address || a.address === funding.address || b.address === funding.address) throw new Error("Receiving identities must be distinct from each other and from the SPP primary.");
      setStatus("Provisioning R1 and R2 with Testnet reserve and USDC trustline…");
      await ensureManagedIdentityReady(a);
      await ensureManagedIdentityReady(b);
      const backupA = await createSppReceivingIdentityBackup(funding, a, "receive-client-a", passphrase);
      const backupB = await createSppReceivingIdentityBackup(funding, b, "receive-client-b", passphrase);
      await verifySppReceivingIdentityBackup(backupA, passphrase);
      await verifySppReceivingIdentityBackup(backupB, passphrase);
      setPrimary(funding);
      setReceivingA(a);
      setReceivingB(b);
      setStatus(`Prepared R1=${a.address} and R2=${b.address}. Wallet 5 is reserved as merchant ${MERCHANT}.`);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Identity preparation failed.");
    } finally {
      setBusy(null);
    }
  };

  const reviewBalance = async (chain: SourceChain): Promise<void> => {
    const expectedPayer = chain === "base" ? BASE_PAYER : ARBITRUM_PAYER;
    setBusy(`review-${chain}`);
    setError("");
    try {
      const liveReview = await readLiveSourceBalance(chain, expectedPayer);
      const grossDebitUnits6 = chain === "base" ? "200026" : "300039";
      reviewBindings.current[chain] = { ...liveReview, grossDebitUnits6 };
      setProviderCheck(null);
      setBalanceReviews((current) => ({ ...current, [chain]: liveReview.balanceUnits6 }));
      setBalanceValidations((current) => ({ ...current, [chain]: false }));
      setStatus(`${chain === "base" ? "Base" : "Arbitrum"} balance reviewed: raw ${liveReview.balanceUnits6} units (${formatSixDecimalUnits(liveReview.balanceUnits6)} USDC). Payer, provider, network and debit are now bound to this exact snapshot.`);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : `${chain} balance review failed.`);
    } finally {
      setBusy(null);
    }
  };

  const validateInboundReadOnly = async (chain: SourceChain): Promise<void> => {
    const owner = primary;
    const receiving = chain === "base" ? receivingA : receivingB;
    const sourceReview = reviewBindings.current[chain];
    if (!owner || !receiving) {
      setError("Prepare the two receiving identities first.");
      return;
    }
    if (!sourceReview) {
      setError(`Review the live ${chain === "base" ? "Base" : "Arbitrum"} source balance first.`);
      return;
    }
    setBusy(`validate-${chain}`);
    setError("");
    try {
      await validateReviewedEvmSource({
        sourceChain: chain,
        amountUsdc: chain === "base" ? "0.200000" : "0.300000",
        approvedGrossAmountUsdc: chain === "base" ? "0.200026" : "0.300039",
        approvedMaximumGrossAmountUsdc: chain === "base" ? "0.200026" : "0.300039",
        approvedBalanceUnits6: sourceReview.balanceUnits6,
        approvedFeeBps: "1.3",
        reviewedSource: sourceReview,
        walletProvider: "metamask",
        onProviderCheck: (comparison) => setProviderCheck(comparison),
        onBalanceCheck: (check) => setBalanceCheck(check),
      });
      setBalanceValidations((current) => ({ ...current, [chain]: true }));
      setStatus(`${chain === "base" ? "Base" : "Arbitrum"} read-only balance validation passed; no SPP session, approval or burn was started.`);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : `${chain} read-only validation failed.`);
    } finally {
      setBusy(null);
    }
  };

  const runInbound = async (chain: "base" | "arbitrum"): Promise<void> => {
    const owner = primary;
    const receiving = chain === "base" ? receivingA : receivingB;
    if (!owner || !receiving) throw new Error("Prepare the two receiving identities first.");
    const amount = chain === "base" ? "0.200000" : "0.300000";
    const gross = chain === "base" ? "0.200026" : "0.300039";
    const sourceReview = reviewBindings.current[chain];
    if (!sourceReview) {
      setError(`Review the live ${chain === "base" ? "Base" : "Arbitrum"} source balance before starting this payment.`);
      return;
    }
    if (!balanceValidations[chain]) {
      setError(`Run the read-only ${chain === "base" ? "Base" : "Arbitrum"} balance validation before authorizing this payment.`);
      return;
    }
    setBusy(chain);
    setError("");
    setFailure(null);
    setLastProgress(null);
    let observedApprovalHash: string | undefined;
    const resumeSourceTxHash = chain === "base" ? baseSourceHash || undefined : arbitrumSourceHash || undefined;
    let observedSourceHash: string | undefined = resumeSourceTxHash;
    let observedProgress: CctpExecutionProgress | undefined;
    try {
      setStatus(resumeSourceTxHash
        ? `${chain === "base" ? "Base" : "Arbitrum"} payer verified. Resuming confirmed burn ${resumeSourceTxHash.slice(0, 10)}…; no approval or burn will be submitted.`
        : `${chain === "base" ? "Base" : "Arbitrum"} payer verified. Using bound reviewed raw balance ${sourceReview.balanceUnits6} units; starting exact ${gross} USDC approval/burn when MetaMask is requested…`);
      const runtime: SppReceivingRuntime = await openSppReceivingRuntime({ primaryIdentity: owner, receivingIdentity: receiving, passphrase, storageMode: "setup" });
      try {
        const receipt = await executeEvmToSppReceiving({
          sourceChain: chain,
          sourceId: chain === "base" ? "receive-client-a" : "receive-client-b",
          amountUsdc: amount,
          approvedGrossAmountUsdc: gross,
          approvedMaximumGrossAmountUsdc: gross,
          approvedBalanceUnits6: sourceReview.balanceUnits6,
          approvedFeeBps: "1.3",
          reviewedSource: sourceReview,
          receivingStellarAddress: receiving.address,
          sppRuntime: runtime,
          walletProvider: "metamask",
          onProviderCheck: (comparison) => setProviderCheck(comparison),
          resumeSourceTxHash,
          onProgress: (progress) => {
            observedProgress = progress;
            setLastProgress(progress);
            setStatus(progress.label);
            if (progress.approvalTxHash) observedApprovalHash = progress.approvalTxHash;
            if ((progress.stage === "burn-submitted" || progress.stage === "burn-observation") && progress.transactionHash) {
              observedSourceHash = progress.transactionHash;
            }
          },
          onSourceBurn: (burn) => chain === "base" ? setBaseSourceHash(burn.sourceTxHash) : setArbitrumSourceHash(burn.sourceTxHash),
          onBalanceCheck: (check) => setBalanceCheck(check),
        });
        if (chain === "base") setBaseReceipt(receipt); else setArbitrumReceipt(receipt);
        setStatus(`${chain === "base" ? "Base" : "Arbitrum"} receiving leg completed through CCTP and SPP.`);
      } finally {
        await runtime.stop();
      }
    } catch (nextError) {
      const details = describeRuntimeFailure(nextError);
      const nextFailure: ReceiveFailure = {
        ...details,
        chain,
        ...(observedApprovalHash ? { approvalTxHash: observedApprovalHash } : {}),
        ...(observedSourceHash ? { sourceTxHash: observedSourceHash } : {}),
        ...(observedProgress ? { lastProgress: observedProgress } : {}),
      };
      setFailure(nextFailure);
      setError(details.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#090A0D] px-6 py-10 text-white">
      <div className="mx-auto max-w-3xl space-y-5">
        <header>
          <p className="text-xs uppercase tracking-[0.2em] text-amber-300">Temporary Testnet Harness</p>
          <h1 className="mt-2 text-2xl font-semibold">Independent Receive Privately test</h1>
          <p className="mt-2 text-sm leading-6 text-slate-400">This page is intentionally temporary and will be removed after the test. It uses the existing SPP receiving boundary, no fake addresses, no new contracts, and no additional funding.</p>
        </header>
        <section className="rounded-xl border border-white/10 bg-[#111318] p-5 text-sm">
          <div>Stellar SPP note owner: <code>{STELLAR_NOTE_OWNER}</code></div>
          <div className="mt-1">Client A payer: <code>{BASE_PAYER}</code> · Base `.200026` gross · reviewed raw balance: <code>{balanceReviews.base ? `${balanceReviews.base} (${formatSixDecimalUnits(balanceReviews.base)} USDC)` : "not reviewed"}</code></div>
          <div className="mt-1">Client B EVM payer: <code>{ARBITRUM_PAYER}</code> · Arbitrum `.300039` gross · reviewed raw balance: <code>{balanceReviews.arbitrum ? `${balanceReviews.arbitrum} (${formatSixDecimalUnits(balanceReviews.arbitrum)} USDC)` : "not reviewed"}</code></div>
          <div className="mt-1">Final merchant: <code>{MERCHANT}</code> · wallet 5</div>
          <label className="mt-4 block text-xs text-slate-400">Existing Vault/SPP recovery passphrase</label>
          <input type="password" value={passphrase} onChange={(event) => setPassphrase(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-white/10 bg-[#090A0D] px-3 text-sm" autoComplete="off" />
          <button type="button" onClick={() => void prepare()} disabled={busy !== null || !passphrase} className="mt-4 min-h-10 rounded-lg bg-emerald-400 px-4 text-sm font-semibold text-slate-950 disabled:opacity-40">{busy === "prepare" ? "Preparing R1/R2…" : "Prepare R1 and R2"}</button>
        </section>
        {(receivingA || receivingB) && <section className="rounded-xl border border-white/10 bg-[#111318] p-5 text-sm"><div>R1: <code>{receivingA?.address}</code></div><div className="mt-1">R2: <code>{receivingB?.address}</code></div><div className="mt-3 text-xs text-slate-400">Select the stated payer account in MetaMask, review its live balance, then run the read-only runtime validation. That validation stops before allowance/burn and must pass before the financial run is enabled.</div><div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={() => void reviewBalance("base")} disabled={busy !== null} className="min-h-10 rounded-lg border border-sky-300 px-4 text-sm font-semibold text-sky-200 disabled:opacity-40">{busy === "review-base" ? "Reviewing Base…" : "Review Client A balance"}</button><button type="button" onClick={() => void validateInboundReadOnly("base")} disabled={busy !== null || !balanceReviews.base} className="min-h-10 rounded-lg border border-emerald-300 px-4 text-sm font-semibold text-emerald-200 disabled:opacity-40">{busy === "validate-base" ? "Validating Base…" : "Validate Client A — read-only"}</button><button type="button" onClick={() => void runInbound("base")} disabled={busy !== null || Boolean(baseReceipt) || !balanceValidations.base} className="min-h-10 rounded-lg bg-sky-400 px-4 text-sm font-semibold text-slate-950 disabled:opacity-40">{busy === "base" ? "Running Base…" : "Run Client A — Base"}</button><button type="button" onClick={() => void reviewBalance("arbitrum")} disabled={busy !== null} className="min-h-10 rounded-lg border border-sky-300 px-4 text-sm font-semibold text-sky-200 disabled:opacity-40">{busy === "review-arbitrum" ? "Reviewing Arbitrum…" : "Review Client B balance"}</button><button type="button" onClick={() => void validateInboundReadOnly("arbitrum")} disabled={busy !== null || !balanceReviews.arbitrum} className="min-h-10 rounded-lg border border-emerald-300 px-4 text-sm font-semibold text-emerald-200 disabled:opacity-40">{busy === "validate-arbitrum" ? "Validating Arbitrum…" : "Validate Client B — read-only"}</button><button type="button" onClick={() => void runInbound("arbitrum")} disabled={busy !== null || Boolean(arbitrumReceipt) || !balanceValidations.arbitrum} className="min-h-10 rounded-lg bg-sky-400 px-4 text-sm font-semibold text-slate-950 disabled:opacity-40">{busy === "arbitrum" ? "Running Arbitrum…" : "Run Client B — Arbitrum"}</button></div></section>}
        <section className="rounded-xl border border-white/10 bg-[#111318] p-5 text-sm"><div className="text-slate-300">{status}</div>{error && <div className="mt-3 whitespace-pre-wrap text-rose-300">{error}</div>}{(failure || lastProgress || providerCheck || balanceCheck) && <details className="group mt-3 rounded-lg border border-white/10 bg-[#090A0D] p-3"><summary className="cursor-pointer text-xs font-medium text-slate-300">Developer diagnostics</summary>{failure && <pre className="mt-3 overflow-auto whitespace-pre-wrap text-xs text-rose-200">{JSON.stringify(failure, null, 2)}</pre>}{lastProgress && <pre className="mt-3 overflow-auto whitespace-pre-wrap text-xs text-slate-300">{JSON.stringify(lastProgress, null, 2)}</pre>}{providerCheck && <pre className="mt-3 overflow-auto whitespace-pre-wrap text-xs text-sky-200">{JSON.stringify(providerCheck, null, 2)}</pre>}{balanceCheck && <pre className="mt-3 overflow-auto whitespace-pre-wrap text-xs text-amber-200">{JSON.stringify(balanceCheck, null, 2)}</pre>}</details>}{baseSourceHash && <div className="mt-3 font-mono text-xs">Base burn: {baseSourceHash}</div>}{arbitrumSourceHash && <div className="mt-1 font-mono text-xs">Arbitrum burn: {arbitrumSourceHash}</div>}{baseReceipt && <div className="mt-3 text-emerald-300">Base receipt: {baseReceipt.destinationTxHash ?? baseReceipt.sourceTxHash}</div>}{arbitrumReceipt && <div className="mt-1 text-emerald-300">Arbitrum receipt: {arbitrumReceipt.destinationTxHash ?? arbitrumReceipt.sourceTxHash}</div>}</section>
      </div>
    </main>
  );
}
