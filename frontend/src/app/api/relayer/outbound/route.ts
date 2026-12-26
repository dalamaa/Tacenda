import crypto from "crypto";
import { NextResponse } from "next/server";
import { invokePrivateShieldSponsored } from "@/lib/sorobanServer";
import { chainTxUrl } from "@/lib/stellar";
import { SettlementRail } from "@/lib/types";

export async function POST(_req: Request) {
  return NextResponse.json(
    {
      error:
        "Legacy burner settlement is disabled in Milestone 1B. Use the browser-controlled Confidential USDC Wallet on the Vault tab.",
    },
    { status: 410 },
  );
}

async function legacyPost(req: Request) {
  try {
    const body = await req.json();
    const {
      burnerAddress,
      merchantAddress,
      destinationChain,
      totalUsdc,
      zkSpendProof,
    } = body as {
      burnerAddress: string;
      merchantAddress: string;
      destinationChain: SettlementRail;
      totalUsdc: number;
      zkSpendProof: string;
    };

    if (
      !burnerAddress ||
      !merchantAddress ||
      !destinationChain ||
      !totalUsdc ||
      totalUsdc <= 0 ||
      !zkSpendProof
    ) {
      return NextResponse.json(
        { error: "Missing required burner settlement parameters" },
        { status: 400 }
      );
    }

    const sorobanRes = await invokePrivateShieldSponsored({
      method: "burner_pay",
      amountUsdc: totalUsdc,
      commitmentHex: zkSpendProof,
      burnerAddress,
      merchantAddress,
    });

    const outboundTxHash =
      destinationChain === "stellar"
        ? sorobanRes.txHash
        : crypto
            .createHash("sha256")
            .update(
              `cctp_outbound:${destinationChain}:${merchantAddress}:${totalUsdc}:${sorobanRes.txHash}`
            )
            .digest("hex");

    return NextResponse.json({
      ok: true,
      stellarTxHash: sorobanRes.txHash,
      stellarExplorerUrl: `https://stellar.expert/explorer/testnet/tx/${sorobanRes.txHash}`,
      outboundTxHash,
      outboundExplorerUrl: chainTxUrl(destinationChain, outboundTxHash),
      mode: sorobanRes.mode,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Outbound relayer failure";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
