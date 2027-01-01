"use client";

import React, { useRef, useState } from "react";
import { Loader2, LockKeyhole } from "lucide-react";
import {
  freshPayoutIdentityBinding,
  hasFundingIdentity,
  hasPayoutIdentity,
  unlockFreshPayoutIdentity,
  unlockFundingIdentity,
  unlockPayoutIdentity,
} from "@/lib/payoutIdentity";
import {
  openSppRuntime,
  sppVaultSnapshot,
  SPP_USDC_POOL_CONTRACT_ID,
  type SppVaultAccess,
} from "@/lib/spp";
import { NetworkMode } from "@/lib/types";
import { VERIFIED_SPP_PRIMARY_ADDRESS } from "@/components/SppVaultPanel";

interface SppVaultUnlockFormProps {
  networkMode: NetworkMode;
  onAccessChange: (access: SppVaultAccess | null) => void;
  onBalanceChange: (balanceUsdc: number) => void;
  onUnlocked?: () => void;
  compact?: boolean;
}

function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "The existing SPP Vault could not be opened.";
  return message
    .replace(/((?:passphrase|password|private[ _-]?key|secret|seed)\b[^:\n=]*[:=]\s*)[^\s,}]+/gi, "$1<redacted>")
    .replace(/0x[0-9a-f]{64}/gi, "<redacted-hex>");
}

/**
 * Reuses the same saved-identity unlock path as the full Vault panel. The
 * payment flow only gets the in-memory access object after the SDK runtime and
 * note snapshot have opened successfully; no identity or storage is created.
 */
export function SppVaultUnlockForm({
  networkMode,
  onAccessChange,
  onBalanceChange,
  onUnlocked,
  compact = false,
}: SppVaultUnlockFormProps) {
  const [passphrase, setPassphrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const operationRef = useRef(false);

  const unlock = async (): Promise<void> => {
    if (operationRef.current) return;
    setError(null);
    if (networkMode !== "testnet") {
      setError("The Private Vault is available on Stellar Testnet. Switch from Demo Simulator first.");
      return;
    }
    if (!SPP_USDC_POOL_CONTRACT_ID) {
      setError("The approved Testnet SPP USDC pool is not configured.");
      return;
    }
    if (!passphrase) {
      setError("Enter the existing Vault recovery passphrase.");
      return;
    }
    if (!hasFundingIdentity()) {
      setError("The saved SPP primary identity is unavailable on this browser origin; no replacement was created.");
      return;
    }
    operationRef.current = true;
    setBusy(true);
    try {
      const fundingIdentity = await unlockFundingIdentity(passphrase);
      if (fundingIdentity.address !== VERIFIED_SPP_PRIMARY_ADDRESS) {
        throw new Error("The saved SPP primary identity does not match the verified receiving note owner.");
      }

      const binding = freshPayoutIdentityBinding();
      const currentFreshBinding = binding && (binding.status === "prepared" || binding.status === "active") ? binding : null;
      // This form is reached from a new Pay draft. A completed signer can
      // reopen the existing Vault, after which the preparation step creates
      // and binds a new fresh signer before funding. Active/prepared bindings
      // remain exact-payment recovery bindings and are never replaced.
      const historicalBinding = binding && (binding.status === "completed" || binding.status === "retired") ? binding : null;
      const payoutIdentity = currentFreshBinding
        ? await unlockFreshPayoutIdentity(passphrase, currentFreshBinding)
        : hasPayoutIdentity()
          ? await unlockPayoutIdentity(passphrase)
          : historicalBinding
            ? await unlockFreshPayoutIdentity(passphrase, historicalBinding)
          : (() => {
              throw new Error("No saved SPP payout identity is available to open the existing Vault; no replacement was created.");
            })();
      if (payoutIdentity.address === fundingIdentity.address) {
        throw new Error("The saved SPP funding and payout identities must remain independent.");
      }

      const runtime = await openSppRuntime({
        identity: fundingIdentity,
        payoutIdentity,
        passphrase,
        storageMode: "existing",
        poolContract: SPP_USDC_POOL_CONTRACT_ID,
      });
      if (runtime.registrationRequired) {
        await runtime.stop();
        throw new Error("The existing SPP primary identity is not registered on Testnet; no registration transaction was submitted.");
      }
      const snapshot = await sppVaultSnapshot(runtime);
      const access: SppVaultAccess = {
        passphrase,
        fundingIdentity,
        payoutIdentity,
        payoutIdentityIsFresh: Boolean(currentFreshBinding),
        runtime,
        balanceUnits7: snapshot.balanceUnits7,
        noteCount: snapshot.notes.length,
        notes: snapshot.notes,
        synchronizedAt: Date.now(),
      };
      onAccessChange(access);
      onBalanceChange(Number(access.balanceUnits7) / 10_000_000);
      setPassphrase("");
      onUnlocked?.();
    } catch (unlockError) {
      setError(errorMessage(unlockError));
    } finally {
      setPassphrase("");
      setBusy(false);
      operationRef.current = false;
    }
  };

  return (
    <form
      className={compact
        ? "rounded-lg border border-sky-400/25 bg-sky-400/[0.04] p-3"
        : "rounded-lg border border-white/[0.08] bg-[#090A0D] p-3"}
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault();
        void unlock();
      }}
    >
      <div className="flex items-start gap-2">
        <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" />
        <div>
          <div className="text-[12px] font-medium text-white">Unlock the existing Private Vault</div>
          <p className="mt-1 text-[11px] leading-4 text-slate-400">
            Enter the saved Vault passphrase. Your payment draft stays here and no transaction is submitted during unlock.
          </p>
        </div>
      </div>
      <label className="mt-3 block text-[11px] text-slate-400" htmlFor="pay-inline-vault-passphrase">Existing Vault recovery passphrase</label>
      <input
        id="pay-inline-vault-passphrase"
        name="pay-inline-vault-passphrase"
        type="password"
        value={passphrase}
        onChange={(event) => setPassphrase(event.target.value)}
        autoComplete="current-password"
        spellCheck={false}
        className="mt-1 min-h-[36px] w-full rounded-md border border-white/[0.1] bg-[#111318] px-2.5 text-[13px] text-white outline-none focus:border-sky-400/60"
      />
      <button
        type="submit"
        disabled={busy || !passphrase}
        className="mt-2 inline-flex min-h-[36px] items-center gap-2 rounded-md bg-sky-500 px-3 text-[11px] font-semibold text-slate-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
        {busy ? "Unlocking and synchronizing…" : "Unlock and continue"}
      </button>
      {error && <div role="alert" className="mt-2 rounded-md border border-amber-500/30 bg-amber-500/[0.06] px-2.5 py-2 text-[11px] leading-4 text-amber-100">{error}</div>}
    </form>
  );
}
