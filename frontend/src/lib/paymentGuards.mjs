export function isSuccessfulSettlement(receipt) {
  return Boolean(
    receipt &&
      receipt.paymentId &&
      receipt.stellarTxHash &&
      receipt.outboundTxHash &&
      Number.isFinite(receipt.totalUsdc) &&
      receipt.totalUsdc > 0
  );
}

export function isNewSettlement(paymentId, appliedPaymentIds) {
  return Boolean(paymentId) && !appliedPaymentIds.has(paymentId);
}
