import { StrKey } from "@stellar/stellar-sdk";
import type { ReceivingIdentity } from "./payoutIdentity";

export interface SppReceivingRequest {
  version: 1;
  requestId: string;
  amountUsdc: string;
  memo: string;
  receivingAddress: string;
  createdAt: string;
}

function assertRequestId(requestId: string): void {
  if (!/^[A-Za-z0-9._~-]{1,128}$/.test(requestId)) {
    throw new Error("The receiving request identifier must be a stable, non-secret application identifier.");
  }
}

function assertAmount(amountUsdc: string): string {
  const value = amountUsdc.trim();
  if (!/^\d+(\.\d{1,6})?$/.test(value) || Number(value) <= 0) {
    throw new Error("A receiving request needs a positive USDC amount with at most six decimals.");
  }
  return value;
}

/**
 * Creates only the application-layer request object. It never invents an M/W
 * address and never submits a Stellar or EVM transaction.
 */
export function createSppReceivingRequest(params: {
  requestId: string;
  amountUsdc: string;
  memo: string;
  receivingIdentity: ReceivingIdentity;
  createdAt?: string;
}): SppReceivingRequest {
  assertRequestId(params.requestId);
  const memo = params.memo.trim();
  if (!memo) throw new Error("A receiving request needs a memo or title.");
  if (!StrKey.isValidEd25519PublicKey(params.receivingIdentity.address)) {
    throw new Error("The receiving request requires a genuine Stellar G address.");
  }
  return {
    version: 1,
    requestId: params.requestId,
    amountUsdc: assertAmount(params.amountUsdc),
    memo,
    receivingAddress: params.receivingIdentity.address,
    createdAt: params.createdAt || new Date().toISOString(),
  };
}

