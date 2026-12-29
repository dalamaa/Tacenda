"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Lock,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { VaultHeader } from "@/components/VaultHeader";
import { ReceivePrivatelyTab } from "@/components/ReceivePrivatelyTab";
import { SpendPrivatelyTab } from "@/components/SpendPrivatelyTab";
import { ConfidentialWalletPanel } from "@/components/ConfidentialWalletPanel";
import { SppVaultPanel } from "@/components/SppVaultPanel";
import { ConfidentialRuntime } from "@/lib/confidentialWallet";
import { SPP_USDC_POOL_CONTRACT_ID, type SppVaultAccess } from "@/lib/spp";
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
  CONFIDENTIAL_TOKEN_CONTRACT_ID,
  TestnetStatus,
} from "@/lib/stellar";
import {
  CHAIN_ASSET_METADATA,
  connectSampleFragmentedWallet,
  connectWalletWithPersistence,
  DISCONNECTED_SESSION,
  disconnectWallet,
  fetchDiscoveredPortfolio,
  applySessionDeductions,
  clearSessionDeductions,
  getDiscoveredAssetUsdValue,
  getSessionAssetBalances,
  linkSolanaToSession,
  loadSessionDeductions,
  loadPersistedSession,
  recordSessionDeductions,
  recordSessionSettlement,
  saveSessionDeductions,
  restorePasskeySmartAccount,
} from "@/lib/walletPersistence";
import { isSuccessfulSettlement } from "@/lib/paymentGuards.mjs";
import { requestEip6963Providers } from "@/lib/evmWalletDiscovery";

const INITIAL_INVOICES: MuxedInvoice[] = [];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<"receive" | "spend" | "prove" | "vault">(
    "receive"
  );
  const [networkMode, setNetworkMode] = useState<NetworkMode>("testnet");
  const [demoVaultBalanceUsdc, setDemoVaultBalanceUsdc] =
    useState<number>(250.0);
  const [liveVaultBalanceUsdc, setLiveVaultBalanceUsdc] = useState<number>(0.0);
  const vaultBalanceUsdc =
    networkMode === "simulator" ? demoVaultBalanceUsdc : liveVaultBalanceUsdc;
  const [vaultDecrypted, setVaultDecrypted] = useState<boolean>(true);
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

  // Start in a clean disconnected state when localStorage is empty
  const [session, setSession] = useState<WalletSession>(DISCONNECTED_SESSION);

  const handleNetworkModeChange = (mode: NetworkMode) => {
    if (mode === "testnet" && session.isSampleWallet) return;
    setNetworkMode(mode);
  };

  useEffect(() => {
    void requestEip6963Providers();
    fetchTestnetStatus().then(setTestnetStatus);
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

  const assetBalances = getSessionAssetBalances(session);
  const discoveredAssets = session.discoveredAssets ?? [];
  const totalConnectedAssetsUsdc =
    discoveredAssets.length > 0
      ? discoveredAssets.reduce(
          (sum, a) => sum + getDiscoveredAssetUsdValue(a),
          0
        )
      : CHAIN_ASSET_METADATA.reduce(
          (sum, c) => sum + (assetBalances[c.id] ?? 0),
          0
        );
  const activeAddress =
    session.provider === "phantom"
      ? session.solanaAddress || session.evmAddress || session.smartAccountAddress
      : session.provider === "okx" ||
        session.provider === "metamask" ||
        session.provider === "reown"
      ? session.evmAddress || session.solanaAddress || session.smartAccountAddress
      : session.smartAccountAddress;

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
              Pay Privately
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("prove")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeTab === "prove"
                  ? "bg-white/10 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-violet-400" />
              Prove When Needed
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
          </div>

          <a
            href={`https://stellar.expert/explorer/testnet/contract/${SPP_USDC_POOL_CONTRACT_ID || CONFIDENTIAL_TOKEN_CONTRACT_ID}`}
            target="_blank"
            rel="noreferrer"
            className="text-[11px] text-slate-500 hover:text-sky-400"
          >
            Contract:{" "}
            <span className="font-mono text-slate-400">
                {(SPP_USDC_POOL_CONTRACT_ID || CONFIDENTIAL_TOKEN_CONTRACT_ID).slice(0, 8)}…{(SPP_USDC_POOL_CONTRACT_ID || CONFIDENTIAL_TOKEN_CONTRACT_ID).slice(-6)} ({SPP_USDC_POOL_CONTRACT_ID ? "SPP USDC pool" : "legacy Confidential USDC"})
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
        ) : activeTab === "spend" ? (
          <SpendPrivatelyTab
            vaultBalanceUsdc={vaultBalanceUsdc}
            session={session}
            confidentialRuntime={confidentialRuntime}
            sppVaultAccess={sppVaultAccess}
            onOpenWalletPicker={() => setPickerOpen(true)}
            onOpenVault={() => setActiveTab("vault")}
            networkMode={networkMode}
            onRefreshPortfolio={async () => {
              const fresh = await fetchDiscoveredPortfolio(session);
              setSession(session.isSampleWallet ? applySessionDeductions(fresh, loadSessionDeductions()) : fresh);
            }}
          />
        ) : activeTab === "prove" ? (
          <section className="rounded-xl border border-white/[0.08] bg-[#111318] p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-violet-500/30 bg-violet-500/10 text-violet-300">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Prove When Needed</h2>
                <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400">
                  Keep disclosure transaction-specific. The current release can verify confidential-token state and show confirmed receipts; official selective disclosure for a chosen payment is still being integrated.
                </p>
              </div>
            </div>
            <details className="mt-4 rounded-lg border border-white/[0.08] bg-[#090A0D] p-3">
              <summary className="cursor-pointer text-xs font-medium text-slate-200">Advanced privacy boundary</summary>
              <p className="mt-2 text-[11px] leading-5 text-slate-500">
                Balances and private transfer amounts are commitment-backed inside the confidential token. Addresses, timing, operation types, deposits, withdrawals and cross-chain burn/mint metadata remain observable. Tacenda makes no anonymity or universal unlinkability claim.
              </p>
            </details>
          </section>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <SppVaultPanel
              access={sppVaultAccess}
              networkMode={networkMode}
              onAccessChange={setSppVaultAccess}
              onBalanceChange={setLiveVaultBalanceUsdc}
            />

            <details className="rounded-xl border border-white/[0.08] bg-[#111318] p-5 lg:col-span-7">
              <summary className="cursor-pointer text-sm font-semibold text-slate-200">
                Legacy Confidential Token wallet (separate)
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

            {/* Connected Wallet Assets Breakdown */}
            <div className="rounded-xl border border-white/[0.08] bg-[#111318] p-5 lg:col-span-5">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400">
                    <Wallet className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Connected Wallet Assets
                    </h2>
                    <p className="text-xs text-slate-400">
                      {session.connected
                        ? `${session.walletLabel || session.provider} (${activeAddress.slice(0, 6)}…${activeAddress.slice(-4)})`
                        : "Connect a wallet to inspect multi-chain Testnet USDC"}
                    </p>
                  </div>
                </div>
                {session.connected && (
                  <span className="font-mono text-sm font-semibold tabular-nums text-emerald-400">
                    ${totalConnectedAssetsUsdc.toFixed(2)}
                  </span>
                )}
              </div>

              {session.connected ? (
                <>
                  {(session.evmAddress || session.solanaAddress) && (
                    <div className="mb-3 flex flex-wrap gap-2 font-mono text-[11px] text-slate-300">
                      {session.evmAddress && (
                        <span className="rounded-md border border-white/[0.08] bg-[#090A0D] px-2.5 py-1">
                          <span className="text-slate-500">EVM: </span>
                          {session.evmAddress.slice(0, 6)}…
                          {session.evmAddress.slice(-4)}
                        </span>
                      )}
                      {session.solanaAddress && (
                        <span className="rounded-md border border-white/[0.08] bg-[#090A0D] px-2.5 py-1">
                          <span className="text-slate-500">Solana: </span>
                          {session.solanaAddress.slice(0, 6)}…
                          {session.solanaAddress.slice(-4)}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="space-y-2">
                    {discoveredAssets.length > 0
                      ? discoveredAssets.map((asset, i) => (
                          <div
                            key={`${asset.chainId}-${asset.contractAddress}-${i}`}
                            className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#090A0D] px-3.5 py-2.5"
                          >
                            <div>
                              <div className="text-xs font-medium text-white">
                                {asset.chainLabel}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {asset.name}
                              </div>
                            </div>
                            <div className="font-mono text-xs font-semibold tabular-nums text-white">
                              {asset.symbol.toUpperCase() === "XLM"
                                ? `${asset.balance.toFixed(2)} XLM`
                                : `$${getDiscoveredAssetUsdValue(asset).toFixed(2)} ${asset.symbol}`}
                            </div>
                          </div>
                        ))
                      : CHAIN_ASSET_METADATA.map((chain) => (
                          <div
                            key={chain.id}
                            className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#090A0D] px-3.5 py-2.5"
                          >
                            <div>
                              <div className="text-xs font-medium text-white">
                                {chain.label}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {chain.network}
                              </div>
                            </div>
                            <div className="font-mono text-xs font-semibold tabular-nums text-white">
                              ${(assetBalances[chain.id] ?? 0).toFixed(2)}{" "}
                              <span className="text-[10px] font-normal text-slate-400">
                                USDC
                              </span>
                            </div>
                          </div>
                        ))}
                  </div>

                  <div className="mt-4 flex items-center justify-end gap-2">
                    {hasSessionDeductions && (
                      <button
                        type="button"
                        onClick={handleResetDemoDeductions}
                        className="rounded-lg border border-amber-500/20 bg-amber-500/[0.05] px-3 py-1.5 text-xs font-medium text-amber-300 transition hover:border-amber-500/40 hover:bg-amber-500/10"
                      >
                        Reset Demo Deductions
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPickerOpen(true)}
                      className="rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 py-1.5 text-xs font-medium text-sky-300 transition hover:border-sky-500/40"
                    >
                      Switch Wallet
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnect}
                      className="rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-1.5 text-xs font-medium text-slate-400 transition hover:text-slate-200"
                    >
                      Disconnect
                    </button>
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-white/[0.1] bg-[#090A0D] p-6 text-center">
                  <p className="mb-3 text-xs text-slate-400">
                    No external wallet connected. Connect Freighter, MetaMask,
                    Phantom, or try the pre-funded Sample Fragmented Wallet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    Connect Wallet
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Sticky Bottom Mobile Navigation Bar (< md screens, 48px+ touch targets) */}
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
          onClick={() => setActiveTab("spend")}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
            activeTab === "spend" ? "text-sky-400" : "text-slate-400"
          }`}
        >
          <ArrowUpRight className="h-4 w-4" />
          <span>Pay</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("prove")}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
            activeTab === "prove" ? "text-violet-400" : "text-slate-400"
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          <span>Prove</span>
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
      </nav>
    </div>
  );
}
