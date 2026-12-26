import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  Asset,
  Horizon,
  Keypair,
  Memo,
  Networks,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { SettlementRail } from "@/lib/types";

export const dynamic = "force-dynamic";

const configuredHorizonUrl = process.env.NEXT_PUBLIC_HORIZON_URL || "";
const HORIZON_URL = configuredHorizonUrl.includes("horizon")
  ? configuredHorizonUrl
  : "https://horizon-testnet.stellar.org";
const SPONSOR_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_DEPLOYER_PUBLIC_KEY ||
  "GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5";
const BRIDGE_SETTLEMENT_ADDRESS =
  process.env.STELLAR_BRIDGE_SETTLEMENT_ADDRESS || SPONSOR_PUBLIC_KEY;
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

function isStellarPublicKey(address: string): boolean {
  try {
    Keypair.fromPublicKey(address);
    return true;
  } catch {
    return false;
  }
}

function hashMemo(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

async function fundWithFriendbot(address: string): Promise<void> {
  const response = await fetch(`${FRIEND_BOT_URL}?addr=${encodeURIComponent(address)}`, {
    cache: "no-store",
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Friendbot could not fund ${address.slice(0, 8)}… (${response.status}${
        detail ? `: ${detail.slice(0, 120)}` : ""
      })`
    );
  }
}

async function loadOrFundAccount(
  server: Horizon.Server,
  address: string
): Promise<Awaited<ReturnType<Horizon.Server["loadAccount"]>>> {
  try {
    return await server.loadAccount(address);
  } catch {
    await fundWithFriendbot(address);
    return await server.loadAccount(address);
  }
}

async function submitTransaction(
  server: Horizon.Server,
  transaction: ReturnType<TransactionBuilder["build"]>
): Promise<{ hash: string; ledger: number }> {
  const result = await server.submitTransaction(transaction);
  if (!result.hash || !result.ledger) {
    throw new Error("Stellar Testnet accepted no transaction result.");
  }
  return { hash: result.hash, ledger: result.ledger };
}

function amountString(amount: number): string {
  return amount.toFixed(7);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const merchantAddress = String(body?.merchantAddress || "").trim();
    const destinationChain = body?.destinationChain as SettlementRail;
    const totalUsdc = Number(body?.totalUsdc);
    const auditMemoHash = String(body?.auditMemoHash || "").trim();
    const zkSpendProof = String(body?.zkSpendProof || "").trim();
    const sources = (Array.isArray(body?.sources) ? body.sources : []) as CheckoutSource[];

    if (!ALLOWED_DESTINATIONS.has(destinationChain)) {
      return NextResponse.json({ error: "Unsupported payout network." }, { status: 400 });
    }
    if (!Number.isFinite(totalUsdc) || totalUsdc <= 0 || totalUsdc > 10000) {
      return NextResponse.json({ error: "Payment amount must be between 0 and 10,000." }, { status: 400 });
    }
    if (!/^[a-f0-9]{64}$/i.test(auditMemoHash) || !/^[a-f0-9]{64}$/i.test(zkSpendProof)) {
      return NextResponse.json({ error: "Private payment commitments must be 32-byte hashes." }, { status: 400 });
    }
    if (sources.length === 0) {
      return NextResponse.json({ error: "At least one funding source is required." }, { status: 400 });
    }

    const sourceTotal = sources.reduce(
      (sum, source) => sum + Number(source.amountUsdc || 0),
      0
    );
    if (Math.abs(sourceTotal - totalUsdc) > 0.001) {
      return NextResponse.json(
        { error: "Funding sources do not add up to the checkout amount." },
        { status: 400 }
      );
    }

    if (destinationChain === "stellar" && !isStellarPublicKey(merchantAddress)) {
      return NextResponse.json(
        { error: "Enter a valid Stellar Testnet G... merchant address." },
        { status: 400 }
      );
    }

    const sponsorSecret = process.env.STELLAR_SPONSOR_SECRET;
    if (!sponsorSecret) {
      return NextResponse.json(
        { error: "Live checkout is unavailable: STELLAR_SPONSOR_SECRET is not configured." },
        { status: 503 }
      );
    }

    const sponsorKeypair = Keypair.fromSecret(sponsorSecret);
    if (sponsorKeypair.publicKey() !== SPONSOR_PUBLIC_KEY) {
      return NextResponse.json(
        { error: "Configured sponsor secret does not match the Testnet sponsor public key." },
        { status: 500 }
      );
    }
    if (!isStellarPublicKey(BRIDGE_SETTLEMENT_ADDRESS)) {
      return NextResponse.json(
        { error: "STELLAR_BRIDGE_SETTLEMENT_ADDRESS is not a valid Stellar address." },
        { status: 500 }
      );
    }

    const server = new Horizon.Server(HORIZON_URL);
    const sponsorAccount = await loadOrFundAccount(server, sponsorKeypair.publicKey());
    const burnerKeypair = Keypair.random();
    const memo = Memo.hash(auditMemoHash);

    // Create and reserve the ephemeral account. The setup transaction is real,
    // but only the exact shield and burner payment hashes are shown in the UI.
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
    setupTx.sign(sponsorKeypair);
    await submitTransaction(server, setupTx);

    const sponsorAfterSetup = await server.loadAccount(sponsorKeypair.publicKey());
    const burnerAccount = await server.loadAccount(burnerKeypair.publicKey());
    const shieldTx = new TransactionBuilder(sponsorAfterSetup, {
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
      .addMemo(memo)
      .setTimeout(180)
      .build();
    shieldTx.sign(sponsorKeypair);
    const shield = await submitTransaction(server, shieldTx);

    const stellarSettlementAddress =
      destinationChain === "stellar" ? merchantAddress : BRIDGE_SETTLEMENT_ADDRESS;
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
      .addMemo(Memo.hash(hashMemo(`${auditMemoHash}:${zkSpendProof}`)))
      .setTimeout(180)
      .build();
    burnerTx.sign(burnerKeypair);
    const burner = await submitTransaction(server, burnerTx);

    const outboundLabel =
      destinationChain === "stellar"
        ? "Merchant Payout Tx (Stellar Testnet)"
        : "Bridge Settlement Tx (Stellar Testnet)";

    return NextResponse.json({
      ok: true,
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
  } catch (err) {
    const message = err instanceof Error ? err.message : "Stellar Testnet checkout failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
