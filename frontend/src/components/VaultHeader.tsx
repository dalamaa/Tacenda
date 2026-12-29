"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  Eye,
  EyeOff,
  Fingerprint,
  Layers,
  Lock,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import {
  AuthProvider,
  NetworkMode,
  SettlementRail,
  WalletSession,
} from "@/lib/types";
import { TestnetStatus } from "@/lib/stellar";
import {
  CHAIN_ASSET_METADATA,
  getDiscoveredAssetUsdValue,
  getSessionAssetBalances,
} from "@/lib/walletPersistence";

interface VaultHeaderProps {
  session: WalletSession;
  onConnect: (
    provider: AuthProvider,
    options?: { chain?: SettlementRail; label?: string }
  ) => void | Promise<void>;
  onDisconnect: () => void;
  vaultBalanceUsdc: number;
  networkMode: NetworkMode;
  onToggleNetworkMode: (mode: NetworkMode) => void;
  testnetStatus: TestnetStatus;
  vaultDecrypted?: boolean;
  onToggleVaultDecrypted?: () => void;
  pickerOpen?: boolean;
  onSetPickerOpen?: (open: boolean) => void;
  onLinkSolana?: () => void;
  connectionBusy?: boolean;
  connectionError?: string | null;
}

export function VaultHeader({
  session,
  onConnect,
  onDisconnect,
  vaultBalanceUsdc,
  networkMode,
  onToggleNetworkMode,
  testnetStatus,
  vaultDecrypted,
  onToggleVaultDecrypted,
  pickerOpen,
  onSetPickerOpen,
  onLinkSolana,
  connectionBusy = false,
  connectionError,
}: VaultHeaderProps) {
  const [localDecrypted, setLocalDecrypted] = useState(true);
  const [localPickerOpen, setLocalPickerOpen] = useState(false);
  const [assetsOpen, setAssetsOpen] = useState(false);

  const decrypted = vaultDecrypted ?? localDecrypted;
  const toggleDecrypted =
    onToggleVaultDecrypted ?? (() => setLocalDecrypted((prev) => !prev));

  const modalOpen = pickerOpen ?? localPickerOpen;
  const setModalOpen = onSetPickerOpen ?? setLocalPickerOpen;

  const shortAddr = (addr: string) => `${addr.slice(0, 6)}…${addr.slice(-4)}`;

  const activeAddress =
    session.provider === "phantom"
      ? session.solanaAddress || session.evmAddress || session.smartAccountAddress
      : session.provider === "okx" ||
        session.provider === "metamask" ||
        session.provider === "reown"
      ? session.evmAddress || session.solanaAddress || session.smartAccountAddress
      : session.smartAccountAddress;

  const assetBalances = getSessionAssetBalances(session);
  const discoveredAssets = session.discoveredAssets ?? [];
  const totalConnectedUsdc =
    discoveredAssets.length > 0
      ? discoveredAssets.reduce(
          (sum, a) => sum + getDiscoveredAssetUsdValue(a),
          0
        )
      : CHAIN_ASSET_METADATA.reduce(
          (sum, c) => sum + (assetBalances[c.id] ?? 0),
          0
        );
  const availableBalanceUsdc = totalConnectedUsdc + vaultBalanceUsdc;

  const chooseWallet = (
    provider: AuthProvider,
    chain: SettlementRail,
    label: string
  ) => {
    if (connectionBusy) return;
    setModalOpen(false);
    setAssetsOpen(false);
    void Promise.resolve(onConnect(provider, { chain, label })).catch(() => {
      // The page owns the visible error state. This boundary prevents a
      // rejected WebAuthn/relayer promise from becoming an unhandled event
      // error while the picker is closing.
    });
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#090A0D]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tracking-tight text-white">
                  Tacenda
                </span>
                <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  Testnet
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                Two-Way Personal Financial Privacy on Stellar
              </p>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex flex-wrap items-center justify-end gap-2">
            {(connectionBusy || connectionError) && (
              <div
                role={connectionBusy ? "status" : "alert"}
                aria-live="polite"
                className={`max-w-[min(28rem,72vw)] truncate rounded-lg border px-2.5 py-1.5 text-[11px] ${
                  connectionBusy
                    ? "border-sky-500/25 bg-sky-500/[0.08] text-sky-200"
                    : "border-amber-500/30 bg-amber-500/[0.08] text-amber-100"
                }`}
                title={connectionBusy ? "Connecting to the selected wallet…" : connectionError || undefined}
              >
                {connectionBusy ? "Connecting to selected wallet…" : connectionError}
              </div>
            )}
            {/* Testnet / Live Demo Simulator Toggle */}
            <div className="hidden items-center rounded-lg border border-white/[0.08] bg-[#111318] p-0.5 text-[11px] sm:flex">
              <button
                type="button"
                onClick={() => onToggleNetworkMode("simulator")}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  networkMode === "simulator"
                    ? "bg-white/10 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Demo Simulator
              </button>
              <button
                type="button"
                onClick={() => onToggleNetworkMode("testnet")}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  networkMode === "testnet"
                    ? "bg-sky-500/20 text-sky-300"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Live Testnet
              </button>
            </div>

            {/* Stellar Testnet Status Badge */}
            <div
              className="hidden items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#111318] px-2.5 py-1.5 text-[11px] text-slate-300 lg:flex"
              title={testnetStatus.networkPassphrase}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  testnetStatus.healthy ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              <span className="font-mono text-slate-400">
                {testnetStatus.latestLedger
                  ? `Ledger #${testnetStatus.latestLedger.toLocaleString()}`
                  : "Testnet RPC"}
              </span>
            </div>

            {/* Encrypted Confidential Vault Balance Pill */}
            <button
              type="button"
              onClick={toggleDecrypted}
              className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/[0.07] px-2.5 py-1.5 text-xs transition hover:border-emerald-500/40 hover:bg-emerald-500/[0.12] sm:px-3"
              title="Click to toggle local masking of your Confidential Vault & Available balances"
            >
              <Lock className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.75} />
              <span className="text-[11px] font-medium text-emerald-300/90">
                Vault:
              </span>
              <span className="font-mono font-semibold tabular-nums text-white">
                {decrypted ? `$${vaultBalanceUsdc.toFixed(2)}` : "••••••"}
              </span>
              {decrypted ? (
                <EyeOff className="h-3.5 w-3.5 text-slate-400" />
              ) : (
                <Eye className="h-3.5 w-3.5 text-slate-400" />
              )}
            </button>

            {/* Connected Wallet + Vault Available Balance Pill */}
            {session.connected && (
              <button
                type="button"
                onClick={() => setAssetsOpen((prev) => !prev)}
                className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-sky-500/25 bg-sky-500/[0.08] px-2.5 py-1.5 text-xs transition hover:border-sky-500/40 hover:bg-sky-500/[0.14] sm:px-3"
                title="Total Available Balance (Connected Wallet Assets + Confidential Vault)"
              >
                <span className="text-[11px] font-medium text-sky-300/90">
                  Available:
                </span>
                <span className="font-mono font-semibold tabular-nums text-white">
                  {decrypted ? `$${availableBalanceUsdc.toFixed(2)}` : "••••••"}
                </span>
              </button>
            )}

            {/* Disconnected-First Unified Wallet Picker */}
            {session.connected && activeAddress ? (
              <div className="relative">
                <div className="flex min-h-[36px] items-center gap-2 rounded-lg border border-white/[0.1] bg-[#181B22] px-2.5 py-1.5 text-xs sm:px-3">
                  <button
                    type="button"
                    onClick={() => setAssetsOpen((prev) => !prev)}
                    className="flex items-center gap-2 text-left transition hover:opacity-85"
                    title="View Connected Wallet Assets breakdown"
                  >
                    <Wallet className="h-3.5 w-3.5 text-sky-400" />
                    <span className="font-mono text-slate-200">
                      {shortAddr(activeAddress)}
                    </span>
                    <span className="hidden rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-slate-400 sm:inline">
                      {session.walletLabel || session.provider}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                        assetsOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAssetsOpen(false);
                      setModalOpen(true);
                    }}
                    className="text-[11px] text-sky-400 hover:text-sky-300"
                  >
                    Switch
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAssetsOpen(false);
                      onDisconnect();
                    }}
                    className="text-[11px] text-slate-500 hover:text-slate-300"
                  >
                    Disconnect
                  </button>
                </div>

                {/* Connected Wallet Assets Popover */}
                {assetsOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setAssetsOpen(false)}
                    />
                    <div className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-white/[0.1] bg-[#111318] p-4 shadow-2xl">
                      <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                        <div>
                          <div className="text-xs font-semibold text-white">
                            Connected Wallet Assets
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {session.walletLabel || session.provider} •{" "}
                            <span className="font-mono">
                              {shortAddr(activeAddress)}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono text-xs font-semibold tabular-nums text-emerald-400">
                          ${totalConnectedUsdc.toFixed(2)}
                        </span>
                      </div>

                      {(session.evmAddress || session.solanaAddress) && (
                        <div className="mb-2.5 space-y-1 rounded-lg border border-white/[0.06] bg-[#090A0D] px-2.5 py-2 font-mono text-[10px] text-slate-300">
                          {session.evmAddress && (
                            <div className="truncate">
                              <span className="text-slate-500">EVM: </span>
                              {shortAddr(session.evmAddress)}
                            </div>
                          )}
                          {session.solanaAddress ? (
                            <div className="truncate">
                              <span className="text-slate-500">Solana: </span>
                              {shortAddr(session.solanaAddress)}
                            </div>
                          ) : (
                            onLinkSolana && (
                              <button
                                type="button"
                                onClick={onLinkSolana}
                                className="mt-1 inline-flex items-center gap-1 rounded border border-purple-500/30 bg-purple-500/10 px-2 py-0.5 text-[10px] font-medium text-purple-300 transition hover:bg-purple-500/20"
                              >
                                + Connect Solana
                              </button>
                            )
                          )}
                        </div>
                      )}

                      <div className="space-y-1.5">
                        {discoveredAssets.length > 0
                          ? discoveredAssets.map((asset, i) => (
                              <div
                                key={`${asset.chainId}-${asset.contractAddress}-${i}`}
                                className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#090A0D] px-3 py-2"
                              >
                                <div>
                                  <div className="text-xs font-medium text-slate-200">
                                    {asset.chainLabel}
                                  </div>
                                  <div className="text-[10px] text-slate-500">
                                    {asset.symbol}
                                  </div>
                                </div>
                                <span className="font-mono text-xs font-semibold tabular-nums text-white">
                                  {asset.symbol.toUpperCase() === "XLM"
                                    ? `${asset.balance.toFixed(2)} XLM`
                                    : `$${getDiscoveredAssetUsdValue(asset).toFixed(2)} ${asset.symbol}`}
                                </span>
                              </div>
                            ))
                          : CHAIN_ASSET_METADATA.map((chain) => (
                              <div
                                key={chain.id}
                                className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#090A0D] px-3 py-2"
                              >
                                <div>
                                  <div className="text-xs font-medium text-slate-200">
                                    {chain.label}
                                  </div>
                                  <div className="text-[10px] text-slate-500">
                                    {chain.network}
                                  </div>
                                </div>
                                <span className="font-mono text-xs font-semibold tabular-nums text-white">
                                  ${(assetBalances[chain.id] ?? 0).toFixed(2)}{" "}
                                  <span className="text-[10px] font-normal text-slate-400">
                                    USDC
                                  </span>
                                </span>
                              </div>
                            ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                disabled={connectionBusy}
                className="flex min-h-[36px] items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                <Wallet className="h-3.5 w-3.5" />
                {connectionBusy ? "Connecting…" : "Connect Wallet"}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Unified Multi-Wallet Chooser Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#111318] p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Connect Wallet
                </h3>
                <p className="text-xs text-slate-400">
                  Choose a Stellar, EVM, or Solana wallet. Connecting a real
                  wallet activates Live Testnet mode.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Stellar */}
              <div>
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Stellar Testnet
                </div>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      chooseWallet("freighter", "stellar", "Freighter (Varial)")
                    }
                    className="flex min-h-[46px] w-full items-center justify-between rounded-lg border border-sky-500/30 bg-sky-500/10 px-3.5 py-2.5 text-left transition hover:bg-sky-500/15"
                  >
                    <div className="flex items-center gap-2.5">
                      <Wallet className="h-4 w-4 text-sky-400" />
                      <div>
                        <div className="text-xs font-semibold text-white">
                          Freighter (Varial)
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Native Stellar extension via @stellar/freighter-api
                        </div>
                      </div>
                    </div>
                    <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                      Recommended
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      chooseWallet("passkey", "stellar", "Passkey Smart Account")
                    }
                    className="flex min-h-[46px] w-full items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-left transition hover:bg-emerald-500/15"
                  >
                    <div className="flex items-center gap-2.5">
                      <Fingerprint className="h-4 w-4 text-emerald-400" />
                      <div>
                        <div className="text-xs font-semibold text-white">
                          Passkey Smart Account
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Official Testnet WebAuthn account with fee-only sponsorship
                        </div>
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Multi-Chain Wallets (Auto-Scan) */}
              <div>
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Multi-Chain Wallets (Auto-Scan)
                </div>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => chooseWallet("okx", "base", "OKX Wallet")}
                    className="flex min-h-[46px] w-full items-center justify-between rounded-lg border border-white/[0.08] bg-[#090A0D] px-3.5 py-2.5 text-left transition hover:border-sky-500/40"
                  >
                    <div className="flex items-center gap-2.5">
                      <Wallet className="h-4 w-4 text-sky-400" />
                      <div>
                        <div className="text-xs font-semibold text-white">
                          OKX Wallet
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Auto-scans EVM + Solana Devnet balances
                        </div>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      chooseWallet("metamask", "base", "MetaMask")
                    }
                    className="flex min-h-[46px] w-full items-center justify-between rounded-lg border border-white/[0.08] bg-[#090A0D] px-3.5 py-2.5 text-left transition hover:border-amber-500/40"
                  >
                    <div className="flex items-center gap-2.5">
                      <Wallet className="h-4 w-4 text-amber-400" />
                      <div>
                        <div className="text-xs font-semibold text-white">
                          MetaMask
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Auto-scans Sepolia, Base, Arbitrum &amp; X Layer
                        </div>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      chooseWallet("phantom", "solana", "Phantom")
                    }
                    className="flex min-h-[46px] w-full items-center justify-between rounded-lg border border-white/[0.08] bg-[#090A0D] px-3.5 py-2.5 text-left transition hover:border-purple-500/40"
                  >
                    <div className="flex items-center gap-2.5">
                      <Smartphone className="h-4 w-4 text-purple-400" />
                      <div>
                        <div className="text-xs font-semibold text-white">
                          Phantom
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Auto-scans Solana Devnet + EVM balances
                        </div>
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Sample Fragmented Wallet for Testnet Auto-Combine */}
              <div className="border-t border-white/[0.08] pt-3">
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-400/90">
                  Testnet Quick-Start (No Pre-Funded Wallet Needed)
                </div>
                <button
                  type="button"
                  onClick={() =>
                    chooseWallet(
                      "sample",
                      "base",
                      "Sample Fragmented Wallet"
                    )
                  }
                  className="flex min-h-[50px] w-full items-center justify-between rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-left transition hover:bg-emerald-500/15"
                >
                  <div className="flex items-center gap-2.5">
                    <Layers className="h-4 w-4 shrink-0 text-emerald-400" />
                    <div>
                      <div className="text-xs font-semibold text-white">
                        Try Sample Fragmented Wallet
                      </div>
                      <div className="text-[11px] text-slate-300">
                        $4.00 Base Sepolia + $3.00 Arbitrum Sepolia + $5.00
                        Solana Devnet
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                    $12 Testnet
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
