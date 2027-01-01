import type { CctpEvmChain } from "@/lib/cctp-runtime";

export const PAYMENT_2_ORPHAN = Object.freeze({
  paymentId: "1798760188181",
  amountUsdc: "0.500000",
  destinationChain: "arbitrum" as const,
  merchantAddress: "0xC50E5C1B7f5915F96852e50Eb6Ad52C8880A475A",
  fundingAddress: "0x532647B5E7a59F53f531e0e2ae793db96C2aff98",
  payoutAddress: "GBSDPUDYVIGW3SAYXLIDV6QUZBCG6RJJXNFA7WA7YMTY6XLXJH5IZH4J",
  sources: [
    { id: "base-usdc", chainId: "base" as const, amountUsdc: "0.377235" },
    { id: "arbitrum-usdc", chainId: "arbitrum" as const, amountUsdc: "0.123130" },
  ],
});

export type PaymentReconciliationStatus =
  | "no-submission-confirmed"
  | "funding-detected"
  | "authorization-present"
  | "reconciliation-inconclusive";

export interface PaymentReconciliationResult {
  status: PaymentReconciliationStatus;
  checkedAt: number;
  paymentId?: string;
  payoutAddress?: string;
  message?: string;
  evidence?: Record<string, unknown>;
}

type ActivePaymentReconciliationInput = {
  paymentId: string;
  destinationChain: CctpEvmChain;
  merchantAddress: string;
  sources: Array<{
    id: string;
    chainId: CctpEvmChain;
    amountUsdc: string;
    grossAmountUsdc?: string;
    payerAddress?: string;
  }>;
};

function resultFromPayload(payload: unknown, fallback: string): PaymentReconciliationResult {
  if (!payload || typeof payload !== "object") {
    return { status: "reconciliation-inconclusive", checkedAt: Date.now(), message: fallback };
  }
  const value = payload as Partial<PaymentReconciliationResult>;
  const status = value.status;
  if (
    status !== "no-submission-confirmed" &&
    status !== "funding-detected" &&
    status !== "authorization-present" &&
    status !== "reconciliation-inconclusive"
  ) {
    return { status: "reconciliation-inconclusive", checkedAt: Date.now(), message: fallback };
  }
  return {
    status,
    checkedAt: typeof value.checkedAt === "number" && Number.isFinite(value.checkedAt) ? value.checkedAt : Date.now(),
    paymentId: typeof value.paymentId === "string" ? value.paymentId : undefined,
    payoutAddress: typeof value.payoutAddress === "string" ? value.payoutAddress : undefined,
    message: typeof value.message === "string" ? value.message : undefined,
    evidence: value.evidence && typeof value.evidence === "object" ? value.evidence as Record<string, unknown> : undefined,
  };
}

async function postReconciliation(body: Record<string, unknown>): Promise<PaymentReconciliationResult> {
  try {
    const response = await fetch("/api/payments/reconcile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify(body),
    });
    const payload = await response.json().catch(() => null);
    return resultFromPayload(payload, response.ok ? "The read-only reconciliation returned no usable result." : "The read-only reconciliation could not complete. No payment state was changed.");
  } catch (error) {
    return {
      status: "reconciliation-inconclusive",
      checkedAt: Date.now(),
      message: error instanceof Error ? `${error.message} No payment state was changed.` : "The read-only reconciliation could not reach the verifier. No payment state was changed.",
    };
  }
}

export function reconcileOrphanedPayment(): Promise<PaymentReconciliationResult> {
  return postReconciliation({ kind: "historical-orphan", ...PAYMENT_2_ORPHAN });
}

export function reconcileActivePayment(input: ActivePaymentReconciliationInput): Promise<PaymentReconciliationResult> {
  return postReconciliation({ kind: "active-payment", ...input });
}
