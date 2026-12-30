"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  History,
  Lock,
} from "lucide-react";
import { VaultHeader } from "@/components/VaultHeader";
import { ReceivePrivatelyTab } from "@/components/ReceivePrivatelyTab";
import { SpendPrivatelyTab } from "@/components/SpendPrivatelyTab";
import { ConfidentialWalletPanel } from "@/components/ConfidentialWalletPanel";
import { SppVaultPanel, VERIFIED_SPP_PRIMARY_ADDRESS } from "@/components/SppVaultPanel";
import { GasStationPanel } from "@/components/GasStationPanel";
import { ActivityPanel, getUnresolvedActivityCount } from "@/components/ActivityPanel";
import { ConfidentialRuntime } from "@/lib/confidentialWallet";
import { type SppVaultAccess } from "@/lib/spp";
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
  TestnetStatus,
} from "@/lib/stellar";
import {
  connectSampleFragmentedWallet,
  connectWalletWithPersistence,
  DISCONNECTED_SESSION,
  disconnectWallet,
  fetchDiscoveredPortfolio,
  applySessionDeductions,
  clearSessionDeductions,
  linkSolanaToSession,
  loadSessionDeductions,
  loadPersistedSession,
  recordSessionDeductions,
  recordSessionSettlement,
  saveSessionDeductions,
  restorePasskeySmartAccount,
  savePersistedSession,
} from "@/lib/walletPersistence";
import { isSuccessfulSettlement } from "@/lib/paymentGuards.mjs";
import { requestEip6963Providers } from "@/lib/evmWalletDiscovery";

const INITIAL_INVOICES: MuxedInvoice[] = [];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<"pay" | "receive" | "vault" | "activity">("pay");
  const [networkMode, setNetworkMode] = useState<NetworkMode>("testnet");
  const [demoVaultBalanceUsdc, setDemoVaultBalanceUsdc] =
    useState<number>(250.0);
  const [liveVaultBalanceUsdc, setLiveVaultBalanceUsdc] = useState<number>(0.0);
  const vaultBalanceUsdc =
    networkMode === "simulator" ? demoVaultBalanceUsdc : liveVaultBalanceUsdc;
  const [vaultDecrypted, setVaultDecrypted] = useState<boolean>(false);
  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [invoices, setInvoices] = useState<MuxedInvoice[]>(INITIAL_INVOICES);
  const [receipts, setReceipts] = useState<BurnerPaymentReceipt[]>([]);
  const [testnetStatus, setTestnetStatus] = useState<TestnetStatus>({
    healthy: true,
    latestLedger: null,
    networkPassphrase: "Test SDF Network ; September 2015",
  });
  const [hasSessionDeductions, setHasSessionDeductions] = useState(false);
  const [confidentialRuntime, setConfidentialRuntime] =
    useState<ConfidentialRuntime | null>(null);
  const [sppVaultAccess, setSppVaultAccess] =
    useState<SppVaultAccess | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [connectionBusy, setConnectionBusy] = useState(false);
  const [newPaymentRequest, setNewPaymentRequest] = useState(0);
  const [gasStationOpen, setGasStationOpen] = useState(false);
  const [gasStationRequiredWei, setGasStationRequiredWei] = useState("0");
  const [activityCount, setActivityCount] = useState(0);

  // Start in a clean disconnected state when localStorage is empty
  const [session, setSession] = useState<WalletSession>(DISCONNECTED_SESSION);

  const handleNetworkModeChange = (mode: NetworkMode) => {
    if (mode === "testnet" && session.isSampleWallet) return;
    setNetworkMode(mode);
  };

  useEffect(() => {
    void requestEip6963Providers();
    fetchTestnetStatus().then(setTestnetStatus);
    setActivityCount(getUnresolvedActivityCount());
    const refreshActivityCount = () => setActivityCount(getUnresolvedActivityCount());
    window.addEventListener("storage", refreshActivityCount);
    window.addEventListener("tacenda:activity-changed", refreshActivityCount);
    const saved = loadPersistedSession();
    if (saved) {
      const deductions = saved.isSampleWallet ? loadSessionDeductions() : [];
      setHasSessionDeductions(deductions.length > 0);
      setSession(applySessionDeductions(saved, deductions));
      if (saved.isRealWallet) {
        setNetworkMode("testnet");
      }
      if (!saved.isSampleWallet) {
        fetchDiscoveredPortfolio(saved).then((enriched) =>
          setSession(enriched)
        );
        if (saved.provider === "passkey") {
          restorePasskeySmartAccount().then((restored) => {
            if (!restored) return;
            setSession((current) => ({
              ...current,
              smartAccountAddress: restored.address,
              passkeyCredentialId: restored.credentialId,
              connected: true,
              isRealWallet: true,
            }));
          });
        }
      }
    }
    return () => {
      window.removeEventListener("storage", refreshActivityCount);
      window.removeEventListener("tacenda:activity-changed", refreshActivityCount);
    };
  }, []);

  const handleConnect = async (
    provider: AuthProvider,
    options?: { chain?: SettlementRail; label?: string }
  ) => {
    if (connectionBusy) return;
    setConnectionError(null);
    setConnectionBusy(true);
    try {
      if (provider === "sample") {
        const next = connectSampleFragmentedWallet();
        setNetworkMode("simulator");
        setSession(applySessionDeductions(next, loadSessionDeductions()));
        return;
      }
      const connected = await connectWalletWithPersistence(provider, options);
      // Passkey authorization is an additional Stellar settlement principal. Keep
      // the already-connected EVM wallet as the external funding source.
      const next =
        provider === "passkey"
          ? {
              ...connected,
              evmAddress: session.evmAddress || connected.evmAddress,
              solanaAddress: session.solanaAddress || connected.solanaAddress,
            }
          : connected;
      setSession(next);
      if (next.isRealWallet) {
        setNetworkMode("testnet");
      }
      const enriched = await fetchDiscoveredPortfolio(next);
      setSession(enriched);
    } catch (nextError) {
      const message =
        nextError instanceof Error
          ? nextError.message
          : "Wallet setup failed. No wallet session was replaced.";
      setConnectionError(message);
      throw nextError;
    } finally {
      setConnectionBusy(false);
    }
  };

  const handleDisconnect = () => {
    setConnectionError(null);
    const clean = disconnectWallet();
    setSession(clean);
  };

  const handleConnectStellarSigner = async (): Promise<void> => {
    if (connectionBusy) return;
    setConnectionBusy(true);
    setConnectionError(null);
    try {
      const stellar = await connectWalletWithPersistence("freighter", { chain: "stellar", label: "Freighter public Stellar signer" });
      if (!stellar.connected || !stellar.smartAccountAddress.startsWith("G")) {
        throw new Error("Freighter did not provide a valid public Stellar G-account.");
      }
      const merged = session.connected && !session.isSampleWallet
        ? {
            ...session,
            smartAccountAddress: stellar.smartAccountAddress,
            isRealWallet: true,
            walletLabel: `${session.walletLabel || session.provider} + Freighter`,
          }
        : stellar;
      savePersistedSession(merged);
      setNetworkMode("testnet");
      setSession(await fetchDiscoveredPortfolio(merged));
    } catch (error) {
      setConnectionError(error instanceof Error ? error.message : "The public Stellar signer could not be connected.");
    } finally {
      setConnectionBusy(false);
    }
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
    if (networkMode !== "simulator") return;
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.muxedId === muxedId && !inv.paid) {
          if (networkMode === "simulator") {
            setDemoVaultBalanceUsdc((bal) => bal + inv.amountUsdc);
          } else {
            setLiveVaultBalanceUsdc((bal) => bal + inv.amountUsdc);
          }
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
    if (networkMode !== "simulator") return;
    if (!isSuccessfulSettlement(receipt)) return;
    const paymentId = receipt.paymentId || receipt.outboundTxHash;
    if (!recordSessionSettlement(paymentId)) {
      setReceipts((previous) =>
        previous.some((item) => item.paymentId === paymentId)
          ? previous
          : [receipt, ...previous]
      );
      return;
    }

    const newDeductions = receipt.sources
      .filter(
        (source) =>
          source.chainId !== undefined &&
          source.symbol &&
          !source.label.toLowerCase().includes("confidential vault")
      )
      .map((source) => ({
        chainId: String(source.chainId),
        symbol: source.symbol as string,
        amountUsdc: source.amountUsdc,
      }));
    if (newDeductions.length > 0) {
      saveSessionDeductions(
        recordSessionDeductions(loadSessionDeductions(), newDeductions)
      );
      setHasSessionDeductions(true);
    }

    if (networkMode === "simulator") {
      setDemoVaultBalanceUsdc((bal) => Math.max(0, bal - stellarUsedUsdc));
    } else {
      setLiveVaultBalanceUsdc((bal) => Math.max(0, bal - stellarUsedUsdc));
    }
    setSession((current) => applySessionDeductions(current, newDeductions));
    setReceipts((prev) => [receipt, ...prev]);
  };

  const handleResetDemoDeductions = async () => {
    clearSessionDeductions();
    setHasSessionDeductions(false);
    if (session.isSampleWallet) {
      setSession(connectSampleFragmentedWallet());
      return;
    }
    if (session.connected) {
      const fresh = await fetchDiscoveredPortfolio(session);
      setSession(fresh);
    }
  };

  return (
    <div className="min-h-screen bg-[#090A0D] pb-20 md:pb-0">
      <VaultHeader
        session={session}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
        connectionBusy={connectionBusy}
        connectionError={connectionError}
        vaultBalanceUsdc={vaultBalanceUsdc}
        networkMode={networkMode}
        onToggleNetworkMode={handleNetworkModeChange}
        testnetStatus={testnetStatus}
        vaultDecrypted={vaultDecrypted}
        onToggleVaultDecrypted={() => setVaultDecrypted((prev) => !prev)}
        pickerOpen={pickerOpen}
        onSetPickerOpen={setPickerOpen}
        onLinkSolana={() => linkSolanaToSession(session).then(setSession)}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <nav aria-label="Primary navigation" className="mb-5 flex items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#111318] p-1">
            <button
              type="button"
              onClick={() => setActiveTab("pay")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeTab === "pay"
                  ? "bg-white/10 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <ArrowUpRight className="h-3.5 w-3.5 text-sky-400" />
              Pay
            </button>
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
              Receive
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("vault")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeTab === "vault"
                  ? "bg-white/10 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Lock className="h-3.5 w-3.5 text-emerald-400" />
              Vault
            </button>
            <button type="button" onClick={() => setActiveTab("activity")} className={`relative inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${activeTab === "activity" ? "bg-white/10 text-white" : "text-slate-400 hover:text-slate-200"}`}>
              <History className="h-3.5 w-3.5 text-slate-300" />Activity
              {activityCount > 0 && <span aria-label={`${activityCount} unresolved payment`} className="min-w-4 rounded-full bg-amber-400 px-1 text-center text-[9px] font-bold text-slate-950">{activityCount}</span>}
            </button>
          </div>
          <span className="hidden text-[10px] text-slate-500 lg:inline">Testnet workspace</span>
        </nav>

        {activeTab === "receive" ? (
          <ReceivePrivatelyTab
            invoices={invoices}
            onInvoiceCreated={handleInvoiceCreated}
            onInvoicePaid={handleInvoicePaid}
            networkMode={networkMode}
          />
        ) : activeTab === "pay" ? (
          <SpendPrivatelyTab
            vaultBalanceUsdc={vaultBalanceUsdc}
            session={session}
            confidentialRuntime={confidentialRuntime}
            sppVaultAccess={sppVaultAccess}
            onOpenWalletPicker={() => setPickerOpen(true)}
            onOpenVault={() => setActiveTab("vault")}
            onOpenGasStation={(requiredWei) => {
              setGasStationRequiredWei(requiredWei || "0");
              setGasStationOpen(true);
            }}
            onSwitchWallet={() => setPickerOpen(true)}
            onDisconnectWallet={handleDisconnect}
            hasSessionDeductions={hasSessionDeductions}
            onResetDemoDeductions={() => void handleResetDemoDeductions()}
            networkMode={networkMode}
            newPaymentRequest={newPaymentRequest}
            onRefreshPortfolio={async () => {
              const fresh = await fetchDiscoveredPortfolio(session);
              setSession(session.isSampleWallet ? applySessionDeductions(fresh, loadSessionDeductions()) : fresh);
            }}
          />
        ) : activeTab === "activity" ? (
          <ActivityPanel onResume={() => setActiveTab("pay")} />
        ) : (
          <div className="space-y-3">
            <SppVaultPanel
              access={sppVaultAccess}
              networkMode={networkMode}
              onAccessChange={(access) => {
                setSppVaultAccess(access);
                setVaultDecrypted(Boolean(access));
              }}
              onBalanceChange={setLiveVaultBalanceUsdc}
              onStartPayment={() => { setActiveTab("pay"); setNewPaymentRequest((current) => current + 1); }}
            />

            <details className="rounded-xl border border-white/[0.08] bg-[#111318] p-4">
              <summary className="cursor-pointer text-sm font-semibold text-slate-200">
                Legacy recovery details
              </summary>
              <p className="mt-2 text-[11px] leading-5 text-slate-500">
                Preserved for legacy recovery records and the existing OpenZeppelin confidential-token route. It is not the SPP Vault and is not required for Receive Privately or Pay Privately.
              </p>
              <div className="mt-4">
                <ConfidentialWalletPanel
                  session={session}
                  networkMode={networkMode}
                  onBalanceChange={() => undefined}
                  onRuntimeChange={setConfidentialRuntime}
                  onConnectPasskey={() =>
                    handleConnect("passkey", {
                      chain: "stellar",
                      label: "Passkey Smart Account",
                    })
                  }
                  connectionError={connectionError}
                />
              </div>
            </details>

          </div>
        )}
      </main>

      <GasStationPanel
        open={gasStationOpen}
        networkMode={networkMode}
        sourceAddress={/^G[A-Z2-7]{55}$/.test(session.smartAccountAddress) ? session.smartAccountAddress : null}
        destinationAddress={session.evmAddress}
        protectedStellarAddress={sppVaultAccess?.fundingIdentity.address || VERIFIED_SPP_PRIMARY_ADDRESS}
        requiredGasWei={gasStationRequiredWei}
        onConnectStellar={handleConnectStellarSigner}
        onOpenWalletPicker={() => setPickerOpen(true)}
        onClose={() => setGasStationOpen(false)}
          onReturnToPay={() => { setGasStationOpen(false); setActiveTab("pay"); }}
        onRefreshPortfolio={async () => {
          const fresh = await fetchDiscoveredPortfolio(session);
          setSession(session.isSampleWallet ? applySessionDeductions(fresh, loadSessionDeductions()) : fresh);
        }}
      />

      {/* Sticky Bottom Mobile Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 border-t border-white/[0.1] bg-[#090A0D]/95 backdrop-blur-md md:hidden"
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
          onClick={() => setActiveTab("pay")}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
            activeTab === "pay" ? "text-sky-400" : "text-slate-400"
          }`}
        >
          <ArrowUpRight className="h-4 w-4" />
          <span>Pay</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("vault")}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
            activeTab === "vault" ? "text-emerald-400" : "text-slate-400"
          }`}
        >
          <Lock className="h-4 w-4" />
          <span>
            {vaultDecrypted ? `$${vaultBalanceUsdc.toFixed(0)}` : "Vault"}
          </span>
        </button>
        <button type="button" onClick={() => setActiveTab("activity")} className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${activeTab === "activity" ? "text-sky-400" : "text-slate-400"}`}><History className="h-4 w-4" /><span>Activity{activityCount > 0 ? ` · ${activityCount}` : ""}</span></button>
      </nav>
    </div>
  );
}
