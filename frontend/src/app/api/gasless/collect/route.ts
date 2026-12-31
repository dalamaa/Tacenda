import { NextResponse } from "next/server";
import { collectGaslessAuthorization } from "@/lib/gaslessUsdcServer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { requestId?: unknown; customerAddress?: unknown; signature?: unknown };
    return NextResponse.json(await collectGaslessAuthorization(body.requestId, body.customerAddress, body.signature));
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "USDC authorization failed." }, { status: 400 });
  }
}
