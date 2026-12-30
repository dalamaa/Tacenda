export interface ExecutedSourceRow {
  sourceId: string;
  chainId: "eth-sepolia" | "base" | "arbitrum" | "stellar";
  label: string;
  grossUnits6: string;
  netUnits6: string;
  feeUnits6: string;
  evidence: "verified-receipt" | "reviewed-same-network-plan" | "verified-private-settlement";
}

interface ReceiptLike {
  sourceId?: string;
  sourceChain?: string;
  sourceTxHash?: string;
  amountUsdc?: string;
  feeUsdc?: string;
  legType?: string;
}

interface SourceLike {
  id?: string;
  chainId?: string;
  label?: string;
  amountUsdc?: string;
  netAmountUsdc?: string;
  feeUsdc?: string;
  grossAmountUsdc?: string;
}

interface PaymentLike {
  destinationChain: "eth-sepolia" | "base" | "arbitrum";
  paymentMethod?: string;
  settlementMode?: string;
  sources?: SourceLike[];
  planSnapshot?: { sources?: SourceLike[]; sppWithdrawalFeeUsdc?: string };
  completedReceipts?: ReceiptLike[];
}

function parseUnits6(value: unknown): bigint | null {
  const text = String(value ?? "").trim();
  if (!/^\d+(?:\.\d{1,6})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  return BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6, "0"));
}

function rowLabel(chainId: "eth-sepolia" | "base" | "arbitrum" | "stellar"): string {
  if (chainId === "eth-sepolia") return "Ethereum Sepolia";
  if (chainId === "base") return "Base Sepolia";
  if (chainId === "arbitrum") return "Arbitrum Sepolia";
  return "Stellar confidential vault";
}

function addRow(
  rows: ExecutedSourceRow[],
  seen: Set<string>,
  row: ExecutedSourceRow,
): void {
  const sourceKey = row.sourceId || `${row.chainId}:${row.evidence}`;
  if (seen.has(sourceKey)) return;
  seen.add(sourceKey);
  rows.push(row);
}

/**
 * Reconstructs the executed Standard funding breakdown without treating the
 * final merchant transfer as a second source. CCTP receipts provide actual
 * gross/net/fee values; the same-network source is recovered from the
 * immutable reviewed plan because it has no separate funding transaction.
 */
export function buildExecutedSourceRows(payment: PaymentLike): ExecutedSourceRow[] {
  const rows: ExecutedSourceRow[] = [];
  const seen = new Set<string>();
  const isStandard = payment.paymentMethod === "standard" || payment.settlementMode === "standard";
  const planSources = payment.planSnapshot?.sources || payment.sources || [];

  if (isStandard) {
    const sameNetwork = planSources.find((source) => source.chainId === payment.destinationChain);
    const sourceId = sameNetwork?.id || `${payment.destinationChain}-same-network`;
    const gross = parseUnits6(sameNetwork?.grossAmountUsdc || sameNetwork?.amountUsdc);
    const net = parseUnits6(sameNetwork?.netAmountUsdc || sameNetwork?.amountUsdc);
    const explicitFee = parseUnits6(sameNetwork?.feeUsdc);
    if (sameNetwork && gross !== null && net !== null && gross >= net) {
      const fee = explicitFee ?? (gross - net);
      if (fee >= 0n && net > 0n) {
        addRow(rows, seen, {
          sourceId,
          chainId: payment.destinationChain,
          label: rowLabel(payment.destinationChain),
          grossUnits6: gross.toString(),
          netUnits6: net.toString(),
          feeUnits6: fee.toString(),
          evidence: "reviewed-same-network-plan",
        });
      }
    }
  }

  for (const receipt of payment.completedReceipts || []) {
    if (!isStandard && receipt.sourceChain === "stellar") {
      const net = parseUnits6(receipt.amountUsdc);
      const cctpFee = parseUnits6(receipt.feeUsdc) ?? 0n;
      const privateSource = planSources.find((source) => source.chainId === "stellar");
      const reviewedGross = parseUnits6(privateSource?.grossAmountUsdc || privateSource?.amountUsdc);
      const gross = reviewedGross !== null && net !== null && reviewedGross >= net
        ? reviewedGross
        : net !== null
          ? net + cctpFee + (parseUnits6(payment.planSnapshot?.sppWithdrawalFeeUsdc) ?? 0n)
          : null;
      if (net !== null && gross !== null && net > 0n && gross >= net) {
        addRow(rows, seen, {
          sourceId: receipt.sourceId || "stellar-private-withdrawal",
          chainId: "stellar",
          label: rowLabel("stellar"),
          grossUnits6: gross.toString(),
          netUnits6: net.toString(),
          feeUnits6: (gross - net).toString(),
          evidence: "verified-private-settlement",
        });
      }
      continue;
    }
    if (
      (receipt.sourceChain !== "eth-sepolia" && receipt.sourceChain !== "base" && receipt.sourceChain !== "arbitrum") ||
      receipt.legType === "merchant-settlement" ||
      receipt.sourceId === "merchant-settlement"
    ) continue;
    const sourceId = receipt.sourceId || receipt.sourceTxHash || `${receipt.sourceChain}-receipt`;
    const net = parseUnits6(receipt.amountUsdc);
    const fee = parseUnits6(receipt.feeUsdc);
    if (net === null || fee === null || net <= 0n || fee < 0n) continue;
    addRow(rows, seen, {
      sourceId,
      chainId: receipt.sourceChain,
      label: rowLabel(receipt.sourceChain),
      grossUnits6: (net + fee).toString(),
      netUnits6: net.toString(),
      feeUnits6: fee.toString(),
      evidence: "verified-receipt",
    });
  }

  return rows;
}
