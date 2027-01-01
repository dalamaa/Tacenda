"use client";

import { readPaymentLifecycle } from "@/lib/paymentLifecycle";

const ACTIVE_PAYMENT_STORAGE_KEY = "tacenda:cctp:active-payment:v1";
const PAYMENT_DRAFT_STORAGE_KEY = "tacenda:pay-privately:draft:v1";
const FRESH_PAYOUT_IDENTITY_META_KEY = "tacenda:spp-fresh-payout-meta:v1";
const FRESH_PAYOUT_IDENTITY_PREFIX = "tacenda:spp-fresh-payout:v1:";

type SafeRecord = Record<string, unknown>;

export type PaymentBindingStatus =
  | "no-active-payment"
  | "matches-active-payment"
  | "active-payment-mismatch"
  | "active-payout-without-active-payment"
  | "invalid-persisted-state";

export type DraftRelation = "no-draft" | "matches-active-fields" | "differs-from-active" | "cannot-link-draft";

export interface PaymentPersistenceDiagnostics {
  active: {
    present: boolean;
    valid: boolean;
    paymentId: string | null;
    destinationChain: string | null;
    amountUsdc: string | null;
    stage: string | null;
    submittedStage: boolean;
    requiresWalletAuthorization: boolean | null;
    activityVisible: boolean;
    payoutAddressHint: string | null;
    payoutStorageKeyHint: string | null;
  };
  draft: {
    present: boolean;
    hasDurablePaymentId: false;
    destinationChain: string | null;
    amountUsdc: string | null;
    dialogMode: string | null;
    sourceIds: string[];
  };
  draftRelation: DraftRelation;
  payout: {
    present: boolean;
    status: string | null;
    addressHint: string | null;
    storageKeyHint: string | null;
    encryptedRecordPresent: boolean;
  };
  binding: PaymentBindingStatus;
  activityRecordVisible: boolean;
  localTransactionStage: "none-recorded" | "recorded" | "unknown";
  onChainOutcome: "not-read-by-this-diagnostic";
}

function readJson(key: string, storage: Storage): SafeRecord | null {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const value = JSON.parse(raw) as unknown;
    return value && typeof value === "object" && !Array.isArray(value) ? value as SafeRecord : null;
  } catch {
    return null;
  }
}

function addressHint(value: unknown): string | null {
  return typeof value === "string" && value.length > 12 ? `${value.slice(0, 6)}…${value.slice(-4)}` : null;
}

function storageKeyHint(value: unknown): string | null {
  return typeof value === "string" && value.length > 10 ? `…${value.slice(-12)}` : null;
}

function hasSubmittedStage(value: SafeRecord): boolean {
  const receipts = Array.isArray(value.completedReceipts) && value.completedReceipts.length > 0;
  return receipts || Boolean(
    value.pendingBurn ||
    value.pendingStandardCctp ||
    value.pendingStandardTransfer ||
    value.outboundWithdrawalTxHash ||
    (value.progress as SafeRecord | null)?.transactionHash ||
    (value.progress as SafeRecord | null)?.approvalTxHash,
  );
}

function isValidActivePayment(value: SafeRecord | null): value is SafeRecord {
  return Boolean(
    value &&
    value.version === 1 &&
    typeof value.startedAt === "number" &&
    Number.isFinite(value.startedAt) &&
    Array.isArray(value.sources),
  );
}

function emptyDiagnostics(): PaymentPersistenceDiagnostics {
  return {
    active: {
      present: false,
      valid: false,
      paymentId: null,
      destinationChain: null,
      amountUsdc: null,
      stage: null,
      submittedStage: false,
      requiresWalletAuthorization: null,
      activityVisible: false,
      payoutAddressHint: null,
      payoutStorageKeyHint: null,
    },
    draft: {
      present: false,
      hasDurablePaymentId: false,
      destinationChain: null,
      amountUsdc: null,
      dialogMode: null,
      sourceIds: [],
    },
    draftRelation: "no-draft",
    payout: {
      present: false,
      status: null,
      addressHint: null,
      storageKeyHint: null,
      encryptedRecordPresent: false,
    },
    binding: "no-active-payment",
    activityRecordVisible: false,
    localTransactionStage: "unknown",
    onChainOutcome: "not-read-by-this-diagnostic",
  };
}

/**
 * Reads only lifecycle metadata. It deliberately never decrypts identity
 * records, reads passphrases, or reports private note contents.
 */
export function readPaymentPersistenceDiagnostics(): PaymentPersistenceDiagnostics {
  if (typeof window === "undefined") return emptyDiagnostics();

  const result = emptyDiagnostics();
  const lifecycle = readPaymentLifecycle();
  const active = lifecycle.active;
  const activeRaw = window.localStorage.getItem(ACTIVE_PAYMENT_STORAGE_KEY);
  result.active.present = Boolean(activeRaw);
  result.active.valid = lifecycle.activeValid;

  if (lifecycle.activeValid && active) {
    const progress = active.progress && typeof active.progress === "object" ? active.progress as SafeRecord : null;
    result.active.paymentId = String(active.startedAt);
    result.active.destinationChain = typeof active.destinationChain === "string" ? active.destinationChain : null;
    result.active.amountUsdc = typeof active.amountUsdc === "string" ? active.amountUsdc : null;
    result.active.stage = typeof progress?.stage === "string" ? progress.stage : null;
    result.active.submittedStage = lifecycle.recovery.hasSubmittedStage;
    result.active.requiresWalletAuthorization = typeof progress?.requiresWalletAuthorization === "boolean"
      ? progress.requiresWalletAuthorization
      : null;
    result.active.activityVisible = Boolean(!active.completedAt);
    result.active.payoutAddressHint = addressHint(active.payoutIdentityAddress);
    result.active.payoutStorageKeyHint = storageKeyHint(active.payoutIdentityStorageKey);
    result.activityRecordVisible = result.active.activityVisible;
    result.localTransactionStage = result.active.submittedStage ? "recorded" : "none-recorded";
  } else if (activeRaw) {
    result.localTransactionStage = "unknown";
  }

  const draft = readJson(PAYMENT_DRAFT_STORAGE_KEY, window.sessionStorage);
  if (draft) {
    result.draft.present = true;
    result.draft.destinationChain = typeof draft.destinationChain === "string" ? draft.destinationChain : null;
    result.draft.amountUsdc = typeof draft.checkoutAmount === "string" ? draft.checkoutAmount : null;
    result.draft.dialogMode = typeof draft.dialogMode === "string" ? draft.dialogMode : null;
    result.draft.sourceIds = Array.isArray(draft.disabledSourceIds)
      ? draft.disabledSourceIds.filter((item): item is string => typeof item === "string").slice(0, 32)
      : [];
    if (lifecycle.activeValid && active) {
      const draftMatchesActive =
        draft.destinationChain === active.destinationChain &&
        draft.checkoutAmount === active.amountUsdc &&
        typeof draft.merchantAddress === "string" &&
        typeof active.merchantAddress === "string" &&
        draft.merchantAddress.trim().toLowerCase() === active.merchantAddress.trim().toLowerCase();
      result.draftRelation = draftMatchesActive ? "matches-active-fields" : "differs-from-active";
    } else {
      result.draftRelation = "cannot-link-draft";
    }
  }

  result.payout.present = lifecycle.payout.present;
  result.payout.status = lifecycle.payout.status;
  result.payout.addressHint = addressHint(lifecycle.payout.address);
  result.payout.storageKeyHint = storageKeyHint(lifecycle.payout.storageKey);
  result.payout.encryptedRecordPresent = lifecycle.payout.encryptedRecordPresent;
  result.binding = lifecycle.binding;
  // An orphaned payout is a recovery warning, not an Activity record. Do not
  // report the identity metadata as though the missing payment were visible.
  return result;
}
