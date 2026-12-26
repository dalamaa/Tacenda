"use client";

import React, { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Lock } from "lucide-react";
import { VaultHeader } from "@/components/VaultHeader";
import { ReceivePrivatelyTab } from "@/components/ReceivePrivatelyTab";
import { SpendPrivatelyTab } from "@/components/SpendPrivatelyTab";
import {
  AuthProvider,
  BurnerPaymentReceipt,
  MuxedInvoice,
  NetworkMode,
  SettlementRail,
  WalletSession,
} from "@/lib/types";
import {
  fetchTestnetStatus,
  formatMuxedAddress,
  INIT_TX_HASH,
  stellarTxUrl,
  TestnetStatus,
} from "@/lib/stellar";
import {
  clearPersistedSession,
  connectWalletWithPersistence,
  DISCONNECTED_SESSION,
  loadPersistedSession,
} from "@/lib/walletPersistence";

const INITIAL_INVOICES: MuxedInvoice[] = [
  {
    muxedId: 1,
    muxedAddress: formatMuxedAddress(1),
    amountUsdc: 250.0,
    memo: "Q4 Security Audit Retainer",
    paid: true,
    paidVia: "stellar",
    stellarTxHash: INIT_TX_HASH,
    stellarExplorerUrl: stellarTxUrl(INIT_TX_HASH),
    receiptCommitment:
      "8f4e2a1b9c0d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f",
    viewKey: "vk_tacenda_1_demo99a",
    viewKeyHash:
      "0000000000000000000000000000000000000000000000000000000000000000",
    createdAt: "2026-12-25T10:00:00.000Z",
  },
];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<"receive" | "spend">("receive");
  const [networkMode, setNetworkMode] = useState<NetworkMode>("simulator");
  const [vaultBalanceUsdc, setVaultBalanceUsdc] = useState<number>(250.0);
  const [vaultDecrypted, setVaultDecrypted] = useState<boolean>(false);
  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [invoices, setInvoices] = useState<MuxedInvoice[]>(INITIAL_INVOICES);
  const [receipts, setReceipts] = useState<BurnerPaymentReceipt[]>([]);
  const [testnetStatus, setTestnetStatus] = useState<TestnetStatus>({
    healthy: true,
    latestLedger: null,
    networkPassphrase: "Test SDF Network ; September 2015",
  });

  // Start in a clean disconnected state when localStorage is empty
  const [session, setSession] = useState<WalletSession>(DISCONNECTED_SESSION);

  useEffect(() => {
    fetchTestnetStatus().then(setTestnetStatus);
    const saved = loadPersistedSession();
    if (saved) {
      setSession(saved);
      if (saved.isRealWallet) {
        setNetworkMode("testnet");
      }
    }
  }, []);

  const handleConnect = async (
    provider: AuthProvider,
    options?: { chain?: SettlementRail; label?: string }
  ) => {
    const next = await connectWalletWithPersistence(provider, options);
    setSession(next);
    if (next.isRealWallet) {
      setNetworkMode("testnet");
    }
  };

  const handleDisconnect = () => {
    clearPersistedSession();
    setSession(DISCONNECTED_SESSION);
  };

  const handleInvoiceCreated = (inv: MuxedInvoice) => {
    setInvoices((prev) => [inv, ...prev]);
  };

  const handleInvoicePaid = (
    muxedId: number,
    paidVia: SettlementRail,
    inboundTxHash: string,
    stellarTxHash: string,
    stellarExplorerUrl: string
  ) => {
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.muxedId === muxedId && !inv.paid) {
          setVaultBalanceUsdc((bal) => bal + inv.amountUsdc);
          return {
            ...inv,
            paid: true,
            paidVia,
            inboundTxHash,
            stellarTxHash,
            stellarExplorerUrl,
          };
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
    <div className="min-h-screen bg-[#090A0D] pb-20 md:pb-0">
      <VaultHeader
        session={session}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
        vaultBalanceUsdc={vaultBalanceUsdc}
        networkMode={networkMode}
        onToggleNetworkMode={setNetworkMode}
        testnetStatus={testnetStatus}
        vaultDecrypted={vaultDecrypted}
        onToggleVaultDecrypted={() => setVaultDecrypted((prev) => !prev)}
        pickerOpen={pickerOpen}
        onSetPickerOpen={setPickerOpen}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Desktop Segmented Tab Bar */}
        <div className="mb-6 hidden flex-wrap items-center justify-between gap-4 md:flex">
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
              Get Paid Privately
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

          <a
            href="https://stellar.expert/explorer/testnet/contract/CBZAUA6QIWW7LKHBJYV5OFQ5ZVDE6Y2IOHCFQZKB5AZKH2QWRVEUZX3I"
            target="_blank"
            rel="noreferrer"
            className="text-[11px] text-slate-500 hover:text-sky-400"
          >
            Contract:{" "}
            <span className="font-mono text-slate-400">
              CBZAUA6Q…VEUZX3I (Soroban Testnet)
            </span>
          </a>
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
            session={session}
            onOpenWalletPicker={() => setPickerOpen(true)}
            onBurnerPaid={handleBurnerPaid}
            receipts={receipts}
            networkMode={networkMode}
          />
        )}
      </main>

      {/* Sticky Bottom Mobile Navigation Bar (< md screens, 48px+ touch targets) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-3 border-t border-white/[0.1] bg-[#090A0D]/95 backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => setActiveTab("receive")}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
            activeTab === "receive" ? "text-emerald-400" : "text-slate-400"
          }`}
        >
          <ArrowDownLeft className="h-4 w-4" />
          <span>Receive</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("spend")}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
            activeTab === "spend" ? "text-sky-400" : "text-slate-400"
          }`}
        >
          <ArrowUpRight className="h-4 w-4" />
          <span>Spend</span>
        </button>
        <button
          type="button"
          onClick={() => setVaultDecrypted((prev) => !prev)}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
            vaultDecrypted ? "text-emerald-400" : "text-slate-400"
          }`}
        >
          <Lock className="h-4 w-4" />
          <span>
            {vaultDecrypted ? `$${vaultBalanceUsdc.toFixed(0)}` : "Vault"}
          </span>
        </button>
      </nav>
    </div>
  );
}
