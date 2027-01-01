"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  CircleCheck,
  ExternalLink,
  Layers,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { ConfidentialRuntime } from "@/lib/confidentialWallet";
import {
  CCTP_EVM_TESTNET_ROUTES,
  CCTP_STANDARD_FINALITY,
  CCTP_STELLAR_DOMAIN,
  CCTP_STELLAR_TESTNET,
  CctpExecutionProgress,
  CctpExecutionReceipt,
  CctpSourceBurn,
  executeConfidentialToEvm,
  executeEvmToSpp,
  executeEvmToConfidentialVault,
  executeStandardEvmCctp,
  executeStandardEvmPayment,
  executeSppToEvm,
  fetchCctpAttestationStatus,
  fetchCctpFees,
  buildEvmDepositForBurn,
  buildEvmDepositForBurnWithHook,
  buildEvmUsdcTransferData,
  buildStellarForwarderHook,
  describeRuntimeFailure,
  evmAddressToBytes32,
  grossUpForBps,
  inspectStandardRecoveryState,
  recoverCctpInboundBurn,
  selectCctpFeeQuote,
  verifyCompletedDestinationSettlement,
  prepareEvmSourceAuthorizationReview,
  prepareEvmProviderBinding,
  stellarContractAddressToBytes32,
  verifyCompletedStandardTransfer,
  type EvmSourceAuthorizationReview,
  type EvmWalletAuthorizationContext,
  type EvmSourceReview,
  type StandardRecoveryInspection,
  type CctpEvmChain,
  type CctpSourceChain,
} from "@/lib/cctp-runtime";
import {
  assertEvmGasSufficient,
  GasPreflightCancelledError,
  formatNativeWei,
  isGasPreflightCancellation,
  preflightEvmGas,
  type EvmGasLeg,
  type EvmGasPreflightResult,
} from "@/lib/gasPreflight";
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
  retireFreshPayoutIdentity,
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
import { requestEip6963Providers } from "@/lib/evmWalletDiscovery";
import { buildExecutedSourceRows } from "@/lib/paymentReceiptAccounting";
import { readPaymentPersistenceDiagnostics, type PaymentPersistenceDiagnostics } from "@/lib/paymentPersistenceDiagnostics";
import {
  COMPLETED_PAYMENT_HISTORY_STORAGE_KEY,
  PAYMENT_DRAFT_STORAGE_KEY,
  cancelOrphanedPaymentIfSafe,
  cancelPersistedPaymentIfSafe,
  paymentHasSubmittedStage as sharedPaymentHasSubmittedStage,
  persistPaymentLifecycleRecord,
  readPaymentLifecycle,
  readPersistedActivePayment,
} from "@/lib/paymentLifecycle";
import { reconcileActivePayment, reconcileOrphanedPayment, type PaymentReconciliationResult } from "@/lib/paymentReconciliation";
import { ChainTokenBadge } from "@/components/ChainTokenBadge";
import { ConnectedWalletAssets } from "@/components/ConnectedWalletAssets";
import { TransactionConfirmationModal } from "@/components/TransactionConfirmationModal";
import { SppVaultUnlockForm } from "@/components/SppVaultUnlockForm";
import { isSupportedUsdcFundingAsset } from "@/lib/networkRegistry";
import {
  buildAdaptiveDustSweepPlan,
  DustSweepPreferences,
  filterGasEligibleSources,
  FundingGasEligibility,
  loadDustSweepPreferences,
  saveDustSweepPreferences,
} from "@/lib/dustSweep";

interface SpendPrivatelyTabProps {
  vaultBalanceUsdc: number;
  session: WalletSession;
  confidentialRuntime: ConfidentialRuntime | null;
  sppVaultAccess: SppVaultAccess | null;
  onVaultAccessChange: (access: SppVaultAccess | null) => void;
  onVaultBalanceChange: (balanceUsdc: number) => void;
  onOpenWalletPicker: () => void;
  onOpenGasStation?: (requiredGasWei?: string) => void;
  onSwitchWallet?: () => void;
  onDisconnectWallet?: () => void;
  onDisconnectStellar?: () => void;
  onDisconnectEvm?: () => void;
  hasSessionDeductions?: boolean;
  onResetDemoDeductions?: () => void;
  networkMode: NetworkMode;
  onRefreshPortfolio?: () => Promise<void>;
  newPaymentRequest?: number;
  withdrawalRequest?: number;
  gasStationReturnRequest?: number;
  onOpenActivity?: () => void;
}

const DESTINATIONS = Object.keys(CCTP_EVM_TESTNET_ROUTES) as CctpEvmChain[];
const DEFAULT_DISABLED_SOURCE_IDS = ["stellar-vault"];
type DestinationChain = CctpEvmChain;
type FundingPriority = "smallest" | "largest";
type PaymentMethod = "private" | "standard";

function units6(value: string): bigint | null {
  if (!/^\d+(\.\d{0,6})?$/.test(value.trim())) return null;
  const [whole, fraction = ""] = value.trim().split(".");
  return BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6, "0") || "0");
}

function addressLooksValid(value: string): boolean {
  return /^0x[0-9a-f]{40}$/i.test(value.trim());
}

function isEvmSourceChain(value: unknown): value is CctpEvmChain {
  return value === "eth-sepolia" || value === "base" || value === "arbitrum";
}

type PaymentSource = { id: string; chainId: CctpEvmChain; amountUsdc: string; payerAddress?: string };
type PaymentPlanSource = { id: string; chainId: CctpSourceChain; amountUsdc: string; payerAddress?: string };
type PendingBurn = Omit<CctpSourceBurn, "amountUsdc"> & { amountUsdc: string };

type PaymentOperation = {
  key: string;
  sourceId?: string;
  label: string;
  network: string;
  purpose: string;
};

interface PaymentPlanSnapshot {
  paymentMethod?: PaymentMethod;
  sources: Array<PaymentPlanSource & {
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
  pendingStandardTransfer?: {
    sourceChain: CctpEvmChain;
    sourceId?: string;
    sourceTxHash: string;
    amountUsdc: string;
  };
  pendingStandardCctp?: {
    sourceChain: CctpEvmChain;
    sourceId?: string;
    payerAddress?: string;
    sourceTxHash: string;
    amountUsdc: string;
    grossAmountUsdc?: string;
    destinationChain: DestinationChain;
    destinationPayerAddress: string;
  };
  outboundWithdrawalTxHash?: string;
  progress: CctpExecutionProgress | null;
  paymentMethod?: PaymentMethod;
  settlementMode?: "confidential-token" | "spp" | "standard";
  withdrawalMode?: boolean;
  /** Persisted EIP-6963 binding for the wallet selected at review time. */
  walletProvider?: "metamask" | "okx";
  walletProviderKey?: string;
  walletProviderName?: string;
  /** Immutable plan snapshot shown alongside the executed receipts. */
  planSnapshot?: PaymentPlanSnapshot;
  /** Preparation preferences captured with the durable operation snapshot. */
  dustPreferencesSnapshot?: DustSweepPreferences;
  disabledSourceIdsSnapshot?: string[];
  /** Ordered operations derived from the reviewed execution plan. */
  operationPlan?: PaymentOperation[];
  /** Exact encrypted payout record used by this payment; absent only on legacy recoveries. */
  payoutIdentityAddress?: string;
  payoutIdentityStorageKey?: string;
  completedAt?: number;
  pausedAt?: number;
  pausedDurationMs?: number;
}

function paymentHasSubmittedStage(value: ActivePaymentState): boolean {
  return sharedPaymentHasSubmittedStage(value as unknown as Record<string, unknown>);
}

function buildPaymentOperationPlan(payment: Pick<ActivePaymentState, "paymentMethod" | "settlementMode" | "destinationChain" | "sources">): PaymentOperation[] {
  const isStandard = payment.paymentMethod === "standard" || payment.settlementMode === "standard";
  const operations: PaymentOperation[] = [];
  for (const source of payment.sources) {
    if (isStandard && source.chainId === payment.destinationChain) continue;
    const route = CCTP_EVM_TESTNET_ROUTES[source.chainId];
    operations.push({
      key: `fund-${source.id}`,
      sourceId: source.id,
      label: `${route.label} funding`,
      network: route.label,
      purpose: isStandard ? "Consolidate the reviewed USDC into the destination wallet" : "Move the reviewed USDC through Circle into Stellar private settlement",
    });
  }
  operations.push({
    key: isStandard ? "merchant-settlement" : "private-settlement",
    sourceId: "merchant-settlement",
    label: isStandard ? "Merchant delivery" : "Private settlement",
    network: isStandard ? CCTP_EVM_TESTNET_ROUTES[payment.destinationChain].label : "Stellar Testnet → " + CCTP_EVM_TESTNET_ROUTES[payment.destinationChain].label,
    purpose: isStandard ? "Send the exact reviewed amount to the merchant" : "Withdraw the exact private amount and deliver it to the merchant",
  });
  return operations;
}

function operationInternalStage(progress?: CctpExecutionProgress | null): number {
  const stage = String(progress?.stage || "").toLowerCase();
  if (progress?.requiresWalletAuthorization || stage.includes("authorization") || stage.includes("allowance")) return 0;
  if (stage.includes("submitted") || stage.includes("burn") || stage.includes("transfer")) return 1;
  if (stage.includes("observation") || stage.includes("confirmation") || stage.includes("attestation") || stage.includes("confirm")) return 2;
  if (stage.includes("forward") || stage.includes("deposit") || stage.includes("withdrawal") || stage.includes("settlement") || stage.includes("destination") || stage.includes("merchant") || stage.includes("shielded")) return 3;
  return 0;
}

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
    const persisted = readPersistedActivePayment();
    if (!persisted) return null;
    const value = persisted as unknown as ActivePaymentState;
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
    let migrated = false;
    if (!Array.isArray(value.operationPlan) || value.operationPlan.length === 0) {
      value.operationPlan = buildPaymentOperationPlan(value);
      if (value.progress && !value.progress.operation && value.operationPlan[0]) {
        value.progress = { ...value.progress, operation: { index: 1, total: value.operationPlan.length, ...value.operationPlan[0] } };
      }
      migrated = true;
    }
    const noFundsMoved = value.completedReceipts.length === 0 && !value.pendingBurn && !value.pendingStandardCctp && !value.pendingStandardTransfer;
    const isStandardPayment = value.paymentMethod === "standard" || value.settlementMode === "standard";
    if (isStandardPayment && value.progress?.stage === "resuming") {
      // A prior build could persist this transient stage while an injected
      // wallet request was unresolved. Re-open it as a paused payment so the
      // read-only chain gate can run and the customer gets an actionable retry.
      value.progress = {
        ...value.progress,
        stage: "paused",
        label: "Payment paused. Recheck the source chain before continuing; no duplicate burn will be submitted.",
        requiresWalletAuthorization: false,
      };
      value.pausedAt ||= Date.now();
      migrated = true;
    }
    if (isStandardPayment && value.progress?.stage === "failed" && noFundsMoved && isUserRejectedWalletError(value.progress.error)) {
      value.progress = {
        ...value.progress,
        stage: "paused",
        label: "Payment paused. No customer funds moved; continue or cancel this payment.",
        requiresWalletAuthorization: false,
      };
      migrated = true;
    }
    if (!value.completedAt && (value.progress?.stage === "failed" || value.progress?.stage === "paused") && !value.pausedAt) {
      value.pausedAt = Date.now();
      migrated = true;
    }
    if (migrated) persistActivePayment(value);
    return value;
  } catch {
    return null;
  }
}

function persistActivePayment(value: ActivePaymentState | null): void {
  persistPaymentLifecycleRecord(value as unknown as Record<string, unknown> | null);
}

interface PaymentDraft {
  version: 1;
  destinationChain: DestinationChain;
  merchantAddress: string;
  checkoutAmount: string;
  dustPreferences: DustSweepPreferences;
  disabledSourceIds: string[];
  dialogMode: "prepare" | "review" | null;
  paymentMethod?: PaymentMethod;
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
    // Older builds persisted the default 0.10 amount even when the customer
    // had not entered a draft. Do not resurrect that historical empty state.
    if (
      !value.merchantAddress.trim() &&
      value.checkoutAmount === "0.10" &&
      value.dialogMode === null &&
      value.disabledSourceIds.length === 0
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
      paymentMethod: value.paymentMethod === "standard" ? "standard" : "private",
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
    window.dispatchEvent(new Event("tacenda:activity-changed"));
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

function paymentElapsedMilliseconds(payment: ActivePaymentState, currentTime: number): number {
  const endTime = payment.pausedAt || currentTime;
  return Math.max(0, endTime - payment.startedAt - (payment.pausedDurationMs || 0));
}

function isUserRejectedWalletError(error: unknown): boolean {
  const candidate = error as { code?: unknown; message?: unknown; providerError?: { code?: unknown; message?: unknown } } | null;
  const code = candidate?.code ?? candidate?.providerError?.code;
  const message = typeof error === "string"
    ? error.toLowerCase()
    : `${candidate?.message || ""} ${candidate?.providerError?.message || ""}`.toLowerCase();
  return String(code) === "4001" || /user rejected|user denied|denied request signature|request rejected/.test(message);
}

function sanitizedReviewFailure(error: unknown, stage: string): string {
  const details = describeRuntimeFailure(error);
  const message = details.message
    .replace(/0x[0-9a-f]{40,}/gi, "[redacted]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 320) || "The wallet returned an unknown error.";
  const code = details.code === undefined ? "" : ` (code ${String(details.code).slice(0, 40)})`;
  const resolvedStage = details.stage || stage;
  console.error("[Tacenda][Pay] read-only authorization review failed", {
    stage: resolvedStage,
    name: details.name,
    ...(details.code === undefined ? {} : { code: details.code }),
    message,
  });
  return `Read-only payment review failed during ${resolvedStage}: ${message}${code} No transaction was submitted.`;
}

type EvmWalletProvider = "metamask" | "okx";

interface EvmProviderContext {
  walletProvider?: EvmWalletProvider;
  walletProviderKey?: string;
  walletProviderName: string;
}

function resolveEvmProviderContext(
  session: WalletSession,
  payment?: ActivePaymentState,
): EvmProviderContext {
  const sessionWalletProvider = session.evmProvider || (session.provider === "okx" || session.provider === "metamask"
    ? session.provider
    : undefined);
  const walletProvider = payment?.walletProvider || sessionWalletProvider;
  if (payment && session.connected && sessionWalletProvider && payment.walletProvider && sessionWalletProvider !== payment.walletProvider) {
    throw new Error(`This payment is bound to ${payment.walletProviderName || payment.walletProvider}, but ${session.walletLabel || sessionWalletProvider} is currently selected. Reconnect the original wallet or review the payment again; no transaction was submitted.`);
  }
  const paymentPayers = payment
    ? [
        ...payment.sources.map((source) => source.payerAddress),
        payment.pendingStandardCctp?.payerAddress,
      ].filter((item): item is string => Boolean(item))
    : [];
  const explicitlyReconnectedSameWallet = Boolean(
    payment &&
      payment.walletProvider &&
      sessionWalletProvider === payment.walletProvider &&
      session.evmProviderKey &&
      session.evmAddress &&
      (paymentPayers.length === 0 || paymentPayers.every(
        (payer) => payer.toLowerCase() === session.evmAddress!.toLowerCase(),
      )),
  );
  if (payment && paymentPayers.length > 0 && sessionWalletProvider === payment.walletProvider && session.evmAddress && paymentPayers.some(
    (payer) => payer.toLowerCase() !== session.evmAddress!.toLowerCase(),
  )) {
    throw new Error("The reconnected wallet account does not match the account reviewed for this payment. Reconnect the original OKX or MetaMask account; no transaction was submitted.");
  }
  const walletProviderKey = explicitlyReconnectedSameWallet
    ? session.evmProviderKey
    : payment?.walletProviderKey || session.evmProviderKey;
  if (!walletProvider && !walletProviderKey) {
    throw new Error("The selected EVM wallet is not available. Reconnect the intended OKX or MetaMask wallet explicitly before continuing; no transaction was submitted.");
  }
  if (payment && !walletProviderKey) {
    throw new Error(`The original ${payment.walletProviderName || session.walletLabel || "EVM"} provider binding is unavailable. Reconnect that wallet explicitly before continuing; no transaction was submitted.`);
  }
  return {
    walletProvider,
    walletProviderKey,
    walletProviderName: explicitlyReconnectedSameWallet
      ? session.evmProviderName || session.walletLabel || (walletProvider === "okx" ? "OKX Wallet" : "MetaMask")
      : payment?.walletProviderName || session.evmProviderName || session.walletLabel || (walletProvider === "okx" ? "OKX Wallet" : "MetaMask"),
  };
}

function formatCheckTime(timestamp?: number | null): string {
  if (!timestamp) return "Not checked yet";
  return new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function sourceDomain(sourceChain: CctpSourceChain): number {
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
  add("Pending Standard CCTP funding", payment.pendingStandardCctp?.sourceTxHash);
  add("Outbound withdrawal", payment.outboundWithdrawalTxHash);
  add("Latest stage", payment.progress?.transactionHash);
  add("Latest approval", payment.progress?.approvalTxHash);
  return details;
}

function customerProgressLabel(progress?: CctpExecutionProgress | null): string {
  if (!progress) return "Payment in progress";
  const stage = progress.stage.toLowerCase();
  if (stage === "failed") return "Payment stopped — recovery needed";
  if (stage === "paused") return "Payment paused — action required";
  if (stage === "settled") return "Payment confirmed";
  if (progress.requiresWalletAuthorization) return "Action required: confirm in your wallet";
  if (stage.includes("approval")) return "Confirming wallet approval";
  if (stage.includes("burn") || stage.includes("transfer")) return "Confirming source payment";
  if (stage.includes("attestation")) return "Waiting for cross-chain confirmation";
  if (stage.includes("withdrawal") || stage.includes("confidential") || stage.includes("spp") || stage.includes("stellar")) return "Preparing private settlement";
  if (stage.includes("destination") || stage.includes("merchant")) return "Delivering merchant payment";
  if (stage.includes("checking") || stage.includes("binding") || stage === "planning") return "Checking payment details";
  return "Processing payment";
}

function formatAuthorizationFee(wei?: string): string {
  if (!wei) return "Not available";
  try {
    return `${formatNativeWei(BigInt(wei), 18)} ETH`;
  } catch {
    return "Not available";
  }
}

function customerAttestationLabel(value?: string): string {
  if (!value) return "Not started";
  if (value === "complete") return "Confirmed";
  if (value === "pending_confirmations") return "Waiting for cross-chain confirmation";
  if (value === "api_unavailable") return "Status check temporarily unavailable";
  return value.replaceAll("_", " ");
}

function AuthorizationContextPanel({ context }: { context?: EvmWalletAuthorizationContext }): React.ReactNode {
  if (!context) return null;
  return <div className="mt-3 rounded-md border border-sky-400/25 bg-sky-400/[0.06] px-3 py-2.5 text-[11px] text-slate-200">
    <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold text-sky-100">Wallet action required</span><span className="font-mono text-[10px] text-sky-200">Authorization {context.stepNumber} of {context.totalSteps}</span></div>
    <div className="mt-2 grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
      <span><span className="text-slate-500">Account</span><br /><span className="font-mono text-[10px] text-white">{context.account}</span></span>
      <span><span className="text-slate-500">Network</span><br /><span className="text-white">{context.network}</span></span>
      <span><span className="text-slate-500">Purpose</span><br /><span className="text-white">{context.purpose}</span></span>
      <span><span className="text-slate-500">Exact amount</span><br /><span className="font-mono text-white">{context.amount} {context.asset.split(" at ")[0]}</span></span>
      <span className="min-w-0"><span className="text-slate-500">Verified spender or destination</span><br /><span className="break-all font-mono text-[10px] text-white">{context.spenderOrDestination}</span></span>
      <span><span className="text-slate-500">Estimated native fee</span><br /><span className="font-mono text-white">{formatAuthorizationFee(context.nativeFeeWei)}</span></span>
    </div>
    {context.note && <p className="mt-2 border-t border-sky-400/15 pt-2 leading-4 text-slate-300">{context.note}</p>}
  </div>;
}

function PaymentProgressIndicator({ payment, progress }: { payment: ActivePaymentState; progress: CctpExecutionProgress | null }): React.ReactNode {
  const operations = payment.operationPlan?.length ? payment.operationPlan : buildPaymentOperationPlan(payment);
  const fallbackIndex = operations.findIndex((operation) => !payment.completedReceipts.some((receipt) => receipt.sourceId === operation.sourceId));
  const currentIndex = payment.completedAt || progress?.stage === "settled"
    ? Math.max(0, operations.length - 1)
    : progress?.operation?.index
    ? Math.min(operations.length - 1, Math.max(0, progress.operation.index - 1))
    : Math.max(0, fallbackIndex < 0 ? operations.length - 1 : fallbackIndex);
  const currentOperation = operations[currentIndex];
  const internalLabels = ["Authorization", "Submission", "Confirmation", "Cross-chain delivery"];
  const internalIndex = payment.completedAt || progress?.stage === "settled" ? internalLabels.length - 1 : operationInternalStage(progress);
  return <div data-testid="payment-overall-progress" className="space-y-2">
    <div className="rounded-md border border-sky-400/20 bg-sky-400/[0.05] px-3 py-2 text-[11px]">
      <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold text-sky-100">Operation {Math.min(currentIndex + 1, operations.length)} of {operations.length} — {currentOperation?.label || "Payment settlement"}</span><span className="text-slate-400">{currentOperation?.network || "Automatic processing"}</span></div>
      {currentOperation?.purpose && <p className="mt-1 text-slate-400">{currentOperation.purpose}</p>}
    </div>
    <ol aria-label="Overall payment operations" className="flex items-center gap-1.5 overflow-x-auto py-1 text-[10px]">
      {operations.map((operation, index) => {
        const completed = Boolean(payment.completedAt) || payment.completedReceipts.some((receipt) => receipt.sourceId === operation.sourceId);
        const active = !completed && index === currentIndex;
        return <React.Fragment key={operation.key}><li aria-current={active ? "step" : undefined} className={`flex shrink-0 items-center gap-1 rounded-md px-2 py-1 ${completed ? "bg-emerald-500/10 text-emerald-200" : active ? "bg-sky-500/15 font-semibold text-sky-100 ring-1 ring-sky-400/30" : "bg-white/[0.04] text-slate-500"}`}><span className="font-mono">{completed ? "✓" : index + 1}</span>{operation.label}</li>{index < operations.length - 1 && <li aria-hidden="true" className={`h-px min-w-4 flex-1 ${completed ? "bg-emerald-400/50" : "bg-white/10"}`} />}</React.Fragment>;
      })}
    </ol>
    <ol aria-label="Current operation progress" className="flex flex-wrap gap-1.5 text-[10px]">
      {internalLabels.map((label, index) => <li key={label} className={`rounded-md px-2 py-1 ${index < internalIndex || payment.completedAt ? "bg-emerald-500/10 text-emerald-200" : index === internalIndex ? "bg-sky-500/15 font-semibold text-sky-100 ring-1 ring-sky-400/30" : "bg-white/[0.04] text-slate-500"}`}>{index < internalIndex || payment.completedAt ? "✓ " : ""}{label}</li>)}
    </ol>
  </div>;
}

export function SpendPrivatelyTab({
  vaultBalanceUsdc,
  session,
  confidentialRuntime,
  sppVaultAccess,
  onVaultAccessChange,
  onVaultBalanceChange,
  onOpenWalletPicker,
  onOpenGasStation,
  onSwitchWallet,
  onDisconnectWallet,
  onDisconnectStellar,
  onDisconnectEvm,
  hasSessionDeductions,
  onResetDemoDeductions,
  networkMode,
  onRefreshPortfolio,
  newPaymentRequest = 0,
  withdrawalRequest = 0,
  gasStationReturnRequest = 0,
  onOpenActivity,
}: SpendPrivatelyTabProps) {
  const sppEnabled = Boolean(SPP_USDC_POOL_CONTRACT_ID);
  const privateVaultReady = sppEnabled ? Boolean(sppVaultAccess) : Boolean(confidentialRuntime);
  const privateVaultPassphrase = sppVaultAccess?.passphrase || confidentialRuntime?.passphrase || null;
  const [destinationChain, setDestinationChain] = useState<DestinationChain>("base");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("private");
  const [withdrawalMode, setWithdrawalMode] = useState(false);
  const [merchantAddress, setMerchantAddress] = useState("");
  const [checkoutAmount, setCheckoutAmount] = useState("");
  const [dustPreferences, setDustPreferences] = useState<DustSweepPreferences>({
    fundingPriority: "smallest",
    utilizationPercent: 100,
    adaptiveIncrease: false,
  });
  const [dustPreferencesReady, setDustPreferencesReady] = useState(false);
  // Vault access and Vault spending are separate permissions. A new Pay draft
  // starts with the existing private balance excluded until the customer
  // explicitly selects it as a funding source.
  const [disabledSourceIds, setDisabledSourceIds] = useState<string[]>(DEFAULT_DISABLED_SOURCE_IDS);
  const [quotes, setQuotes] = useState<{ destinationBps: number | null; sourceBps: Record<string, number>; sourceFinality: Record<string, number>; error?: string }>({ destinationBps: null, sourceBps: {}, sourceFinality: {} });
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [, setPayStep] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [receipts, setReceipts] = useState<CctpExecutionReceipt[]>([]);
  const [activePayment, setActivePayment] = useState<ActivePaymentState | null>(null);
  const [confirmationPayment, setConfirmationPayment] = useState<ActivePaymentState | null>(null);
  const [recoverySourceChain, setRecoverySourceChain] = useState<CctpEvmChain>("base");
  const [recoveryHash, setRecoveryHash] = useState("");
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [standardRecoveryInspection, setStandardRecoveryInspection] = useState<StandardRecoveryInspection | null>(null);
  const [standardRecoveryCheckState, setStandardRecoveryCheckState] = useState<"not-needed" | "checking" | "ready" | "blocked">("not-needed");
  const [standardRecoveryCheckError, setStandardRecoveryCheckError] = useState<string | null>(null);
  const [sppBackupBusy, setSppBackupBusy] = useState(false);
  const [paymentHistory, setPaymentHistory] = useState<ActivePaymentState[]>([]);
  const [dialogMode, setDialogMode] = useState<"prepare" | "review" | null>(null);
  const [reviewedPlanFingerprint, setReviewedPlanFingerprint] = useState<string | null>(null);
  const [authorizationReview, setAuthorizationReview] = useState<Partial<Record<CctpEvmChain, EvmSourceAuthorizationReview>>>({});
  const [destinationAuthorizationReview, setDestinationAuthorizationReview] = useState<EvmSourceReview | null>(null);
  const [gasPreflight, setGasPreflight] = useState<EvmGasPreflightResult | null>(null);
  const [gasEligibility, setGasEligibility] = useState<Partial<Record<CctpEvmChain, FundingGasEligibility>>>({});
  const [gasRetryRequested, setGasRetryRequested] = useState(false);
  const [recalculationReviewRequested, setRecalculationReviewRequested] = useState(false);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [readinessBusy, setReadinessBusy] = useState(false);
  const [retryGasBusy, setRetryGasBusy] = useState(false);
  const [startingPayment, setStartingPayment] = useState(false);
  const [preparationBusy, setPreparationBusy] = useState(false);
  const [backupAction, setBackupAction] = useState<"download" | "restore" | null>(null);
  const [preparationError, setPreparationError] = useState<string | null>(null);
  const [backupDownloaded, setBackupDownloaded] = useState(false);
  const [backupIntegrityVerified, setBackupIntegrityVerified] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const [paymentPersistenceReady, setPaymentPersistenceReady] = useState(false);
  const [persistenceDiagnostics, setPersistenceDiagnostics] = useState<PaymentPersistenceDiagnostics | null>(null);
  const [orphanReconciliation, setOrphanReconciliation] = useState<PaymentReconciliationResult | null>(null);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [walletCopied, setWalletCopied] = useState(false);
  const [approvalCopied, setApprovalCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const reconciliationAttempt = useRef<string | null>(null);
  const paymentExecutionRef = useRef(false);
  const sourceReviewsRef = useRef<Partial<Record<CctpEvmChain, EvmSourceReview>>>({});
  const destinationReviewRef = useRef<EvmSourceReview | null>(null);
  const gasPreflightRef = useRef<EvmGasPreflightResult | null>(null);
  const gasPreflightControllerRef = useRef<AbortController | null>(null);
  const gasPreflightRunRef = useRef(0);
  const gasEligibilityScopeRef = useRef<string | null>(null);
  const reviewRunRef = useRef(0);
  const retryGasTimeoutRef = useRef<number | null>(null);
  const vaultUnlockResumeRef = useRef(false);
  const preparationDialogRef = useRef<HTMLDialogElement>(null);
  const preparationOperationRef = useRef(false);
  const backupOperationRef = useRef(false);
  const readinessOperationRef = useRef(false);
  const reviewOperationRef = useRef(false);
  const retryGasOperationRef = useRef(false);
  const startPaymentOperationRef = useRef(false);
  const lastNewPaymentRequest = useRef(0);
  const lastWithdrawalRequest = useRef(0);

  const reconcilePersistedPaymentState = (): ActivePaymentState | null => {
    const lifecycle = readPaymentLifecycle();
    const loadedExisting = lifecycle.activeValid ? loadActivePayment() : null;
    const existing = loadedExisting &&
      !loadedExisting.completedAt &&
      (loadedExisting.progress?.stage === "failed" || loadedExisting.progress?.stage === "paused") &&
      !loadedExisting.pausedAt
      ? { ...loadedExisting, pausedAt: Date.now() }
      : loadedExisting;
    if (existing && existing !== loadedExisting) persistActivePayment(existing);
    if (existing?.completedAt) {
      archiveCompletedPayment(existing);
      persistActivePayment(null);
      setPaymentHistory(loadCompletedPaymentHistory());
      setActivePayment(null);
      setReceipts([]);
    } else if (existing) {
      setActivePayment(existing);
      setReceipts(existing.completedReceipts || []);
      setPayStep(existing.progress?.label || "An existing payment is ready to resume.");
    } else {
      setActivePayment(null);
      setReceipts([]);
    }
    setPersistenceDiagnostics(readPaymentPersistenceDiagnostics());
    setPaymentPersistenceReady(true);
    return existing?.completedAt ? null : existing;
  };

  useEffect(() => {
    setDustPreferences(loadDustSweepPreferences());
    setDustPreferencesReady(true);
    setPaymentHistory(loadCompletedPaymentHistory());
    const existing = reconcilePersistedPaymentState();
    const navigationEntry = window.performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const fullReloadWithoutOperation = !existing && navigationEntry?.type === "reload";
    const draft = existing || fullReloadWithoutOperation ? null : loadPaymentDraft();
    if (fullReloadWithoutOperation) persistPaymentDraft(null);
    if (existing) {
      setDestinationChain(existing.destinationChain);
      setPaymentMethod(existing.paymentMethod ?? "private");
      setMerchantAddress(existing.merchantAddress);
      setCheckoutAmount(existing.amountUsdc);
      if (existing.dustPreferencesSnapshot) setDustPreferences(existing.dustPreferencesSnapshot);
      setDisabledSourceIds(existing.disabledSourceIdsSnapshot || []);
      setDialogMode(null);
    } else if (draft) {
      setDestinationChain(draft.destinationChain);
      setPaymentMethod(draft.paymentMethod ?? "private");
      setMerchantAddress(draft.merchantAddress);
      setCheckoutAmount(draft.checkoutAmount);
      setDustPreferences(draft.dustPreferences);
      setDisabledSourceIds(Array.from(new Set([...draft.disabledSourceIds, ...DEFAULT_DISABLED_SOURCE_IDS])));
      setDialogMode(draft.dialogMode);
    }
    setBackupIntegrityVerified(hasCurrentSppSetup());
    setDraftReady(true);
  }, []);

  useEffect(() => {
    const refreshPersistedState = (): void => {
      reconcilePersistedPaymentState();
    };
    window.addEventListener("storage", refreshPersistedState);
    window.addEventListener("tacenda:activity-changed", refreshPersistedState);
    return () => {
      window.removeEventListener("storage", refreshPersistedState);
      window.removeEventListener("tacenda:activity-changed", refreshPersistedState);
    };
  }, []);

  useEffect(() => {
    if (!paymentPersistenceReady) return;
    reconcilePersistedPaymentState();
  }, [paymentPersistenceReady, privateVaultReady, session.evmAddress]);

  useEffect(() => () => {
    gasPreflightControllerRef.current?.abort();
    gasPreflightRunRef.current += 1;
    if (retryGasTimeoutRef.current !== null) window.clearTimeout(retryGasTimeoutRef.current);
  }, []);

  useEffect(() => {
    if (dialogMode) preparationDialogRef.current?.focus();
  }, [dialogMode]);

  useEffect(() => {
    if (!activePayment || activePayment.completedAt || activePayment.pausedAt || activePayment.progress?.stage === "failed" || activePayment.progress?.stage === "paused") return undefined;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [activePayment]);

  useEffect(() => {
    const payment = activePayment;
    const isStandard = payment?.paymentMethod === "standard" || payment?.settlementMode === "standard";
    const isRecoverableStage = payment?.progress?.stage === "failed" || payment?.progress?.stage === "paused" || payment?.progress?.stage === "resuming";
    if (!payment || payment.completedAt || !isStandard || !isRecoverableStage) {
      setStandardRecoveryInspection(null);
      setStandardRecoveryCheckError(null);
      setStandardRecoveryCheckState("not-needed");
      return undefined;
    }

    const pending = payment.pendingStandardCctp;
    const source = pending
      ? payment.sources.find((item) => item.id === pending.sourceId) || payment.sources.find((item) => item.chainId === pending.sourceChain)
      : payment.sources.find((item) => item.chainId !== payment.destinationChain && !payment.completedReceipts.some((receipt) => receipt.sourceId === item.id));
    if (!source && !pending) {
      setStandardRecoveryInspection(null);
      setStandardRecoveryCheckError(null);
      setStandardRecoveryCheckState("ready");
      return undefined;
    }
    const sourceChain = pending?.sourceChain || source?.chainId;
    const payerAddress = pending?.payerAddress || source?.payerAddress || session.evmAddress || "";
    const grossAmountUsdc = pending?.grossAmountUsdc || source?.grossAmountUsdc || source?.amountUsdc || "";
    const burnTxHash = pending?.sourceTxHash || (
      payment.progress?.transactionHash &&
      (payment.progress.stage === "burn-submitted" || payment.progress.stage === "burn-observation")
        ? payment.progress.transactionHash
        : undefined
    );
    if (!sourceChain || !payerAddress || !grossAmountUsdc) {
      setStandardRecoveryInspection(null);
      setStandardRecoveryCheckError("The persisted Standard source binding is incomplete; review the payment again before continuing.");
      setStandardRecoveryCheckState("blocked");
      return undefined;
    }
    let cancelled = false;
    setStandardRecoveryInspection(null);
    setStandardRecoveryCheckError(null);
    setStandardRecoveryCheckState("checking");
    void inspectStandardRecoveryState({
      sourceChain,
      payerAddress,
      grossAmountUsdc,
      burnTxHash,
    }).then((inspection) => {
      if (cancelled) return;
      setStandardRecoveryInspection(inspection);
      setStandardRecoveryCheckState(
        inspection.allowanceSufficient && inspection.balanceSufficient && inspection.burnState !== "unknown"
          ? "ready"
          : "blocked",
      );
      if (!inspection.allowanceSufficient) setStandardRecoveryCheckError("The existing USDC allowance is below the reviewed burn; review the payment again before approving anything.");
      else if (!inspection.balanceSufficient) setStandardRecoveryCheckError("The source USDC balance is below the reviewed gross debit; review the payment again before authorizing funding.");
      else if (inspection.burnState === "unknown") setStandardRecoveryCheckError("The persisted source transaction cannot be verified as the corrected CCTP burn; recovery is blocked.");
    }).catch((error) => {
      if (cancelled) return;
      setStandardRecoveryInspection(null);
      setStandardRecoveryCheckError(error instanceof Error ? error.message : "The source chain could not revalidate the Standard recovery state.");
      setStandardRecoveryCheckState("blocked");
    });
    return () => { cancelled = true; };
  }, [activePayment, session.evmAddress]);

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
    const hasIntentionalDraft = Boolean(
      merchantAddress.trim() ||
      checkoutAmount.trim() ||
      dialogMode ||
      disabledSourceIds.length > 0,
    );
    if (!hasIntentionalDraft) {
      persistPaymentDraft(null);
      return;
    }
    persistPaymentDraft({
      version: 1,
      destinationChain,
      merchantAddress,
      checkoutAmount,
      dustPreferences,
      disabledSourceIds,
      dialogMode,
      paymentMethod,
    });
  }, [activePayment, checkoutAmount, destinationChain, dialogMode, disabledSourceIds, draftReady, dustPreferences, merchantAddress, paymentMethod]);

  const scannedPockets: PocketSource[] = useMemo(() => {
    const sources: PocketSource[] = [];
    const add = (source: PocketSource) => {
      if (source.balanceUsdc > 0 || source.id === "stellar-vault") sources.push(source);
    };

    if (session.isSampleWallet) {
      add({ id: "eth-sepolia", chainId: "eth-sepolia", symbol: "USDC", label: "Ethereum Sepolia", chain: "Circle CCTP", balanceUsdc: session.balances?.ethSepolia ?? 0, balanceUnits: ((session.balances?.ethSepolia ?? 0).toFixed(6)), assetBalance: session.balances?.ethSepolia ?? 0, selected: true, pullAmountUsdc: 0 });
      add({ id: "base", chainId: "base", symbol: "USDC", label: "Base Sepolia", chain: "Circle CCTP", balanceUsdc: session.balances?.base ?? 0, balanceUnits: ((session.balances?.base ?? 0).toFixed(6)), assetBalance: session.balances?.base ?? 0, selected: true, pullAmountUsdc: 0 });
      add({ id: "arbitrum", chainId: "arbitrum", symbol: "USDC", label: "Arbitrum Sepolia", chain: "Circle CCTP", balanceUsdc: session.balances?.arbitrum ?? 0, balanceUnits: ((session.balances?.arbitrum ?? 0).toFixed(6)), assetBalance: session.balances?.arbitrum ?? 0, selected: true, pullAmountUsdc: 0 });
    } else if (session.discoveredAssets?.length) {
      for (const asset of session.discoveredAssets) {
        if (!isSupportedUsdcFundingAsset(asset)) continue;
        add({ id: `${asset.chainId}-${asset.contractAddress.toLowerCase()}`, chainId: asset.chainId, symbol: asset.symbol, label: `${asset.chainLabel} USDC`, chain: "Circle CCTP", balanceUsdc: getDiscoveredAssetUsdValue(asset), balanceUnits: asset.balanceUnits, assetBalance: asset.balance, selected: true, pullAmountUsdc: 0 });
      }
    }

    add({
      id: "stellar-vault",
      chainId: "stellar",
      symbol: "USDC",
      label: "Private Vault",
      chain: "Private settlement",
      balanceUsdc: privateVaultReady ? vaultBalanceUsdc : 0,
      assetBalance: privateVaultReady ? vaultBalanceUsdc : undefined,
      balanceKnown: privateVaultReady,
      selected: privateVaultReady,
      pullAmountUsdc: 0,
    });
    return sources;
  }, [privateVaultReady, session.balances, session.discoveredAssets, session.isSampleWallet, vaultBalanceUsdc]);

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
    : requiredSettlementUnits + (paymentMethod === "private" && sppEnabled ? SPP_USDC_POOL_FEE_UNITS6 : 0n);
  const requiredConfidentialUsdc = requiredConfidentialUnits === null ? 0 : Number(requiredConfidentialUnits) / 1_000_000;

  useEffect(() => {
    let cancelled = false;
    async function loadQuotes() {
      setQuotes({ destinationBps: null, sourceBps: {}, sourceFinality: {} });
      if (networkMode !== "testnet" || targetUnits === null || targetUnits <= 0n) {
        setQuoteLoading(false);
        return;
      }
      if (paymentMethod === "standard") {
        setQuoteLoading(true);
        try {
          const externalSources = Array.from(new Set(scannedPockets
            .filter((item) => isEvmSourceChain(item.chainId))
            .map((item) => String(item.chainId))));
          const sourceEntries = await Promise.all(externalSources.map(async (chain) => {
            const sourceChain = chain as CctpEvmChain;
            if (sourceChain === destinationChain) return [chain, { minimumFeeBps: 0, finalityThreshold: 0 }] as const;
            const source = await fetchCctpFees(CCTP_EVM_TESTNET_ROUTES[sourceChain].domain, CCTP_EVM_TESTNET_ROUTES[destinationChain].domain);
            return [chain, selectCctpFeeQuote(source, true)] as const;
          }));
          if (!cancelled) {
            setQuotes({
              destinationBps: 0,
              sourceBps: Object.fromEntries(sourceEntries.map(([chain, quote]) => [chain, quote.minimumFeeBps])),
              sourceFinality: Object.fromEntries(sourceEntries.filter(([, quote]) => quote.finalityThreshold > 0).map(([chain, quote]) => [chain, quote.finalityThreshold])),
            });
          }
        } catch (error) {
          if (!cancelled) setQuotes({ destinationBps: null, sourceBps: {}, sourceFinality: {}, error: error instanceof Error ? error.message : "CCTP fee quote unavailable." });
        } finally {
          if (!cancelled) setQuoteLoading(false);
        }
        return;
      }
      setQuoteLoading(true);
      try {
        const destination = await fetchCctpFees(CCTP_STELLAR_DOMAIN, CCTP_EVM_TESTNET_ROUTES[destinationChain].domain);
        const standardDestination = selectCctpFeeQuote(destination, false);
        const externalSources = Array.from(new Set(scannedPockets.filter((item) => isEvmSourceChain(item.chainId)).map((item) => String(item.chainId))));
        const sourceEntries = await Promise.all(externalSources.map(async (chain) => {
          const source = await fetchCctpFees(CCTP_EVM_TESTNET_ROUTES[chain as CctpEvmChain].domain, CCTP_STELLAR_DOMAIN);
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
  }, [destinationChain, networkMode, paymentMethod, scannedPockets, targetUnits]);

  const gasEligibilityScope = JSON.stringify({
    destinationChain,
    paymentMethod,
    merchantAddress: merchantAddress.trim().toLowerCase(),
    targetUnits: validTargetUnits?.toString() || null,
    sourceFees: quotes.sourceBps,
    destinationBps,
    disabledSourceIds,
    sources: scannedPockets.map((source) => ({
      id: source.id,
      chainId: String(source.chainId),
      balance: source.balanceUnits || source.balanceUsdc.toFixed(6),
    })),
  });

  useEffect(() => {
    if (gasEligibilityScopeRef.current && gasEligibilityScopeRef.current !== gasEligibilityScope) {
      gasPreflightControllerRef.current?.abort();
      gasPreflightRunRef.current += 1;
      setGasEligibility({});
      setGasPreflight(null);
      gasPreflightRef.current = null;
    }
    gasEligibilityScopeRef.current = gasEligibilityScope;
  }, [gasEligibilityScope]);

  const dustSweepResult = useMemo(() => {
    const eligibleSources = filterGasEligibleSources(scannedPockets, gasEligibility)
      .filter((source) => paymentMethod === "private" || source.chainId !== "stellar")
      .filter((source) => source.balanceKnown !== false)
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
      fixedFeesByChain: paymentMethod === "private" && sppEnabled
        ? Object.fromEntries(DESTINATIONS.map((chain) => [chain, SPP_USDC_POOL_FEE_UNITS6]))
        : {},
      priority: dustPreferences.fundingPriority,
      utilizationPercent: dustPreferences.utilizationPercent,
      adaptiveIncrease: dustPreferences.adaptiveIncrease,
    });
  }, [disabledSourceIds, dustPreferences, gasEligibility, paymentMethod, quotes.sourceBps, requiredConfidentialUnits, scannedPockets, sppEnabled]);

  const computedSources = dustSweepResult.plan;
  const effectiveUtilizationPercent = dustSweepResult.effectiveUtilizationPercent;
  const gasBlockedSources = scannedPockets.filter((source) => {
    const chain = isEvmSourceChain(source.chainId) ? source.chainId : null;
    return chain ? gasEligibility[chain] && gasEligibility[chain]?.status !== "ready" : false;
  });
  const hasUnknownGasBlock = gasBlockedSources.some((source) => gasEligibility[String(source.chainId) as CctpEvmChain]?.status === "unknown");

  const plannedSourceDebitUnits = computedSources.reduce((sum, source) => sum + source.amountUnits6, 0n);
  const plannedSettlementUnits = computedSources.reduce((sum, source) => sum + source.netAmountUnits6, 0n);
  const plannedSourceFeesUnits = computedSources.reduce((sum, source) => sum + source.feeUnits6, 0n);
  const externalPrivateSourceCount = computedSources.filter((source) => isEvmSourceChain(source.chainId)).length;
  const plannedSppDepositFeesUnits = paymentMethod === "private" && sppEnabled ? BigInt(externalPrivateSourceCount) * SPP_USDC_POOL_FEE_UNITS6 : 0n;
  const plannedSppWithdrawalFeeUnits = paymentMethod === "private" && sppEnabled ? SPP_USDC_POOL_FEE_UNITS6 : 0n;
  const plannedSourceDebit = Number(plannedSourceDebitUnits) / 1_000_000;
  const plannedSettlementAmount = Number(plannedSettlementUnits) / 1_000_000;
  const plannedSourceFees = Number(plannedSourceFeesUnits) / 1_000_000;
  const plannedSppDepositFees = Number(plannedSppDepositFeesUnits) / 1_000_000;
  const plannedSppWithdrawalFee = Number(plannedSppWithdrawalFeeUnits) / 1_000_000;
  const plannedProtocolFees = Number(plannedSourceFeesUnits + plannedSppDepositFeesUnits + plannedSppWithdrawalFeeUnits) / 1_000_000;
  const enoughBalance = computedSources.length > 0 && requiredConfidentialUnits !== null && plannedSettlementUnits >= requiredConfidentialUnits;
  const standardPlanReady = paymentMethod === "standard" && computedSources.length > 0 && computedSources.every((source) => isEvmSourceChain(source.chainId));
  const privateOnlyPlanReady = paymentMethod === "private" && privateVaultReady && computedSources.length > 0 && computedSources.every((source) => source.chainId === "stellar");
  const externalWalletReady = session.connected && !session.isSampleWallet;
  const paymentPlanReady = networkMode === "testnet" && (externalWalletReady || privateOnlyPlanReady) && validTargetUnits !== null && requiredConfidentialUnits !== null && enoughBalance && addressLooksValid(merchantAddress) && !quoteLoading && destinationBps !== null && (paymentMethod === "private" || standardPlanReady);
  const planFingerprint = JSON.stringify({
    destinationChain,
    paymentMethod,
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
  useEffect(() => {
    if (reviewedPlanFingerprint && reviewedPlanFingerprint !== planFingerprint) {
      setReviewedPlanFingerprint(null);
      setAuthorizationReview({});
      sourceReviewsRef.current = {};
      setDestinationAuthorizationReview(null);
      destinationReviewRef.current = null;
      setGasPreflight(null);
      gasPreflightRef.current = null;
    }
  }, [planFingerprint, reviewedPlanFingerprint]);
  const needsVaultSetup = !privateVaultReady;
  const currentFreshPayoutBinding = freshPayoutIdentityBinding();
  const activePaymentUsesCurrentPayout = Boolean(
    activePayment &&
    !activePayment.completedAt &&
    currentFreshPayoutBinding &&
    (currentFreshPayoutBinding.status === "prepared" || currentFreshPayoutBinding.status === "active") &&
    activePayment.payoutIdentityStorageKey === currentFreshPayoutBinding.storageKey &&
    activePayment.payoutIdentityAddress === currentFreshPayoutBinding.address,
  );
  const persistedBindingStatus = persistenceDiagnostics?.binding || "no-active-payment";
  const payoutBindingBlocked = Boolean(
    (activePayment && !activePayment.completedAt && !activePaymentUsesCurrentPayout) ||
    persistedBindingStatus === "active-payment-mismatch" ||
    persistedBindingStatus === "active-payout-without-active-payment" ||
    persistedBindingStatus === "invalid-persisted-state",
  );
  const currentSppSetupReady = !payoutBindingBlocked && (hasCurrentSppSetup() || activePaymentUsesCurrentPayout);
  const sppSetupNeeded = Boolean(SPP_USDC_POOL_CONTRACT_ID) && paymentPersistenceReady && !currentSppSetupReady;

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
      storageMode: "setup",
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
    if (preparationOperationRef.current || preparationBusy || sppBackupBusy) return;
    if (!privateVaultReady) {
      setPreparationError("Unlock the existing Vault before preparing private payment identities.");
      return;
    }
    // Re-read the durable records at the action boundary. A reload, wallet
    // reconnect, or stale modal must never turn an active payment into a
    // request for a replacement payout identity.
    const persisted = loadActivePayment();
    const binding = freshPayoutIdentityBinding();
    if (persisted && !persisted.completedAt) {
      setActivePayment(persisted);
      setReceipts(persisted.completedReceipts || []);
      setPersistenceDiagnostics(readPaymentPersistenceDiagnostics());
      setDialogMode(null);
      const matches = Boolean(
        binding &&
        (binding.status === "prepared" || binding.status === "active") &&
        persisted.payoutIdentityStorageKey === binding.storageKey &&
        persisted.payoutIdentityAddress === binding.address,
      );
      setPayError(matches
        ? `Payment #${persisted.startedAt} is already bound to its original payout identity. Continue the existing payment from the recovery panel; no replacement was created.`
        : "The saved payment and payout identity records do not match. Recovery is blocked until the original binding is reconciled; no replacement was created.");
      return;
    }
    if (binding?.status === "active") {
      setPersistenceDiagnostics(readPaymentPersistenceDiagnostics());
      setDialogMode(null);
      setPayError("An active payout identity has no matching saved payment record. Recovery is blocked; no replacement was created.");
      return;
    }
    preparationOperationRef.current = true;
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
      preparationOperationRef.current = false;
      setPreparationBusy(false);
    }
  };

  const handleDownloadBackup = async (): Promise<void> => {
    if (backupOperationRef.current || preparationBusy || sppBackupBusy) return;
    backupOperationRef.current = true;
    setBackupAction("download");
    setSppBackupBusy(true);
    setPreparationError(null);
    try {
      await downloadSppIdentityBackup();
      setBackupDownloaded(true);
      setBackupIntegrityVerified(true);
    } catch (error) {
      setPreparationError(error instanceof Error ? error.message : "The encrypted recovery backup could not be created.");
    } finally {
      backupOperationRef.current = false;
      setBackupAction(null);
      setSppBackupBusy(false);
    }
  };

  const handleRestoreBackup = async (file: File): Promise<void> => {
    if (backupOperationRef.current || preparationBusy || sppBackupBusy) return;
    backupOperationRef.current = true;
    setBackupAction("restore");
    setSppBackupBusy(true);
    setPreparationError(null);
    try {
      await restoreSppBackupFile(file);
      setBackupDownloaded(true);
      setBackupIntegrityVerified(true);
    } catch (error) {
      setPreparationError(error instanceof Error ? error.message : "The encrypted recovery backup could not be restored.");
    } finally {
      backupOperationRef.current = false;
      setBackupAction(null);
      setSppBackupBusy(false);
    }
  };

  const buildGasLegsForCurrentPlan = (
    authorization: Partial<Record<CctpEvmChain, EvmSourceAuthorizationReview>> = authorizationReview,
    destinationReview: EvmSourceReview | null = destinationAuthorizationReview || destinationReviewRef.current,
  ): EvmGasLeg[] => {
    const legs: EvmGasLeg[] = [];
    const fundingAddress = sppVaultAccess?.fundingIdentity.address || confidentialRuntime?.address;
    for (const source of computedSources.filter((item) => isEvmSourceChain(item.chainId))) {
      const chain = source.chainId as CctpEvmChain;
      const reviewed = authorization[chain];
      if (!reviewed) throw new Error(`The ${chain} source authorization review is missing; review the exact plan again.`);
      const sourceReview = reviewed.review;
      const route = CCTP_EVM_TESTNET_ROUTES[chain];
      if (paymentMethod === "standard" && chain === destinationChain) continue;
      if (paymentMethod === "private" && !fundingAddress) {
        throw new Error("Unlock the verified private funding identity before native gas can be preflighted.");
      }
      const target = paymentMethod === "private"
        ? {
            destinationDomain: CCTP_STELLAR_DOMAIN,
            mintRecipient: stellarContractAddressToBytes32(CCTP_STELLAR_TESTNET.forwarder),
            destinationCaller: stellarContractAddressToBytes32(CCTP_STELLAR_TESTNET.forwarder),
            hookData: buildStellarForwarderHook(fundingAddress!),
          }
        : {
            destinationDomain: CCTP_EVM_TESTNET_ROUTES[destinationChain].domain,
            mintRecipient: evmAddressToBytes32(destinationReview?.payerAddress || ""),
            destinationCaller: `0x${"0".repeat(64)}`,
            hookData: "0x",
          };
      const burn = paymentMethod === "private"
        ? buildEvmDepositForBurnWithHook({
            sourceChain: chain,
            amount: source.amountUnits6,
            destinationDomain: target.destinationDomain,
            mintRecipient: target.mintRecipient,
            destinationCaller: target.destinationCaller,
            maxFee: source.feeUnits6,
            minFinalityThreshold: quotes.sourceFinality[chain] || CCTP_STANDARD_FINALITY,
            hookData: target.hookData,
          })
        : buildEvmDepositForBurn({
            sourceChain: chain,
            amount: source.amountUnits6,
            destinationDomain: target.destinationDomain,
            mintRecipient: target.mintRecipient,
            destinationCaller: target.destinationCaller,
            maxFee: source.feeUnits6,
            minFinalityThreshold: quotes.sourceFinality[chain] || CCTP_STANDARD_FINALITY,
            hookData: target.hookData,
          });
      if (reviewed.requiresApproval) {
        legs.push({
          id: `${paymentMethod}-approval:${chain}:${source.id}`,
          chain,
          label: `${route.label} USDC approval`,
          provider: sourceReview.provider,
          rpcUrl: route.rpcUrl,
          from: sourceReview.payerAddress,
          to: burn.approve.to,
          data: burn.approve.data,
        });
      }
      legs.push({
        id: `${paymentMethod}-burn:${chain}:${source.id}`,
        chain,
        label: `${route.label} ${paymentMethod === "private" ? "private funding" : "CCTP funding"} burn`,
        provider: sourceReview.provider,
        rpcUrl: route.rpcUrl,
        from: sourceReview.payerAddress,
        to: burn.burn.to,
        data: burn.burn.data,
        ...(reviewed.requiresApproval ? {
          deferUntilAllowance: true,
          deferredReason: "The burn estimate will be refreshed after the exact USDC allowance is confirmed.",
        } : {}),
      });
    }

    if (paymentMethod === "standard") {
      if (!destinationReview) throw new Error("The reviewed destination wallet binding is missing; review the exact plan again.");
      const route = CCTP_EVM_TESTNET_ROUTES[destinationChain];
      const transfer = buildEvmUsdcTransferData({ recipient: merchantAddress.trim(), amount: validTargetUnits || 0n });
      legs.push({
        id: "standard-merchant-transfer",
        chain: destinationChain,
        label: `${route.label} merchant transfer`,
        provider: destinationReview.provider,
        rpcUrl: route.rpcUrl,
        from: destinationReview.payerAddress,
        to: route.usdc,
        data: transfer,
      });
    }
    return legs;
  };

  const runGasPreflightForCurrentPlan = async (
    authorization: Partial<Record<CctpEvmChain, EvmSourceAuthorizationReview>> = authorizationReview,
    destinationReview: EvmSourceReview | null = destinationAuthorizationReview || destinationReviewRef.current,
  ): Promise<EvmGasPreflightResult> => {
    gasPreflightControllerRef.current?.abort();
    const controller = new AbortController();
    const runId = gasPreflightRunRef.current + 1;
    gasPreflightRunRef.current = runId;
    gasPreflightControllerRef.current = controller;
    try {
      const result = await preflightEvmGas(
        buildGasLegsForCurrentPlan(authorization, destinationReview),
        undefined,
        controller.signal,
      );
      if (controller.signal.aborted || gasPreflightRunRef.current !== runId) {
        throw new GasPreflightCancelledError();
      }
      setGasPreflight(result);
      gasPreflightRef.current = result;
      return result;
    } finally {
      if (gasPreflightControllerRef.current === controller) gasPreflightControllerRef.current = null;
    }
  };

  const handleConfirmReadiness = async (): Promise<void> => {
    if (readinessOperationRef.current || reviewOperationRef.current || reviewBusy || preparationBusy || sppBackupBusy) return;
    if (!privateVaultReady) {
      setPreparationError("Unlock the existing Vault before confirming readiness.");
      return;
    }
    if (sppSetupNeeded || !backupIntegrityVerified && !currentSppSetupReady) {
      setPreparationError("Prepare the private payment identities and complete the local encrypted-record integrity check first.");
      return;
    }
    readinessOperationRef.current = true;
    setReadinessBusy(true);
    setPreparationError(null);
    try {
      await handleReviewPayment();
    } finally {
      readinessOperationRef.current = false;
      setReadinessBusy(false);
    }
  };

  const copyFundingWallet = async (): Promise<void> => {
    if (!session.evmAddress || !navigator.clipboard) return;
    await navigator.clipboard.writeText(session.evmAddress);
    setWalletCopied(true);
    window.setTimeout(() => setWalletCopied(false), 1400);
  };

  const handleReviewPayment = async (): Promise<void> => {
    if (reviewOperationRef.current || reviewBusy) return;
    setPayError(null);
    setPreparationError(null);
    if (!paymentPersistenceReady) {
      setPayError("Tacenda is restoring the saved payment state. Wait for recovery status to finish before reviewing.");
      return;
    }
    if (payoutBindingBlocked) {
      setPayError("An existing private payment has an unresolved payout-identity binding. Open the recovery record and continue that payment; no replacement identity will be created.");
      setDialogMode(null);
      return;
    }
    if (activePayment && !activePayment.completedAt && !activePaymentHasNoSubmittedStage) {
      setPayError("An existing CCTP payment is pending. Resume it below; no new payment can be reviewed yet.");
      return;
    }
    if (networkMode === "simulator" || session.isSampleWallet) {
      setPayError("The Demo Simulator is isolated. Switch to a connected Live Testnet wallet before reviewing a payment.");
      return;
    }
    if (!session.connected && !privateOnlyPlanReady) {
      setPayError("Connect the existing wallet before reviewing a payment.");
      return;
    }
    if (!paymentPlanReady) {
      setPayError(paymentMethod === "standard"
        ? "Standard mode requires at least one selected EVM USDC source and a live fee-aware plan. It consolidates cross-network sources before one destination transfer."
        : "Complete the recipient address, live fee quote and executable funding plan before reviewing the payment.");
      return;
    }
    // Vault access is part of the private payment preparation boundary. Keep
    // the complete draft in this modal and ask for the saved Vault passphrase
    // before touching any external wallet authorization path.
    if (paymentMethod === "private" && (!privateVaultReady || sppSetupNeeded)) {
      setReviewedPlanFingerprint(null);
      setDialogMode("prepare");
      return;
    }
    reviewOperationRef.current = true;
    const reviewRunId = reviewRunRef.current + 1;
    reviewRunRef.current = reviewRunId;
    setReviewBusy(true);
    let reviewStage = "wallet provider discovery";
    try {
      const bindings: Partial<Record<CctpEvmChain, EvmSourceReview>> = {};
      const authorization: Partial<Record<CctpEvmChain, EvmSourceAuthorizationReview>> = {};
      const hasEvmSources = computedSources.some((item) => isEvmSourceChain(item.chainId));
      const wallet = hasEvmSources
        ? resolveEvmProviderContext(session)
        : { walletProviderName: "SPP payout identity" } satisfies EvmProviderContext;
      for (const source of computedSources.filter((item) => isEvmSourceChain(item.chainId))) {
        reviewStage = `wallet authorization preparation on ${source.chainId}`;
        const captured = await prepareEvmSourceAuthorizationReview({
          sourceChain: source.chainId as CctpEvmChain,
          grossDebitUnits6: source.amountUnits6.toString(),
          expectedBalanceUnits6: source.balanceUnits6.toString(),
            checkAllowance: paymentMethod === "private" || (paymentMethod === "standard" && source.chainId !== destinationChain),
            walletProvider: wallet.walletProvider,
            walletProviderKey: wallet.walletProviderKey,
            expectedAccount: session.evmAddress || undefined,
        });
        bindings[source.chainId as CctpEvmChain] = captured.review;
        authorization[source.chainId as CctpEvmChain] = captured;
      }
      const destinationSource = computedSources.find((source) => source.chainId === destinationChain);
      const destinationReview = destinationSource
        ? bindings[destinationChain]
        : hasEvmSources
          ? (reviewStage = `destination wallet binding on ${destinationChain}`, await prepareEvmProviderBinding({
            chain: destinationChain,
            walletProvider: wallet.walletProvider,
            walletProviderKey: wallet.walletProviderKey,
            expectedAccount: session.evmAddress || undefined,
            }))
          : null;
      sourceReviewsRef.current = bindings;
      destinationReviewRef.current = destinationReview || null;
      setAuthorizationReview(authorization);
      setDestinationAuthorizationReview(destinationReview || null);
      const privateGasIdentityReady = Boolean(sppVaultAccess?.fundingIdentity.address || confidentialRuntime?.address);
      if (paymentMethod !== "private" || !hasEvmSources || privateGasIdentityReady) {
        reviewStage = "read-only native gas preflight";
        const gas = await runGasPreflightForCurrentPlan(authorization, destinationReview || null);
        if (gas.status !== "ready") {
          const nextEligibility: Partial<Record<CctpEvmChain, FundingGasEligibility>> = {};
          for (const chain of gas.chains) {
            if (chain.readiness !== "ready") nextEligibility[chain.chain] = {
              status: chain.readiness,
              reason: chain.reason || (chain.readiness === "insufficient"
                ? `${chain.label} does not have the buffered native ETH reserve for this exact plan.`
                : `${chain.label} gas could not be checked safely.`),
            };
          }
          if (reviewRunRef.current !== reviewRunId) return;
          setGasEligibility((current) => ({ ...current, ...nextEligibility }));
          sourceReviewsRef.current = {};
          destinationReviewRef.current = null;
          setAuthorizationReview({});
          setDestinationAuthorizationReview(null);
          setReviewedPlanFingerprint(null);
          setDialogMode(null);
          setPayError(gas.status === "unknown"
            ? "We couldn't verify network gas for this payment. No transaction was submitted; retry the gas check before authorizing."
            : "One or more sources do not have enough native gas for this exact plan. They were excluded and the allocator will recalculate from eligible balances; review the revised plan before authorizing.");
          const arbitrumShortfall = gas.chains.find((chain) => chain.chain === "arbitrum" && chain.readiness === "insufficient");
          if (arbitrumShortfall && onOpenGasStation) {
            onOpenGasStation(arbitrumShortfall.bufferedCostWei?.toString());
          }
          return;
        }
      } else {
        setGasPreflight(null);
        gasPreflightRef.current = null;
      }
      setReviewedPlanFingerprint(planFingerprint);
      setDialogMode(paymentMethod === "private" && (!privateVaultReady || sppSetupNeeded) ? "prepare" : "review");
    } catch (error) {
      if (isGasPreflightCancellation(error)) return;
      if (reviewRunRef.current !== reviewRunId) return;
      sourceReviewsRef.current = {};
      destinationReviewRef.current = null;
      setAuthorizationReview({});
      setDestinationAuthorizationReview(null);
      setGasPreflight(null);
      gasPreflightRef.current = null;
      setPayError(sanitizedReviewFailure(error, reviewStage));
    } finally {
      if (reviewRunRef.current === reviewRunId) {
        reviewOperationRef.current = false;
        setReviewBusy(false);
      }
    }
  };

  const handleRetryGasCheck = (): void => {
    if (retryGasOperationRef.current || reviewOperationRef.current || reviewBusy) return;
    retryGasOperationRef.current = true;
    setRetryGasBusy(true);
    setPayError(null);
    gasPreflightControllerRef.current?.abort();
    gasPreflightRunRef.current += 1;
    reviewRunRef.current += 1;
    setGasPreflight(null);
    gasPreflightRef.current = null;
    // Clear every operation-scoped gas result. The retry effect waits for the
    // allocator to rebuild the exact plan before starting a fresh read-only
    // review, so it never reuses the failed source set.
    setGasEligibility({});
    setReviewedPlanFingerprint(null);
    setAuthorizationReview({});
    sourceReviewsRef.current = {};
    setDestinationAuthorizationReview(null);
    destinationReviewRef.current = null;
    setGasRetryRequested(true);
    if (retryGasTimeoutRef.current !== null) window.clearTimeout(retryGasTimeoutRef.current);
    retryGasTimeoutRef.current = window.setTimeout(() => {
      if (!retryGasOperationRef.current) return;
      gasPreflightControllerRef.current?.abort();
      gasPreflightRunRef.current += 1;
      setGasRetryRequested(false);
      retryGasOperationRef.current = false;
      retryGasTimeoutRef.current = null;
      setRetryGasBusy(false);
      setPayError("The fresh network gas check could not start within the allowed time. No transaction was submitted; review the plan again to retry.");
    }, 45_000);
  };

  useEffect(() => {
    if (!gasRetryRequested || !paymentPlanReady) return;
    setGasRetryRequested(false);
    if (retryGasTimeoutRef.current !== null) {
      window.clearTimeout(retryGasTimeoutRef.current);
      retryGasTimeoutRef.current = null;
    }
    void handleReviewPayment().finally(() => {
      retryGasOperationRef.current = false;
      setRetryGasBusy(false);
    });
  }, [gasRetryRequested, paymentPlanReady, gasEligibility, planFingerprint]);

  useEffect(() => {
    if (!recalculationReviewRequested || !activePayment || activePayment.completedAt || !paymentPlanReady || quoteLoading || reviewBusy) return;
    setRecalculationReviewRequested(false);
    void handleReviewPayment();
  }, [recalculationReviewRequested, activePayment, paymentPlanReady, quoteLoading, planFingerprint, session.evmAddress]);

  useEffect(() => {
    if (!privateVaultReady || !vaultUnlockResumeRef.current || dialogMode !== "prepare") return;
    vaultUnlockResumeRef.current = false;
    void handleReviewPayment();
  }, [dialogMode, privateVaultReady]);

  useEffect(() => {
    if (!gasStationReturnRequest) return;
    // A pre-refill insufficient result is no longer authoritative after the
    // customer returns from a verified refill. Clear only the operation-scoped
    // gas/preflight state; preserve the payment draft and wallet bindings. The
    // next Review payment action must perform a fresh read-only gas check.
    gasPreflightControllerRef.current?.abort();
    gasPreflightRunRef.current += 1;
    setGasEligibility({});
    setGasPreflight(null);
    gasPreflightRef.current = null;
    setReviewedPlanFingerprint(null);
    setAuthorizationReview({});
    sourceReviewsRef.current = {};
    setDestinationAuthorizationReview(null);
    destinationReviewRef.current = null;
  }, [gasStationReturnRequest]);

  const runPayment = async (initial: ActivePaymentState): Promise<void> => {
    let working = initial;
    if (!working.operationPlan || working.operationPlan.length === 0) {
      working = { ...working, operationPlan: buildPaymentOperationPlan(working) };
      commitActivePayment(working);
    }
    let currentOperationIndex = Math.max(0, (working.progress?.operation?.index || 1) - 1);
    const selectOperation = (sourceId?: string, settlement = false): void => {
      const plan = working.operationPlan || [];
      const index = settlement
        ? plan.length - 1
        : sourceId
          ? plan.findIndex((operation) => operation.sourceId === sourceId)
          : -1;
      if (index >= 0) currentOperationIndex = Math.max(currentOperationIndex, index);
    };
    let wallet: EvmProviderContext = { walletProviderName: "selected wallet" };
    const useStandard = working.paymentMethod === "standard" || working.settlementMode === "standard";
    const useSpp = !useStandard && working.settlementMode === "spp";
    if (useSpp && !privateVaultReady) {
      setPayError("Open the SPP Vault and unlock the verified primary identity before resuming this payment.");
      return;
    }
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
      const operation = working.operationPlan?.[currentOperationIndex];
      const isOutboundWithdrawalStage =
        nextProgress.stage === "confidential-withdrawal" ||
        nextProgress.stage === "stellar-burn-authorization" ||
        nextProgress.stage === "stellar-burn-allowance" ||
        nextProgress.stage === "spp-withdrawal" ||
        nextProgress.stage === "spp-withdrawal-confirmed" ||
        nextProgress.stage === "stellar-payout-authorization";
      working = {
        ...working,
        ...(useStandard && nextProgress.stage === "standard-transfer-submitted" && nextProgress.transactionHash
          ? {
              pendingStandardTransfer: {
                sourceChain: working.destinationChain,
                sourceId: "merchant-settlement",
                sourceTxHash: nextProgress.transactionHash,
                amountUsdc: working.amountUsdc,
              },
            }
          : {}),
        progress: {
          ...nextProgress,
          ...(operation
            ? { operation: { index: currentOperationIndex + 1, total: working.operationPlan!.length, ...operation } }
            : {}),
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
    const standardSourceBurn = (burn: CctpSourceBurn) => {
      const destinationPayerAddress = destinationReviewRef.current?.payerAddress;
      if (!destinationPayerAddress) throw new Error("The reviewed destination wallet address is unavailable; no Standard CCTP leg was submitted.");
      const sourcePayerAddress = working.sources.find((source) => source.id === burn.sourceId)?.payerAddress;
      working = {
        ...working,
        pendingStandardCctp: {
          sourceChain: burn.sourceChain as CctpEvmChain,
          sourceId: burn.sourceId,
          payerAddress: sourcePayerAddress,
          sourceTxHash: burn.sourceTxHash,
          amountUsdc: burn.amountUsdc,
          grossAmountUsdc: working.sources.find((source) => source.id === burn.sourceId)?.grossAmountUsdc,
          destinationChain: working.destinationChain,
          destinationPayerAddress,
        },
      };
      commitActivePayment(working);
    };
    const recordReceipt = (receipt: CctpExecutionReceipt) => {
      const completedReceipts = [...working.completedReceipts, receipt];
      working = { ...working, completedReceipts, pendingBurn: null, pendingStandardCctp: undefined, outboundWithdrawalTxHash: undefined };
      if (receipt.paymentMethod === "standard") working.pendingStandardTransfer = undefined;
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
    if (working.pausedAt) {
      const resumedAt = Date.now();
      working = {
        ...working,
        pausedDurationMs: (working.pausedDurationMs || 0) + Math.max(0, resumedAt - working.pausedAt),
        pausedAt: undefined,
        progress: working.progress
          ? {
              ...working.progress,
              stage: "checking-payment",
              label: "Checking existing payment…",
              requiresWalletAuthorization: false,
              error: undefined,
            }
          : working.progress,
      };
      commitActivePayment(working);
    }
    try {
      const needsEvmProvider = useStandard || working.sources.length > 0;
      if (needsEvmProvider) {
        // Reconnect explicitly refreshes the EIP-6963 binding before recovery.
        // resolveEvmProviderContext still requires the same provider brand and
        // reviewed account before replacing a stale key in the checkpoint.
        await requestEip6963Providers();
        wallet = resolveEvmProviderContext(session, working);
        if (working.walletProviderKey !== wallet.walletProviderKey && wallet.walletProviderKey) {
          working = {
            ...working,
            walletProviderKey: wallet.walletProviderKey,
            walletProviderName: wallet.walletProviderName,
          };
          commitActivePayment(working);
        }
      }
      if (useStandard && working.pendingStandardCctp) {
        const pending = working.pendingStandardCctp;
        selectOperation(pending.sourceId);
        progress({
          stage: "checking-payment",
          label: "Checking existing payment…",
          requiresWalletAuthorization: false,
        });
        const receipt = await executeStandardEvmCctp({
          sourceChain: pending.sourceChain,
          destinationChain: pending.destinationChain,
          destinationPayerAddress: pending.destinationPayerAddress,
          sourceId: pending.sourceId,
          amountUsdc: pending.amountUsdc,
          approvedGrossAmountUsdc: pending.grossAmountUsdc,
          resumeSourceTxHash: pending.sourceTxHash,
          walletProvider: wallet.walletProvider,
          walletProviderKey: wallet.walletProviderKey,
          onProgress: progress,
        });
        recordReceipt(receipt);
      }
      if (working.pendingBurn) {
        const pending = working.pendingBurn;
        selectOperation(pending.sourceId, pending.direction === "outbound");
        const resumeStellarMintTxHash = useSpp && pending.direction === "inbound"
          && /^[0-9a-f]{64}$/i.test(working.progress?.transactionHash || "")
          ? working.progress?.transactionHash
          : undefined;
        const receipt = pending.direction === "inbound"
          ? useSpp
            ? await executeEvmToSpp({
                sourceChain: pending.sourceChain as CctpEvmChain,
                sourceId: pending.sourceId,
                amountUsdc: pending.amountUsdc,
                sourceStellarAddress: fundingIdentity!.address,
                sppRuntime: sppRuntime!,
                walletProvider: wallet.walletProvider,
                walletProviderKey: wallet.walletProviderKey,
                resumeSourceTxHash: pending.sourceTxHash,
                resumeStellarMintTxHash,
                onProgress: progress,
                onSourceBurn: sourceBurn,
              })
            : await executeEvmToConfidentialVault({
                sourceChain: pending.sourceChain as CctpEvmChain,
                sourceId: pending.sourceId,
                amountUsdc: pending.amountUsdc,
                runtime: confidentialRuntime!,
                walletProvider: wallet.walletProvider,
                walletProviderKey: wallet.walletProviderKey,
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

      if (useStandard && working.pendingStandardTransfer) {
        const pending = working.pendingStandardTransfer;
        selectOperation("merchant-settlement", true);
        const verified = await verifyCompletedStandardTransfer({
          sourceChain: pending.sourceChain,
          transactionHash: pending.sourceTxHash,
          merchantAddress: working.merchantAddress,
          amountUsdc: pending.amountUsdc,
        });
        recordReceipt({
          sourceId: pending.sourceId,
          sourceChain: pending.sourceChain,
          sourceTxHash: verified.transactionHash,
          sourceExplorerUrl: `${CCTP_EVM_TESTNET_ROUTES[pending.sourceChain].explorerTx}${verified.transactionHash}`,
          amountUsdc: verified.amountUsdc,
          feeUsdc: "0.000000",
          stage: "settled",
          paymentMethod: "standard",
        });
      }

      for (const source of working.sources) {
        const alreadyCompleted = working.completedReceipts.some((receipt) => receipt.sourceId === source.id);
        if (alreadyCompleted) continue;
        selectOperation(source.id);
        if (useStandard && source.chainId === working.destinationChain) continue;
        let reviewedSource = sourceReviewsRef.current[source.chainId];
        if (!reviewedSource) {
          progress({
            stage: "wallet-provider-binding",
            label: `Connecting to ${wallet.walletProviderName}…`,
            requiresWalletAuthorization: false,
          });
          const captured = await prepareEvmSourceAuthorizationReview({
            sourceChain: source.chainId,
            grossDebitUnits6: units6(source.grossAmountUsdc || source.amountUsdc)?.toString() || "0",
            expectedBalanceUnits6: source.balanceUnits6,
            checkAllowance: useStandard,
            walletProvider: wallet.walletProvider,
            walletProviderKey: wallet.walletProviderKey,
            expectedAccount: source.payerAddress || session.evmAddress || undefined,
          });
          reviewedSource = captured.review;
          sourceReviewsRef.current[source.chainId] = reviewedSource;
        }
        const destinationReview = destinationReviewRef.current || await prepareEvmProviderBinding({
          chain: working.destinationChain,
          walletProvider: wallet.walletProvider,
          walletProviderKey: wallet.walletProviderKey,
          expectedAccount: session.evmAddress || undefined,
        });
        destinationReviewRef.current = destinationReview;
        const destinationPayerAddress = destinationReview.payerAddress;
        if (!addressLooksValid(destinationPayerAddress)) {
          throw new Error("The reviewed destination wallet address is unavailable; no Standard CCTP leg was submitted.");
        }
        const receipt = useStandard
          ? await executeStandardEvmCctp({
              sourceChain: source.chainId,
              destinationChain: working.destinationChain,
              destinationPayerAddress,
              sourceId: source.id,
              amountUsdc: source.amountUsdc,
              approvedGrossAmountUsdc: source.grossAmountUsdc,
              approvedMaximumGrossAmountUsdc: source.utilizationCapUsdc,
              approvedBalanceUnits6: source.balanceUnits6,
              approvedFeeBps: source.feeBps,
              reviewedSource,
              walletProvider: wallet.walletProvider,
              walletProviderKey: wallet.walletProviderKey,
              onProgress: progress,
              onSourceBurn: standardSourceBurn,
            })
          : useSpp
          ? await executeEvmToSpp({
              sourceChain: source.chainId,
              sourceId: source.id,
              amountUsdc: source.amountUsdc,
              approvedGrossAmountUsdc: source.grossAmountUsdc,
              approvedMaximumGrossAmountUsdc: source.utilizationCapUsdc,
              approvedBalanceUnits6: source.balanceUnits6,
              approvedFeeBps: source.feeBps,
              reviewedSource,
              walletProvider: wallet.walletProvider,
              walletProviderKey: wallet.walletProviderKey,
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
              reviewedSource,
              walletProvider: wallet.walletProvider,
              walletProviderKey: wallet.walletProviderKey,
              runtime: confidentialRuntime!,
              onProgress: progress,
              onSourceBurn: sourceBurn,
            });
        recordReceipt(receipt);
      }

      if (useStandard && !working.completedReceipts.some((receipt) => receipt.legType === "merchant-settlement" || receipt.sourceId === "merchant-settlement")) {
        selectOperation("merchant-settlement", true);
        const destinationReview = destinationReviewRef.current || await prepareEvmProviderBinding({
          chain: working.destinationChain,
          walletProvider: wallet.walletProvider,
          walletProviderKey: wallet.walletProviderKey,
          expectedAccount: session.evmAddress || undefined,
        });
        destinationReviewRef.current = destinationReview;
        setDestinationAuthorizationReview(destinationReview);
        const receipt = await executeStandardEvmPayment({
          sourceChain: working.destinationChain,
          sourceId: "merchant-settlement",
          merchantAddress: working.merchantAddress,
          amountUsdc: working.amountUsdc,
          reviewedSource: destinationReview,
          reviewBalance: false,
          legType: "merchant-settlement",
          walletProvider: wallet.walletProvider,
          walletProviderKey: wallet.walletProviderKey,
          onProgress: progress,
        });
        recordReceipt(receipt);
      }

      if (!useStandard && !working.completedReceipts.some((receipt) => receipt.stage === "settled")) {
        selectOperation("merchant-settlement", true);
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
      setConfirmationPayment(completed);
      if (useSpp && payoutIdentity && payoutIdentity.storageKey !== "tacenda:payout-identity:v1") {
        markFreshPayoutIdentityCompleted(payoutIdentity);
      }
      setPayStep("Payment settled and destination receipt confirmed.");
      await onRefreshPortfolio?.();
    } catch (error) {
      const message = error instanceof Error ? error.message : "The payment stopped before settlement confirmation.";
      const fundsMoved = working.completedReceipts.length > 0 || Boolean(working.pendingBurn || working.pendingStandardCctp || working.pendingStandardTransfer);
      const paused = useStandard && isUserRejectedWalletError(error) && !fundsMoved;
      const failedProgress: CctpExecutionProgress = {
        ...(working.progress || { stage: "unknown", label: "Payment stopped before settlement confirmation.", requiresWalletAuthorization: false }),
        stage: paused ? "paused" : "failed",
        label: paused
          ? "Payment paused. No customer funds moved; continue or cancel this payment."
          : "Payment stopped. Confirmed stages and hashes are preserved; resume to continue without repeating them.",
        requiresWalletAuthorization: working.progress?.requiresWalletAuthorization ?? Boolean(working.outboundWithdrawalTxHash),
        error: message,
      };
      working = { ...working, progress: failedProgress, pausedAt: Date.now() };
      commitActivePayment(working);
      setPayStep(failedProgress.label);
      setPayError(paused ? null : message);
    } finally {
      paymentExecutionRef.current = false;
      setPaying(false);
    }
  };

  const startPaymentInternal = async () => {
    setPayError(null);
    const existingUnsubmittedPayment = activePayment && !activePayment.completedAt && activePaymentHasNoSubmittedStage
      ? activePayment
      : null;
    if (activePayment && !activePayment.completedAt && !existingUnsubmittedPayment) {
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
    if (paymentMethod === "private" && !privateVaultReady) {
      setPayError("Open the SPP Vault and unlock the existing primary identity before authorizing customer funding.");
      return;
    }
    if (paymentMethod === "private" && SPP_USDC_POOL_CONTRACT_ID && !currentSppSetupReady) {
      setPayError("Private payment identities are not ready. Review the preparation steps before authorizing funding.");
      return;
    }
    let freshPayoutBinding: { storageKey: string; address: string } | undefined;
    if (paymentMethod === "private" && SPP_USDC_POOL_CONTRACT_ID) {
      const binding = freshPayoutIdentityBinding();
      const bindingBelongsToExistingPayment = Boolean(
        existingUnsubmittedPayment &&
        binding &&
        existingUnsubmittedPayment.payoutIdentityStorageKey === binding.storageKey &&
        existingUnsubmittedPayment.payoutIdentityAddress === binding.address,
      );
      if (!binding || (binding.status !== "prepared" && !(binding.status === "active" && bindingBelongsToExistingPayment))) {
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
    let wallet: EvmProviderContext = { walletProviderName: "SPP payout identity" };
    if (computedSources.some((source) => isEvmSourceChain(source.chainId))) {
      try {
        wallet = resolveEvmProviderContext(session);
      } catch (error) {
        setPayError(error instanceof Error ? error.message : "Reconnect the intended EVM wallet before authorizing funding; no transaction was submitted.");
        return;
      }
    }
    for (const source of computedSources.filter((item) => isEvmSourceChain(item.chainId))) {
      const reviewedSource = sourceReviewsRef.current[source.chainId as CctpEvmChain];
      if (!reviewedSource || reviewedSource.grossDebitUnits6 !== source.amountUnits6.toString() || reviewedSource.balanceUnits6 !== source.balanceUnits6.toString()) {
        setPayError("The reviewed wallet binding no longer matches the exact source plan. Review the payment again before authorizing funding.");
        setDialogMode("review");
        return;
      }
    }
    try {
      const gas = await runGasPreflightForCurrentPlan();
      assertEvmGasSufficient(gas, "Payment plan");
    } catch (error) {
      setPayError(error instanceof Error ? error.message : "Native Testnet gas could not be revalidated; no transaction was submitted.");
      setDialogMode("review");
      return;
    }
    const planSnapshot: PaymentPlanSnapshot = {
      paymentMethod,
      sources: computedSources.map((source) => ({
          id: source.id,
          chainId: source.chainId as CctpSourceChain,
          payerAddress: isEvmSourceChain(source.chainId)
            ? sourceReviewsRef.current[source.chainId]?.payerAddress
            : undefined,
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
    let active: ActivePaymentState = {
      version: 1,
      // Recalculation/review of an unsubmitted payment keeps its durable
      // payment id and exact payout binding. It never creates a second active
      // record for the same customer journey.
      startedAt: existingUnsubmittedPayment?.startedAt || Date.now(),
      destinationChain,
      merchantAddress: merchantAddress.trim(),
      amountUsdc: checkoutAmount,
      sources: computedSources
        .filter((source) => isEvmSourceChain(source.chainId))
        .map((source) => ({
          id: source.id,
          chainId: source.chainId as CctpEvmChain,
          payerAddress: sourceReviewsRef.current[source.chainId as CctpEvmChain]?.payerAddress,
          amountUsdc: formatUnits6(source.netAmountUnits6),
          grossAmountUsdc: formatUnits6(source.amountUnits6),
          utilizationCapUsdc: formatUnits6(source.utilizationCapUnits6),
          balanceUnits6: source.balanceUnits6.toString(),
          feeBps: String(source.feeBps),
        })),
      completedReceipts: [],
      pendingBurn: null,
      paymentMethod,
      settlementMode: paymentMethod === "standard" ? "standard" : SPP_USDC_POOL_CONTRACT_ID ? "spp" : "confidential-token",
      withdrawalMode,
      ...(wallet.walletProvider || wallet.walletProviderKey
        ? {
            walletProvider: wallet.walletProvider,
            walletProviderKey: wallet.walletProviderKey,
            walletProviderName: wallet.walletProviderName,
          }
        : {}),
      planSnapshot,
      dustPreferencesSnapshot: dustPreferences,
      disabledSourceIdsSnapshot: disabledSourceIds,
      ...(freshPayoutBinding
        ? {
            payoutIdentityAddress: freshPayoutBinding.address,
            payoutIdentityStorageKey: freshPayoutBinding.storageKey,
          }
        : existingUnsubmittedPayment?.payoutIdentityStorageKey
          ? {
              payoutIdentityAddress: existingUnsubmittedPayment.payoutIdentityAddress,
              payoutIdentityStorageKey: existingUnsubmittedPayment.payoutIdentityStorageKey,
            }
        : {}),
      progress: {
        stage: "planning",
        label: "Preparing the exact funding plan…",
        requiresWalletAuthorization: false,
      },
    };
    const operationPlan = buildPaymentOperationPlan(active);
    active = {
      ...active,
      operationPlan,
      progress: {
        ...active.progress!,
        operation: operationPlan[0]
          ? { index: 1, total: operationPlan.length, ...operationPlan[0] }
          : undefined,
      },
    };
    if (activePayment?.completedAt) archiveCompletedPayment(activePayment);
    setReceipts([]);
    commitActivePayment(active);
    setDialogMode(null);
    await runPayment(active);
  };

  const startPayment = async (): Promise<void> => {
    if (startPaymentOperationRef.current || paying) return;
    startPaymentOperationRef.current = true;
    setStartingPayment(true);
    try {
      await startPaymentInternal();
    } finally {
      startPaymentOperationRef.current = false;
      setStartingPayment(false);
    }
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
    setConfirmationPayment(null);
    setActivePayment(null);
    setReceipts([]);
    setPayStep(null);
    setPayError(null);
    setPreparationError(null);
    setDialogMode(null);
    setReviewedPlanFingerprint(null);
    setAuthorizationReview({});
    sourceReviewsRef.current = {};
    setDestinationAuthorizationReview(null);
    destinationReviewRef.current = null;
    setBackupDownloaded(false);
    setBackupIntegrityVerified(hasCurrentSppSetup());
    setDestinationChain("base");
    setPaymentMethod("private");
    setWithdrawalMode(false);
    setMerchantAddress("");
    setCheckoutAmount("");
    setDisabledSourceIds(DEFAULT_DISABLED_SOURCE_IDS);
    persistPaymentDraft(null);
  };

  const handleViewCompletedReceipt = (): void => {
    setConfirmationPayment(null);
    handleNewPayment();
    onOpenActivity?.();
  };

  useEffect(() => {
    if (!newPaymentRequest || !activePayment || newPaymentRequest === lastNewPaymentRequest.current) return;
    lastNewPaymentRequest.current = newPaymentRequest;
    if (activePayment?.completedAt) handleNewPayment();
  }, [activePayment, newPaymentRequest]);

  useEffect(() => {
    if (!withdrawalRequest || withdrawalRequest === lastWithdrawalRequest.current) return;
    lastWithdrawalRequest.current = withdrawalRequest;
    setWithdrawalMode(true);
    setPaymentMethod("private");
    setMerchantAddress("");
    setCheckoutAmount("");
    setDialogMode(null);
    setPayError(null);
    setDisabledSourceIds(scannedPockets.filter((source) => source.chainId !== "stellar").map((source) => source.id));
    persistPaymentDraft(null);
  }, [scannedPockets, withdrawalRequest]);

  const activeProgress = activePayment?.progress;
  const unresolvedPayment = Boolean(activePayment && !activePayment.completedAt);
  const completedPayment = activePayment?.completedAt ? activePayment : null;
  const identityIntegrityReady = backupIntegrityVerified || currentSppSetupReady;
  const preparationComplete = privateVaultReady && (!sppEnabled || (!sppSetupNeeded && identityIntegrityReady));
  const pendingStandardSource = activePayment?.pendingStandardCctp?.sourceChain;
  const pendingBurnSource = activePayment?.pendingBurn?.sourceChain;
  const currentExternalSource = pendingStandardSource && isEvmSourceChain(pendingStandardSource)
    ? pendingStandardSource
    : pendingBurnSource && isEvmSourceChain(pendingBurnSource)
      ? pendingBurnSource
      : activePayment?.sources.find((source) => !activePayment.completedReceipts.some((receipt) => receipt.sourceId === source.id))?.chainId;
  const activeNetworkLabel = activeProgress?.stage === "standard-transfer-submitted" || activeProgress?.stage === "standard-transfer-observation"
    ? currentExternalSource ? CCTP_EVM_TESTNET_ROUTES[currentExternalSource].label : "Selected destination network"
    : activeProgress?.stage.includes("withdrawal") || activeProgress?.stage.includes("stellar") || activeProgress?.stage.includes("confidential") || activeProgress?.stage.includes("spp")
      ? "Stellar Testnet"
      : currentExternalSource ? CCTP_EVM_TESTNET_ROUTES[currentExternalSource].label : "Automatic processing";
  const activeCustomerStep = customerProgressLabel(activeProgress);
  const activePaymentIsStandard = Boolean(activePayment && (activePayment.paymentMethod === "standard" || activePayment.settlementMode === "standard"));
  const activeStatus = activeProgress?.stage === "failed"
    ? { label: "Payment needs recovery", tone: "amber" as const }
    : activeProgress?.stage === "paused" || (activePaymentIsStandard && activeProgress?.stage === "resuming")
      ? { label: "Payment paused", tone: "amber" as const }
    : activeProgress?.stage === "settled"
      ? { label: "Payment confirmed", tone: "slate" as const }
      : activeProgress?.requiresWalletAuthorization
      ? { label: activeCustomerStep, tone: "sky" as const }
      : activeProgress?.error
        ? { label: "Retrying automatically", tone: "slate" as const }
        : { label: activeCustomerStep, tone: "slate" as const };
  const recoveryActionDisabled = paying || (activePaymentIsStandard
    ? standardRecoveryCheckState !== "ready"
    : !privateVaultReady);
  const recoveryActionLabel = activePaymentIsStandard
    ? standardRecoveryCheckState === "checking"
      ? "Rechecking source chain…"
      : paying
        ? "Continuing payment…"
        : "Continue payment"
        : paying ? "Continuing payment…" : "Continue payment";
  const activePaymentHasNoSubmittedStage = Boolean(activePayment && !paymentHasSubmittedStage(activePayment));
  const recalculationRequired = Boolean(activePaymentHasNoSubmittedStage && activeProgress && (activeProgress.stage === "failed" || activeProgress.stage === "paused") && /network changed|recalculate|review the payment again|no approval or burn was submitted/i.test(activeProgress.error || ""));
  const activeElapsed = activePayment ? paymentElapsedMilliseconds(activePayment, now) : 0;

  const handleReconcileOrphanedPayment = async (): Promise<void> => {
    if (cancelBusy) return;
    setCancelBusy(true);
    setPayError(null);
    try {
      const lifecycle = readPaymentLifecycle();
      const restored = reconcilePersistedPaymentState();
      if (restored) {
        setPayError(null);
        return;
      }
      if (lifecycle.binding !== "active-payout-without-active-payment") {
        setPersistenceDiagnostics(readPaymentPersistenceDiagnostics());
        setPayError("No authoritative unfinished payment record is available to continue. Tacenda preserved the payout identity and did not create a replacement.");
        return;
      }
      const result = await reconcileOrphanedPayment();
      setOrphanReconciliation(result);
      setPersistenceDiagnostics(readPaymentPersistenceDiagnostics());
      if (result.status === "no-submission-confirmed") {
        setPayStep("Payment #2 was revalidated read-only: no funding, outstanding authorization or settlement was found. Customer cancellation is ready for confirmation.");
      } else {
        setPayError(result.message || "Payment #2 could not be safely cancelled. Its payout identity remains preserved for recovery.");
      }
    } finally {
      setCancelBusy(false);
    }
  };

  const handleResumePayment = async (): Promise<void> => {
    if (!activePayment || recoveryActionDisabled) return;
    let resumable = activePayment;
    if (activePaymentIsStandard && standardRecoveryInspection) {
      const pending = resumable.pendingStandardCctp;
      const source = pending
        ? resumable.sources.find((item) => item.id === pending.sourceId) || resumable.sources.find((item) => item.chainId === pending.sourceChain)
        : resumable.sources.find((item) => item.chainId !== resumable.destinationChain && !resumable.completedReceipts.some((receipt) => receipt.sourceId === item.id));
      if (standardRecoveryInspection.burnState === "reverted") {
        resumable = {
          ...resumable,
          pendingStandardCctp: undefined,
          progress: resumable.progress
            ? { ...resumable.progress, transactionState: "reverted", label: "The previous Standard CCTP attempt reverted before moving funds. Continue to retry the burn." }
            : resumable.progress,
        };
        commitActivePayment(resumable);
      } else if (standardRecoveryInspection.burnState === "confirmed" && !pending && source && standardRecoveryInspection.burnTxHash) {
        const destinationPayerAddress = session.evmAddress || "";
        if (!addressLooksValid(destinationPayerAddress)) {
          setPayError("The reviewed destination wallet address is unavailable; review the payment again before continuing.");
          return;
        }
        resumable = {
          ...resumable,
          pendingStandardCctp: {
            sourceChain: source.chainId,
            sourceId: source.id,
            payerAddress: source.payerAddress || session.evmAddress || undefined,
            sourceTxHash: standardRecoveryInspection.burnTxHash,
            amountUsdc: source.amountUsdc,
            grossAmountUsdc: source.grossAmountUsdc,
            destinationChain: resumable.destinationChain,
            destinationPayerAddress,
          },
        };
        commitActivePayment(resumable);
      }
    }
    await runPayment(resumable);
  };

  const finishLocalCancellation = (): void => {
    setActivePayment(null);
    setReceipts([]);
    setPayStep(null);
    setPayError(null);
    setDialogMode(null);
    setReviewedPlanFingerprint(null);
    setAuthorizationReview({});
    sourceReviewsRef.current = {};
    setDestinationAuthorizationReview(null);
    destinationReviewRef.current = null;
    setDestinationChain("base");
    setPaymentMethod("private");
    setMerchantAddress("");
    setCheckoutAmount("");
    setDisabledSourceIds(DEFAULT_DISABLED_SOURCE_IDS);
    setOrphanReconciliation(null);
    persistPaymentDraft(null);
  };
  const handleCancelPayment = (): void => {
    if (cancelBusy) return;
    setCancelConfirmOpen(true);
  };
  const confirmCancelPayment = async (): Promise<void> => {
    if (cancelBusy) return;
    setCancelBusy(true);
    setPayError(null);
    try {
      const lifecycle = readPaymentLifecycle();
      const reconciliation = activePayment && !activePayment.completedAt
        ? await reconcileActivePayment({
            paymentId: String(activePayment.startedAt),
            destinationChain: activePayment.destinationChain,
            merchantAddress: activePayment.merchantAddress,
            sources: activePayment.sources,
          })
        : orphanReconciliation?.status === "no-submission-confirmed"
          ? orphanReconciliation
          : await reconcileOrphanedPayment();
      if (reconciliation.status !== "no-submission-confirmed") {
        setOrphanReconciliation(reconciliation);
        setPayError(reconciliation.message || "The payment remains unresolved. No local cancellation was performed.");
        setCancelConfirmOpen(false);
        return;
      }
      const safeReconciliation = { status: "no-submission-confirmed" as const, checkedAt: reconciliation.checkedAt, paymentId: reconciliation.paymentId, payoutAddress: reconciliation.payoutAddress, message: reconciliation.message, evidence: reconciliation.evidence };
      const cancellation = activePayment && !activePayment.completedAt
        ? cancelPersistedPaymentIfSafe(safeReconciliation)
        : lifecycle.binding === "active-payout-without-active-payment"
          ? cancelOrphanedPaymentIfSafe(safeReconciliation)
          : { ok: false as const, reason: "The payment state changed before cancellation. Refresh payment status and try again." };
      if (!cancellation.ok) {
        setPayError(cancellation.reason);
        return;
      }
      finishLocalCancellation();
      setPayError(null);
      setPayStep("Payment cancelled and recorded in Activity. The encrypted payout identity was preserved and retired; no transaction was submitted.");
    } finally {
      setCancelBusy(false);
      setCancelConfirmOpen(false);
    }
  };
  const handleRecalculatePayment = (): void => {
    if (!activePayment || activePayment.completedAt || paymentHasSubmittedStage(activePayment)) return;
    // Recalculation is a new review of the same customer journey. Preserve
    // its durable id, payout binding and Activity visibility; only clear the
    // operation-scoped review artifacts.
    const plannedSourceIds = new Set((activePayment.planSnapshot?.sources || activePayment.sources).map((source) => source.id));
    const preservedDisabledSourceIds = scannedPockets
      .filter((source) => !plannedSourceIds.has(source.id))
      .map((source) => source.id);
    const recalculating: ActivePaymentState = {
      ...activePayment,
      pausedAt: Date.now(),
      progress: {
        ...(activePayment.progress || { stage: "paused", label: "Payment review needs a fresh read-only check.", requiresWalletAuthorization: false }),
        stage: "paused",
        label: "Payment review needs a fresh read-only check.",
        requiresWalletAuthorization: false,
        error: "The reviewed network context changed; recalculate and review the same payment again before authorizing.",
        transactionHash: undefined,
        approvalTxHash: undefined,
      },
    };
    setActivePayment(recalculating);
    persistActivePayment(recalculating);
    setReceipts([]);
    setPayStep(null);
    setPayError(null);
    setReviewedPlanFingerprint(null);
    setAuthorizationReview({});
    sourceReviewsRef.current = {};
    setDestinationAuthorizationReview(null);
    destinationReviewRef.current = null;
    persistPaymentDraft({
      version: 1,
      destinationChain,
      merchantAddress,
      checkoutAmount,
      dustPreferences,
      disabledSourceIds: preservedDisabledSourceIds,
      dialogMode: "review",
      paymentMethod,
    });
    setDisabledSourceIds(preservedDisabledSourceIds);
    setDialogMode("review");
    void Promise.resolve(onRefreshPortfolio?.()).finally(() => {
      setRecalculationReviewRequested(true);
    });
  };
  const completedSourceRows = completedPayment ? buildExecutedSourceRows(completedPayment) : [];
  const completedDebit = completedSourceRows.reduce((sum, row) => sum + BigInt(row.grossUnits6), 0n);
  const completedCctpFees = completedSourceRows.reduce((sum, row) => sum + BigInt(row.feeUnits6), 0n);
  const confirmationSourceRows = confirmationPayment ? buildExecutedSourceRows(confirmationPayment) : [];
  const confirmationCircleFees = confirmationSourceRows
    .filter((row) => row.chainId !== "stellar")
    .reduce((sum, row) => sum + BigInt(row.feeUnits6), 0n);
  const confirmationDepositFees = confirmationPayment ? units6(confirmationPayment.planSnapshot?.sppDepositFeesUsdc || "0") || 0n : 0n;
  const confirmationWithdrawalFees = confirmationPayment ? units6(confirmationPayment.planSnapshot?.sppWithdrawalFeeUsdc || "0") || 0n : 0n;
  const confirmationProtocolFees = confirmationCircleFees + confirmationDepositFees + confirmationWithdrawalFees;
  const confirmationReviewedReserve = confirmationPayment ? units6(confirmationPayment.planSnapshot?.protocolFeesUsdc || "0") || confirmationProtocolFees : confirmationProtocolFees;
  const confirmationUnusedReserve = confirmationReviewedReserve > confirmationProtocolFees ? confirmationReviewedReserve - confirmationProtocolFees : 0n;
  const confirmationFeeLabel = confirmationPayment
    ? confirmationProtocolFees > 0n
      ? `Protocol fees $${formatUnits6(confirmationProtocolFees)} USDC (Circle $${formatUnits6(confirmationCircleFees)} · SPP pool $${formatUnits6(confirmationDepositFees + confirmationWithdrawalFees)}); unused reserve $${formatUnits6(confirmationUnusedReserve)}. Native network gas was paid separately by the wallet.`
      : "No USDC protocol fee recorded; unused reserve $0.000000. Native network gas was paid separately by the wallet."
    : undefined;
  type ComputedSource = (typeof computedSources)[number];
  const isSupportedEvmSource = (source: ComputedSource): source is ComputedSource & { chainId: CctpEvmChain } => isEvmSourceChain(source.chainId);
  const authorizationForSource = (source: ComputedSource): EvmSourceAuthorizationReview | undefined => isSupportedEvmSource(source) ? authorizationReview[source.chainId] : undefined;
  const standardOffDestinationSources = paymentMethod === "standard"
    ? computedSources.filter(isSupportedEvmSource).filter((source) => source.chainId !== destinationChain)
    : [];
  const evmAuthorizationSources = computedSources.filter(isSupportedEvmSource);
  const standardWalletConfirmationCount = paymentMethod === "standard"
    ? 1 + standardOffDestinationSources.reduce((sum, source) => sum + (authorizationForSource(source)?.expectedWalletConfirmations ?? 0), 0)
    : 0;
  const selectedFundingSourceCount = filterGasEligibleSources(scannedPockets, gasEligibility)
    .filter((source) => !disabledSourceIds.includes(source.id)).length;

  const copyApprovalAmount = async (units: string): Promise<void> => {
    if (!navigator.clipboard) return;
    await navigator.clipboard.writeText(formatUnits6(BigInt(units)));
    setApprovalCopied(true);
    window.setTimeout(() => setApprovalCopied(false), 1400);
  };

  return (
    <>
      {confirmationPayment && <TransactionConfirmationModal
        open
        status="success"
        amount={confirmationPayment.amountUsdc}
        asset="USDC"
        recipient={confirmationPayment.merchantAddress}
        destination={CCTP_EVM_TESTNET_ROUTES[confirmationPayment.destinationChain].label}
        paymentType={confirmationPayment.withdrawalMode ? "Private Vault withdrawal" : confirmationPayment.paymentMethod === "standard" || confirmationPayment.settlementMode === "standard" ? "Standard Pay" : "Private Pay"}
        fee={confirmationFeeLabel}
        message="The merchant received the requested USDC and the destination receipt was verified. Your receipt has been saved in Activity."
        links={paymentTransactionDetails(confirmationPayment)}
        technicalDetails={["Confirmation is shown only after destination settlement verification completed.", "Network gas is paid by the connected EVM wallet; the application receipt does not replace the wallet's gas receipt."]}
        onViewReceipt={handleViewCompletedReceipt}
        onDone={handleNewPayment}
      />}
      {dialogMode && (
        <dialog
          ref={preparationDialogRef}
          open
          tabIndex={-1}
          aria-modal="true"
          aria-labelledby="pay-dialog-title"
          onKeyDown={(event) => { if (event.key === "Escape") setDialogMode(null); }}
          className="fixed inset-0 z-50 m-0 flex min-h-full w-full max-w-none items-center justify-center border-0 bg-black/65 p-3 outline-none backdrop-blur-[2px]"
        >
          <div className="flex max-h-[calc(100dvh-24px)] w-[calc(100vw-16px)] max-w-[1120px] min-w-0 flex-col overflow-hidden rounded-xl border border-white/[0.12] bg-[#111318] p-2.5 shadow-2xl sm:w-[75vw] lg:max-h-[calc(100dvh-32px)]">
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.08] py-2">
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-sky-300">{paymentMethod === "private" ? "Private payment" : "Standard payment"}</div>
                <h2 id="pay-dialog-title" className="mt-0.5 text-base font-semibold text-white">{dialogMode === "prepare" ? "Prepare private payment" : "Review payment"}</h2>
                <p className="mt-0.5 max-w-3xl text-xs leading-5 text-slate-400">{dialogMode === "prepare" ? "Complete the existing Vault and recovery checks before any customer funding." : "Confirm the route and exact amounts. No customer funding has been submitted."}</p>
              </div>
              <button type="button" onClick={() => setDialogMode(null)} aria-label="Close payment dialog" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white"><X className="h-4 w-4" /></button>
            </div>

            <div className="tacenda-scrollbar min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
            {dialogMode === "prepare" ? (
              <div className="space-y-2.5">
                {privateVaultReady ? <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] px-3 py-2.5"><div><div className="text-[12px] font-medium text-white">Existing Private Vault</div><div className="mt-0.5 text-[11px] text-slate-400">The verified Vault is unlocked for this payment.</div></div><span className="inline-flex items-center gap-1 text-[11px] text-emerald-300"><CircleCheck className="h-3.5 w-3.5" />Ready</span></div> : <SppVaultUnlockForm networkMode={networkMode} onAccessChange={onVaultAccessChange} onBalanceChange={onVaultBalanceChange} onUnlocked={() => { vaultUnlockResumeRef.current = true; }} compact />}
                {sppEnabled && <>
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-2.5">
                    <div><div className="text-xs font-medium text-white">Prepare private payment identities</div><div className="mt-0.5 text-[11px] text-slate-500">Reuse the funding identity and create the required fresh payout identity</div></div>
                    {payoutBindingBlocked ? <span className="inline-flex items-center gap-1 text-[11px] text-amber-200"><ShieldAlert className="h-3.5 w-3.5" />Recovery required</span> : !sppSetupNeeded ? <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300"><CircleCheck className="h-3.5 w-3.5" />Ready</span> : <button type="button" onClick={() => void handlePrepareIdentities()} disabled={!privateVaultReady || preparationBusy || sppBackupBusy} className="inline-flex min-h-[36px] items-center gap-2 rounded-md border border-sky-400/40 bg-sky-400/10 px-3 text-[11px] font-semibold text-sky-100 transition-colors hover:bg-sky-400/20 disabled:cursor-not-allowed disabled:opacity-40">{preparationBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}{preparationBusy ? "Preparing…" : "Prepare identities"}</button>}
                  </div>
                  {payoutBindingBlocked && <p role="alert" className="mt-2 text-[11px] leading-4 text-amber-100">An existing payment or active payout binding needs recovery. Tacenda will not create a replacement identity from this screen.</p>}
                  {!sppSetupNeeded && freshPayoutIdentityBinding() && <div className="rounded-lg border border-emerald-500/15 bg-emerald-500/[0.04] px-3 py-2 text-[10px] text-slate-400">Fresh payout identity bound: <span className="font-mono text-emerald-200">{shortAddress(freshPayoutIdentityBinding()!.address)}</span><span className="ml-1 text-slate-500">(independent from the reused funding identity)</span></div>}
                  <div className="rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-2.5">
                    <div className="flex items-center justify-between gap-3"><div><div className="text-xs font-medium text-white">Verify encrypted recovery records</div><div className="mt-0.5 text-[11px] text-slate-500">Local integrity and address binding are checked automatically; export is optional disaster recovery.</div></div>{identityIntegrityReady ? <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300"><CircleCheck className="h-3.5 w-3.5" />Integrity verified</span> : <span className="text-[11px] text-slate-500">Prepare identities first</span>}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-2"><button type="button" onClick={() => void handleDownloadBackup()} disabled={!privateVaultReady || sppSetupNeeded || preparationBusy || sppBackupBusy} className="inline-flex min-h-[32px] items-center gap-2 rounded-md border border-emerald-400/40 bg-emerald-400/10 px-2.5 text-[10px] font-semibold text-emerald-100 transition-colors hover:bg-emerald-400/20 disabled:cursor-not-allowed disabled:opacity-40">{backupAction === "download" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}{backupAction === "download" ? "Verifying…" : backupDownloaded ? "Backup downloaded" : "Download backup"}</button><label className="inline-flex min-h-[32px] cursor-pointer items-center gap-2 rounded-md border border-white/[0.1] px-2.5 py-1 text-[10px] font-medium text-slate-300 transition-colors hover:bg-white/[0.04] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-40">{backupAction === "restore" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}{backupAction === "restore" ? "Restoring…" : "Restore backup"}<input type="file" accept="application/json,.json" className="sr-only" disabled={!privateVaultReady || sppSetupNeeded || preparationBusy || sppBackupBusy} onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ""; if (file) void handleRestoreBackup(file); }} /></label></div>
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
              </div>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2 text-[11px] lg:grid-cols-5">
                  <div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><span className="block text-slate-500">Recipient</span><span className="mt-1 block font-mono font-semibold tabular-nums text-white">${displayAmountUnits(validTargetUnits)} USDC</span></div>
                  <div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><span className="block text-slate-500">Destination</span><span className="mt-1 block font-medium text-white">{CCTP_EVM_TESTNET_ROUTES[destinationChain].label}</span></div>
                  <div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><span className="block text-slate-500">Total source debit</span><span className="mt-1 block font-mono font-semibold tabular-nums text-white">${plannedSourceDebit.toFixed(6)} USDC</span></div>
                  <div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><span className="block text-slate-500">Fee reserve</span><span className="mt-1 block font-mono font-semibold tabular-nums text-white">${plannedProtocolFees.toFixed(6)} USDC</span></div>
                  <div className="rounded-lg bg-[#090A0D] px-3 py-2.5"><span className="block text-slate-500">Method</span><span className="mt-1 block font-medium text-white">{paymentMethod === "private" ? "Private" : "Standard"}</span></div>
                  <div className="col-span-2 rounded-lg bg-[#090A0D] px-3 py-2.5 lg:col-span-5"><span className="block text-slate-500">Recipient wallet</span><span className="mt-1 block break-all font-mono text-[10px] text-white">{merchantAddress}</span></div>
                </div>
                {payError && <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] leading-5 text-red-200">{payError}</div>}
                <div className="rounded-lg border border-white/[0.08] bg-[#090A0D] p-3">
                  <div className="mb-2 text-[11px] font-medium text-slate-300">Exact source plan</div>
                  <div className="hidden grid-cols-[1.2fr_repeat(4,minmax(0,1fr))] gap-3 border-b border-white/[0.08] pb-1.5 text-[10px] text-slate-500 lg:grid"><span>Network</span><span>Available</span><span>Contribution</span><span>Fee</span><span>Net settlement</span></div>
                  <div className="space-y-1.5">{computedSources.map((source) => <div key={source.id} className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-md border border-white/[0.06] bg-[#111318] px-2.5 py-2 text-[11px] lg:grid-cols-[1.2fr_repeat(4,minmax(0,1fr))] lg:items-center lg:rounded-none lg:border-0 lg:bg-transparent lg:px-0 lg:py-1.5"><div className="min-w-0"><span className="block truncate font-medium text-white">{source.source.label}</span><span className="block text-[10px] text-slate-500 lg:hidden">Network source</span></div><div><span className="block text-[10px] text-slate-500 lg:hidden">Available</span><span className="font-mono tabular-nums text-slate-200">${formatUnits6(source.balanceUnits6)}</span></div><div><span className="block text-[10px] text-slate-500 lg:hidden">Contribution</span><span className="font-mono tabular-nums text-slate-200">${formatUnits6(source.amountUnits6)}</span></div><div><span className="block text-[10px] text-slate-500 lg:hidden">Fee</span><span className="font-mono tabular-nums text-slate-200">${formatUnits6(source.feeUnits6)}</span></div><div><span className="block text-[10px] text-slate-500 lg:hidden">Net settlement</span><span className="font-mono tabular-nums text-slate-200">${formatUnits6(source.netAmountUnits6)}</span></div></div>)}</div>
                  <div className="mt-2 border-t border-white/[0.08] pt-2 text-[11px] text-slate-400"><div className="flex justify-between gap-3"><span>Net source settlement</span><span className="font-mono tabular-nums text-white">${plannedSettlementAmount.toFixed(6)} USDC</span></div></div>
                </div>
                {evmAuthorizationSources.length > 0 && <section className="rounded-lg border border-sky-400/25 bg-sky-400/[0.04] p-3 text-[11px] text-slate-300">
                  <div className="flex flex-wrap items-center justify-between gap-2"><div className="font-medium text-sky-100">Network authorization</div><span className="font-mono text-[10px] uppercase tracking-[0.08em]">Native gas preflight · {gasPreflight?.status || "pending"} · read-only</span></div>
                  <div className="mt-2 grid gap-2 lg:grid-cols-2">{evmAuthorizationSources.map((source) => {
                    const review = authorizationForSource(source);
                    const route = CCTP_EVM_TESTNET_ROUTES[source.chainId];
                    const gasChain = gasPreflight?.chains.find((chain) => chain.chain === source.chainId);
                    const allowanceDeferred = gasPreflight?.deferredLegs.some((leg) => leg.chain === source.chainId) || false;
                    const approvalAmount = review?.review.grossDebitUnits6 ? formatUnits6(BigInt(review.review.grossDebitUnits6)) : "—";
                    const allowanceLabel = !review ? "Not checked" : review.requiresApproval ? `${approvalAmount} USDC required` : gasPreflight?.status === "ready" ? `Sufficient (${formatUnits6(BigInt(review.allowanceUnits6))} USDC)` : "Checking allowance";
                    const confirmations = !review ? "Not checked" : source.chainId === destinationChain && paymentMethod === "standard" ? "Included in final merchant transfer" : `${review.expectedWalletConfirmations} wallet confirmations`;
                    const gasReady = gasChain?.readiness === "ready";
                    const nextGas = gasChain?.legs.find((leg) => leg.label.toLowerCase().includes(review?.requiresApproval ? "approval" : "burn"));
                    return <div key={`network-auth-${source.id}`} className="min-w-0 rounded-md border border-white/[0.08] bg-[#111318] px-3 py-2.5">
                      <div className="flex items-center justify-between gap-3"><span className="font-medium text-white">{route.label}</span><span className="font-mono text-[10px] text-slate-500">USDC source</span></div>
                      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
                        <div><span className="block text-[10px] text-slate-500">Allowance</span><span className="font-mono tabular-nums text-white">{allowanceLabel}</span></div>
                        <div><span className="block text-[10px] text-slate-500">Wallet confirmations</span><span className="text-slate-200">{confirmations}</span></div>
                        <div><span className="block text-[10px] text-slate-500">Approval gas</span><span className="font-mono tabular-nums text-slate-200">{gasChain?.readiness === "unknown" ? "Unable to verify" : gasReady ? `${formatNativeWei(gasChain.estimatedCostWei || 0n, 18)} ETH` : "Not verified"}</span></div>
                        <div><span className="block text-[10px] text-slate-500">Native reserve</span><span className="font-mono tabular-nums text-slate-200">{gasReady ? `${formatNativeWei(gasChain.bufferedCostWei || 0n, 18)} ETH` : gasChain?.readiness === "unknown" ? "Unable to verify" : "Not verified"}</span></div>
                      </div>
                      <div className={`mt-2 rounded-md px-2 py-1.5 text-[10px] ${allowanceDeferred ? "bg-sky-400/[0.08] text-sky-100" : gasReady ? "bg-emerald-400/[0.06] text-emerald-100" : "bg-white/[0.04] text-slate-400"}`}>{allowanceDeferred ? "Burn gas deferred until allowance confirmation" : gasReady ? "Burn gas estimate verified" : "Burn gas estimate not verified"}</div>
                      {review && <div className="mt-2 rounded-md border border-sky-400/15 bg-sky-400/[0.04] px-2 py-1.5 text-[10px] leading-4 text-slate-300"><div className="font-medium text-sky-100">Before wallet confirmation</div><div className="mt-1 grid gap-x-3 gap-y-1 sm:grid-cols-2"><span>Account <span className="font-mono text-white">{shortAddress(review.review.payerAddress)}</span></span><span>Step <span className="text-white">1 of {review.expectedWalletConfirmations}</span></span><span>Purpose <span className="text-white">{review.requiresApproval ? "Exact USDC approval" : "CCTP funding burn"}</span></span><span>Native fee <span className="font-mono text-white">{gasReady && nextGas ? `${formatNativeWei(nextGas.estimatedCostWei, 18)} ETH` : "Not verified"}</span></span></div><div className="mt-1 break-all">{review.requiresApproval ? `Approve ${approvalAmount} USDC to ${route.tokenMessenger}` : `Send ${approvalAmount} USDC through ${route.tokenMessenger}`}</div><div className="mt-1 text-slate-400">Wallet extensions may show a verified contract as Unknown. Never guess, round up or choose unlimited approval.</div></div>}
                      <details className="mt-2 border-t border-white/[0.08] pt-2 text-[10px] text-slate-500"><summary className="cursor-pointer text-slate-400">Technical details</summary><div className="mt-1 space-y-1 break-words font-mono"><div>TokenMessenger: {route.tokenMessenger}</div>{review?.requiresApproval && <><div>Bound approval: {approvalAmount} USDC</div><button type="button" onClick={() => void copyApprovalAmount(review.review.grossDebitUnits6)} className="min-h-[30px] rounded-md border border-sky-400/30 px-2 py-1 text-[10px] font-sans font-semibold text-sky-100 hover:bg-sky-400/10">{approvalCopied ? "Copied exact amount" : "Copy exact approval amount"}</button></>}{gasChain && <div>Raw gas: {gasChain.estimatedCostWei?.toString() || "0"} wei · reserve: {gasChain.bufferedCostWei?.toString() || "0"} wei</div>}{gasChain?.reason && <div>{gasChain.reason}</div>}</div></details>
                    </div>;
                  })}</div>
                  {gasPreflight?.deferredLegs.length ? <div className="mt-2 rounded-md border border-sky-400/20 bg-sky-400/[0.05] px-2.5 py-2 text-sky-100"><div className="font-medium">Burn gas estimate deferred until allowance confirmation</div><p className="mt-1 leading-4 text-slate-300">Tacenda rereads the allowance and performs a fresh burn gas estimate after approval confirmation, before requesting burn authorization.</p></div> : null}
                  <p className="mt-2 leading-5 text-slate-400">The reserve includes a 20% buffer over execution plus Base L1 data fees where applicable. Tacenda checks again immediately before authorization. Never approve unlimited USDC.</p>
                </section>}
                {paymentMethod === "standard" ? <p className="rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-2 text-[11px] leading-5 text-slate-400">Total expected: <span className="font-semibold text-white">{standardWalletConfirmationCount} wallet confirmations</span>. Network gas is paid separately in native ETH and is not part of the USDC amount.</p> : computedSources.every((source) => source.chainId === "stellar") ? <p className="rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-2 text-[11px] leading-5 text-slate-400">The prepared Vault will authorize the SPP withdrawal to the fresh payout identity. No external funding or new SPP deposit is required.</p> : <p className="rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-2 text-[11px] leading-5 text-slate-400">External source deposits use the prepared funding identity, then the Vault authorizes withdrawal to the fresh payout identity.</p>}
                {paymentMethod === "standard" && standardOffDestinationSources.some((source) => authorizationForSource(source) && !authorizationForSource(source)?.requiresApproval) && <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] px-3 py-2 text-[11px] leading-5 text-emerald-100">Existing allowance is sufficient for the displayed CCTP amount on at least one source; Tacenda will not request a duplicate approval.</p>}
                <p className="text-[11px] leading-5 text-slate-400">This review only prepares the authorization boundary. Customer funding starts only when you choose the button below.</p>
              </div>
            )}
            </div>
            <div className="sticky bottom-0 shrink-0 border-t border-white/[0.08] bg-[#111318] py-2">
              {dialogMode === "prepare" ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] text-slate-500">Preparation never submits customer USDC</span>
                  <button type="button" onClick={() => void handleConfirmReadiness()} disabled={!preparationComplete || preparationBusy || sppBackupBusy || readinessBusy || reviewBusy} className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-sky-500 px-3.5 text-[11px] font-semibold text-slate-950 transition-colors hover:bg-sky-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40">
                    {readinessBusy || reviewBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    {readinessBusy || reviewBusy ? "Checking readiness…" : "Confirm readiness"}
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button type="button" onClick={() => setDialogMode(null)} disabled={startingPayment || paying} className="min-h-[40px] rounded-lg border border-white/[0.1] px-3.5 text-[11px] font-semibold text-slate-300 transition-colors hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-40 lg:min-h-[36px]">Back to edit</button>
                  <button type="button" onClick={() => void startPayment()} disabled={startingPayment || paying} className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-sky-500 px-3.5 text-[11px] font-semibold text-slate-950 transition-colors hover:bg-sky-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 lg:min-h-[36px]">
                    {startingPayment || paying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
                    {startingPayment && !paying ? "Preparing payment…" : paying ? "Processing payment…" : "Start payment"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </dialog>
      )}

      <div className="min-w-0 space-y-3">
        {payoutBindingBlocked && !unresolvedPayment && <section className="rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-3" role="status" aria-live="polite" data-testid="payment-recovery-card"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2 text-xs font-semibold text-amber-100"><ShieldAlert className="h-3.5 w-3.5" />Payment recovery required</div><p className="mt-1.5 max-w-2xl text-[11px] leading-5 text-amber-100/75">Tacenda found a payout identity but no authoritative unfinished payment record in this browser origin. It will revalidate the recorded Payment #2 identity against the source chains, Stellar and the intended merchant before offering cancellation. No replacement identity or transaction will be created.</p></div><span className="font-mono text-[10px] text-slate-400">{persistenceDiagnostics?.binding || "reconciling"}</span></div><div className="mt-2 grid gap-x-4 gap-y-1.5 text-[11px] text-slate-300 sm:grid-cols-3"><span>Saved payment <strong className="font-mono font-medium text-white">{persistenceDiagnostics?.active.paymentId || "1798760188181"}</strong></span><span>Payout identity <strong className="font-mono font-medium text-white">{persistenceDiagnostics?.payout.addressHint || "not available"}</strong></span><span>Activity record <strong className="font-medium text-white">{persistenceDiagnostics?.activityRecordVisible ? "Visible" : "Not visible"}</strong></span></div>{orphanReconciliation?.message && <p className={`mt-2 text-[11px] leading-5 ${orphanReconciliation.status === "no-submission-confirmed" ? "text-emerald-200" : "text-amber-200"}`} role="status">{orphanReconciliation.message}</p>}<div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => void handleReconcileOrphanedPayment()} disabled={!paymentPersistenceReady || cancelBusy} className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-500 px-3.5 text-[11px] font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50">{cancelBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}{cancelBusy ? "Checking read-only state…" : "Reconcile payment record"}</button>{orphanReconciliation?.status === "no-submission-confirmed" && <button type="button" onClick={handleCancelPayment} disabled={cancelBusy} className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-amber-300/40 px-3.5 text-[11px] font-semibold text-amber-100 transition hover:bg-amber-300/10 disabled:cursor-not-allowed disabled:opacity-50">Cancel payment</button>}<button type="button" onClick={onOpenActivity} className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/[0.12] px-3.5 text-[11px] font-semibold text-slate-300 transition hover:bg-white/[0.05]">Open Activity</button></div></section>}

        <div className="grid min-w-0 gap-3 lg:grid-cols-[3fr_2fr]">
        <form onSubmit={(event) => { event.preventDefault(); handleReviewPayment(); }} className={`${unresolvedPayment ? "hidden" : "space-y-1.5 rounded-xl border border-sky-500/25 bg-[#111318] p-2.5"} min-w-0 lg:col-span-1`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><div className="text-[10px] font-medium text-sky-300">{withdrawalMode ? "Private Vault withdrawal" : "Pay"}</div><h2 className="mt-0.5 text-base font-semibold tracking-tight text-white">{withdrawalMode ? "Withdraw from your Private Vault" : "Pay a merchant from your real balances"}</h2><p className="mt-0.5 text-[11px] leading-4 text-slate-400">{withdrawalMode ? "Move your own private USDC to a destination wallet. The existing private settlement engine remains the authorization boundary." : "Choose how the payment is delivered, then review the exact route before authorization."}</p></div>
            {!withdrawalMode && !session.connected && <button type="button" onClick={onOpenWalletPicker} className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 text-xs font-semibold text-sky-200 lg:min-h-[32px]"><Wallet className="h-3.5 w-3.5" />Connect wallet</button>}
          </div>

          {!withdrawalMode && session.evmAddress && <div className="rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-1.5 text-[11px] text-slate-400"><div className="flex min-h-[30px] items-center justify-between gap-2"><span className="min-w-0 truncate font-medium text-slate-300"><Wallet className="mr-1.5 inline-block h-3.5 w-3.5 align-text-bottom text-sky-400" />External funding wallet <span className="text-slate-500">(EVM)</span> <span className="ml-1 font-mono text-[10px] text-slate-200" title={session.evmAddress}>{shortAddress(session.evmAddress)}</span></span><button type="button" onClick={() => void copyFundingWallet()} className="shrink-0 rounded-md border border-white/[0.1] px-2.5 py-1.5 text-[10px] font-semibold text-slate-200 transition-colors hover:bg-white/[0.05]">{walletCopied ? "Copied" : "Copy full address"}</button></div><details className="border-t border-white/[0.06] pt-1"><summary className="cursor-pointer text-[10px] text-sky-300">Inspect address and privacy boundary</summary><p className="mt-1 text-[10px] text-slate-500">This is the connected EVM funding wallet. It is separate from the app-managed Stellar funding and payout identities.</p><code className="mt-1 block break-all rounded bg-[#111318] p-1.5 font-mono text-[10px] text-slate-300">{session.evmAddress}</code></details></div>}

          {withdrawalMode ? <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/[0.05] p-2 text-[11px] leading-4 text-emerald-100">Private Vault withdrawal is selected. Only the synchronized Vault balance can fund this request; no external wallet balance is used.</div> : <fieldset className="rounded-lg border border-white/[0.08] bg-[#090A0D] p-2"><legend className="px-1 text-[10px] font-medium text-slate-300">Settlement mode</legend><div className="grid gap-1.5 sm:grid-cols-2"><button type="button" aria-pressed={paymentMethod === "private"} onClick={() => setPaymentMethod("private")} className={`rounded-lg border px-2 py-1.5 text-left transition-colors ${paymentMethod === "private" ? "border-sky-400/50 bg-sky-400/[0.08]" : "border-white/[0.08] bg-[#111318] hover:border-white/[0.2]"}`}><span className="block text-[11px] font-semibold text-white">Private</span><span className="mt-0.5 block text-[10px] leading-4 text-slate-400">Pay without directly exposing your primary wallet to the recipient.</span></button><button type="button" aria-pressed={paymentMethod === "standard"} onClick={() => setPaymentMethod("standard")} className={`rounded-lg border px-2 py-1.5 text-left transition-colors ${paymentMethod === "standard" ? "border-sky-400/50 bg-sky-400/[0.08]" : "border-white/[0.08] bg-[#111318] hover:border-white/[0.2]"}`}><span className="block text-[11px] font-semibold text-white">Standard</span><span className="mt-0.5 block text-[10px] leading-4 text-slate-400">Make a regular payment without added privacy protection.</span></button></div>{paymentMethod === "standard" && <p className="mt-1.5 text-[10px] leading-4 text-slate-500">Standard mode uses supported external wallet balances and pays network gas separately.</p>}</fieldset>}

          <div className="grid gap-1.5 sm:grid-cols-2">
            <div><label htmlFor="merchant-destination" className="mb-1 block text-[10px] font-medium text-slate-400">Destination network</label><select id="merchant-destination" value={destinationChain} onChange={(event) => setDestinationChain(event.target.value as DestinationChain)} className="min-h-[40px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 text-[11px] font-medium text-white outline-none focus:border-sky-500/60 lg:min-h-[32px]">{DESTINATIONS.map((chain) => <option key={chain} value={chain}>{CCTP_EVM_TESTNET_ROUTES[chain].label}</option>)}</select></div>
            <div><label htmlFor="merchant-amount" className="mb-1 block text-[10px] font-medium text-slate-400">{withdrawalMode ? "Withdrawal amount (USDC)" : "Recipient amount (USDC)"}</label><input id="merchant-amount" type="text" inputMode="decimal" value={checkoutAmount} onChange={(event) => setCheckoutAmount(event.target.value)} placeholder="0.00" aria-invalid={checkoutAmount.length > 0 && validTargetUnits === null ? true : undefined} className="min-h-[40px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-1.5 font-mono text-sm font-semibold tabular-nums text-white outline-none focus:border-sky-500/60 lg:min-h-[32px]" />{checkoutAmount.length > 0 && validTargetUnits === null && <p className="mt-1 text-[10px] text-slate-500">Enter a positive USDC amount with up to 6 decimals.</p>}</div>
            <div className="sm:col-span-2"><label htmlFor="merchant-address" className="mb-1 block text-[10px] font-medium text-slate-400">{withdrawalMode ? "Destination wallet address" : "Recipient wallet address"}</label><input id="merchant-address" value={merchantAddress} onChange={(event) => setMerchantAddress(event.target.value)} placeholder={`${CCTP_EVM_TESTNET_ROUTES[destinationChain].label} recipient 0x…`} className="min-h-[40px] w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-1.5 font-mono text-[11px] text-white outline-none focus:border-sky-500/60 lg:min-h-[32px]" /><p className="mt-1 text-[10px] text-slate-500">Used exactly as entered; never replaced with the connected wallet.</p></div>
          </div>

          <section className="rounded-lg border border-white/[0.08] bg-[#090A0D] p-2">
            <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 text-[11px] font-medium text-slate-300"><Layers className="h-3.5 w-3.5 text-sky-400" />Funding sources</div><span className="text-[10px] text-slate-500">Select the sources to use</span></div>
            {scannedPockets.length === 0 ? <p className="mt-2 text-xs text-slate-500">Connect a live wallet and refresh balances to discover executable USDC sources.</p> : <div className="mt-1.5 space-y-1">{scannedPockets.map((source) => {
              const lockedVault = source.id === "stellar-vault" && source.balanceKnown === false;
              const excludedByMode = paymentMethod === "standard" && source.chainId === "stellar";
              const excludedByWithdrawal = withdrawalMode && source.chainId !== "stellar";
              const disabled = disabledSourceIds.includes(source.id) || lockedVault || excludedByMode || excludedByWithdrawal;
              const plan = computedSources.find((item) => item.id === source.id);
              const finality = quotes.sourceFinality[String(source.chainId)];
              return <button key={source.id} type="button" aria-pressed={!disabled} onClick={() => lockedVault && paymentMethod === "private" ? (setPreparationError(null), setDialogMode("prepare")) : excludedByMode || excludedByWithdrawal ? undefined : setDisabledSourceIds((current) => current.includes(source.id) ? current.filter((id) => id !== source.id) : [...current, source.id])} className={`flex min-h-[40px] w-full items-center gap-2 rounded-lg border px-2.5 py-1 text-left transition-colors active:scale-[0.98] lg:min-h-[32px] ${disabled ? "border-white/[0.05] bg-[#111318] opacity-70" : "border-sky-500/20 bg-sky-500/[0.04] hover:border-sky-500/45"}`}><ChainTokenBadge chainId={source.chainId ?? source.id} chainName={source.chain} symbol="USDC" /><span className="min-w-0 flex-1"><span className="block truncate text-[11px] font-medium text-white">{source.label}</span><span className="block truncate font-mono text-[10px] tabular-nums text-slate-400">{lockedVault ? "Locked — unlock Vault to read available balance" : excludedByWithdrawal ? "Not used for Vault withdrawal" : excludedByMode ? "Not used in Standard mode" : `Available $${pocketBalanceDisplay(source)}${plan ? ` · plan $${formatUnits6(plan.amountUnits6)}` : " · no contribution"}${finality ? ` · ${finality === 1000 ? "Fast" : "Standard"}` : ""}`}</span></span>{lockedVault ? <span className="shrink-0 rounded-md border border-sky-400/30 px-2 py-1 text-[10px] font-semibold text-sky-200">Unlock Vault</span> : excludedByMode || excludedByWithdrawal ? <span className="text-[10px] text-slate-500">Excluded</span> : disabled ? <span className="text-[10px] text-slate-500">Excluded</span> : <Check className="h-4 w-4 shrink-0 text-sky-300" />}</button>;
            })}</div>}
            {gasBlockedSources.length > 0 && <div className="mt-3 rounded-md border border-amber-500/25 bg-amber-500/[0.05] px-3 py-2 text-[10px] leading-4 text-amber-100"><div className="font-medium">{hasUnknownGasBlock ? "Network gas could not be verified" : "Insufficient network gas"}</div>{Array.from(new Set(gasBlockedSources.map((source) => String(source.chainId)))).map((chain) => { const eligibility = gasEligibility[chain as CctpEvmChain]; return <div key={chain} className="mt-1 flex items-center justify-between gap-3"><span>{isEvmSourceChain(chain) ? CCTP_EVM_TESTNET_ROUTES[chain].label : chain}</span><span className="text-right text-amber-200">{eligibility?.status === "unknown" ? "Retry required" : "Insufficient native ETH"}</span></div>; })}<div className="mt-1 text-amber-100/70">{hasUnknownGasBlock ? "No authorization was requested. Retry the network gas check to restore this source when the read-only check succeeds." : "The source remains excluded until it has enough native gas. Your utilization ceiling and authorized debit are not increased silently."}</div>{hasUnknownGasBlock && <><button type="button" onClick={handleRetryGasCheck} disabled={reviewBusy || retryGasBusy} className="mt-2 inline-flex min-h-[34px] items-center gap-2 rounded-md border border-amber-300/40 px-2.5 py-1.5 text-[10px] font-semibold text-amber-100 hover:bg-amber-300/10 disabled:cursor-not-allowed disabled:opacity-50">{retryGasBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}{retryGasBusy ? "Checking gas…" : "Retry gas check"}</button><details className="mt-2 border-t border-amber-500/20 pt-2 text-slate-400"><summary className="cursor-pointer">Technical details</summary><div className="mt-1 space-y-1 font-mono">{Array.from(new Set(gasBlockedSources.map((source) => String(source.chainId)))).map((chain) => <div key={chain}>{CCTP_EVM_TESTNET_ROUTES[chain as CctpEvmChain]?.label || chain}: {gasEligibility[chain as CctpEvmChain]?.reason || "Gas check failed."}</div>)}</div></details></>}</div>}
            <details className="group mt-3 border-t border-white/[0.08] pt-3"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[11px] font-medium text-slate-300"><span>Funding preferences</span><span className="flex items-center gap-2 text-[10px] text-slate-500"><span>{dustPreferences.fundingPriority === "smallest" ? "Smallest first" : "Largest first"} · {dustPreferences.utilizationPercent}% ceiling · {dustPreferences.adaptiveIncrease ? "Adaptive on" : "Adaptive off"}</span><ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" /></span></summary><div className="mt-3 grid gap-2 sm:grid-cols-2"><label className={selectedFundingSourceCount > 1 ? "text-[11px] text-slate-400" : "text-[11px] text-slate-600"}>Funding priority<select value={dustPreferences.fundingPriority} disabled={selectedFundingSourceCount <= 1} onChange={(event) => setDustPreferences((current) => ({ ...current, fundingPriority: event.target.value as FundingPriority }))} aria-label="Funding priority" className="mt-1.5 min-h-[38px] w-full rounded-md border border-white/[0.1] bg-[#111318] px-2.5 text-[11px] text-slate-300 outline-none focus:border-sky-500/60"><option value="smallest">Smallest balances first</option><option value="largest">Largest balances first</option></select></label><label className="text-[11px] text-slate-400">Utilization ceiling<select id="dust-utilization" value={dustPreferences.utilizationPercent} onChange={(event) => setDustPreferences((current) => ({ ...current, utilizationPercent: Number(event.target.value) }))} className="mt-1.5 min-h-[38px] w-full rounded-md border border-white/[0.1] bg-[#111318] px-2.5 text-[11px] text-slate-300 outline-none focus:border-sky-500/60">{[5, 25, 50, 75, 100].map((percent) => <option key={percent} value={percent}>{percent}% of each source</option>)}</select></label><label className="flex items-start gap-2 text-[11px] text-slate-400 sm:col-span-2"><input type="checkbox" checked={dustPreferences.adaptiveIncrease} onChange={(event) => setDustPreferences((current) => ({ ...current, adaptiveIncrease: event.target.checked }))} className="mt-0.5 accent-sky-400" /><span>Adaptive increase in 5-point steps when the strict ceiling cannot cover the requested amount</span></label>{effectiveUtilizationPercent > dustPreferences.utilizationPercent && <p className="text-[10px] text-amber-300 sm:col-span-2">Planner raised utilization to {effectiveUtilizationPercent}% to cover the requested amount.</p>}</div></details>
            <div className="mt-3 border-t border-white/[0.08] pt-2 text-[11px]">{quoteLoading ? <span className="text-slate-500">{validTargetUnits === null ? "Enter an amount to request a live route quote." : "Loading current route information…"}</span> : validTargetUnits === null ? <span className="text-slate-500">Enter a positive USDC amount to continue.</span> : paymentMethod === "standard" && !standardPlanReady ? <span className="inline-flex items-center gap-1.5 text-amber-300"><ShieldAlert className="h-3.5 w-3.5" />Standard settlement requires at least one selected EVM USDC source.</span> : destinationBps === null ? <span className="inline-flex items-center gap-1.5 text-amber-300"><ShieldAlert className="h-3.5 w-3.5" />{quotes.error || "A live CCTP fee quote is required before review."}</span> : <span className="text-emerald-300">{paymentMethod === "standard" ? "Standard settlement ready for review." : "Live Circle fee quote ready for review."}</span>}</div>
          </section>

          {unresolvedPayment && activePayment && <section role="status" aria-live="polite" className="rounded-lg border border-amber-500/30 bg-amber-500/[0.06] p-3 text-xs"><div className="flex flex-wrap items-center justify-between gap-2"><div><div className="font-semibold text-amber-100">{activeStatus.label}</div><div className="mt-0.5 text-[11px] text-amber-100/70">{activePayment.merchantAddress} · {CCTP_EVM_TESTNET_ROUTES[activePayment.destinationChain].label}</div></div><span className="font-mono tabular-nums text-[11px] text-slate-300">Elapsed {formatElapsed(activeElapsed)}</span></div><div className="mt-3 grid gap-x-4 gap-y-1.5 sm:grid-cols-2 text-[11px] text-slate-300"><span>Current operation <strong className="font-medium text-white">{customerProgressLabel(activeProgress)}</strong></span><span>Authorization <strong className="font-medium text-white">{activeProgress?.requiresWalletAuthorization ? "Action required in wallet" : "No customer action pending"}</strong></span><span>Cross-chain status <strong className="font-medium text-white">{customerAttestationLabel(activeProgress?.attestationStatus)}</strong></span><span>Last successful check <strong className="font-medium text-white">{formatCheckTime(activeProgress?.lastSuccessfulCheckAt)}</strong></span></div><AuthorizationContextPanel context={activeProgress?.authorizationContext} />{activeProgress?.estimate && <p className="mt-2 text-[11px] text-slate-300">Circle average for this source route: {activeProgress.estimate}; this is an estimate, not a guarantee.</p>}{activeProgress?.error && <p className="mt-1 text-[11px] text-amber-200">{activeProgress.error}</p>}<details className="group mt-3 border-t border-amber-500/20 pt-2"><summary className="cursor-pointer text-[11px] font-medium text-amber-100">Transaction details ({paymentTransactionDetails(activePayment).length})</summary><div className="mt-2 space-y-1.5 font-mono text-[10px] text-slate-300">{paymentTransactionDetails(activePayment).map((detail) => detail.url ? <a key={`${detail.label}-${detail.hash}`} href={detail.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 hover:text-white"><span>{detail.label}</span><span className="truncate">{detail.hash}</span><ExternalLink className="h-3 w-3 shrink-0" /></a> : <div key={`${detail.label}-${detail.hash}`} className="flex items-center justify-between gap-2"><span className="font-sans text-slate-400">{detail.label}</span><span className="truncate">{detail.hash}</span></div>)}</div></details>{recalculationRequired ? <button type="button" onClick={handleRecalculatePayment} className="mt-3 min-h-[40px] rounded-lg bg-sky-500 px-3 text-[11px] font-semibold text-slate-950 hover:bg-sky-400">Recalculate and review</button> : <button type="button" onClick={() => void handleResumePayment()} disabled={recoveryActionDisabled} className="mt-3 min-h-[40px] rounded-lg border border-sky-400/40 bg-sky-400/10 px-3 text-[11px] font-semibold text-sky-100 transition-colors hover:bg-sky-400/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50">{recoveryActionLabel}</button>}{readPaymentLifecycle().recovery.canCancel && <><button type="button" onClick={handleCancelPayment} disabled={paying || cancelBusy} className="ml-2 mt-3 min-h-[40px] rounded-lg border border-white/[0.12] px-3 text-[11px] font-semibold text-slate-300 transition-colors hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-50">Cancel payment</button>{standardRecoveryCheckError && activePaymentIsStandard && <p className="mt-2 text-[11px] text-amber-200">{standardRecoveryCheckError}</p>}</>}</section>}


          {payError && <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs leading-5 text-red-200">{payError}</div>}
          <button type="submit" disabled={paying || reviewBusy || readinessBusy || retryGasBusy || unresolvedPayment || validTargetUnits === null} className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 lg:min-h-[36px]">{reviewBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}{unresolvedPayment ? "Resume active payment below" : reviewBusy ? "Checking live wallet authorizations…" : "Review payment"}</button>
        </form>

        {cancelConfirmOpen && <div className="rounded-xl border border-amber-400/30 bg-amber-500/[0.08] p-3" role="dialog" aria-modal="true" aria-labelledby="cancel-payment-title"><div className="flex items-start gap-2"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" /><div><h2 id="cancel-payment-title" className="text-xs font-semibold text-amber-100">Confirm cancellation</h2><p className="mt-1 text-[11px] leading-5 text-amber-100/80">Tacenda will run a read-only source-chain/Stellar reconciliation first. If no funding or outstanding authorization is found, it will retire this payout identity, clear temporary payment inputs and record a cancellation in Activity. No wallet authorization or transaction will occur.</p></div></div><div className="mt-3 flex flex-wrap justify-end gap-2"><button type="button" onClick={() => setCancelConfirmOpen(false)} disabled={cancelBusy} className="min-h-[38px] rounded-lg border border-white/[0.12] px-3 text-[11px] font-semibold text-slate-300 hover:bg-white/[0.05] disabled:opacity-50">Keep payment</button><button type="button" onClick={() => void confirmCancelPayment()} disabled={cancelBusy} className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-amber-300 px-3 text-[11px] font-semibold text-slate-950 hover:bg-amber-200 disabled:opacity-50">{cancelBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{cancelBusy ? "Reconciling…" : "Confirm cancel payment"}</button></div></div>}

        {unresolvedPayment && activePayment && <section role="status" aria-live="polite" className={`space-y-3 rounded-xl border p-3 lg:col-span-1 ${activeStatus.tone === "amber" ? "border-amber-500/[0.3] bg-amber-500/[0.06]" : activeStatus.tone === "sky" ? "border-sky-500/25 bg-sky-500/[0.05]" : "border-white/[0.08] bg-[#111318]"}`}><div className="flex flex-wrap items-center justify-between gap-2"><div><div className={`font-semibold ${activeStatus.tone === "amber" ? "text-amber-100" : activeStatus.tone === "sky" ? "text-sky-100" : "text-white"}`}>{activeStatus.label}</div><div className="mt-0.5 text-[11px] text-slate-400">{activePayment.merchantAddress} · {CCTP_EVM_TESTNET_ROUTES[activePayment.destinationChain].label}</div></div><span className="font-mono tabular-nums text-[11px] text-slate-400">Elapsed {formatElapsed(activeElapsed)}</span></div><PaymentProgressIndicator payment={activePayment} progress={activeProgress || null} /><div className="grid gap-x-4 gap-y-1.5 text-[11px] text-slate-300 sm:grid-cols-2"><span>Current operation <strong className="font-medium text-white">{customerProgressLabel(activeProgress)}</strong></span><span>Authorization <strong className="font-medium text-white">{activeProgress?.requiresWalletAuthorization ? "Action required in wallet" : "No customer action pending"}</strong></span><span>Cross-chain status <strong className="font-medium text-white">{customerAttestationLabel(activeProgress?.attestationStatus)}</strong></span><span>Last successful check <strong className="font-medium text-white">{formatCheckTime(activeProgress?.lastSuccessfulCheckAt)}</strong></span></div><AuthorizationContextPanel context={activeProgress?.authorizationContext} />{activeProgress?.estimate && <p className="text-[11px] text-slate-300">Circle average for this source route: {activeProgress.estimate}; this is an estimate, not a guarantee.</p>}{activeProgress?.error && <p className={`text-[11px] ${activeProgress.stage === "failed" ? "text-amber-200" : "text-slate-400"}`}>{activeProgress.error}</p>}<details className="border-t border-white/[0.08] pt-2"><summary className="cursor-pointer text-[11px] font-medium text-slate-300">Transaction details ({paymentTransactionDetails(activePayment).length})</summary><div className="mt-2 space-y-1.5 font-mono text-[10px] text-slate-300">{paymentTransactionDetails(activePayment).map((detail) => detail.url ? <a key={`${detail.label}-${detail.hash}`} href={detail.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 hover:text-white"><span>{detail.label}</span><span className="truncate">{detail.hash}</span><ExternalLink className="h-3 w-3 shrink-0" /></a> : <div key={`${detail.label}-${detail.hash}`} className="flex items-center justify-between gap-2"><span className="font-sans text-slate-400">{detail.label}</span><span className="truncate">{detail.hash}</span></div>)}</div></details>{activeStatus.tone === "amber" || activeStatus.tone === "sky" ? <>{recalculationRequired ? <button type="button" onClick={handleRecalculatePayment} className="min-h-[40px] rounded-lg bg-sky-500 px-3 text-[11px] font-semibold text-slate-950 hover:bg-sky-400">Recalculate and review</button> : <button type="button" onClick={() => void handleResumePayment()} disabled={recoveryActionDisabled} className="min-h-[40px] rounded-lg border border-sky-400/40 bg-sky-400/10 px-3 text-[11px] font-semibold text-sky-100 transition-colors hover:bg-sky-400/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50">{recoveryActionLabel}</button>}{(activeProgress?.stage === "paused" || activeProgress?.stage === "failed") && readPaymentLifecycle().recovery.canCancel && <><button type="button" onClick={handleCancelPayment} disabled={paying} className="ml-2 min-h-[40px] rounded-lg border border-white/[0.12] px-3 text-[11px] font-semibold text-slate-300 transition-colors hover:bg-white/[0.05] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50">Cancel payment</button>{standardRecoveryCheckError && activePaymentIsStandard && <p className="mt-2 text-[11px] text-amber-200">{standardRecoveryCheckError}</p>}</>}</> : <p className="text-[11px] text-slate-500">No customer action is required while this stage is waiting or relaying automatically.</p>}</section>}




        <aside className="min-w-0 space-y-2 lg:col-span-1">
          {!withdrawalMode && <ConnectedWalletAssets
            session={session}
            onConnect={onOpenWalletPicker}
            onAddWallet={onSwitchWallet || onOpenWalletPicker}
            onSwitch={onSwitchWallet || onOpenWalletPicker}
            onDisconnect={onDisconnectWallet || (() => undefined)}
            onDisconnectStellar={onDisconnectStellar}
            onDisconnectEvm={onDisconnectEvm}
            onRefuel={() => onOpenGasStation?.("0")}
            gasPreflight={gasPreflight}
            hasSessionDeductions={hasSessionDeductions}
            onResetDemoDeductions={onResetDemoDeductions}
          />}
          {!unresolvedPayment && validTargetUnits !== null && addressLooksValid(merchantAddress) && (computedSources.length === 0 || !enoughBalance || gasBlockedSources.length > 0 ? <section className="rounded-xl border border-amber-500/25 bg-amber-500/[0.04] p-4"><div className="flex items-center gap-2 text-sm font-semibold text-amber-100"><ShieldAlert className="h-4 w-4 text-amber-300" />Payment estimate unavailable</div><p className="mt-2 text-xs leading-5 text-slate-400">Tacenda could not establish an executable source plan yet. Verify the funding source and network gas before authorization.</p></section> : <section className="rounded-xl border border-white/[0.08] bg-[#111318] p-4"><div className="flex items-center gap-2 text-sm font-semibold text-white"><ShieldCheck className="h-4 w-4 text-emerald-400" />Payment estimate</div><div className="mt-3 space-y-2 text-xs text-slate-400"><div className="flex justify-between gap-3"><span>Recipient amount</span><span className="font-mono tabular-nums text-white">${displayAmountUnits(validTargetUnits)} USDC</span></div><div className="flex justify-between gap-3"><span>Destination</span><span className="text-right text-slate-200">{CCTP_EVM_TESTNET_ROUTES[destinationChain].label}</span></div><div className="flex justify-between gap-3"><span>Estimated source debit</span><span className="font-mono tabular-nums text-white">${plannedSourceDebit.toFixed(6)} USDC</span></div><div className="flex justify-between gap-3"><span>Estimated fee reserve</span><span className="font-mono tabular-nums text-white">${plannedProtocolFees.toFixed(6)} USDC</span></div></div><p className="mt-3 text-[10px] leading-4 text-slate-500">Exact allocation and authorization details appear only in Review.</p></section>)}
        </aside>
      </div>
      </div>
    </>
  );
}
