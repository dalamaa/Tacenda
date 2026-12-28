"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  CircleCheck,
  ExternalLink,
  Info,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { ConfidentialRuntime } from "@/lib/confidentialWallet";
import {
  CCTP_EVM_TESTNET_ROUTES,
  CCTP_STELLAR_DOMAIN,
  CctpExecutionProgress,
  CctpExecutionReceipt,
  CctpSourceBurn,
  executeConfidentialToEvm,
  executeEvmToSpp,
  executeEvmToConfidentialVault,
  executeSppToEvm,
  fetchCctpAttestationStatus,
  fetchCctpFees,
  grossUpForBps,
  recoverCctpInboundBurn,
  selectCctpFeeQuote,
  verifyCompletedDestinationSettlement,
} from "@/lib/cctp-runtime";
import {
  hasFundingIdentity,
  hasPayoutIdentity,
  hasFreshPayoutIdentity,
  freshPayoutIdentityBinding,
  loadOrCreateFundingIdentity,
  loadOrCreatePayoutIdentity,
  loadOrCreateFreshPayoutIdentity,
  unlockFreshPayoutIdentity,
  unlockFundingIdentity,
  ensureManagedIdentityReady,
  createSppIdentityBackup,
  verifySppIdentityBackup,
  restoreSppIdentityBackup,
  markFreshPayoutIdentityActive,
  markFreshPayoutIdentityCompleted,
} from "@/lib/payoutIdentity";
import {
  openSppRuntime,
  registerSppPublicKeys,
  SPP_USDC_POOL_CONTRACT_ID,
  SPP_USDC_POOL_FEE_UNITS6,
  type SppVaultAccess,
  type SppRuntime,
} from "@/lib/spp";
import { NetworkMode, PocketSource, WalletSession } from "@/lib/types";
import { getDiscoveredAssetUsdValue } from "@/lib/walletPersistence";
import { ChainTokenBadge } from "@/components/ChainTokenBadge";
import {
  buildAdaptiveDustSweepPlan,
  DustSweepPreferences,
  loadDustSweepPreferences,
  saveDustSweepPreferences,
} from "@/lib/dustSweep";

interface SpendPrivatelyTabProps {
  vaultBalanceUsdc: number;
  session: WalletSession;
  confidentialRuntime: ConfidentialRuntime | null;
  sppVaultAccess: SppVaultAccess | null;
  onOpenWalletPicker: () => void;
  onOpenVault: () => void;
  networkMode: NetworkMode;
  onRefreshPortfolio?: () => Promise<void>;
}

const DESTINATIONS = ["base", "arbitrum"] as const;
type DestinationChain = (typeof DESTINATIONS)[number];
type FundingPriority = "smallest" | "largest";

function units6(value: string): bigint | null {
  if (!/^\d+(\.\d{0,6})?$/.test(value.trim())) return null;
  const [whole, fraction = ""] = value.trim().split(".");
  return BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6, "0") || "0");
}

function addressLooksValid(value: string): boolean {
  return /^0x[0-9a-f]{40}$/i.test(value.trim());
}

type PaymentSource = { id: string; chainId: "base" | "arbitrum"; amountUsdc: string };
type PendingBurn = Omit<CctpSourceBurn, "amountUsdc"> & { amountUsdc: string };

interface PaymentPlanSnapshot {
  sources: Array<PaymentSource & {
    label: string;
    netAmountUsdc: string;
    feeUsdc: string;
    grossAmountUsdc?: string;
    utilizationCapUsdc?: string;
    balanceUnits6?: string;
    feeBps?: string;
  }>;
  totalDebitUsdc: string;
  protocolFeesUsdc: string;
  sppDepositFeesUsdc: string;
  sppWithdrawalFeeUsdc: string;
}

interface ActivePaymentState {
  version: 1;
  startedAt: number;
  destinationChain: DestinationChain;
  merchantAddress: string;
  amountUsdc: string;
  sources: Array<PaymentSource & {
    grossAmountUsdc?: string;
    utilizationCapUsdc?: string;
    balanceUnits6?: string;
    feeBps?: string;
  }>;
  completedReceipts: CctpExecutionReceipt[];
  pendingBurn: PendingBurn | null;
  outboundWithdrawalTxHash?: string;
  progress: CctpExecutionProgress | null;
  settlementMode?: "confidential-token" | "spp";
  /** Immutable plan snapshot shown alongside the executed receipts. */
  planSnapshot?: PaymentPlanSnapshot;
  /** Exact encrypted payout record used by this payment; absent only on legacy recoveries. */
  payoutIdentityAddress?: string;
  payoutIdentityStorageKey?: string;
  completedAt?: number;
}

const ACTIVE_PAYMENT_STORAGE_KEY = "tacenda:cctp:active-payment:v1";
const COMPLETED_PAYMENT_HISTORY_STORAGE_KEY = "tacenda:cctp:completed-history:v1";
const PAYMENT_DRAFT_STORAGE_KEY = "tacenda:pay-privately:draft:v1";
const SPP_SETUP_STORAGE_KEY = "tacenda:spp:usdc-setup:v1";
const COMPLETED_013_PAYMENT = Object.freeze({
  destinationChain: "base" as const,
  merchantAddress: "0xbAf228755E5D97112F6EfBf79E03d179eE534fdA",
  amountUsdc: "0.130000",
  destinationTxHash: "0xb58561f4cf2f837f13e07799be7ede0cae2cbaef54ac446f51feb9a9f7c6a84d",
  stellarBurnHash: "785323d67e9e6e7d311d62ea9d5598d01a0aef89190c705b886b2813bcdd8b23",
});

function loadActivePayment(): ActivePaymentState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_PAYMENT_STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as ActivePaymentState;
    if (value?.version !== 1 || !value.startedAt || !Array.isArray(value.sources)) return null;
    const hasCompletedInboundAttestation =
      !value.pendingBurn && value.completedReceipts?.some((receipt) => receipt.stage === "shielded");
    if (hasCompletedInboundAttestation && value.progress && value.progress.attestationStatus !== "complete") {
      value.progress = { ...value.progress, attestationStatus: "complete" };
    }
    if (
      !value.outboundWithdrawalTxHash &&
      !value.pendingBurn &&
      hasCompletedInboundAttestation &&
      value.progress &&
      value.progress.transactionHash &&
      value.progress.stage === "failed"
    ) {
      value.outboundWithdrawalTxHash = value.progress.transactionHash;
    }
    return value;
  } catch {
    return null;
  }
}

function persistActivePayment(value: ActivePaymentState | null): void {
  if (typeof window === "undefined") return;
  if (!value) window.localStorage.removeItem(ACTIVE_PAYMENT_STORAGE_KEY);
  else window.localStorage.setItem(ACTIVE_PAYMENT_STORAGE_KEY, JSON.stringify(value));
}

interface PaymentDraft {
  version: 1;
  destinationChain: DestinationChain;
  merchantAddress: string;
  checkoutAmount: string;
  dustPreferences: DustSweepPreferences;
  disabledSourceIds: string[];
  dialogMode: "prepare" | "review" | null;
}

function loadPaymentDraft(): PaymentDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PAYMENT_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<PaymentDraft>;
    if (
      value.version !== 1 ||
      !DESTINATIONS.includes(value.destinationChain as DestinationChain) ||
      typeof value.merchantAddress !== "string" ||
      typeof value.checkoutAmount !== "string" ||
      !Array.isArray(value.disabledSourceIds)
    ) return null;
    return {
      version: 1,
      destinationChain: value.destinationChain as DestinationChain,
      merchantAddress: value.merchantAddress,
      checkoutAmount: value.checkoutAmount,
      dustPreferences: {
        fundingPriority: value.dustPreferences?.fundingPriority === "largest" ? "largest" : "smallest",
        utilizationPercent: [5, 25, 50, 75, 100].includes(Number(value.dustPreferences?.utilizationPercent))
          ? Number(value.dustPreferences?.utilizationPercent)
          : 100,
        adaptiveIncrease: value.dustPreferences?.adaptiveIncrease === true,
      },
      disabledSourceIds: value.disabledSourceIds.filter((item): item is string => typeof item === "string"),
      dialogMode: value.dialogMode === "prepare" || value.dialogMode === "review" ? value.dialogMode : null,
    };
  } catch {
    return null;
  }
}

function persistPaymentDraft(value: PaymentDraft | null): void {
  if (typeof window === "undefined") return;
  if (!value) window.sessionStorage.removeItem(PAYMENT_DRAFT_STORAGE_KEY);
  else window.sessionStorage.setItem(PAYMENT_DRAFT_STORAGE_KEY, JSON.stringify(value));
}

function shortAddress(value: string): string {
  return value.length > 14 ? `${value.slice(0, 6)}…${value.slice(-4)}` : value;
}

function displayAmountUnits(units: bigint | null): string {
  return units !== null && units > 0n ? (Number(units) / 1_000_000).toFixed(6) : "—";
}

function formatUnits6(units: bigint): string {
  const whole = units / 1_000_000n;
  const fraction = (units % 1_000_000n).toString().padStart(6, "0");
  return `${whole}.${fraction}`;
}

function formatUnits7(units: bigint): string {
  const whole = units / 10_000_000n;
  const fraction = (units % 10_000_000n).toString().padStart(7, "0");
  return `${whole}.${fraction}`;
}

function pocketBalanceDisplay(source: PocketSource): string {
  return source.balanceUnits && /^\d+$/.test(source.balanceUnits)
    ? formatUnits6(BigInt(source.balanceUnits))
    : source.balanceUsdc.toFixed(6);
}

function actualSourceRows(payment: ActivePaymentState): Array<{ label: string; gross: number; net: number; fee: number }> {
  return payment.completedReceipts
    .filter((receipt) => receipt.sourceChain === "base" || receipt.sourceChain === "arbitrum")
    .map((receipt) => ({
      label: receipt.sourceChain === "base" ? "Base Sepolia" : "Arbitrum Sepolia",
      gross: (Number(receipt.amountUsdc) || 0) + (Number(receipt.feeUsdc) || 0),
      net: Number(receipt.amountUsdc) || 0,
      fee: Number(receipt.feeUsdc) || 0,
    }));
}

function paymentHistoryKey(value: ActivePaymentState): string {
  const destinationHash = value.progress?.transactionHash || value.completedReceipts.find((receipt) => receipt.destinationTxHash)?.destinationTxHash;
  return destinationHash ? `destination:${destinationHash.toLowerCase()}` : `started:${value.startedAt}`;
}

function loadCompletedPaymentHistory(): ActivePaymentState[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(COMPLETED_PAYMENT_HISTORY_STORAGE_KEY);
    const history = raw ? JSON.parse(raw) as ActivePaymentState[] : [];
    if (!Array.isArray(history)) return [];
    const unique: ActivePaymentState[] = [];
    const keys = new Set<string>();
    for (const item of history) {
      if (item?.version !== 1 || !item.completedAt) continue;
      const key = paymentHistoryKey(item);
      if (keys.has(key)) continue;
      keys.add(key);
      unique.push(item);
    }
    if (unique.length !== history.length) {
      window.localStorage.setItem(COMPLETED_PAYMENT_HISTORY_STORAGE_KEY, JSON.stringify(unique));
    }
    return unique;
  } catch {
    return [];
  }
}

function archiveCompletedPayment(value: ActivePaymentState): boolean {
  if (typeof window === "undefined" || !value.completedAt) return false;
  try {
    const history = loadCompletedPaymentHistory();
    if (history.some((item) => paymentHistoryKey(item) === paymentHistoryKey(value))) return true;
    window.localStorage.setItem(COMPLETED_PAYMENT_HISTORY_STORAGE_KEY, JSON.stringify([...history, value]));
    return true;
  } catch {
    // The active record remains authoritative if the optional archive cannot be written.
    return false;
  }
}

function hasCurrentSppSetup(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(SPP_SETUP_STORAGE_KEY);
    const value = raw ? JSON.parse(raw) as { poolContract?: string; fundingAddress?: string; payoutAddress?: string; payoutIdentityStorageKey?: string; backupVerified?: boolean } : null;
    const binding = freshPayoutIdentityBinding();
    return value?.poolContract === SPP_USDC_POOL_CONTRACT_ID &&
      /^G[A-Z2-7]{55}$/.test(value.fundingAddress || "") &&
      /^G[A-Z2-7]{55}$/.test(value.payoutAddress || "") &&
      value.fundingAddress !== value.payoutAddress &&
      typeof value.payoutIdentityStorageKey === "string" &&
      value.backupVerified === true &&
      binding?.storageKey === value.payoutIdentityStorageKey &&
      binding.status === "prepared";
  } catch {
    return false;
  }
}

function persistSppSetup(fundingAddress: string, payoutAddress: string, payoutIdentityStorageKey: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SPP_SETUP_STORAGE_KEY, JSON.stringify({
    version: 1,
    poolContract: SPP_USDC_POOL_CONTRACT_ID,
    fundingAddress,
    payoutAddress,
    payoutIdentityStorageKey,
    backupVerified: true,
    completedAt: Date.now(),
  }));
}

function formatElapsed(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function formatCheckTime(timestamp?: number | null): string {
  if (!timestamp) return "Not checked yet";
  return new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function sourceDomain(sourceChain: "base" | "arbitrum" | "stellar"): number {
  return sourceChain === "stellar" ? CCTP_STELLAR_DOMAIN : CCTP_EVM_TESTNET_ROUTES[sourceChain].domain;
}

interface PaymentTransactionDetail {
  label: string;
  hash: string;
  url?: string;
}

function paymentTransactionDetails(payment: ActivePaymentState): PaymentTransactionDetail[] {
  const details: PaymentTransactionDetail[] = [];
  const add = (label: string, hash?: string, url?: string) => {
    if (!hash) return;
    const existing = details.find((item) => item.hash === hash);
    if (existing) {
      if (!existing.url && url) existing.url = url;
      return;
    }
    details.push({ label, hash, url });
  };

  for (const receipt of payment.completedReceipts) {
    add("Approval", receipt.approvalTxHash);
    add("Source transaction", receipt.sourceTxHash, receipt.sourceExplorerUrl);
    add("Private settlement", receipt.privateSettlementTxHash);
    add("Stellar deposit", receipt.confidentialDepositTxHash);
    add("Destination transaction", receipt.destinationTxHash, receipt.destinationExplorerUrl);
  }
  add("Pending transaction", payment.pendingBurn?.sourceTxHash);
  add("Outbound withdrawal", payment.outboundWithdrawalTxHash);
  add("Latest stage", payment.progress?.transactionHash);
  add("Latest approval", payment.progress?.approvalTxHash);
  return details;
}

export function SpendPrivatelyTab({
  vaultBalanceUsdc,
  session,
  confidentialRuntime,
  sppVaultAccess,
  onOpenWalletPicker,
  onOpenVault,
  networkMode,
  onRefreshPortfolio,
}: SpendPrivatelyTabProps) {
  const sppEnabled = Boolean(SPP_USDC_POOL_CONTRACT_ID);
  const privateVaultReady = sppEnabled ? Boolean(sppVaultAccess) : Boolean(confidentialRuntime);
  const privateVaultPassphrase = sppVaultAccess?.passphrase || confidentialRuntime?.passphrase || null;
  const [destinationChain, setDestinationChain] = useState<DestinationChain>("base");
  const [merchantAddress, setMerchantAddress] = useState("");
  const [checkoutAmount, setCheckoutAmount] = useState("0.10");
  const [dustPreferences, setDustPreferences] = useState<DustSweepPreferences>({
    fundingPriority: "smallest",
    utilizationPercent: 100,
    adaptiveIncrease: false,
  });
  const [dustPreferencesReady, setDustPreferencesReady] = useState(false);
  const [disabledSourceIds, setDisabledSourceIds] = useState<string[]>([]);
  const [quotes, setQuotes] = useState<{ destinationBps: number | null; sourceBps: Record<string, number>; sourceFinality: Record<string, number>; error?: string }>({ destinationBps: null, sourceBps: {}, sourceFinality: {} });
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [, setPayStep] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [receipts, setReceipts] = useState<CctpExecutionReceipt[]>([]);
  const [activePayment, setActivePayment] = useState<ActivePaymentState | null>(null);
  const [recoverySourceChain, setRecoverySourceChain] = useState<"base" | "arbitrum">("base");
  const [recoveryHash, setRecoveryHash] = useState("");
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [sppBackupBusy, setSppBackupBusy] = useState(false);
  const [paymentHistory, setPaymentHistory] = useState<ActivePaymentState[]>([]);
  const [dialogMode, setDialogMode] = useState<"prepare" | "review" | null>(null);
  const [reviewedPlanFingerprint, setReviewedPlanFingerprint] = useState<string | null>(null);
  const [preparationBusy, setPreparationBusy] = useState(false);
  const [preparationError, setPreparationError] = useState<string | null>(null);
  const [backupDownloaded, setBackupDownloaded] = useState(false);
  const [backupIntegrityVerified, setBackupIntegrityVerified] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const [walletCopied, setWalletCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const reconciliationAttempt = useRef<string | null>(null);
  const paymentExecutionRef = useRef(false);
  const preparationDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setDustPreferences(loadDustSweepPreferences());
    setDustPreferencesReady(true);
    setPaymentHistory(loadCompletedPaymentHistory());
    const draft = loadPaymentDraft();
    if (draft) {
      setDestinationChain(draft.destinationChain);
      setMerchantAddress(draft.merchantAddress);
      setCheckoutAmount(draft.checkoutAmount);
      setDustPreferences(draft.dustPreferences);
      setDisabledSourceIds(draft.disabledSourceIds);
      setDialogMode(draft.dialogMode);
    }
    setBackupIntegrityVerified(hasCurrentSppSetup());
    setDraftReady(true);
    const existing = loadActivePayment();
    if (existing?.completedAt) {
      archiveCompletedPayment(existing);
      setPaymentHistory(loadCompletedPaymentHistory());
      setActivePayment(existing);
      setReceipts(existing.completedReceipts || []);
    } else if (existing) {
      setActivePayment(existing);
      setReceipts(existing.completedReceipts || []);
      setPayStep(existing.progress?.label || "An existing payment is ready to resume.");
    }
  }, []);

  useEffect(() => {
    if (dialogMode) preparationDialogRef.current?.focus();
  }, [dialogMode]);

  useEffect(() => {
    if (!activePayment || activePayment.completedAt) return undefined;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [activePayment]);

  useEffect(() => {
    const payment = activePayment;
    if (!payment || payment.completedAt || payment.settlementMode !== "spp") return undefined;
    if (
      payment.destinationChain !== COMPLETED_013_PAYMENT.destinationChain ||
      payment.merchantAddress.toLowerCase() !== COMPLETED_013_PAYMENT.merchantAddress.toLowerCase() ||
      units6(payment.amountUsdc) !== units6(COMPLETED_013_PAYMENT.amountUsdc)
    ) return undefined;
    const attemptKey = `${payment.startedAt}:${COMPLETED_013_PAYMENT.destinationTxHash}`;
    if (reconciliationAttempt.current === attemptKey) return undefined;
    reconciliationAttempt.current = attemptKey;
    let cancelled = false;
    setPayStep("Verifying the existing destination settlement read-only…");
    void verifyCompletedDestinationSettlement({
      destinationChain: COMPLETED_013_PAYMENT.destinationChain,
      transactionHash: COMPLETED_013_PAYMENT.destinationTxHash,
      merchantAddress: COMPLETED_013_PAYMENT.merchantAddress,
      amountUsdc: COMPLETED_013_PAYMENT.amountUsdc,
    }).then((verified) => {
      if (cancelled) return;
      setActivePayment((current) => {
        if (!current || current.startedAt !== payment.startedAt || current.completedAt) return current;
        const existing = current.completedReceipts || [];
        const alreadyRecorded = existing.some((receipt) => receipt.destinationTxHash?.toLowerCase() === verified.transactionHash.toLowerCase());
        const settlementReceipt: CctpExecutionReceipt = {
          sourceId: "merchant-settlement",
          sourceChain: "stellar",
          sourceTxHash: current.progress?.transactionHash && /^[0-9a-f]{64}$/i.test(current.progress.transactionHash)
            ? current.progress.transactionHash
            : COMPLETED_013_PAYMENT.stellarBurnHash,
          sourceExplorerUrl: `https://stellar.expert/explorer/testnet/tx/${current.progress?.transactionHash && /^[0-9a-f]{64}$/i.test(current.progress.transactionHash) ? current.progress.transactionHash : COMPLETED_013_PAYMENT.stellarBurnHash}`,
          destinationTxHash: verified.transactionHash,
          destinationExplorerUrl: `${CCTP_EVM_TESTNET_ROUTES.base.explorerTx}${verified.transactionHash}`,
          amountUsdc: verified.amountUsdc,
          feeUsdc: "0.000000",
          stage: "settled",
        };
        const next: ActivePaymentState = {
          ...current,
          completedReceipts: alreadyRecorded ? existing : [...existing, settlementReceipt],
          pendingBurn: null,
          outboundWithdrawalTxHash: undefined,
          completedAt: Date.now(),
          progress: {
            ...(current.progress || { stage: "destination-mint", label: "Existing destination settlement verified.", requiresWalletAuthorization: false }),
            stage: "settled",
            label: "Existing payment already settled; no wallet authorization is required.",
            requiresWalletAuthorization: false,
            transactionHash: verified.transactionHash,
            attestationStatus: "complete",
            lastSuccessfulCheckAt: Date.now(),
            error: undefined,
          },
        };
        setReceipts(next.completedReceipts);
        archiveCompletedPayment(next);
        persistActivePayment(next);
        return next;
      });
      setPayStep("Existing payment already settled; no wallet authorization is required.");
      setPayError(null);
    }).catch((error) => {
      if (!cancelled) setPayError(error instanceof Error ? error.message : "The existing destination settlement could not be verified read-only.");
    });
    return () => { cancelled = true; };
  }, [activePayment]);

  useEffect(() => {
    const pending = activePayment?.pendingBurn;
    if (!pending || paying) return undefined;
    let cancelled = false;
    void fetchCctpAttestationStatus(sourceDomain(pending.sourceChain), pending.sourceTxHash)
      .then((snapshot) => {
        if (cancelled) return;
        const progress: CctpExecutionProgress = {
          stage: "attestation",
          label: snapshot.status === "complete"
            ? "Circle attestation is ready. Resume to continue without another burn."
            : `Circle attestation status: ${snapshot.status}`,
          requiresWalletAuthorization: snapshot.status === "complete",
          transactionHash: pending.sourceTxHash,
          attestationStatus: snapshot.status,
          checkedAt: snapshot.checkedAt,
          lastSuccessfulCheckAt: snapshot.successful ? snapshot.checkedAt : activePayment?.progress?.lastSuccessfulCheckAt,
          estimate: activePayment?.progress?.estimate,
        };
        setActivePayment((current) => {
          if (!current || current.completedAt) return current;
          const currentHash = current.progress?.transactionHash || "";
          const hasConfirmedInboundStellarCheckpoint = pending.direction === "inbound" &&
            /^[0-9a-f]{64}$/i.test(currentHash) &&
            currentHash !== pending.sourceTxHash &&
            current.progress?.stage !== "attestation";
          if (hasConfirmedInboundStellarCheckpoint) return current;
          const next = { ...current, progress };
          persistActivePayment(next);
          return next;
        });
        setPayStep(progress.label);
      })
      .catch(() => {
        // Keep the last successful status visible; the resume action will retry.
      });
    return () => { cancelled = true; };
  }, [activePayment?.pendingBurn?.sourceTxHash, paying]);

  useEffect(() => {
    if (dustPreferencesReady) saveDustSweepPreferences(dustPreferences);
  }, [dustPreferences, dustPreferencesReady]);

  useEffect(() => {
    if (!draftReady || activePayment) return;
    persistPaymentDraft({
      version: 1,
      destinationChain,
      merchantAddress,
      checkoutAmount,
      dustPreferences,
      disabledSourceIds,
      dialogMode,
    });
  }, [activePayment, checkoutAmount, destinationChain, dialogMode, disabledSourceIds, draftReady, dustPreferences, merchantAddress]);

  const scannedPockets: PocketSource[] = useMemo(() => {
    const sources: PocketSource[] = [];
    const add = (source: PocketSource) => {
      if (source.balanceUsdc > 0) sources.push(source);
    };

    if (session.isSampleWallet) {
      add({ id: "base", chainId: "base", symbol: "USDC", label: "Base Sepolia", chain: "Circle CCTP", balanceUsdc: session.balances?.base ?? 0, balanceUnits: ((session.balances?.base ?? 0).toFixed(6)), assetBalance: session.balances?.base ?? 0, selected: true, pullAmountUsdc: 0 });
      add({ id: "arbitrum", chainId: "arbitrum", symbol: "USDC", label: "Arbitrum Sepolia", chain: "Circle CCTP", balanceUsdc: session.balances?.arbitrum ?? 0, balanceUnits: ((session.balances?.arbitrum ?? 0).toFixed(6)), assetBalance: session.balances?.arbitrum ?? 0, selected: true, pullAmountUsdc: 0 });
    } else if (session.discoveredAssets?.length) {
      for (const asset of session.discoveredAssets) {
        if ((asset.chainId !== "base" && asset.chainId !== "arbitrum") || asset.symbol.toUpperCase() !== "USDC") continue;
        add({ id: `${asset.chainId}-${asset.contractAddress.toLowerCase()}`, chainId: asset.chainId, symbol: asset.symbol, label: `${asset.chainLabel} USDC`, chain: "Circle CCTP", balanceUsdc: getDiscoveredAssetUsdValue(asset), balanceUnits: asset.balanceUnits, assetBalance: asset.balance, selected: true, pullAmountUsdc: 0 });
      }
    }

    if (vaultBalanceUsdc > 0) {
      add({ id: "stellar-vault", chainId: "stellar", symbol: "USDC", label: "Stellar confidential vault", chain: "Private settlement", balanceUsdc: vaultBalanceUsdc, assetBalance: vaultBalanceUsdc, selected: true, pullAmountUsdc: 0 });
    }
    return sources;
  }, [session.balances, session.discoveredAssets, session.isSampleWallet, vaultBalanceUsdc]);

  const targetUnits = units6(checkoutAmount);
  const validTargetUnits = targetUnits !== null && targetUnits > 0n ? targetUnits : null;
  const destinationBps = quotes.destinationBps;
  const requiredSettlementUnits = validTargetUnits !== null && destinationBps !== null
    ? grossUpForBps(validTargetUnits, destinationBps)
    : validTargetUnits;
  // The SPP deposit sends its fee on top of the note amount, while the
  // withdrawal pays its fee out of the notes it spends. Dust-Sweep covers the
  // deposit fee in fixedFeesByChain; reserve the second fee in the private
  // note so the payout remains exactly the requested settlement amount.
  const requiredConfidentialUnits = requiredSettlementUnits === null
    ? null
    : requiredSettlementUnits + (sppEnabled ? SPP_USDC_POOL_FEE_UNITS6 : 0n);
  const requiredConfidentialUsdc = requiredConfidentialUnits === null ? 0 : Number(requiredConfidentialUnits) / 1_000_000;

  useEffect(() => {
    let cancelled = false;
    async function loadQuotes() {
      setQuotes({ destinationBps: null, sourceBps: {}, sourceFinality: {} });
      if (networkMode !== "testnet" || targetUnits === null || targetUnits <= 0n) {
        setQuoteLoading(false);
        return;
      }
      setQuoteLoading(true);
      try {
        const destination = await fetchCctpFees(CCTP_STELLAR_DOMAIN, CCTP_EVM_TESTNET_ROUTES[destinationChain].domain);
        const standardDestination = selectCctpFeeQuote(destination, false);
        const externalSources = Array.from(new Set(scannedPockets.filter((item) => item.chainId === "base" || item.chainId === "arbitrum").map((item) => String(item.chainId))));
        const sourceEntries = await Promise.all(externalSources.map(async (chain) => {
          const source = await fetchCctpFees(CCTP_EVM_TESTNET_ROUTES[chain as "base" | "arbitrum"].domain, CCTP_STELLAR_DOMAIN);
          const selected = selectCctpFeeQuote(source, true);
          return [chain, selected] as const;
        }));
        if (!cancelled) {
          setQuotes({
            destinationBps: standardDestination.minimumFeeBps,
            sourceBps: Object.fromEntries(sourceEntries.map(([chain, quote]) => [chain, quote.minimumFeeBps])),
            sourceFinality: Object.fromEntries(sourceEntries.map(([chain, quote]) => [chain, quote.finalityThreshold])),
          });
        }
      } catch (error) {
        if (!cancelled) setQuotes({ destinationBps: null, sourceBps: {}, sourceFinality: {}, error: error instanceof Error ? error.message : "CCTP fee quote unavailable." });
      } finally {
        if (!cancelled) setQuoteLoading(false);
      }
    }
    void loadQuotes();
    return () => { cancelled = true; };
  }, [destinationChain, networkMode, scannedPockets, targetUnits]);

  const dustSweepResult = useMemo(() => {
    const eligibleSources = scannedPockets
      .filter((source) => !disabledSourceIds.includes(source.id))
      .map((source) => ({
        ...source,
        chainId: source.chainId ?? source.id,
        balanceUnits6: source.balanceUnits && /^\d+$/.test(source.balanceUnits)
          ? BigInt(source.balanceUnits)
          : undefined,
      }));
    return buildAdaptiveDustSweepPlan({
      sources: eligibleSources,
      requiredUnits: requiredConfidentialUnits,
      sourceFeesBps: quotes.sourceBps,
      fixedFeesByChain: sppEnabled
        ? { base: SPP_USDC_POOL_FEE_UNITS6, arbitrum: SPP_USDC_POOL_FEE_UNITS6 }
        : {},
      priority: dustPreferences.fundingPriority,
      utilizationPercent: dustPreferences.utilizationPercent,
      adaptiveIncrease: dustPreferences.adaptiveIncrease,
    });
  }, [disabledSourceIds, dustPreferences, quotes.sourceBps, requiredConfidentialUnits, scannedPockets]);

  const computedSources = dustSweepResult.plan;
  const effectiveUtilizationPercent = dustSweepResult.effectiveUtilizationPercent;

  const plannedSourceDebitUnits = computedSources.reduce((sum, source) => sum + source.amountUnits6, 0n);
  const plannedSettlementUnits = computedSources.reduce((sum, source) => sum + source.netAmountUnits6, 0n);
  const plannedSourceFeesUnits = computedSources.reduce((sum, source) => sum + source.feeUnits6, 0n);
  const plannedSppDepositFeesUnits = sppEnabled ? BigInt(computedSources.length) * SPP_USDC_POOL_FEE_UNITS6 : 0n;
  const plannedSppWithdrawalFeeUnits = sppEnabled ? SPP_USDC_POOL_FEE_UNITS6 : 0n;
  const plannedSourceDebit = Number(plannedSourceDebitUnits) / 1_000_000;
  const plannedSettlementAmount = Number(plannedSettlementUnits) / 1_000_000;
  const plannedSourceFees = Number(plannedSourceFeesUnits) / 1_000_000;
  const plannedSppDepositFees = Number(plannedSppDepositFeesUnits) / 1_000_000;
  const plannedSppWithdrawalFee = Number(plannedSppWithdrawalFeeUnits) / 1_000_000;
  const plannedProtocolFees = Number(plannedSourceFeesUnits + plannedSppDepositFeesUnits + plannedSppWithdrawalFeeUnits) / 1_000_000;
  const enoughBalance = computedSources.length > 0 && requiredConfidentialUnits !== null && plannedSettlementUnits >= requiredConfidentialUnits;
  const paymentPlanReady = networkMode === "testnet" && session.connected && !session.isSampleWallet && validTargetUnits !== null && requiredConfidentialUnits !== null && enoughBalance && addressLooksValid(merchantAddress) && !quoteLoading && destinationBps !== null;
  const planFingerprint = JSON.stringify({
    destinationChain,
    merchantAddress: merchantAddress.trim().toLowerCase(),
    checkoutAmount,
    utilizationPercent: dustPreferences.utilizationPercent,
    fundingPriority: dustPreferences.fundingPriority,
    adaptiveIncrease: dustPreferences.adaptiveIncrease,
    sources: computedSources.map((source) => ({
      id: source.id,
      chainId: String(source.chainId),
      gross: source.amountUnits6.toString(),
      net: source.netAmountUnits6.toString(),
      fee: source.feeUnits6.toString(),
      balance: source.balanceUnits6.toString(),
      cap: source.utilizationCapUnits6.toString(),
      feeBps: String(source.feeBps),
    })),
  });
  const needsVaultSetup = !privateVaultReady;
  const sppSetupNeeded = Boolean(SPP_USDC_POOL_CONTRACT_ID) && !hasCurrentSppSetup();

  const downloadSppIdentityBackup = async (): Promise<void> => {
    if (!privateVaultPassphrase) throw new Error("Unlock the SPP Vault before creating the encrypted SPP backup.");
    const binding = freshPayoutIdentityBinding();
    if (!binding) throw new Error("The fresh SPP payout identity is not available for backup.");
    const fundingIdentity = await unlockFundingIdentity(privateVaultPassphrase);
    const payoutIdentity = await unlockFreshPayoutIdentity(privateVaultPassphrase, binding);
    const backup = await createSppIdentityBackup(fundingIdentity, payoutIdentity, privateVaultPassphrase);
    const verified = await verifySppIdentityBackup(backup, privateVaultPassphrase);
    if (verified.fundingAddress !== fundingIdentity.address || verified.payoutAddress !== payoutIdentity.address) {
      throw new Error("The encrypted SPP backup verification did not preserve both public addresses.");
    }
    const url = URL.createObjectURL(new Blob([backup], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "tacenda-spp-identities.encrypted.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setPayStep("Verified encrypted SPP identity backup downloaded; no private key or passphrase was exposed.");
  };

  const restoreSppBackupFile = async (file: File): Promise<void> => {
    if (!privateVaultPassphrase) throw new Error("Unlock the SPP Vault before restoring the encrypted SPP backup.");
    const backup = await file.text();
    const verified = await restoreSppIdentityBackup(backup, privateVaultPassphrase);
    setPayStep(`Encrypted SPP backup restored for funding ${verified.fundingAddress} and payout ${verified.payoutAddress}. Verify setup before funding.`);
  };

  const commitActivePayment = (next: ActivePaymentState | null): void => {
    setActivePayment(next);
    persistActivePayment(next);
  };

  const prepareSppIdentitySetup = async (options: {
    allowCreate?: boolean;
    legacyRecovery?: boolean;
    payoutBinding?: { storageKey?: string; address?: string };
  } = {}): Promise<{
    fundingIdentity: Awaited<ReturnType<typeof loadOrCreateFundingIdentity>>;
    payoutIdentity: Awaited<ReturnType<typeof loadOrCreatePayoutIdentity>>;
    runtime: SppRuntime;
    backup: string;
  }> => {
    if (!privateVaultPassphrase) throw new Error("Open the SPP Vault and unlock the verified primary identity first.");
    if (!SPP_USDC_POOL_CONTRACT_ID) throw new Error("The approved Testnet SPP USDC pool is not configured.");
    const allowCreate = options.allowCreate ?? true;
    if (!allowCreate && (!hasFundingIdentity() || (!options.legacyRecovery && !hasFreshPayoutIdentity()) || (options.legacyRecovery && !hasPayoutIdentity()))) {
      throw new Error("The saved SPP funding or payout identity is unavailable on this origin; recovery stopped without creating a replacement identity.");
    }
    setPayStep("Preparing independent encrypted SPP identities…");
    const fundingIdentity = await loadOrCreateFundingIdentity({
      passphrase: privateVaultPassphrase,
      mode: hasFundingIdentity() ? "unlock" : "create",
    });
    const payoutIdentity = options.legacyRecovery
      ? await loadOrCreatePayoutIdentity({
          passphrase: privateVaultPassphrase,
          mode: "unlock",
        })
      : options.payoutBinding
        ? await unlockFreshPayoutIdentity(privateVaultPassphrase, options.payoutBinding)
        : await loadOrCreateFreshPayoutIdentity(privateVaultPassphrase);
    if (fundingIdentity.address === payoutIdentity.address) {
      throw new Error("The internal SPP funding and payout identities must be different Stellar accounts.");
    }
    setPayStep("Funding the independent Testnet reserves and creating USDC trustlines…");
    await ensureManagedIdentityReady(fundingIdentity);
    await ensureManagedIdentityReady(payoutIdentity);
    const runtime = await openSppRuntime({
      identity: fundingIdentity,
      payoutIdentity,
      passphrase: privateVaultPassphrase,
      poolContract: SPP_USDC_POOL_CONTRACT_ID,
    });
    if (runtime.registrationRequired) {
      setPayStep("Registering the internal SPP privacy identity on Testnet…");
      await registerSppPublicKeys(runtime);
    }
    const backup = await createSppIdentityBackup(fundingIdentity, payoutIdentity, privateVaultPassphrase);
    const verifiedBackup = await verifySppIdentityBackup(backup, privateVaultPassphrase);
    if (verifiedBackup.fundingAddress !== fundingIdentity.address || verifiedBackup.payoutAddress !== payoutIdentity.address) {
      throw new Error("The encrypted SPP identity backup did not restore the exact funding and payout addresses.");
    }
    return { fundingIdentity, payoutIdentity, runtime, backup };
  };

  const handlePrepareIdentities = async (): Promise<void> => {
    if (!privateVaultReady) {
      setPreparationError("Unlock the existing Vault before preparing private payment identities.");
      return;
    }
    setPreparationBusy(true);
    setPreparationError(null);
    try {
      const prepared = await prepareSppIdentitySetup();
      persistSppSetup(prepared.fundingIdentity.address, prepared.payoutIdentity.address, prepared.payoutIdentity.storageKey);
      setBackupIntegrityVerified(true);
      setBackupDownloaded(false);
    } catch (error) {
      setPreparationError(error instanceof Error ? error.message : "Private payment identity preparation stopped safely.");
    } finally {
      setPreparationBusy(false);
    }
  };

  const handleDownloadBackup = async (): Promise<void> => {
    setSppBackupBusy(true);
    setPreparationError(null);
    try {
      await downloadSppIdentityBackup();
      setBackupDownloaded(true);
      setBackupIntegrityVerified(true);
    } catch (error) {
      setPreparationError(error instanceof Error ? error.message : "The encrypted recovery backup could not be created.");
    } finally {
      setSppBackupBusy(false);
    }
  };

  const handleRestoreBackup = async (file: File): Promise<void> => {
    setSppBackupBusy(true);
    setPreparationError(null);
    try {
      await restoreSppBackupFile(file);
      setBackupDownloaded(true);
      setBackupIntegrityVerified(true);
    } catch (error) {
      setPreparationError(error instanceof Error ? error.message : "The encrypted recovery backup could not be restored.");
    } finally {
      setSppBackupBusy(false);
    }
  };

  const handleConfirmReadiness = (): void => {
    if (!privateVaultReady) {
      setPreparationError("Unlock the existing Vault before confirming readiness.");
      return;
    }
    if (sppSetupNeeded || !backupIntegrityVerified && !hasCurrentSppSetup()) {
      setPreparationError("Prepare the private payment identities and complete the local encrypted-record integrity check first.");
      return;
    }
    setPreparationError(null);
    setDialogMode("review");
  };

  const openVaultForPreparation = (): void => {
    persistPaymentDraft({
      version: 1,
      destinationChain,
      merchantAddress,
      checkoutAmount,
      dustPreferences,
      disabledSourceIds,
      dialogMode: "prepare",
    });
    setDialogMode(null);
    onOpenVault();
  };

  const copyFundingWallet = async (): Promise<void> => {
    if (!session.evmAddress || !navigator.clipboard) return;
    await navigator.clipboard.writeText(session.evmAddress);
    setWalletCopied(true);
    window.setTimeout(() => setWalletCopied(false), 1400);
  };

  const handleReviewPayment = (): void => {
    setPayError(null);
    setPreparationError(null);
    if (activePayment && !activePayment.completedAt) {
      setPayError("An existing CCTP payment is pending. Resume it below; no new payment can be reviewed yet.");
      return;
    }
    if (networkMode === "simulator" || session.isSampleWallet) {
      setPayError("The Demo Simulator is isolated. Switch to a connected Live Testnet wallet before reviewing a payment.");
      return;
    }
    if (!session.connected) {
      setPayError("Connect the existing wallet before reviewing a payment.");
      return;
    }
    if (!paymentPlanReady) {
      setPayError("Complete the recipient address, live fee quote and executable funding plan before reviewing the payment.");
      return;
    }
    setReviewedPlanFingerprint(planFingerprint);
    setDialogMode(!privateVaultReady || sppSetupNeeded ? "prepare" : "review");
  };

  const runPayment = async (initial: ActivePaymentState): Promise<void> => {
    if (!privateVaultReady) {
      setPayError("Open the SPP Vault and unlock the verified primary identity before resuming this payment.");
      return;
    }
    let working = initial;
    const useSpp = working.settlementMode === "spp";
    let sppRuntime: SppRuntime | null = null;
    let payoutIdentity: Awaited<ReturnType<typeof loadOrCreatePayoutIdentity>> | null = null;
    let fundingIdentity: Awaited<ReturnType<typeof loadOrCreateFundingIdentity>> | null = null;
    if (useSpp) {
      if (!SPP_USDC_POOL_CONTRACT_ID) {
        setPayError("SPP settlement is not configured. No CCTP burn was started; deploy and configure the approved Testnet USDC SPP pool first.");
        return;
      }
      try {
        const prepared = await prepareSppIdentitySetup({
          allowCreate: false,
          legacyRecovery: !initial.payoutIdentityStorageKey,
          payoutBinding: initial.payoutIdentityStorageKey
            ? { storageKey: initial.payoutIdentityStorageKey, address: initial.payoutIdentityAddress }
            : undefined,
        });
        fundingIdentity = prepared.fundingIdentity;
        payoutIdentity = prepared.payoutIdentity;
        sppRuntime = prepared.runtime;
      } catch (error) {
        const message = error instanceof Error ? error.message : "The internal SPP identity setup is incomplete.";
        setPayError(`${message} No CCTP burn was started.`);
        return;
      }
    }
    const progress = (nextProgress: CctpExecutionProgress) => {
      const previousProgress = working.progress;
      const isOutboundWithdrawalStage =
        nextProgress.stage === "confidential-withdrawal" ||
        nextProgress.stage === "stellar-burn-authorization" ||
        nextProgress.stage === "stellar-burn-allowance" ||
        nextProgress.stage === "spp-withdrawal" ||
        nextProgress.stage === "spp-withdrawal-confirmed" ||
        nextProgress.stage === "stellar-payout-authorization";
      working = {
        ...working,
        progress: {
          ...nextProgress,
          attestationStatus: nextProgress.attestationStatus ?? previousProgress?.attestationStatus,
          checkedAt: nextProgress.checkedAt ?? previousProgress?.checkedAt,
          lastSuccessfulCheckAt: nextProgress.lastSuccessfulCheckAt ?? previousProgress?.lastSuccessfulCheckAt,
          estimate: nextProgress.estimate ?? previousProgress?.estimate,
        },
        ...(isOutboundWithdrawalStage && nextProgress.transactionHash
          ? { outboundWithdrawalTxHash: nextProgress.transactionHash }
          : {}),
      };
      commitActivePayment(working);
      setPayStep(nextProgress.label);
    };
    const sourceBurn = (burn: CctpSourceBurn) => {
      working = { ...working, pendingBurn: burn };
      commitActivePayment(working);
    };
    const recordReceipt = (receipt: CctpExecutionReceipt) => {
      const completedReceipts = [...working.completedReceipts, receipt];
      working = { ...working, completedReceipts, pendingBurn: null, outboundWithdrawalTxHash: undefined };
      setReceipts(completedReceipts);
      commitActivePayment(working);
    };

    if (paymentExecutionRef.current) {
      setPayError("This payment is already being processed. Wait for the current wallet request to finish; no duplicate burn will be submitted.");
      return;
    }
    paymentExecutionRef.current = true;
    setPaying(true);
    setPayError(null);
    try {
      if (working.pendingBurn) {
        const pending = working.pendingBurn;
        const resumeStellarMintTxHash = useSpp && pending.direction === "inbound"
          && /^[0-9a-f]{64}$/i.test(working.progress?.transactionHash || "")
          ? working.progress?.transactionHash
          : undefined;
        const receipt = pending.direction === "inbound"
          ? useSpp
            ? await executeEvmToSpp({
                sourceChain: pending.sourceChain as "base" | "arbitrum",
                sourceId: pending.sourceId,
                amountUsdc: pending.amountUsdc,
                sourceStellarAddress: fundingIdentity!.address,
                sppRuntime: sppRuntime!,
                resumeSourceTxHash: pending.sourceTxHash,
                resumeStellarMintTxHash,
                onProgress: progress,
                onSourceBurn: sourceBurn,
              })
            : await executeEvmToConfidentialVault({
                sourceChain: pending.sourceChain as "base" | "arbitrum",
                sourceId: pending.sourceId,
                amountUsdc: pending.amountUsdc,
                runtime: confidentialRuntime!,
                resumeSourceTxHash: pending.sourceTxHash,
                onProgress: progress,
                onSourceBurn: sourceBurn,
              })
          : useSpp
            ? await executeSppToEvm({
                destinationChain: working.destinationChain,
                sourceId: pending.sourceId,
                merchantAddress: working.merchantAddress,
                amountUsdc: working.amountUsdc,
                sppRuntime: sppRuntime!,
                payoutIdentity: payoutIdentity!,
                resumePrivateSettlementTxHash: working.outboundWithdrawalTxHash,
                resumeSourceTxHash: pending.sourceTxHash,
                onProgress: progress,
                onSourceBurn: sourceBurn,
              })
            : await executeConfidentialToEvm({
                destinationChain: working.destinationChain,
                sourceId: pending.sourceId,
                merchantAddress: working.merchantAddress,
                amountUsdc: working.amountUsdc,
                runtime: confidentialRuntime!,
                resumeSourceTxHash: pending.sourceTxHash,
                onProgress: progress,
                onSourceBurn: sourceBurn,
              });
        recordReceipt(receipt);
      }

      for (const source of working.sources) {
        const alreadyCompleted = working.completedReceipts.some((receipt) => receipt.sourceId === source.id);
        if (alreadyCompleted) continue;
        const receipt = useSpp
          ? await executeEvmToSpp({
              sourceChain: source.chainId,
              sourceId: source.id,
              amountUsdc: source.amountUsdc,
              approvedGrossAmountUsdc: source.grossAmountUsdc,
              approvedMaximumGrossAmountUsdc: source.utilizationCapUsdc,
              approvedBalanceUnits6: source.balanceUnits6,
              approvedFeeBps: source.feeBps,
              sourceStellarAddress: fundingIdentity!.address,
              sppRuntime: sppRuntime!,
              onProgress: progress,
              onSourceBurn: sourceBurn,
            })
          : await executeEvmToConfidentialVault({
              sourceChain: source.chainId,
              sourceId: source.id,
              amountUsdc: source.amountUsdc,
              approvedGrossAmountUsdc: source.grossAmountUsdc,
              approvedMaximumGrossAmountUsdc: source.utilizationCapUsdc,
              approvedBalanceUnits6: source.balanceUnits6,
              approvedFeeBps: source.feeBps,
              runtime: confidentialRuntime!,
              onProgress: progress,
              onSourceBurn: sourceBurn,
            });
        recordReceipt(receipt);
      }

      if (!working.completedReceipts.some((receipt) => receipt.stage === "settled")) {
        const receipt = useSpp
          ? await executeSppToEvm({
              destinationChain: working.destinationChain,
              sourceId: "merchant-settlement",
              merchantAddress: working.merchantAddress,
              amountUsdc: working.amountUsdc,
              sppRuntime: sppRuntime!,
              payoutIdentity: payoutIdentity!,
              resumePrivateSettlementTxHash: working.outboundWithdrawalTxHash,
              onProgress: progress,
              onSourceBurn: sourceBurn,
            })
          : await executeConfidentialToEvm({
              destinationChain: working.destinationChain,
              sourceId: "merchant-settlement",
              merchantAddress: working.merchantAddress,
              amountUsdc: working.amountUsdc,
              runtime: confidentialRuntime!,
              resumeWithdrawalTxHash: working.outboundWithdrawalTxHash,
              onProgress: progress,
              onSourceBurn: sourceBurn,
            });
        recordReceipt(receipt);
      }

      const completed: ActivePaymentState = {
        ...working,
        completedAt: Date.now(),
        progress: {
          ...(working.progress || { stage: "settled", label: "Payment settled and destination receipt confirmed.", requiresWalletAuthorization: false }),
          stage: "settled",
          label: "Payment settled and destination receipt confirmed.",
          requiresWalletAuthorization: false,
          error: undefined,
        },
      };
      archiveCompletedPayment(completed);
      setPaymentHistory(loadCompletedPaymentHistory());
      commitActivePayment(completed);
      if (useSpp && payoutIdentity && payoutIdentity.storageKey !== "tacenda:payout-identity:v1") {
        markFreshPayoutIdentityCompleted(payoutIdentity);
      }
      setPayStep("Payment settled and destination receipt confirmed.");
      await onRefreshPortfolio?.();
    } catch (error) {
      const message = error instanceof Error ? error.message : "The payment stopped before settlement confirmation.";
      const failedProgress: CctpExecutionProgress = {
        ...(working.progress || { stage: "unknown", label: "Payment stopped before settlement confirmation.", requiresWalletAuthorization: false }),
        stage: "failed",
        label: "Payment stopped. Confirmed stages and hashes are preserved; resume to continue without repeating them.",
        requiresWalletAuthorization: working.progress?.requiresWalletAuthorization ?? Boolean(working.outboundWithdrawalTxHash),
        error: message,
      };
      working = { ...working, progress: failedProgress };
      commitActivePayment(working);
      setPayStep(failedProgress.label);
      setPayError(message);
    } finally {
      paymentExecutionRef.current = false;
      setPaying(false);
    }
  };

  const startPayment = async () => {
    setPayError(null);
    if (activePayment && !activePayment.completedAt) {
      setPayError("An existing CCTP payment is pending. Resume it below; no new burn will be submitted.");
      return;
    }
    if (networkMode === "simulator" || session.isSampleWallet) {
      setPayError("The Demo Simulator is isolated. No bridge, wallet authorization or balance deduction was performed.");
      return;
    }
    if (!paymentPlanReady) {
      setPayError("The reviewed payment plan is no longer executable. Recheck the live balances, address and fee quote.");
      return;
    }
    if (!reviewedPlanFingerprint || reviewedPlanFingerprint !== planFingerprint) {
      setPayError("The live balance, fee quote or allocation changed after review. Review the revised exact plan before authorizing funding.");
      setDialogMode("review");
      return;
    }
    if (!privateVaultReady) {
      setPayError("Open the SPP Vault and unlock the existing primary identity before authorizing customer funding.");
      return;
    }
    if (SPP_USDC_POOL_CONTRACT_ID && !hasCurrentSppSetup()) {
      setPayError("Private payment identities are not ready. Review the preparation steps before authorizing funding.");
      return;
    }
    let freshPayoutBinding: { storageKey: string; address: string } | undefined;
    if (SPP_USDC_POOL_CONTRACT_ID) {
      const binding = freshPayoutIdentityBinding();
      if (!binding || binding.status !== "prepared") {
        setPayError("The fresh encrypted SPP payout identity is not ready. Complete SPP setup before funding.");
        return;
      }
      freshPayoutBinding = { storageKey: binding.storageKey, address: binding.address };
      try {
        const prepared = await prepareSppIdentitySetup({ allowCreate: false, payoutBinding: freshPayoutBinding });
        markFreshPayoutIdentityActive(prepared.payoutIdentity);
      } catch (error) {
        setPayError(`${error instanceof Error ? error.message : "The fresh SPP payout identity could not be restored."} No customer USDC funding transaction was started.`);
        return;
      }
    }
    const planSnapshot: PaymentPlanSnapshot = {
      sources: computedSources
        .filter((source) => source.chainId === "base" || source.chainId === "arbitrum")
        .map((source) => ({
          id: source.id,
          chainId: source.chainId as "base" | "arbitrum",
          label: source.source.label,
          amountUsdc: formatUnits6(source.amountUnits6),
          netAmountUsdc: formatUnits6(source.netAmountUnits6),
          feeUsdc: formatUnits6(source.feeUnits6),
          grossAmountUsdc: formatUnits6(source.amountUnits6),
          utilizationCapUsdc: formatUnits6(source.utilizationCapUnits6),
          balanceUnits6: source.balanceUnits6.toString(),
          feeBps: String(source.feeBps),
        })),
      totalDebitUsdc: plannedSourceDebit.toFixed(6),
      protocolFeesUsdc: plannedProtocolFees.toFixed(6),
      sppDepositFeesUsdc: plannedSppDepositFees.toFixed(6),
      sppWithdrawalFeeUsdc: plannedSppWithdrawalFee.toFixed(6),
    };
    const active: ActivePaymentState = {
      version: 1,
      startedAt: Date.now(),
      destinationChain,
      merchantAddress: merchantAddress.trim(),
      amountUsdc: checkoutAmount,
      sources: computedSources
        .filter((source) => source.chainId === "base" || source.chainId === "arbitrum")
        .map((source) => ({
          id: source.id,
          chainId: source.chainId as "base" | "arbitrum",
          amountUsdc: formatUnits6(source.netAmountUnits6),
          grossAmountUsdc: formatUnits6(source.amountUnits6),
          utilizationCapUsdc: formatUnits6(source.utilizationCapUnits6),
          balanceUnits6: source.balanceUnits6.toString(),
          feeBps: String(source.feeBps),
        })),
      completedReceipts: [],
      pendingBurn: null,
      settlementMode: SPP_USDC_POOL_CONTRACT_ID ? "spp" : "confidential-token",
      planSnapshot,
      ...(freshPayoutBinding
        ? {
            payoutIdentityAddress: freshPayoutBinding.address,
            payoutIdentityStorageKey: freshPayoutBinding.storageKey,
          }
        : {}),
      progress: {
        stage: "planning",
        label: "Preparing the exact funding plan…",
        requiresWalletAuthorization: false,
      },
    };
    if (activePayment?.completedAt) archiveCompletedPayment(activePayment);
    setReceipts([]);
    commitActivePayment(active);
    await runPayment(active);
  };

  const handleRecoverConfirmedBurn = async () => {
    setPayError(null);
    if (activePayment && !activePayment.completedAt) {
      setPayError("An existing CCTP payment is already pending. Resume it below; no new burn will be submitted.");
      return;
    }
    if (!privateVaultReady) {
      setPayError("Open the SPP Vault and unlock the existing primary identity before recovering this payment.");
      return;
    }
    if (!addressLooksValid(merchantAddress)) {
      setPayError("Enter the intended merchant address above before recovering the confirmed burn.");
      return;
    }
    setRecoveryBusy(true);
    try {
      const expectedStellarRecipient = SPP_USDC_POOL_CONTRACT_ID
        ? hasFundingIdentity()
          ? (await unlockFundingIdentity(privateVaultPassphrase!)).address
          : (() => { throw new Error("The saved SPP funding identity is unavailable on this origin; recovery stopped without creating a replacement identity."); })()
        : confidentialRuntime!.address;
      const verified = await recoverCctpInboundBurn({
        sourceChain: recoverySourceChain,
        sourceTxHash: recoveryHash.trim(),
        expectedStellarRecipient,
      });
      const merchantAmountUnits6 = units6(checkoutAmount);
      const receivedAmountUnits6 = units6(verified.amountUsdc);
      if (merchantAmountUnits6 === null || receivedAmountUnits6 === null || merchantAmountUnits6 <= 0n) {
        throw new Error("Enter the intended merchant amount before recovering this payment.");
      }
      if (merchantAmountUnits6 > receivedAmountUnits6) {
        throw new Error(`The intended merchant amount cannot exceed the confirmed Stellar arrival of ${verified.amountUsdc} USDC.`);
      }
      const recovered: ActivePaymentState = {
        version: 1,
        startedAt: Date.now(),
        destinationChain,
        merchantAddress: merchantAddress.trim(),
        amountUsdc: checkoutAmount.trim(),
        sources: [],
        completedReceipts: [],
        pendingBurn: {
          direction: "inbound",
          sourceId: `recovered-${recoverySourceChain}-burn`,
          sourceChain: recoverySourceChain,
          sourceTxHash: verified.sourceTxHash,
          amountUsdc: verified.amountUsdc,
        },
        progress: {
          stage: verified.stellarMintTxHash ? "confidential-deposit" : "attestation",
          label: verified.stellarMintTxHash
            ? "Existing Stellar mint verified. Resume to authorize the SPP private deposit without another burn or mint."
            : "Existing burn verified. Resume to authorize Stellar mint and confidential settlement.",
          requiresWalletAuthorization: true,
          transactionHash: verified.stellarMintTxHash || verified.sourceTxHash,
          attestationStatus: verified.attestationStatus,
          lastSuccessfulCheckAt: Date.now(),
          estimate: "about 5 seconds on Stellar after authorization",
        },
        settlementMode: SPP_USDC_POOL_CONTRACT_ID ? "spp" : "confidential-token",
      };
      commitActivePayment(recovered);
      setPayStep(recovered.progress?.label || "Existing payment recovered.");
    } catch (error) {
      setPayError(error instanceof Error ? error.message : "The confirmed burn could not be recovered safely.");
    } finally {
      setRecoveryBusy(false);
    }
  };

  const handleNewPayment = (): void => {
    if (activePayment && !activePayment.completedAt) {
      setPayError("The current payment still requires recovery or settlement. Resume it before starting a new payment.");
      return;
    }
    if (activePayment?.completedAt) {
      if (!archiveCompletedPayment(activePayment)) {
        setPayError("Payment history could not be saved. The completed payment remains preserved; try again before starting a new payment.");
        return;
      }
      setPaymentHistory(loadCompletedPaymentHistory());
      persistActivePayment(null);
    }
    setActivePayment(null);
    setReceipts([]);
    setPayStep(null);
    setPayError(null);
    setPreparationError(null);
    setDialogMode(null);
    setReviewedPlanFingerprint(null);
    setBackupDownloaded(false);
    setBackupIntegrityVerified(hasCurrentSppSetup());
    setDestinationChain("base");
    setMerchantAddress("");
    setCheckoutAmount("0.10");
    setDisabledSourceIds([]);
    persistPaymentDraft(null);
  };

  const activeProgress = activePayment?.progress;
  const unresolvedPayment = Boolean(activePayment && !activePayment.completedAt);
  const completedPayment = activePayment?.completedAt ? activePayment : null;
  const historyWithoutCurrent = paymentHistory.filter((item) => !completedPayment || paymentHistoryKey(item) !== paymentHistoryKey(completedPayment));
  const identityIntegrityReady = backupIntegrityVerified || hasCurrentSppSetup();
  const preparationComplete = privateVaultReady && (!sppEnabled || (!sppSetupNeeded && identityIntegrityReady));
  const activeStatus = activeProgress?.stage === "failed"
    ? { label: "Payment needs recovery", tone: "amber" as const }
    : activeProgress?.requiresWalletAuthorization
      ? { label: "Wallet authorization required", tone: "sky" as const }
      : activeProgress?.error
        ? { label: "Retrying automatically", tone: "slate" as const }
        : { label: "Payment in progress", tone: "slate" as const };
  const completedSourceRows = completedPayment ? actualSourceRows(completedPayment) : [];
  const completedDebit = completedSourceRows.reduce((sum, row) => sum + row.gross, 0);
  const completedCctpFees = completedSourceRows.reduce((sum, row) => sum + row.fee, 0);

  return (
    <>
      {dialogMode && (
        <dialog
          ref={preparationDialogRef}
          open
          tabIndex={-1}
          aria-modal="true"
          aria-labelledby="pay-dialog-title"
          onKeyDown={(event) => { if (event.key === "Escape") setDialogMode(null); }}
          className="fixed inset-0 z-50 m-0 flex min-h-full w-full max-w-none items-center justify-center border-0 bg-black/65 p-4 outline-none backdrop-blur-[2px]"
        >
          <div className="w-full max-w-lg rounded-xl border border-white/[0.12] bg-[#111318] p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[11px] font-medium text-sky-300">Pay Privately</div>
                <h2 id="pay-dialog-title" className="mt-1 text-base font-semibold text-white">{dialogMode === "prepare" ? "Prepare private payment" : "Review payment"}</h2>
                <p className="mt-1 text-xs leading-5 text-slate-400">{dialogMode === "prepare" ? "Complete the existing Vault and recovery checks before any customer funding." : "Confirm the route and exact amounts. No customer funding has been submitted."}</p>
              </div>
              <button type="button" onClick={() => setDialogMode(null)} aria-label="Close payment dialog" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white"><X className="h-4 w-4" /></button>
            </div>

            {dialogMode === "prepare" ? (
              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-2.5">
                  <div><div className="text-xs font-medium text-white">Unlock existing Vault</div><div className="mt-0.5 text-[11px] text-slate-500">Use the saved confidential identity and current passphrase</div></div>
                  {privateVaultReady ? <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300"><CircleCheck className="h-3.5 w-3.5" />Ready</span> : <button type="button" onClick={openVaultForPreparation} className="min-h-[36px] rounded-md border border-sky-400/40 bg-sky-400/10 px-3 text-[11px] font-semibold text-sky-100 transition-colors hover:bg-sky-400/20">Open SPP Vault</button>}
                </div>
                {sppEnabled && <>
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-2.5">
                    <div><div className="text-xs font-medium text-white">Prepare private payment identities</div><div className="mt-0.5 text-[11px] text-slate-500">Reuse the funding identity and create the required fresh payout identity</div></div>
                    {!sppSetupNeeded ? <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300"><CircleCheck className="h-3.5 w-3.5" />Ready</span> : <button type="button" onClick={() => void handlePrepareIdentities()} disabled={!privateVaultReady || preparationBusy || sppBackupBusy} className="min-h-[36px] rounded-md border border-sky-400/40 bg-sky-400/10 px-3 text-[11px] font-semibold text-sky-100 transition-colors hover:bg-sky-400/20 disabled:cursor-not-allowed disabled:opacity-40">{preparationBusy ? "Preparing…" : "Prepare identities"}</button>}
                  </div>
                  {!sppSetupNeeded && freshPayoutIdentityBinding() && <div className="rounded-lg border border-emerald-500/15 bg-emerald-500/[0.04] px-3 py-2 text-[10px] text-slate-400">Fresh payout identity bound: <span className="font-mono text-emerald-200">{shortAddress(freshPayoutIdentityBinding()!.address)}</span><span className="ml-1 text-slate-500">(independent from the reused funding identity)</span></div>}
                  <div className="rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-2.5">
                    <div className="flex items-center justify-between gap-3"><div><div className="text-xs font-medium text-white">Verify encrypted recovery records</div><div className="mt-0.5 text-[11px] text-slate-500">Local integrity and address binding are checked automatically; export is optional disaster recovery.</div></div>{identityIntegrityReady ? <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300"><CircleCheck className="h-3.5 w-3.5" />Integrity verified</span> : <span className="text-[11px] text-slate-500">Prepare identities first</span>}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-2"><button type="button" onClick={() => void handleDownloadBackup()} disabled={!privateVaultReady || sppSetupNeeded || preparationBusy || sppBackupBusy} className="min-h-[32px] rounded-md border border-emerald-400/40 bg-emerald-400/10 px-2.5 text-[10px] font-semibold text-emerald-100 transition-colors hover:bg-emerald-400/20 disabled:cursor-not-allowed disabled:opacity-40">{sppBackupBusy ? "Verifying…" : backupDownloaded ? "Backup downloaded" : "Download backup"}</button><label className="inline-flex min-h-[32px] cursor-pointer items-center rounded-md border border-white/[0.1] px-2.5 text-[10px] font-medium text-slate-300 transition-colors hover:bg-white/[0.04] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-40">Restore backup<input type="file" accept="application/json,.json" className="sr-only" disabled={!privateVaultReady || sppSetupNeeded || preparationBusy || sppBackupBusy} onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ""; if (file) void handleRestoreBackup(file); }} /></label></div>
                  </div>
                  {sppVaultAccess && <details className="rounded-lg border border-sky-500/15 bg-sky-500/[0.03] px-3 py-2.5">
                    <summary className="cursor-pointer text-[11px] font-medium text-slate-300">Private note candidates for this payment</summary>
                    <p className="mt-2 text-[10px] leading-4 text-slate-500">
                      Live SPP balance: <span className="font-mono text-slate-300">{formatUnits7(sppVaultAccess.balanceUnits7)} USDC</span> across {sppVaultAccess.noteCount} synchronized notes. This is a read-only candidate snapshot; the SDK chooses exact withdrawal inputs only when the payment is authorized, and no withdrawal has been submitted.
                    </p>
                    <div className="mt-2 space-y-1">
                      {sppVaultAccess.notes
                        .filter((note) => !note.pending && !note.spent && note.amount > 0n)
                        .sort((left, right) => left.amount < right.amount ? -1 : left.amount > right.amount ? 1 : 0)
                        .map((note) => <div key={`${note.id}-${note.leafIndex}`} className="flex items-center justify-between gap-3 font-mono text-[10px] text-slate-400"><span>leaf {note.leafIndex} · ledger {note.createdAtLedger}</span><span className="tabular-nums text-slate-200">{formatUnits7(note.amount)} USDC</span></div>)}
                    </div>
                  </details>}
                </>}
                {preparationError && <div role="alert" className="rounded-lg border border-amber-500/30 bg-amber-500/[0.06] px-3 py-2 text-[11px] leading-5 text-amber-100">{preparationError}</div>}
                <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3"><span className="text-[11px] text-slate-500">Preparation never submits customer USDC</span><button type="button" onClick={handleConfirmReadiness} disabled={!preparationComplete || preparationBusy || sppBackupBusy} className="min-h-[40px] rounded-lg bg-sky-500 px-3.5 text-[11px] font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40">Confirm readiness</button></div>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><span className="block text-slate-500">Recipient</span><span className="mt-1 block font-mono font-semibold tabular-nums text-white">${displayAmountUnits(validTargetUnits)} USDC</span></div>
                  <div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><span className="block text-slate-500">Destination</span><span className="mt-1 block font-medium text-white">{CCTP_EVM_TESTNET_ROUTES[destinationChain].label}</span></div>
                  <div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><span className="block text-slate-500">Total source debit</span><span className="mt-1 block font-mono font-semibold tabular-nums text-white">${plannedSourceDebit.toFixed(6)} USDC</span></div>
                  <div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><span className="block text-slate-500">Fee reserve</span><span className="mt-1 block font-mono font-semibold tabular-nums text-white">${plannedProtocolFees.toFixed(6)} USDC</span></div>
                </div>
                <div className="rounded-lg border border-white/[0.08] bg-[#090A0D] p-3">
                  <div className="mb-2 text-[11px] font-medium text-slate-300">Exact source plan</div>
                  <div className="space-y-2">{computedSources.map((source) => <div key={source.id} className="grid grid-cols-[1fr_auto] gap-3 text-[11px]"><div><div className="font-medium text-white">{source.source.label}</div><div className="mt-0.5 text-slate-500">Available ${formatUnits6(source.balanceUnits6)} · Fast fee ceiling ${formatUnits6(source.feeUnits6)}</div></div><div className="text-right font-mono tabular-nums text-slate-200">${formatUnits6(source.amountUnits6)}<span className="block text-[10px] text-slate-500">arrives ${formatUnits6(source.netAmountUnits6)}</span></div></div>)}</div>
                  <div className="mt-3 border-t border-white/[0.08] pt-2 text-[11px] text-slate-400"><div className="flex justify-between gap-3"><span>Net source settlement</span><span className="font-mono tabular-nums text-white">${plannedSettlementAmount.toFixed(6)} USDC</span></div></div>
                </div>
                <div className="rounded-lg border border-white/[0.08] bg-[#090A0D] p-3 text-[11px] text-slate-400">
                  <div className="mb-2 font-medium text-slate-300">Expected wallet approvals</div>
                  <div className="space-y-1.5">{computedSources.filter((source) => source.chainId === "base" || source.chainId === "arbitrum").map((source) => <div key={`approval-${source.id}`} className="flex items-start justify-between gap-3"><span>{source.source.label}</span><span className="text-right text-slate-300">Allowance check; exact approval only if short, then CCTP burn of <span className="font-mono tabular-nums">${formatUnits6(source.amountUnits6)}</span></span></div>)}</div>
                  <p className="mt-2 border-t border-white/[0.08] pt-2 leading-5">SPP deposit/withdrawal uses the prepared app-managed identities. Base destination mint uses the configured fee relayer. No Arbitrum destination relayer funding is part of this plan.</p>
                </div>
                <p className="text-[11px] leading-5 text-slate-400">This review only prepares the authorization boundary. Customer funding starts only when you choose the button below.</p>
                <div className="flex justify-end gap-2 border-t border-white/[0.08] pt-3"><button type="button" onClick={() => setDialogMode(null)} className="min-h-[40px] rounded-lg border border-white/[0.1] px-3.5 text-[11px] font-semibold text-slate-300 transition-colors hover:bg-white/[0.04]">Back to edit</button><button type="button" onClick={() => { setDialogMode(null); void startPayment(); }} disabled={paying} className="min-h-[40px] rounded-lg bg-sky-500 px-3.5 text-[11px] font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40">Authorize customer funding<ArrowRight className="ml-1.5 inline-block h-3.5 w-3.5" /></button></div>
              </div>
            )}
          </div>
        </dialog>
      )}

      <div className="grid gap-4 lg:grid-cols-12">
        <form onSubmit={(event) => { event.preventDefault(); handleReviewPayment(); }} className={`${unresolvedPayment || completedPayment ? "hidden" : "space-y-3 rounded-xl border border-sky-500/25 bg-[#111318] p-4"} lg:col-span-7`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><div className="text-[11px] font-medium text-sky-300">Pay Privately</div><h2 className="mt-1 text-lg font-semibold text-white">Pay a merchant from your real balances</h2><p className="mt-1 text-xs leading-5 text-slate-400">Review the route first. Customer funding begins only after authorization.</p></div>
            {!session.connected && <button type="button" onClick={onOpenWalletPicker} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 text-xs font-semibold text-sky-200"><Wallet className="h-3.5 w-3.5" />Connect wallet</button>}
          </div>

          {session.evmAddress && <div className="rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-2 text-[11px] text-slate-400"><div className="flex flex-wrap items-center justify-between gap-2"><span className="inline-flex items-center gap-1.5 font-medium text-slate-300"><Wallet className="h-3.5 w-3.5 text-sky-400" />External funding wallet <span className="text-slate-500">(EVM)</span></span><button type="button" onClick={() => void copyFundingWallet()} className="min-h-[30px] rounded-md border border-white/[0.1] px-2.5 text-[10px] font-semibold text-slate-200 transition-colors hover:bg-white/[0.05]">{walletCopied ? "Copied" : "Copy full address"}</button></div><div className="mt-1 font-mono text-slate-200" title={session.evmAddress}>{shortAddress(session.evmAddress)}</div><p className="mt-1 text-[10px] text-slate-500">This is the connected EVM funding wallet. It is separate from the app-managed Stellar funding and payout identities.</p><details className="mt-1"><summary className="cursor-pointer text-[10px] text-sky-300">Inspect full address</summary><code className="mt-1 block break-all rounded bg-[#111318] p-2 font-mono text-[10px] text-slate-300">{session.evmAddress}</code></details></div>}

          <div className="grid gap-3 sm:grid-cols-2">
            <div><label htmlFor="merchant-destination" className="mb-1.5 block text-[11px] font-medium text-slate-400">Destination network</label><select id="merchant-destination" value={destinationChain} onChange={(event) => setDestinationChain(event.target.value as DestinationChain)} className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 text-xs font-medium text-white outline-none focus:border-sky-500/60">{DESTINATIONS.map((chain) => <option key={chain} value={chain}>{CCTP_EVM_TESTNET_ROUTES[chain].label}</option>)}</select></div>
            <div><label htmlFor="merchant-amount" className="mb-1.5 block text-[11px] font-medium text-slate-400">Recipient amount (USDC)</label><input id="merchant-amount" type="text" inputMode="decimal" value={checkoutAmount} onChange={(event) => setCheckoutAmount(event.target.value)} aria-invalid={checkoutAmount.length > 0 && validTargetUnits === null ? true : undefined} className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-2 font-mono text-base font-semibold tabular-nums text-white outline-none focus:border-sky-500/60" />{checkoutAmount.length > 0 && validTargetUnits === null && <p className="mt-1 text-[10px] text-slate-500">Enter a positive USDC amount with up to 6 decimals.</p>}</div>
            <div className="sm:col-span-2"><label htmlFor="merchant-address" className="mb-1.5 block text-[11px] font-medium text-slate-400">Recipient wallet address</label><input id="merchant-address" value={merchantAddress} onChange={(event) => setMerchantAddress(event.target.value)} placeholder="0x…" className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-2 font-mono text-xs text-white outline-none focus:border-sky-500/60" /><p className="mt-1 text-[10px] text-slate-500">Used exactly as entered; never replaced with the connected wallet.</p></div>
          </div>

          <section className="rounded-lg border border-white/[0.08] bg-[#090A0D] p-3">
            <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 text-[11px] font-medium text-slate-300"><Layers className="h-3.5 w-3.5 text-sky-400" />Funding sources</div><span className="text-[10px] text-slate-500">Select the sources to use</span></div>
            {scannedPockets.length === 0 ? <p className="mt-3 text-xs text-slate-500">Connect a live wallet and refresh balances to discover executable USDC sources.</p> : <div className="mt-2 space-y-1.5">{scannedPockets.map((source) => { const disabled = disabledSourceIds.includes(source.id); const plan = computedSources.find((item) => item.id === source.id); const finality = quotes.sourceFinality[String(source.chainId)]; return <button key={source.id} type="button" aria-pressed={!disabled} onClick={() => setDisabledSourceIds((current) => current.includes(source.id) ? current.filter((id) => id !== source.id) : [...current, source.id])} className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors active:scale-[0.98] ${disabled ? "border-white/[0.05] bg-[#111318] opacity-50" : "border-sky-500/20 bg-sky-500/[0.04] hover:border-sky-500/45"}`}><ChainTokenBadge chainId={source.chainId ?? source.id} chainName={source.chain} symbol="USDC" /><span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium text-white">{source.label}</span><span className="block font-mono text-[11px] tabular-nums text-slate-400">Available ${pocketBalanceDisplay(source)}{plan ? ` · plan $${formatUnits6(plan.amountUnits6)}` : " · no contribution"}{finality ? ` · ${finality === 1000 ? "Fast" : "Standard"}` : ""}</span></span>{disabled ? <span className="text-[10px] text-slate-500">Excluded</span> : <Check className="h-4 w-4 shrink-0 text-sky-300" />}</button>; })}</div>}
            <details className="group mt-3 border-t border-white/[0.08] pt-3"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[11px] font-medium text-slate-300"><span>Funding preferences</span><span className="flex items-center gap-2 text-[10px] text-slate-500"><span>{dustPreferences.fundingPriority === "smallest" ? "Smallest first" : "Largest first"} · {dustPreferences.utilizationPercent}% ceiling · {dustPreferences.adaptiveIncrease ? "Adaptive on" : "Adaptive off"}</span><ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" /></span></summary><div className="mt-3 grid gap-2 sm:grid-cols-2"><label className="text-[11px] text-slate-400">Funding priority<select value={dustPreferences.fundingPriority} onChange={(event) => setDustPreferences((current) => ({ ...current, fundingPriority: event.target.value as FundingPriority }))} aria-label="Funding priority" className="mt-1.5 min-h-[38px] w-full rounded-md border border-white/[0.1] bg-[#111318] px-2.5 text-[11px] text-slate-300 outline-none focus:border-sky-500/60"><option value="smallest">Smallest balances first</option><option value="largest">Largest balances first</option></select></label><label className="text-[11px] text-slate-400">Utilization ceiling<select id="dust-utilization" value={dustPreferences.utilizationPercent} onChange={(event) => setDustPreferences((current) => ({ ...current, utilizationPercent: Number(event.target.value) }))} className="mt-1.5 min-h-[38px] w-full rounded-md border border-white/[0.1] bg-[#111318] px-2.5 text-[11px] text-slate-300 outline-none focus:border-sky-500/60">{[5, 25, 50, 75, 100].map((percent) => <option key={percent} value={percent}>{percent}% of each source</option>)}</select></label><label className="flex items-start gap-2 text-[11px] text-slate-400 sm:col-span-2"><input type="checkbox" checked={dustPreferences.adaptiveIncrease} onChange={(event) => setDustPreferences((current) => ({ ...current, adaptiveIncrease: event.target.checked }))} className="mt-0.5 accent-sky-400" /><span>Adaptive increase in 5-point steps when the strict ceiling cannot cover the requested amount</span></label>{effectiveUtilizationPercent > dustPreferences.utilizationPercent && <p className="text-[10px] text-amber-300 sm:col-span-2">Planner raised utilization to {effectiveUtilizationPercent}% to cover the requested amount.</p>}</div></details>
            <div className="mt-3 border-t border-white/[0.08] pt-2 text-[11px]">{quoteLoading ? <span className="text-slate-500">Loading current Circle fee quote…</span> : destinationBps === null ? <span className="inline-flex items-center gap-1.5 text-amber-300"><ShieldAlert className="h-3.5 w-3.5" />{quotes.error || "A live CCTP fee quote is required before review."}</span> : <span className="text-emerald-300">Live Circle fee quote ready for review.</span>}</div>
          </section>

          <details className="group rounded-lg border border-white/[0.08] bg-[#090A0D] p-3"><summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-medium text-slate-300"><span className="flex items-center gap-2"><Info className="h-3.5 w-3.5 text-slate-500" />Advanced route details</span><ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" /></summary><div className="mt-3 space-y-1.5 text-[11px] leading-5 text-slate-400"><p>External sources burn native USDC on Base or Arbitrum, wait for Circle attestation, forward to the verified Stellar account, and deposit into the confidential vault before settlement.</p><p>Private note required: <span className="font-mono text-slate-200">${requiredConfidentialUsdc.toFixed(6)} USDC</span>. Planned SPP fees: <span className="font-mono text-slate-200">${(plannedSppDepositFees + plannedSppWithdrawalFee).toFixed(6)} USDC</span>.</p><p>Final settlement burns public Stellar USDC and submits the attested mint on the merchant’s selected EVM chain. Timing and amounts remain publicly observable and may correlate the payment graph.</p><p>The official passkey adapter is wired for Testnet account authorization and fee-only relaying. Solana, BNB and USDT remain unsupported.</p></div></details>

          {!unresolvedPayment && !completedPayment && <details className="group rounded-lg border border-white/[0.08] bg-[#090A0D] p-3"><summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-medium text-slate-300"><span>Recover a confirmed payment</span><ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" /></summary><div className="mt-3"><p className="text-[11px] leading-5 text-slate-500">Read-only verification checks the source receipt, Circle message, Stellar recipient, amount, nonce and on-chain nonce usage. It never repeats the burn.</p><div className="mt-2 grid gap-2 sm:grid-cols-[150px_1fr]"><select value={recoverySourceChain} onChange={(event) => setRecoverySourceChain(event.target.value as "base" | "arbitrum")} aria-label="Confirmed burn source chain" className="min-h-[40px] rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 text-xs text-white outline-none focus:border-amber-400/60"><option value="base">Base Sepolia</option><option value="arbitrum">Arbitrum Sepolia</option></select><input value={recoveryHash} onChange={(event) => setRecoveryHash(event.target.value)} placeholder="0x confirmed burn transaction hash" aria-label="Confirmed CCTP burn transaction hash" className="min-h-[40px] rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 font-mono text-[11px] text-white outline-none focus:border-amber-400/60" /></div><button type="button" onClick={() => void handleRecoverConfirmedBurn()} disabled={recoveryBusy || !privateVaultReady} className="mt-2 min-h-[40px] rounded-lg border border-amber-300/40 bg-amber-300/10 px-3 text-[11px] font-semibold text-amber-100 transition-colors hover:bg-amber-300/20 disabled:cursor-not-allowed disabled:opacity-50">{recoveryBusy ? "Verifying existing burn…" : "Verify and recover (read-only)"}</button></div></details>}

          {unresolvedPayment && activePayment && <section role="status" aria-live="polite" className="rounded-lg border border-amber-500/30 bg-amber-500/[0.06] p-3 text-xs"><div className="flex flex-wrap items-center justify-between gap-2"><div><div className="font-semibold text-amber-100">{activeStatus.label}</div><div className="mt-0.5 text-[11px] text-amber-100/70">{activePayment.merchantAddress} · {CCTP_EVM_TESTNET_ROUTES[activePayment.destinationChain].label}</div></div><span className="font-mono tabular-nums text-[11px] text-slate-300">Elapsed {formatElapsed(now - activePayment.startedAt)}</span></div><div className="mt-3 grid gap-x-4 gap-y-1.5 sm:grid-cols-2 text-[11px] text-slate-300"><span>Stage <strong className="font-medium text-white">{activeProgress?.stage || "unknown"}</strong></span><span>Authorization <strong className="font-medium text-white">{activeProgress?.requiresWalletAuthorization ? "wallet approval required" : "none pending"}</strong></span><span>Attestation <strong className="font-medium text-white">{activeProgress?.attestationStatus || "not started"}</strong></span><span>Last successful check <strong className="font-medium text-white">{formatCheckTime(activeProgress?.lastSuccessfulCheckAt)}</strong></span></div>{activeProgress?.estimate && <p className="mt-2 text-[11px] text-slate-300">Circle average for this source route: {activeProgress.estimate}; this is an estimate, not a guarantee.</p>}{activeProgress?.error && <p className="mt-1 text-[11px] text-amber-200">{activeProgress.error}</p>}<details className="group mt-3 border-t border-amber-500/20 pt-2"><summary className="cursor-pointer text-[11px] font-medium text-amber-100">Transaction details ({paymentTransactionDetails(activePayment).length})</summary><div className="mt-2 space-y-1.5 font-mono text-[10px] text-slate-300">{paymentTransactionDetails(activePayment).map((detail) => detail.url ? <a key={`${detail.label}-${detail.hash}`} href={detail.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 hover:text-white"><span>{detail.label}</span><span className="truncate">{detail.hash}</span><ExternalLink className="h-3 w-3 shrink-0" /></a> : <div key={`${detail.label}-${detail.hash}`} className="flex items-center justify-between gap-2"><span className="font-sans text-slate-400">{detail.label}</span><span className="truncate">{detail.hash}</span></div>)}</div></details><button type="button" onClick={() => void runPayment(activePayment)} disabled={paying || !privateVaultReady} className="mt-3 min-h-[40px] rounded-lg border border-sky-400/40 bg-sky-400/10 px-3 text-[11px] font-semibold text-sky-100 transition-colors hover:bg-sky-400/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50">{paying ? "Resuming existing payment…" : "Resume existing payment (no new burn)"}</button></section>}

          {completedPayment && <section className="rounded-lg border border-emerald-500/25 bg-emerald-500/[0.05] p-3"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 text-xs font-semibold text-emerald-100"><CircleCheck className="h-4 w-4 text-emerald-300" />Payment settled</div><span className="font-mono text-[10px] text-slate-400">{completedPayment.completedAt ? new Date(completedPayment.completedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</span></div><div className="mt-2 grid gap-1 text-[11px] text-slate-300 sm:grid-cols-3"><span>Amount <strong className="ml-1 font-mono text-white">{completedPayment.amountUsdc} USDC</strong></span><span>Destination <strong className="ml-1 font-medium text-white">{CCTP_EVM_TESTNET_ROUTES[completedPayment.destinationChain].label}</strong></span><span>Receipt <strong className="ml-1 text-emerald-200">Confirmed</strong></span></div><details className="group mt-3 border-t border-emerald-500/20 pt-2"><summary className="cursor-pointer text-[11px] font-medium text-emerald-100">Transaction details ({paymentTransactionDetails(completedPayment).length})</summary><div className="mt-2 space-y-1.5 font-mono text-[10px] text-slate-300">{paymentTransactionDetails(completedPayment).map((detail) => detail.url ? <a key={`${detail.label}-${detail.hash}`} href={detail.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 hover:text-white"><span>{detail.label}</span><span className="truncate">{detail.hash}</span><ExternalLink className="h-3 w-3 shrink-0" /></a> : <div key={`${detail.label}-${detail.hash}`} className="flex items-center justify-between gap-2"><span className="font-sans text-slate-400">{detail.label}</span><span className="truncate">{detail.hash}</span></div>)}</div></details><button type="button" onClick={handleNewPayment} className="mt-3 min-h-[40px] rounded-lg bg-sky-500 px-3.5 text-[11px] font-semibold text-slate-950 transition-colors hover:bg-sky-400">New payment</button></section>}

          {payError && <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs leading-5 text-red-200">{payError}</div>}
          <button type="submit" disabled={paying || unresolvedPayment} className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40">{unresolvedPayment ? "Resume active payment below" : "Review payment"}<ArrowRight className="h-4 w-4" /></button>
        </form>

        {unresolvedPayment && activePayment && <section role="status" aria-live="polite" className={`space-y-3 rounded-xl border p-4 lg:col-span-7 ${activeStatus.tone === "amber" ? "border-amber-500/[0.3] bg-amber-500/[0.06]" : activeStatus.tone === "sky" ? "border-sky-500/25 bg-sky-500/[0.05]" : "border-white/[0.08] bg-[#111318]"}`}><div className="flex flex-wrap items-center justify-between gap-2"><div><div className={`font-semibold ${activeStatus.tone === "amber" ? "text-amber-100" : activeStatus.tone === "sky" ? "text-sky-100" : "text-white"}`}>{activeStatus.label}</div><div className="mt-0.5 text-[11px] text-slate-400">{activePayment.merchantAddress} · {CCTP_EVM_TESTNET_ROUTES[activePayment.destinationChain].label}</div></div><span className="font-mono tabular-nums text-[11px] text-slate-400">Elapsed {formatElapsed(now - activePayment.startedAt)}</span></div><div className="grid gap-x-4 gap-y-1.5 text-[11px] text-slate-300 sm:grid-cols-2"><span>Stage <strong className="font-medium text-white">{activeProgress?.stage || "unknown"}</strong></span><span>Authorization <strong className="font-medium text-white">{activeProgress?.requiresWalletAuthorization ? "wallet approval required" : "none pending"}</strong></span><span>Attestation <strong className="font-medium text-white">{activeProgress?.attestationStatus || "not started"}</strong></span><span>Last successful check <strong className="font-medium text-white">{formatCheckTime(activeProgress?.lastSuccessfulCheckAt)}</strong></span></div>{activeProgress?.estimate && <p className="text-[11px] text-slate-300">Circle average for this source route: {activeProgress.estimate}; this is an estimate, not a guarantee.</p>}{activeProgress?.error && <p className={`text-[11px] ${activeProgress.stage === "failed" ? "text-amber-200" : "text-slate-400"}`}>{activeProgress.error}</p>}<details className="border-t border-white/[0.08] pt-2"><summary className="cursor-pointer text-[11px] font-medium text-slate-300">Transaction details ({paymentTransactionDetails(activePayment).length})</summary><div className="mt-2 space-y-1.5 font-mono text-[10px] text-slate-300">{paymentTransactionDetails(activePayment).map((detail) => detail.url ? <a key={`${detail.label}-${detail.hash}`} href={detail.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 hover:text-white"><span>{detail.label}</span><span className="truncate">{detail.hash}</span><ExternalLink className="h-3 w-3 shrink-0" /></a> : <div key={`${detail.label}-${detail.hash}`} className="flex items-center justify-between gap-2"><span className="font-sans text-slate-400">{detail.label}</span><span className="truncate">{detail.hash}</span></div>)}</div></details>{activeStatus.tone === "amber" || activeStatus.tone === "sky" ? <button type="button" onClick={() => void runPayment(activePayment)} disabled={paying || !privateVaultReady} className="min-h-[40px] rounded-lg border border-sky-400/40 bg-sky-400/10 px-3 text-[11px] font-semibold text-sky-100 transition-colors hover:bg-sky-400/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50">{paying ? "Resuming existing payment…" : "Resume existing payment (no new burn)"}</button> : <p className="text-[11px] text-slate-500">No customer action is required while this stage is waiting or relaying automatically.</p>}</section>}

        {completedPayment && <section className="space-y-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.05] p-4 lg:col-span-7"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 text-sm font-semibold text-emerald-100"><CircleCheck className="h-4 w-4 text-emerald-300" />Payment settled</div><span className="font-mono text-[10px] text-slate-400">{completedPayment.completedAt ? new Date(completedPayment.completedAt).toLocaleString() : ""}</span></div><div className="grid gap-1 text-[11px] text-slate-300 sm:grid-cols-3"><span>Recipient amount <strong className="ml-1 font-mono text-white">{completedPayment.amountUsdc} USDC</strong></span><span>Destination <strong className="ml-1 font-medium text-white">{CCTP_EVM_TESTNET_ROUTES[completedPayment.destinationChain].label}</strong></span><span>Recipient <strong className="ml-1 font-mono text-white">{shortAddress(completedPayment.merchantAddress)}</strong></span></div>{completedSourceRows.length > 0 && <div className="rounded-lg border border-emerald-500/15 bg-[#090A0D] p-3"><div className="mb-2 text-[11px] font-medium text-emerald-100">Executed source snapshot</div><div className="space-y-1.5 text-[11px] text-slate-300">{completedSourceRows.map((row) => <div key={row.label} className="flex justify-between gap-3"><span>{row.label}</span><span className="font-mono tabular-nums text-white">${row.gross.toFixed(6)} debit <span className="text-slate-500">· ${row.fee.toFixed(6)} CCTP fee</span></span></div>)}<div className="flex justify-between gap-3 border-t border-white/[0.08] pt-1.5"><span>Total source debit</span><span className="font-mono font-semibold tabular-nums text-white">${completedDebit.toFixed(6)} USDC</span></div><div className="flex justify-between gap-3"><span>CCTP fees</span><span className="font-mono tabular-nums text-white">${completedCctpFees.toFixed(6)} USDC</span></div></div></div>}<details className="border-t border-emerald-500/20 pt-2"><summary className="cursor-pointer text-[11px] font-medium text-emerald-100">Transaction details ({paymentTransactionDetails(completedPayment).length})</summary><div className="mt-2 space-y-1.5 font-mono text-[10px] text-slate-300">{paymentTransactionDetails(completedPayment).map((detail) => detail.url ? <a key={`${detail.label}-${detail.hash}`} href={detail.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 hover:text-white"><span>{detail.label}</span><span className="truncate">{detail.hash}</span><ExternalLink className="h-3 w-3 shrink-0" /></a> : <div key={`${detail.label}-${detail.hash}`} className="flex items-center justify-between gap-2"><span className="font-sans text-slate-400">{detail.label}</span><span className="truncate">{detail.hash}</span></div>)}</div></details><button type="button" onClick={handleNewPayment} className="min-h-[40px] rounded-lg bg-sky-500 px-3.5 text-[11px] font-semibold text-slate-950 transition-colors hover:bg-sky-400 active:scale-[0.98]">New payment</button></section>}

        <aside className="space-y-4 lg:col-span-5">
          {!unresolvedPayment && !completedPayment && <section className="rounded-xl border border-white/[0.08] bg-[#111318] p-4"><div className="flex items-center gap-2 text-sm font-semibold text-white"><ShieldCheck className="h-4 w-4 text-emerald-400" />Payment summary</div><div className="mt-3 space-y-2 text-xs text-slate-400"><div className="flex justify-between gap-3"><span>Recipient amount</span><span className="font-mono tabular-nums text-white">${displayAmountUnits(validTargetUnits)} USDC</span></div><div className="flex justify-between gap-3"><span>Destination</span><span className="text-right text-slate-200">{CCTP_EVM_TESTNET_ROUTES[destinationChain].label}</span></div><div className="flex justify-between gap-3"><span>Total source debit</span><span className="font-mono tabular-nums text-white">${plannedSourceDebit.toFixed(6)} USDC</span></div><div className="flex justify-between gap-3"><span>Fee reserve</span><span className="font-mono tabular-nums text-white">${plannedProtocolFees.toFixed(6)} USDC</span></div><div className="flex justify-between gap-3 border-t border-white/[0.08] pt-2"><span>Private note required</span><span className="font-mono font-semibold tabular-nums text-white">${requiredConfidentialUsdc.toFixed(6)} USDC</span></div></div></section>}
          {historyWithoutCurrent.length > 0 && <section className="rounded-xl border border-white/[0.08] bg-[#111318] p-4"><details className="group"><summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-white"><span>Payment history</span><span className="flex items-center gap-2 text-[11px] font-normal text-slate-500">{historyWithoutCurrent.length} completed<ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" /></span></summary><div className="mt-3 space-y-2">{historyWithoutCurrent.slice().reverse().map((payment) => <details key={paymentHistoryKey(payment)} className="rounded-lg border border-white/[0.08] bg-[#090A0D] p-3"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[11px]"><span><span className="block font-medium text-white">{payment.amountUsdc} USDC · {CCTP_EVM_TESTNET_ROUTES[payment.destinationChain].label}</span><span className="mt-0.5 block text-[10px] text-slate-500">{payment.completedAt ? new Date(payment.completedAt).toLocaleString() : "Completed payment"}</span></span><ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform" /></summary><div className="mt-2 space-y-1 text-[11px] text-slate-400"><div className="truncate">Recipient: <span className="font-mono text-slate-300">{payment.merchantAddress}</span></div><div className="mt-2 border-t border-white/[0.08] pt-2"><div className="mb-1 text-[10px] font-medium text-slate-500">Transaction details</div>{paymentTransactionDetails(payment).map((detail) => detail.url ? <a key={`${detail.label}-${detail.hash}`} href={detail.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 py-0.5 font-mono text-[10px] hover:text-white"><span className="font-sans text-slate-500">{detail.label}</span><span className="truncate">{detail.hash}</span><ExternalLink className="h-3 w-3 shrink-0" /></a> : <div key={`${detail.label}-${detail.hash}`} className="flex items-center gap-2 py-0.5 font-mono text-[10px]"><span className="font-sans text-slate-500">{detail.label}</span><span className="truncate">{detail.hash}</span></div>)}</div></div></details>)}</div></details></section>}
        </aside>
      </div>
    </>
  );
}
