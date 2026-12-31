import { NextResponse } from "next/server";
import { createGaslessQuote } from "@/lib/gaslessUsdcServer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { customerAddress?: unknown };
    return NextResponse.json(await createGaslessQuote(body.customerAddress));
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Gasless quote failed." }, { status: 400 });
  }
}
