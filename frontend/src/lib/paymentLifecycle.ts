"use client";

import { retireFreshPayoutIdentity } from "@/lib/payoutIdentity";

export const ACTIVE_PAYMENT_STORAGE_KEY = "tacenda:cctp:active-payment:v1";
export const COMPLETED_PAYMENT_HISTORY_STORAGE_KEY = "tacenda:cctp:completed-history:v1";
export const CANCELLED_PAYMENT_HISTORY_STORAGE_KEY = "tacenda:cctp:cancelled-history:v1";
export const PAYMENT_DRAFT_STORAGE_KEY = "tacenda:pay-privately:draft:v1";
export const FRESH_PAYOUT_IDENTITY_META_KEY = "tacenda:spp-fresh-payout-meta:v1";
const FRESH_PAYOUT_IDENTITY_PREFIX = "tacenda:spp-fresh-payout:v1:";

export type PaymentLifecycleRecord = Record<string, unknown>;
export type PaymentLifecycleBinding =
  | "no-active-payment"
  | "matches-active-payment"
  | "active-payment-mismatch"
  | "active-payout-without-active-payment"
  | "invalid-persisted-state";

export type PaymentCancellationEligibility = "unknown" | "eligible" | "ineligible";

export interface PaymentLifecycleSnapshot {
  active: PaymentLifecycleRecord | null;
  activeValid: boolean;
  completed: PaymentLifecycleRecord[];
  cancelled: PaymentLifecycleRecord[];
  payout: {
    present: boolean;
    status: string | null;
    address: string | null;
    storageKey: string | null;
    encryptedRecordPresent: boolean;
  };
  binding: PaymentLifecycleBinding;
  recovery: {
    visible: boolean;
    kind: "none" | "active-payment" | "orphaned-payout" | "invalid-payment";
    paymentId: string | null;
    canContinue: boolean;
    canCancel: boolean;
    cancellationEligibility: PaymentCancellationEligibility;
    hasSubmittedStage: boolean;
  };
}

function readJson(storage: Storage, key: string): PaymentLifecycleRecord | null {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const value = JSON.parse(raw) as unknown;
    return value && typeof value === "object" && !Array.isArray(value)
      ? value as PaymentLifecycleRecord
      : null;
  } catch {
    return null;
  }
}

function readList(storage: Storage, key: string): PaymentLifecycleRecord[] {
  try {
    const raw = storage.getItem(key);
    const value = raw ? JSON.parse(raw) as unknown : [];
    return Array.isArray(value)
      ? value.filter((item): item is PaymentLifecycleRecord => Boolean(item && typeof item === "object" && !Array.isArray(item)))
      : [];
  } catch {
    return [];
  }
}

export function isPersistedPaymentRecord(value: PaymentLifecycleRecord | null): boolean {
  return Boolean(
    value &&
    value.version === 1 &&
    typeof value.startedAt === "number" &&
    Number.isFinite(value.startedAt) &&
    Array.isArray(value.sources),
  );
}

export function readPersistedActivePayment(): PaymentLifecycleRecord | null {
  if (typeof window === "undefined") return null;
  return readJson(window.localStorage, ACTIVE_PAYMENT_STORAGE_KEY);
}

export function paymentHasSubmittedStage(value: PaymentLifecycleRecord | null): boolean {
  if (!value) return false;
  const progress = value.progress && typeof value.progress === "object" ? value.progress as PaymentLifecycleRecord : null;
  return (Array.isArray(value.completedReceipts) && value.completedReceipts.length > 0) || Boolean(
    value.pendingBurn ||
    value.pendingStandardCctp ||
    value.pendingStandardTransfer ||
    value.outboundWithdrawalTxHash ||
    progress?.transactionHash ||
    progress?.approvalTxHash,
  );
}

function emptySnapshot(): PaymentLifecycleSnapshot {
  return {
    active: null,
    activeValid: false,
    completed: [],
    cancelled: [],
    payout: {
      present: false,
      status: null,
      address: null,
      storageKey: null,
      encryptedRecordPresent: false,
    },
    binding: "no-active-payment",
    recovery: {
      visible: false,
      kind: "none",
      paymentId: null,
      canContinue: false,
      canCancel: false,
      cancellationEligibility: "unknown",
      hasSubmittedStage: false,
    },
  };
}

/**
 * The single read projection for Pay and Activity. It only reads lifecycle
 * metadata; encrypted identity records and Vault contents are never opened.
 */
export function readPaymentLifecycle(): PaymentLifecycleSnapshot {
  if (typeof window === "undefined") return emptySnapshot();

  const activeRaw = window.localStorage.getItem(ACTIVE_PAYMENT_STORAGE_KEY);
  const active = readPersistedActivePayment();
  const activeValid = isPersistedPaymentRecord(active);
  const payoutMeta = readJson(window.localStorage, FRESH_PAYOUT_IDENTITY_META_KEY);
  const payoutStorageKey = typeof payoutMeta?.storageKey === "string" ? payoutMeta.storageKey : null;
  const payoutAddress = typeof payoutMeta?.address === "string" ? payoutMeta.address : null;
  const payoutStatus = typeof payoutMeta?.status === "string" ? payoutMeta.status : null;
  const payoutPresent = Boolean(
    payoutMeta?.version === 1 &&
    payoutStorageKey?.startsWith(FRESH_PAYOUT_IDENTITY_PREFIX) &&
    payoutAddress &&
    ["prepared", "active", "completed", "retired"].includes(payoutStatus || ""),
  );
  const payoutActive = payoutPresent && payoutStatus === "active";
  const activeUnfinished = activeValid && !active?.completedAt;
  const payoutMatches = payoutPresent && activeUnfinished && active?.payoutIdentityStorageKey === payoutStorageKey && active?.payoutIdentityAddress === payoutAddress;
  const binding: PaymentLifecycleBinding = !activeValid && activeRaw
    ? "invalid-persisted-state"
    : activeUnfinished && payoutMatches
      ? "matches-active-payment"
      : activeUnfinished
        ? "active-payment-mismatch"
        : payoutActive
          ? "active-payout-without-active-payment"
          : "no-active-payment";
  const hasSubmittedStage = paymentHasSubmittedStage(active);
  const recoveryKind = activeUnfinished
    ? "active-payment"
    : binding === "active-payout-without-active-payment"
      ? "orphaned-payout"
      : binding === "invalid-persisted-state"
        ? "invalid-payment"
        : "none";

  return {
    active: activeValid ? active : null,
    activeValid,
    completed: readList(window.localStorage, COMPLETED_PAYMENT_HISTORY_STORAGE_KEY),
    cancelled: readList(window.localStorage, CANCELLED_PAYMENT_HISTORY_STORAGE_KEY),
    payout: {
      present: payoutPresent,
      status: payoutPresent ? payoutStatus : null,
      address: payoutPresent ? payoutAddress : null,
      storageKey: payoutPresent ? payoutStorageKey : null,
      encryptedRecordPresent: Boolean(payoutStorageKey && window.localStorage.getItem(payoutStorageKey)),
    },
    binding,
    recovery: {
      visible: recoveryKind !== "none",
      kind: recoveryKind,
      paymentId: activeUnfinished && typeof active?.startedAt === "number" ? String(active.startedAt) : null,
      canContinue: activeUnfinished,
      // Absence of locally recorded hashes is not an on-chain reconciliation.
      // Keep cancellation fail-closed until a supported read-only verifier has
      // established that no customer funds or authorization stage exists.
      canCancel: false,
      cancellationEligibility: "unknown",
      hasSubmittedStage,
    },
  };
}

export function persistPaymentLifecycleRecord(value: PaymentLifecycleRecord | null): void {
  if (typeof window === "undefined") return;
  if (value) window.localStorage.setItem(ACTIVE_PAYMENT_STORAGE_KEY, JSON.stringify(value));
  else window.localStorage.removeItem(ACTIVE_PAYMENT_STORAGE_KEY);
  window.dispatchEvent(new Event("tacenda:activity-changed"));
}

function paymentHistoryKey(value: PaymentLifecycleRecord): string {
  const progress = value.progress && typeof value.progress === "object" ? value.progress as PaymentLifecycleRecord : null;
  const receipts = Array.isArray(value.completedReceipts) ? value.completedReceipts as PaymentLifecycleRecord[] : [];
  const destinationHash = typeof progress?.transactionHash === "string"
    ? progress.transactionHash
    : receipts.map((item) => item.destinationTxHash).find((hash): hash is string => typeof hash === "string");
  return destinationHash ? `destination:${destinationHash.toLowerCase()}` : `started:${String(value.startedAt)}`;
}

/**
 * Cancellation is available only after a supported read-only verifier proves
 * that an intact payment has no submitted stage. Local metadata alone is not
 * sufficient because a browser record can be stale or incomplete.
 */
export function cancelPersistedPaymentIfSafe(reconciliation?: { status: "no-submission-confirmed"; checkedAt: number }): { ok: true } | { ok: false; reason: string } {
  const state = readPaymentLifecycle();
  const active = state.active;
  if (!active || active.completedAt) return { ok: false, reason: "No unfinished payment is available to cancel." };
  if (!reconciliation || reconciliation.status !== "no-submission-confirmed" || !Number.isFinite(reconciliation.checkedAt)) {
    return { ok: false, reason: "Cancellation remains unavailable until the payment is reconciled against its source chains and Stellar settlement state." };
  }
  if (state.recovery.hasSubmittedStage) {
    return { ok: false, reason: "This payment has a submitted or confirmed stage. Reconcile and continue it; cancellation cannot discard recoverable funds." };
  }
  try {
    const existing = state.cancelled;
    if (!existing.some((item) => paymentHistoryKey(item) === paymentHistoryKey(active))) {
      window.localStorage.setItem(CANCELLED_PAYMENT_HISTORY_STORAGE_KEY, JSON.stringify([
        ...existing,
        { ...active, pausedAt: active.pausedAt || Date.now() },
      ]));
    }
    if (typeof active.payoutIdentityStorageKey === "string" && typeof active.payoutIdentityAddress === "string") {
      retireFreshPayoutIdentity({ storageKey: active.payoutIdentityStorageKey, address: active.payoutIdentityAddress });
    }
    persistPaymentLifecycleRecord(null);
    return { ok: true };
  } catch {
    return { ok: false, reason: "The payment could not be archived safely; it remains available for recovery." };
  }
}
