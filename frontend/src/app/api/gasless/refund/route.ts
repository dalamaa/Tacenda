import { NextResponse } from "next/server";
import { refundGaslessRequest } from "@/lib/gaslessUsdcServer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { requestId?: unknown };
    return NextResponse.json(await refundGaslessRequest(body.requestId));
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "USDC refund failed." }, { status: 400 });
  }
}
