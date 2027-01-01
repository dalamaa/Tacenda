"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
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

interface VaultHeaderProps {
  session: WalletSession;
  onConnect: (
    provider: AuthProvider,
    options?: { chain?: SettlementRail; label?: string }
  ) => void | Promise<void>;
  onDisconnectStellar: () => void;
  onDisconnectEvm: () => void;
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
  onDisconnectStellar,
  onDisconnectEvm,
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

  const decrypted = vaultDecrypted ?? localDecrypted;
  const toggleDecrypted =
    onToggleVaultDecrypted ?? (() => setLocalDecrypted((prev) => !prev));

  const modalOpen = pickerOpen ?? localPickerOpen;
  const setModalOpen = onSetPickerOpen ?? setLocalPickerOpen;

  const shortAddr = (addr: string) => `${addr.slice(0, 6)}…${addr.slice(-4)}`;

  const chooseWallet = (
    provider: AuthProvider,
    chain: SettlementRail,
    label: string
  ) => {
    if (connectionBusy) return;
    setModalOpen(false);
    void Promise.resolve(onConnect(provider, { chain, label })).catch(() => {
      // The page owns the visible error state. This boundary prevents a
      // rejected WebAuthn/relayer promise from becoming an unhandled event
      // error while the picker is closing.
    });
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#090A0D]/90 backdrop-blur-md">
        <div className="mx-auto flex min-h-14 w-[calc(100%_-_32px)] flex-wrap items-center justify-between gap-2 py-2 lg:w-[85vw] sm:flex-nowrap sm:gap-3 sm:py-0 xl:w-[60vw]">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-semibold tracking-tight text-white">
                  Tacenda
                </span>
                <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider text-slate-400">
                  Testnet
                </span>
              </div>
              <p className="hidden max-w-[18rem] truncate whitespace-nowrap text-[10px] text-slate-500 xl:block">
                Pay, receive and spend with Stellar private settlement
              </p>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-2 sm:w-auto sm:flex-1 lg:flex-nowrap">
            <Link
              href="/guided-demo"
              className="inline-flex min-h-[32px] items-center whitespace-nowrap rounded-md border border-sky-400/25 bg-sky-400/[0.06] px-2.5 text-[10px] font-semibold text-sky-200 transition hover:border-sky-400/45 hover:bg-sky-400/[0.12]"
            >
              Explore Guided Demo
            </Link>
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
            <div className="hidden items-center rounded-md border border-white/[0.08] bg-[#111318] p-0.5 text-[10px] sm:flex">
              <button
                type="button"
                onClick={() => onToggleNetworkMode("simulator")}
                  className={`whitespace-nowrap rounded-md px-2 py-0.5 font-medium transition ${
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
                  className={`whitespace-nowrap rounded-md px-2 py-0.5 font-medium transition ${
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
              className="hidden h-7 items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#111318] px-2 text-[10px] text-slate-300 lg:flex"
              title={testnetStatus.networkPassphrase}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  testnetStatus.healthy ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
                <span className="text-slate-400">Testnet</span>
            </div>

            {/* Encrypted Confidential Vault Balance Pill */}
            <button
              type="button"
              onClick={toggleDecrypted}
              className="flex min-h-[32px] items-center gap-1.5 rounded-md border border-emerald-500/25 bg-emerald-500/[0.07] px-2 py-1 text-[11px] transition hover:border-emerald-500/40 hover:bg-emerald-500/[0.12]"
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

            {/* Disconnected-first wallet control. Assets live in Pay, not Vault. */}
            {session.connected && (session.smartAccountAddress || session.evmAddress || session.solanaAddress) ? (
              <div className="flex max-w-full items-center gap-1 rounded-md border border-white/[0.1] bg-[#181B22] text-xs">
                <div className="grid gap-0.5 py-0.5 pl-1">
                {session.smartAccountAddress && <div className="grid min-h-6 grid-cols-[4.75rem_minmax(0,1fr)_auto] items-center gap-1 rounded bg-sky-500/[0.08] px-1.5">
                  <span className="truncate text-[10px] font-semibold text-sky-300">Stellar</span>
                  <span className="truncate font-mono text-[10px] text-slate-300" title={session.smartAccountAddress}>{shortAddr(session.smartAccountAddress)}</span>
                  <button type="button" onClick={onDisconnectStellar} className="whitespace-nowrap text-[10px] text-slate-500 hover:text-slate-200">Disconnect</button>
                </div>}
                {session.evmAddress && <div className="grid min-h-6 grid-cols-[4.75rem_minmax(0,1fr)_auto] items-center gap-1 rounded bg-emerald-500/[0.08] px-1.5">
                  <span className="truncate text-[10px] font-semibold text-emerald-300">{session.evmProviderName || "EVM"}</span>
                  <span className="truncate font-mono text-[10px] text-slate-300" title={session.evmAddress}>{shortAddr(session.evmAddress)}</span>
                  <button type="button" onClick={onDisconnectEvm} className="whitespace-nowrap text-[10px] text-slate-500 hover:text-slate-200">Disconnect</button>
                </div>}
                {session.solanaAddress && <div className="grid min-h-6 grid-cols-[4.75rem_minmax(0,1fr)_auto] items-center gap-1 rounded bg-purple-500/[0.08] px-1.5">
                  <span className="truncate text-[10px] font-semibold text-purple-300">Solana</span>
                  <span className="truncate font-mono text-[10px] text-slate-300" title={session.solanaAddress}>{shortAddr(session.solanaAddress)}</span>
                  <span />
                </div>}
                </div>
                <button type="button" onClick={() => setModalOpen(true)} className="min-h-7 border-l border-white/[0.08] px-2 text-[10px] font-semibold text-sky-300 hover:text-sky-200">Add wallet</button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                disabled={connectionBusy}
                className="flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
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
          <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-white/[0.1] bg-[#111318] p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Add or switch wallet
                </h3>
                <p className="text-xs text-slate-400">
                  Add a signer without replacing the other connected wallet.
                  Stellar authorizes Stellar operations; EVM wallets authorize payments.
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

            <div className="space-y-3">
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
                    className="flex min-h-[44px] w-full items-center justify-between rounded-lg border border-sky-500/30 bg-sky-500/10 px-3.5 py-2 text-left transition hover:bg-sky-500/15"
                  >
                    <div className="flex items-center gap-2.5">
                      <Wallet className="h-4 w-4 text-sky-400" />
                      <div>
                        <div className="text-xs font-semibold text-white">
                          Freighter (Varial)
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Adds the Stellar signer and preserves any EVM wallet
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
                    className="flex min-h-[44px] w-full items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-left transition hover:bg-emerald-500/15"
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
                    className="flex min-h-[44px] w-full items-center justify-between rounded-lg border border-white/[0.08] bg-[#090A0D] px-3.5 py-2 text-left transition hover:border-sky-500/40"
                  >
                    <div className="flex items-center gap-2.5">
                      <Wallet className="h-4 w-4 text-sky-400" />
                      <div>
                        <div className="text-xs font-semibold text-white">
                          OKX Wallet
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Adds the EVM signer and preserves the Stellar signer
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
                    className="flex min-h-[46px] w-full items-center justify-between rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2 text-left transition hover:bg-emerald-500/15"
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
