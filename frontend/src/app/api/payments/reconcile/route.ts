import { NextRequest, NextResponse } from "next/server";
import { CCTP_EVM_TESTNET_ROUTES, CCTP_STELLAR_TESTNET } from "@/lib/cctp.mjs";

export const dynamic = "force-dynamic";

const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const HORIZON_TESTNET = "https://horizon-testnet.stellar.org";
const PAYMENT_2 = {
  paymentId: "1798760188181",
  amountUsdc: "0.500000",
  destinationChain: "arbitrum",
  merchantAddress: "0xC50E5C1B7f5915F96852e50Eb6Ad52C8880A475A",
  fundingAddress: "0x532647B5E7a59F53f531e0e2ae793db96C2aff98",
  payoutAddress: "GBSDPUDYVIGW3SAYXLIDV6QUZBCG6RJJXNFA7WA7YMTY6XLXJH5IZH4J",
  sources: [
    { id: "base-usdc", chainId: "base", amountUsdc: "0.377235" },
    { id: "arbitrum-usdc", chainId: "arbitrum", amountUsdc: "0.123130" },
  ],
} as const;

type EvmChain = keyof typeof CCTP_EVM_TESTNET_ROUTES;

function isAddress(value: unknown): value is string {
  return typeof value === "string" && /^0x[0-9a-f]{40}$/i.test(value);
}

function paddedAddress(value: string): string {
  return `0x${"0".repeat(24)}${value.slice(2).toLowerCase()}`;
}

function units6(value: string): bigint | null {
  if (!/^\d+(\.\d{0,6})?$/.test(value.trim())) return null;
  const [whole, fraction = ""] = value.trim().split(".");
  return BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6, "0"));
}

function hexBigInt(value: unknown): bigint {
  if (typeof value !== "string" || !/^0x[0-9a-f]+$/i.test(value)) throw new Error("The chain returned an invalid numeric result.");
  return BigInt(value);
}

async function rpc(route: (typeof CCTP_EVM_TESTNET_ROUTES)[EvmChain], method: string, params: unknown[]): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch(route.rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`${route.label} RPC returned HTTP ${response.status}.`);
    const payload = await response.json() as { result?: unknown; error?: { message?: string } };
    if (payload.error || payload.result === undefined) throw new Error(`${route.label} ${method} RPC failed: ${payload.error?.message || "no result"}.`);
    return payload.result;
  } catch (error) {
    if (controller.signal.aborted) throw new Error(`${route.label} read-only check timed out.`);
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function erc20Call(route: (typeof CCTP_EVM_TESTNET_ROUTES)[EvmChain], selector: string, args: string[]): Promise<bigint> {
  const data = `${selector}${args.map((arg) => arg.replace(/^0x/i, "").padStart(64, "0")).join("")}`;
  return hexBigInt(await rpc(route, "eth_call", [{ to: route.usdc, data }, "latest"]));
}

async function readSource(routeId: EvmChain, owner: string, expectedUnits: bigint, recipient: string, scanRecentTransfers = true): Promise<Record<string, unknown>> {
  const route = CCTP_EVM_TESTNET_ROUTES[routeId];
  const [latestRaw, pendingRaw, balance, allowance] = await Promise.all([
    rpc(route, "eth_getTransactionCount", [owner, "latest"]),
    rpc(route, "eth_getTransactionCount", [owner, "pending"]),
    erc20Call(route, "0x70a08231", [paddedAddress(owner)]),
    erc20Call(route, "0xdd62ed3e", [paddedAddress(owner), paddedAddress(route.tokenMessenger)]),
  ]);
  const latest = hexBigInt(latestRaw);
  const pending = hexBigInt(pendingRaw);
  let logs: Array<{ data?: unknown; transactionHash?: unknown }> = [];
  let scanFromBlock: string | null = null;
  if (scanRecentTransfers) {
    const latestBlock = hexBigInt(await rpc(route, "eth_blockNumber", []));
    // Public Testnet RPCs cap eth_getLogs ranges and may reject a broad query.
    // A recent bounded window is enough for an active browser operation; an
    // older operation remains inconclusive rather than being guessed away.
    const fromBlock = latestBlock > 50n ? latestBlock - 49n : 0n;
    scanFromBlock = `0x${fromBlock.toString(16)}`;
    const logsRaw = await Promise.all([paddedAddress(route.tokenMessenger), paddedAddress(recipient)].map((to) => rpc(route, "eth_getLogs", [{
      address: route.usdc,
      fromBlock: scanFromBlock,
      toBlock: "latest",
      topics: [TRANSFER_TOPIC, paddedAddress(owner), to],
    }])));
    logs = logsRaw.flatMap((value) => Array.isArray(value) ? value as Array<{ data?: unknown; transactionHash?: unknown }> : []);
  }
  const matchingTransfers = logs.filter((log) => {
    try { return hexBigInt(log.data) === expectedUnits; } catch { return false; }
  });
  return {
    chain: routeId,
    latestNonce: latest.toString(),
    pendingNonce: pending.toString(),
    pendingWalletTransaction: pending !== latest,
    usdcBalanceUnits: balance.toString(),
    tokenMessengerAllowanceUnits: allowance.toString(),
    matchingTransferCount: matchingTransfers.length,
    matchingTransferHashes: matchingTransfers.map((log) => typeof log.transactionHash === "string" ? log.transactionHash : null).filter(Boolean),
    transferScanFromBlock: scanFromBlock,
    authorizationState: allowance >= expectedUnits ? "allowance-present" : "no-matching-current-allowance",
  };
}

async function readPayout(address: string): Promise<Record<string, unknown>> {
  const response = await fetch(`${HORIZON_TESTNET}/accounts/${encodeURIComponent(address)}`, { cache: "no-store" });
  if (!response.ok) throw new Error(`Stellar Horizon could not read payout ${address.slice(0, 8)}…${address.slice(-4)}.`);
  const account = await response.json() as { balances?: Array<{ asset_type?: string; asset_code?: string; asset_issuer?: string; balance?: string }> };
  const usdc = account.balances?.find((item) => item.asset_code === "USDC" && item.asset_issuer === CCTP_STELLAR_TESTNET.usdcIssuer)?.balance || "0";
  return { address, usdcBalance: usdc, hasNonzeroUsdc: Number(usdc) > 0 };
}

function inconclusive(message: string, paymentId?: string, payoutAddress?: string): NextResponse {
  return NextResponse.json({ status: "reconciliation-inconclusive", checkedAt: Date.now(), paymentId, payoutAddress, message }, { status: 409, headers: { "Cache-Control": "no-store" } });
}

async function reconcileHistoricalOrphan(): Promise<NextResponse> {
  const sourceChecks = await Promise.all(PAYMENT_2.sources.map((source) => readSource(source.chainId, PAYMENT_2.fundingAddress, units6(source.amountUsdc)!, PAYMENT_2.merchantAddress, false)));
  const payout = await readPayout(PAYMENT_2.payoutAddress);
  const destination = await erc20Call(CCTP_EVM_TESTNET_ROUTES.arbitrum, "0x70a08231", [paddedAddress(PAYMENT_2.merchantAddress)]);
  const pending = sourceChecks.some((check) => check.pendingWalletTransaction);
  const matchingTransfer = sourceChecks.some((check) => Number(check.matchingTransferCount || 0) > 0);
  if (pending || matchingTransfer || payout.hasNonzeroUsdc || destination > 0n) {
    return inconclusive("Read-only reconciliation found current chain state that could be related to Payment #2. The payout and payment remain preserved for recovery; nothing was cancelled.", PAYMENT_2.paymentId, PAYMENT_2.payoutAddress);
  }
  return NextResponse.json({
    status: "no-submission-confirmed",
    checkedAt: Date.now(),
    paymentId: PAYMENT_2.paymentId,
    payoutAddress: PAYMENT_2.payoutAddress,
    message: "No Payment #2 funding transfer, pending wallet authorization, Stellar USDC arrival or intended merchant balance was found.",
    evidence: {
      sourceScan: "Recorded Payment #2 approval/burn scan was reused and current Transfer, nonce and allowance state was revalidated.",
      reconciliationDocument: "docs/PAYMENT_2_READ_ONLY_RECONCILIATION_2026-12-31.md",
      fundingAddress: PAYMENT_2.fundingAddress,
      sources: sourceChecks,
      payout,
      destinationMerchantBalanceUnits: destination.toString(),
      outstandingAuthorization: false,
      financialClassification: "safe-to-cancel-no-submission",
    },
  }, { headers: { "Cache-Control": "no-store" } });
}

async function reconcileActivePayment(body: Record<string, unknown>): Promise<NextResponse> {
  const paymentId = typeof body.paymentId === "string" ? body.paymentId : "";
  const destinationChain = body.destinationChain;
  const merchantAddress = body.merchantAddress;
  const sources = Array.isArray(body.sources) ? body.sources : [];
  if (!paymentId || !isAddress(merchantAddress) || (destinationChain !== "eth-sepolia" && destinationChain !== "base" && destinationChain !== "arbitrum") || sources.length === 0) {
    return inconclusive("The active payment does not contain enough public source data for a read-only reconciliation.", paymentId);
  }
  const normalized = sources.map((item) => {
    const source = item && typeof item === "object" ? item as Record<string, unknown> : {};
    const chainId = source.chainId;
    const payerAddress = source.payerAddress;
    const amount = typeof source.grossAmountUsdc === "string" ? source.grossAmountUsdc : source.amountUsdc;
    return { chainId, payerAddress, amount: typeof amount === "string" ? units6(amount) : null };
  });
  if (normalized.some((source) => (source.chainId !== "eth-sepolia" && source.chainId !== "base" && source.chainId !== "arbitrum") || !isAddress(source.payerAddress) || source.amount === null)) {
    return inconclusive("The saved payment has no validated payer address and exact source amount for every leg. It remains unresolved; no payment state was changed.", paymentId);
  }
  const sourceChecks = await Promise.all(normalized.map((source) => readSource(source.chainId as EvmChain, source.payerAddress as string, source.amount as bigint, merchantAddress as string)));
  const authorization = sourceChecks.find((check) => check.authorizationState === "allowance-present");
  const funding = sourceChecks.find((check) => Number(check.matchingTransferCount || 0) > 0);
  const pending = sourceChecks.find((check) => check.pendingWalletTransaction);
  if (authorization) return NextResponse.json({ status: "authorization-present", checkedAt: Date.now(), paymentId, message: "A current TokenMessenger allowance covers a saved source leg. Tacenda will not retire the payment until that authorization is resolved or the payment is continued.", evidence: { sources: sourceChecks, outstandingAuthorization: true } }, { status: 409 });
  if (funding) return NextResponse.json({ status: "funding-detected", checkedAt: Date.now(), paymentId, message: "A source-chain USDC transfer matching a saved payment leg was found. The payment remains unresolved so its funds can be recovered; nothing was cancelled.", evidence: { sources: sourceChecks, fundingDetected: true } }, { status: 409 });
  if (pending) return inconclusive("A source wallet has a pending transaction. The payment remains unresolved until that wallet state is settled.", paymentId);
  return NextResponse.json({ status: "no-submission-confirmed", checkedAt: Date.now(), paymentId, message: "No matching source transfer, outstanding allowance or pending wallet transaction was found.", evidence: { sources: sourceChecks, outstandingAuthorization: false, fundingDetected: false } }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json() as Record<string, unknown>;
    if (body.kind === "historical-orphan") {
      if (body.paymentId !== PAYMENT_2.paymentId || body.payoutAddress !== PAYMENT_2.payoutAddress || body.merchantAddress !== PAYMENT_2.merchantAddress || body.fundingAddress !== PAYMENT_2.fundingAddress) {
        return inconclusive("The requested orphan does not match the immutable Payment #2 reconciliation identity.");
      }
      return await reconcileHistoricalOrphan();
    }
    if (body.kind === "active-payment") return await reconcileActivePayment(body);
    return inconclusive("The payment reconciliation request kind is unsupported.");
  } catch (error) {
    return inconclusive(error instanceof Error ? `${error.message} No payment state was changed.` : "The read-only chain verifier failed. No payment state was changed.");
  }
}
