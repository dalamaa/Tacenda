import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  invokePrivateShieldSponsored,
  verifySourceChainTx,
} from "@/lib/sorobanServer";
import { SettlementRail } from "@/lib/types";

export async function POST(_req: Request) {
  return NextResponse.json(
    {
      error:
        "Legacy invoice relaying is disabled in Milestone 1B. Use the browser-controlled Confidential USDC Wallet on the Vault tab.",
    },
    { status: 410 },
  );
}

async function legacyPost(req: Request) {
  try {
    const body = await req.json();
    const {
      muxedId,
      muxedAddress,
      amountUsdc,
      sourceChain,
      inboundTxHash,
      receiptCommitment,
    } = body as {
      muxedId: number;
      muxedAddress: string;
      amountUsdc: number;
      sourceChain: SettlementRail;
      inboundTxHash: string;
      receiptCommitment: string;
    };

    if (!muxedId || !amountUsdc || amountUsdc <= 0 || !sourceChain) {
      return NextResponse.json(
        { error: "Missing required invoice settlement parameters" },
        { status: 400 }
      );
    }

    const verifiedOnSourceChain = await verifySourceChainTx(
      sourceChain,
      inboundTxHash || ""
    );

    const newCommitment = crypto
      .createHash("sha256")
      .update(
        `vault_credit:${muxedAddress}:${amountUsdc}:${receiptCommitment}:${Date.now()}`
      )
      .digest("hex");

    const sorobanRes = await invokePrivateShieldSponsored({
      method: "deposit_invoice",
      muxedId,
      amountUsdc,
      commitmentHex: newCommitment,
    });

    return NextResponse.json({
      ok: true,
      verifiedOnSourceChain,
      stellarTxHash: sorobanRes.txHash,
      stellarExplorerUrl: `https://stellar.expert/explorer/testnet/tx/${sorobanRes.txHash}`,
      newCommitment,
      mode: sorobanRes.mode,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Inbound relayer failure";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
