"use client";

import React, { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { VaultHeader } from "@/components/VaultHeader";
import { ReceivePrivatelyTab } from "@/components/ReceivePrivatelyTab";
import { SpendPrivatelyTab } from "@/components/SpendPrivatelyTab";
import {
  AuthProvider,
  BurnerPaymentReceipt,
  MuxedInvoice,
  NetworkMode,
  WalletSession,
} from "@/lib/types";
import {
  fetchTestnetStatus,
  formatMuxedAddress,
  TestnetStatus,
} from "@/lib/stellar";

const INITIAL_INVOICES: MuxedInvoice[] = [
  {
    muxedId: 1,
    muxedAddress: formatMuxedAddress(1),
    amountUsdc: 250.0,
    memo: "Q4 Security Audit Retainer",
    paid: true,
    paidVia: "stellar-usdc",
    receiptCommitment:
      "8f4e2a1b9c0d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f",
    viewKey: "vk_stellar_1_demo99a",
    viewKeyHash:
      "0000000000000000000000000000000000000000000000000000000000000000",
    createdAt: "2026-12-25T10:00:00.000Z",
  },
];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<"receive" | "spend">("receive");
  const [networkMode, setNetworkMode] = useState<NetworkMode>("simulator");
  const [vaultBalanceUsdc, setVaultBalanceUsdc] = useState<number>(250.0);
  const [invoices, setInvoices] = useState<MuxedInvoice[]>(INITIAL_INVOICES);
  const [receipts, setReceipts] = useState<BurnerPaymentReceipt[]>([]);
  const [testnetStatus, setTestnetStatus] = useState<TestnetStatus>({
    healthy: true,
    latestLedger: null,
    networkPassphrase: "Test SDF Network ; September 2015",
  });

  const [session, setSession] = useState<WalletSession>({
    connected: true,
    provider: "passkey",
    smartAccountAddress:
      "CB7XPASSKEYSMARTACCOUNT2026STELLARSHIELDPRIVACY777",
    evmAddress: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
  });

  useEffect(() => {
    fetchTestnetStatus().then(setTestnetStatus);
  }, []);

  const handleConnect = (provider: AuthProvider) => {
    setSession({
      connected: true,
      provider,
      smartAccountAddress:
        provider === "passkey"
          ? "CB7XPASSKEYSMARTACCOUNT2026STELLARSHIELDPRIVACY777"
          : "GDWALLETFALLBACK2026STELLARSHIELDPRIVACY999",
      evmAddress: session.evmAddress,
    });
  };

  const handleDisconnect = () => {
    setSession((prev) => ({ ...prev, connected: false }));
  };

  const handleInvoiceCreated = (inv: MuxedInvoice) => {
    setInvoices((prev) => [inv, ...prev]);
  };

  const handleInvoicePaid = (
    muxedId: number,
    paidVia: "stellar-usdc" | "cctp-base" | "cctp-arbitrum",
    txHash: string
  ) => {
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.muxedId === muxedId && !inv.paid) {
          setVaultBalanceUsdc((bal) => bal + inv.amountUsdc);
          return { ...inv, paid: true, paidVia, txHash };
        }
        return inv;
      })
    );
  };

  const handleBurnerPaid = (
    stellarUsedUsdc: number,
    receipt: BurnerPaymentReceipt
  ) => {
    setVaultBalanceUsdc((bal) => Math.max(0, bal - stellarUsedUsdc));
    setReceipts((prev) => [receipt, ...prev]);
  };

  return (
    <div className="min-h-screen bg-[#090A0D]">
      <VaultHeader
        session={session}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
        vaultBalanceUsdc={vaultBalanceUsdc}
        networkMode={networkMode}
        onToggleNetworkMode={setNetworkMode}
        testnetStatus={testnetStatus}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Segmented Tab Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#111318] p-1">
            <button
              type="button"
              onClick={() => setActiveTab("receive")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeTab === "receive"
                  ? "bg-white/10 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-400" />
              Receive Privately
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("spend")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeTab === "spend"
                  ? "bg-white/10 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <ArrowUpRight className="h-3.5 w-3.5 text-sky-400" />
              Spend Privately
            </button>
          </div>

          <div className="text-[11px] text-slate-500">
            Contract:{" "}
            <span className="font-mono text-slate-400">
              private_shield (Soroban Testnet)
            </span>
          </div>
        </div>

        {activeTab === "receive" ? (
          <ReceivePrivatelyTab
            invoices={invoices}
            onInvoiceCreated={handleInvoiceCreated}
            onInvoicePaid={handleInvoicePaid}
            networkMode={networkMode}
          />
        ) : (
          <SpendPrivatelyTab
            vaultBalanceUsdc={vaultBalanceUsdc}
            evmAddress={session.evmAddress}
            onConnectEvm={() =>
              setSession((prev) => ({
                ...prev,
                evmAddress: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
              }))
            }
            onBurnerPaid={handleBurnerPaid}
            receipts={receipts}
            networkMode={networkMode}
          />
        )}
      </main>
    </div>
  );
}
