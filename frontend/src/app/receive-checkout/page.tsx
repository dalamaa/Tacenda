"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ReceivingCheckout } from "@/components/ReceivingCheckout";

function ReceiveCheckoutPageContent() {
  const searchParams = useSearchParams();
  return <ReceivingCheckout encodedRequest={searchParams.get("request") || ""} />;
}

export default function ReceiveCheckoutPage() {
  return <Suspense fallback={<main className="mx-auto max-w-3xl px-4 py-8 text-sm text-slate-400">Loading payment request…</main>}><ReceiveCheckoutPageContent /></Suspense>;
}
