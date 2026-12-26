"use client";

import React, { useState } from "react";
import {
  Eye,
  EyeOff,
  Fingerprint,
  Lock,
  ShieldCheck,
  Smartphone,
  Wallet,
  ChevronDown,
} from "lucide-react";
import { AuthProvider, NetworkMode, WalletSession } from "@/lib/types";
import { TestnetStatus } from "@/lib/stellar";

interface VaultHeaderProps {
  session: WalletSession;
  onConnect: (provider: AuthProvider, label?: string) => void;
  onDisconnect: () => void;
  vaultBalanceUsdc: number;
  networkMode: NetworkMode;
  onToggleNetworkMode: (mode: NetworkMode) => void;
  testnetStatus: TestnetStatus;
  vaultDecrypted?: boolean;
  onToggleVaultDecrypted?: () => void;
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
}: VaultHeaderProps) {
  const [localDecrypted, setLocalDecrypted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const decrypted = vaultDecrypted ?? localDecrypted;
  const toggleDecrypted =
    onToggleVaultDecrypted ?? (() => setLocalDecrypted((prev) => !prev));

  const shortAddr = (addr: string) => `${addr.slice(0, 6)}…${addr.slice(-4)}`;

  return (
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
              Stellar Testnet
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
            className="flex min-h-[36px] items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/[0.07] px-2.5 py-1.5 text-xs transition hover:border-emerald-500/40 hover:bg-emerald-500/[0.12] sm:px-3"
            title="Click to locally decrypt your isolated Confidential Vault balance"
          >
            <Lock className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.75} />
            <span className="hidden text-[11px] font-medium text-emerald-300/90 sm:inline">
              Vault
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

          {/* Freighter (Varial) Primary + Passkey & Direct Browser Wallets */}
          {session.connected ? (
            <div className="flex min-h-[36px] items-center gap-2 rounded-lg border border-white/[0.1] bg-[#181B22] px-2.5 py-1.5 text-xs sm:px-3">
              <Wallet className="h-3.5 w-3.5 text-sky-400" />
              <span className="font-mono text-slate-200">
                {shortAddr(session.smartAccountAddress)}
              </span>
              <span className="hidden rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-slate-400 sm:inline">
                {session.walletLabel || session.provider}
              </span>
              <button
                type="button"
                onClick={onDisconnect}
                className="ml-1 hidden text-[11px] text-slate-500 hover:text-slate-300 sm:inline"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="relative">
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => onConnect("freighter", "Freighter (Varial)")}
                  className="flex min-h-[36px] items-center gap-1.5 rounded-l-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
                >
                  <Wallet className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    Connect Freighter (Varial)
                  </span>
                  <span className="sm:hidden">Connect</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-label="Wallet fallback options"
                  className="min-h-[36px] rounded-r-lg border-l border-slate-950/20 bg-sky-500 px-1.5 py-1.5 text-slate-950 transition hover:bg-sky-400"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </div>
              {menuOpen && (
                <div className="absolute right-0 mt-1.5 w-60 rounded-lg border border-white/[0.1] bg-[#181B22] p-1 shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onConnect("passkey", "Passkey Smart Account");
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-slate-200 hover:bg-white/[0.06]"
                  >
                    <Fingerprint className="h-3.5 w-3.5 text-emerald-400" />
                    Passkey Smart Account (Fallback)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onConnect("reown", "Browser Wallet (MetaMask / Phantom)");
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-slate-200 hover:bg-white/[0.06]"
                  >
                    <Smartphone className="h-3.5 w-3.5 text-sky-400" />
                    MetaMask / OKX / Phantom
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
