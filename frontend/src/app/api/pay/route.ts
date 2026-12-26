import { NextResponse } from "next/server";
import {
  Asset,
  Horizon,
  Memo,
  Networks,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { SettlementRail } from "@/lib/types";
import {
  deriveBurnerKeypair,
  hashMemo,
  isStellarPublicKey,
  loadPaymentConfig,
  memoHashBase64,
} from "./config.mjs";

export const dynamic = "force-dynamic";

/**
 * Milestone 1B exposes the official browser-controlled confidential-token
 * wallet instead of this legacy sponsor-funded XLM checkout. Keep the old
 * implementation in source history for the earlier checkpoint, but fail
 * closed so a stale client cannot create an apparent USDC settlement.
 */
export async function POST(_req: Request) {
  return NextResponse.json(
    {
      error:
        "Legacy checkout is disabled in Milestone 1B. Use the browser-controlled Confidential USDC Wallet on the Vault tab.",
    },
    { status: 410 },
  );
}

const FRIEND_BOT_URL = "https://friendbot.stellar.org";
const STELLAR_TX_URL = "https://stellar.expert/explorer/testnet/tx";
const ALLOWED_DESTINATIONS = new Set<SettlementRail>([
  "stellar",
  "solana",
  "base",
  "arbitrum",
  "bnb",
]);

interface CheckoutSource {
  id?: string;
  chainId?: string | number;
  symbol?: string;
  label?: string;
  amountUsdc?: number;
}

type PaymentStage =
  | "configuration"
  | "sponsor account"
  | "burner account"
  | "shield"
  | "burner settlement";

class PaymentStageError extends Error {
  constructor(
    readonly stage: PaymentStage,
    message: string,
    readonly partialExecution = false
  ) {
    super(message);
    this.name = "PaymentStageError";
  }
}

async function fundWithFriendbot(address: string): Promise<void> {
  const response = await fetch(`${FRIEND_BOT_URL}?addr=${encodeURIComponent(address)}`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Friendbot could not fund the burner account (${response.status}).`);
  }
}

async function loadAccount(
  server: Horizon.Server,
  address: string
): Promise<Awaited<ReturnType<Horizon.Server["loadAccount"]>> | null> {
  try {
    return await server.loadAccount(address);
  } catch {
    return null;
  }
}

async function loadOrFundSponsor(
  server: Horizon.Server,
  address: string
): Promise<Awaited<ReturnType<Horizon.Server["loadAccount"]>>> {
  const account = await loadAccount(server, address);
  if (account) return account;
  await fundWithFriendbot(address);
  const funded = await loadAccount(server, address);
  if (!funded) throw new Error("The configured sponsor account is unavailable on Stellar Testnet.");
  return funded;
}

async function submitTransaction(
  server: Horizon.Server,
  transaction: ReturnType<TransactionBuilder["build"]>,
  stage: Exclude<PaymentStage, "configuration" | "sponsor account" | "burner account">
): Promise<{ hash: string; ledger: number }> {
  try {
    const result = await server.submitTransaction(transaction);
    if (!result.hash || !result.ledger) {
      throw new Error("Stellar Testnet accepted no transaction result.");
    }
    return { hash: result.hash, ledger: result.ledger };
  } catch (error) {
    const detail = error instanceof Error ? error.message : "submission rejected";
    throw new PaymentStageError(
      stage,
      detail.length > 180 ? "Stellar Testnet rejected the transaction." : detail,
      stage === "shield" || stage === "burner settlement"
    );
  }
}

async function findTransactionByMemo(
  server: Horizon.Server,
  account: string,
  memoHash: string
): Promise<{ hash: string; ledger: number } | null> {
  try {
    const page = await server
      .transactions()
      .forAccount(account)
      .order("desc")
      .limit(200)
      .call();
    const memo = memoHashBase64(memoHash);
    const match = page.records.find(
      (record) => record.successful && record.memo_type === "hash" && record.memo === memo
    );
    return match ? { hash: match.hash, ledger: match.ledger_attr } : null;
  } catch {
    // A deterministic burner has no Horizon history until its first setup tx.
    return null;
  }
}

function amountString(amount: number): string {
  return amount.toFixed(7);
}

function getErrorMessage(error: unknown): string {
  if (error instanceof PaymentStageError) return error.message;
  if (error instanceof Error) return error.message;
  return "Stellar Testnet checkout failed.";
}

async function legacyPost(req: Request) {
  let stage: PaymentStage = "configuration";
  let partialExecution = false;

  try {
    const body = await req.json();
    const merchantAddress = String(body?.merchantAddress || "").trim();
    const destinationChain = body?.destinationChain as SettlementRail;
    const totalUsdc = Number(body?.totalUsdc);
    const auditMemoHash = String(body?.auditMemoHash || "").trim().toLowerCase();
    const zkSpendProof = String(body?.zkSpendProof || "").trim();
    const sources = (Array.isArray(body?.sources) ? body.sources : []) as CheckoutSource[];

    if (!ALLOWED_DESTINATIONS.has(destinationChain)) {
      return NextResponse.json({ error: "Unsupported payout network." }, { status: 400 });
    }
    if (!Number.isFinite(totalUsdc) || totalUsdc <= 0 || totalUsdc > 10000) {
      return NextResponse.json(
        { error: "Payment amount must be between 0 and 10,000." },
        { status: 400 }
      );
    }
    if (!/^[a-f0-9]{64}$/.test(auditMemoHash) || !/^[a-f0-9]{64}$/i.test(zkSpendProof)) {
      return NextResponse.json(
        { error: "Private payment commitments must be 32-byte hashes." },
        { status: 400 }
      );
    }
    if (sources.length === 0) {
      return NextResponse.json({ error: "At least one funding source is required." }, { status: 400 });
    }

    const sourceTotal = sources.reduce(
      (sum, source) => sum + Number(source.amountUsdc || 0),
      0
    );
    if (!Number.isFinite(sourceTotal) || Math.abs(sourceTotal - totalUsdc) > 0.001) {
      return NextResponse.json(
        { error: "Funding sources do not add up to the checkout amount." },
        { status: 400 }
      );
    }

    if (destinationChain === "stellar" && !isStellarPublicKey(merchantAddress)) {
      return NextResponse.json(
        { error: "Enter a valid Stellar Testnet G... merchant address (56 characters)." },
        { status: 400 }
      );
    }

    const config = loadPaymentConfig();
    const sponsorSecret = config.sponsorSecret;
    const server = new Horizon.Server(config.horizonUrl);
    const burnerKeypair = deriveBurnerKeypair(sponsorSecret, auditMemoHash);
    const settlementMemoHash = hashMemo(`tacenda:settlement:${auditMemoHash}`);
    stage = "sponsor account";
    const existingShield = await findTransactionByMemo(
      server,
      config.sponsorPublicKey,
      auditMemoHash
    );
    const existingSettlement = await findTransactionByMemo(
      server,
      burnerKeypair.publicKey(),
      settlementMemoHash
    );

    if (existingSettlement) {
      return NextResponse.json({
        ok: true,
        idempotentReplay: true,
        paymentId: auditMemoHash,
        burnerAddress: burnerKeypair.publicKey(),
        shieldTxHash: existingShield?.hash || "",
        shieldExplorerUrl: existingShield ? `${STELLAR_TX_URL}/${existingShield.hash}` : "",
        shieldLedger: existingShield?.ledger,
        burnerTxHash: existingSettlement.hash,
        burnerExplorerUrl: `${STELLAR_TX_URL}/${existingSettlement.hash}`,
        outboundTxHash: existingSettlement.hash,
        outboundExplorerUrl: `${STELLAR_TX_URL}/${existingSettlement.hash}`,
        ledger: existingSettlement.ledger,
        settlementAsset: "XLM",
        outboundLabel:
          destinationChain === "stellar"
            ? "Merchant Payout Tx (Stellar Testnet)"
            : "Bridge Settlement Tx (Stellar Testnet)",
        mode: "testnet-live",
      });
    }

    let sponsorAccount = await loadOrFundSponsor(server, config.sponsorPublicKey);

    stage = "burner account";
    let burnerAccount = await loadAccount(server, burnerKeypair.publicKey());
    if (!burnerAccount) {
      const setupTx = new TransactionBuilder(sponsorAccount, {
        fee: "100000",
        networkPassphrase: Networks.TESTNET,
      })
        .addOperation(
          Operation.createAccount({
            destination: burnerKeypair.publicKey(),
            startingBalance: "2",
          })
        )
        .setTimeout(180)
        .build();
      setupTx.sign(config.sponsorKeypair);
      try {
        await server.submitTransaction(setupTx);
      } catch {
        // A concurrent request may have created this deterministic burner.
        burnerAccount = await loadAccount(server, burnerKeypair.publicKey());
        if (!burnerAccount) {
          throw new PaymentStageError(
            "burner account",
            "Stellar Testnet could not create the ephemeral burner account."
          );
        }
      }
      burnerAccount = burnerAccount || (await loadAccount(server, burnerKeypair.publicKey()));
    }
    if (!burnerAccount) {
      throw new PaymentStageError(
        "burner account",
        "The ephemeral burner account was not found after creation."
      );
    }

    let shield = existingShield;
    if (!shield) {
      sponsorAccount = await server.loadAccount(config.sponsorPublicKey);
      const shieldTx = new TransactionBuilder(sponsorAccount, {
        fee: "100000",
        networkPassphrase: Networks.TESTNET,
      })
        .addOperation(
          Operation.payment({
            destination: burnerKeypair.publicKey(),
            asset: Asset.native(),
            amount: amountString(totalUsdc),
          })
        )
        .addMemo(Memo.hash(auditMemoHash))
        .setTimeout(180)
        .build();
      shieldTx.sign(config.sponsorKeypair);
      shield = await submitTransaction(server, shieldTx, "shield");
    }

    partialExecution = true;
    burnerAccount = await server.loadAccount(burnerKeypair.publicKey());
    const stellarSettlementAddress =
      destinationChain === "stellar" ? merchantAddress : config.bridgeSettlementAddress;
    const burnerTx = new TransactionBuilder(burnerAccount, {
      fee: "100000",
      networkPassphrase: Networks.TESTNET,
    })
      .addOperation(
        Operation.payment({
          destination: stellarSettlementAddress,
          asset: Asset.native(),
          amount: amountString(totalUsdc),
        })
      )
      .addMemo(Memo.hash(settlementMemoHash))
      .setTimeout(180)
      .build();
    burnerTx.sign(burnerKeypair);
    const burner = await submitTransaction(server, burnerTx, "burner settlement");

    const outboundLabel =
      destinationChain === "stellar"
        ? "Merchant Payout Tx (Stellar Testnet)"
        : "Bridge Settlement Tx (Stellar Testnet)";

    return NextResponse.json({
      ok: true,
      idempotentReplay: false,
      paymentId: auditMemoHash,
      burnerAddress: burnerKeypair.publicKey(),
      shieldTxHash: shield.hash,
      shieldExplorerUrl: `${STELLAR_TX_URL}/${shield.hash}`,
      shieldLedger: shield.ledger,
      burnerTxHash: burner.hash,
      burnerExplorerUrl: `${STELLAR_TX_URL}/${burner.hash}`,
      outboundTxHash: burner.hash,
      outboundExplorerUrl: `${STELLAR_TX_URL}/${burner.hash}`,
      ledger: burner.ledger,
      settlementAsset: "XLM",
      outboundLabel,
      mode: "testnet-live",
    });
  } catch (error) {
    const actualStage = error instanceof PaymentStageError ? error.stage : stage;
    const isPartial = error instanceof PaymentStageError
      ? error.partialExecution
      : partialExecution;
    const status = actualStage === "configuration" ? 500 : 502;
    return NextResponse.json(
      {
        error: `Stellar checkout failed during ${actualStage}: ${getErrorMessage(error)}`,
        stage: actualStage,
        partialExecution: isPartial,
        retryable: isPartial,
      },
      { status }
    );
  }
}
