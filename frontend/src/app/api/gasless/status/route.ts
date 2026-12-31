import { NextResponse } from "next/server";
import { getGaslessStatus } from "@/lib/gaslessUsdcServer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const id = new URL(request.url).searchParams.get("requestId");
    return NextResponse.json(await getGaslessStatus(id));
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Gasless status could not be reconciled." }, { status: 400 });
  }
}
