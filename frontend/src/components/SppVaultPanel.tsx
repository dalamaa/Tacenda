"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Lock, RefreshCw, ShieldCheck } from "lucide-react";
import {
  freshPayoutIdentityBinding,
  hasFundingIdentity,
  hasPayoutIdentity,
  restoreSppIdentityBackup,
  unlockFreshPayoutIdentity,
  unlockFundingIdentity,
  unlockPayoutIdentity,
} from "@/lib/payoutIdentity";
import {
  openSppRuntime,
  reconstructSppVaultFromIdentity,
  hasSppEncryptedStorage,
  normalizeSppOperationReceipt,
  sppWithdrawToPayout,
  sppWithdrawalPreflight,
  sppVaultSnapshot,
  SPP_USDC_POOL_CONTRACT_ID,
  type SppVaultAccess,
  type SppWithdrawalPreflight,
} from "@/lib/spp";
import { NetworkMode } from "@/lib/types";

// This is the verified SPP note-owner identity used by the receiving deposits.
// It is a public address binding, not a secret or a substitute for validation.
export const VERIFIED_SPP_PRIMARY_ADDRESS = "GBWRLUZ3F5VXKABEGAHEU2FRMGML4ZEKYQDNSJ2X2GGTOO64CNSPXAFX";

interface SppVaultPanelProps {
  access: SppVaultAccess | null;
  networkMode: NetworkMode;
  onAccessChange: (access: SppVaultAccess | null) => void;
  onBalanceChange: (balanceUsdc: number) => void;
  onStartPayment?: () => void;
  onWithdraw?: () => void;
}

function formatUnits7(units: bigint): string {
  const whole = units / 10_000_000n;
  const fraction = (units % 10_000_000n).toString().padStart(7, "0");
  return `${whole}.${fraction}`;
}

function publicAddress(address: string): string {
  return `${address.slice(0, 8)}…${address.slice(-8)}`;
}

function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "The existing SPP Vault could not be opened.";
  return message
    .replace(/((?:passphrase|password|private[ _-]?key|secret|seed)\b[^:\n=]*[:=]\s*)[^\s,}]+/gi, "$1<redacted>")
    .replace(/0x[0-9a-f]{64}/gi, "<redacted-hex>");
}

// Read-only provenance anchors from the two completed receiving deposits.
// The SDK exposes createdAtLedger, not a source transaction field, so these
// labels are correlations against independently recorded Testnet receipts.
const KNOWN_RECEIVING_DEPOSIT_LEDGERS: Readonly<Record<number, "Client A" | "Client B">> = {
  6492267: "Client A",
  6493810: "Client B",
};

function noteStatus(note: SppVaultAccess["notes"][number]): string {
  if (note.amount === 0n) return "zero-value";
  if (note.pending) return "pending";
  if (note.spent) return "spent";
  return "unspent";
}

function noteOrigin(note: SppVaultAccess["notes"][number]): string {
  return KNOWN_RECEIVING_DEPOSIT_LEDGERS[note.createdAtLedger] || "historical / source not exposed";
}

export function SppVaultPanel({
  access,
  networkMode,
  onAccessChange,
  onBalanceChange,
  onStartPayment,
  onWithdraw,
}: SppVaultPanelProps) {
  const [passphrase, setPassphrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recoveryFile, setRecoveryFile] = useState<File | null>(null);
  const [recovering, setRecovering] = useState(false);
  const [preflighting, setPreflighting] = useState(false);
  const [preflight, setPreflight] = useState<SppWithdrawalPreflight | null>(null);
  const [withdrawalBusy, setWithdrawalBusy] = useState(false);
  const [withdrawalHash, setWithdrawalHash] = useState<string | null>(null);
  const panelOperationInFlight = useRef(false);

  const readCurrentBalance = async (current: SppVaultAccess): Promise<SppVaultAccess> => {
    const snapshot = await sppVaultSnapshot(current.runtime);
    return {
      ...current,
      balanceUnits7: snapshot.balanceUnits7,
      noteCount: snapshot.notes.length,
      notes: snapshot.notes,
      synchronizedAt: Date.now(),
    };
  };

  const unlock = async (): Promise<void> => {
    if (panelOperationInFlight.current) return;
    setError(null);
    if (networkMode !== "testnet") {
      setError("The SPP Vault is available on Stellar Testnet. Switch from the Demo Simulator first.");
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
    panelOperationInFlight.current = true;
    setBusy(true);
    try {
      const fundingIdentity = await unlockFundingIdentity(passphrase);
      if (fundingIdentity.address !== VERIFIED_SPP_PRIMARY_ADDRESS) {
        throw new Error("The saved SPP primary identity does not match the verified receiving note owner.");
      }

      const binding = freshPayoutIdentityBinding();
      const currentFreshBinding = binding && (binding.status === "prepared" || binding.status === "active") ? binding : null;
      // A completed fresh signer may reopen the existing note-owner runtime
      // for read-only Vault access. It is deliberately marked non-fresh and
      // is never used as the signer for a subsequent Pay payment.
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
      const current = await readCurrentBalance({
        passphrase,
        fundingIdentity,
        payoutIdentity,
        payoutIdentityIsFresh: Boolean(currentFreshBinding),
        runtime,
        balanceUnits7: 0n,
        noteCount: 0,
        notes: [],
        synchronizedAt: 0,
      });
      onAccessChange(current);
      onBalanceChange(Number(current.balanceUnits7) / 10_000_000);
      setPassphrase("");
    } catch (unlockError) {
      setError(errorMessage(unlockError));
    } finally {
      // Do not leave the recovery passphrase in the input or React state after
      // an unlock attempt, including a failed attempt. The active Vault access
      // keeps its own in-memory value only after a successful unlock.
      setPassphrase("");
      setBusy(false);
      panelOperationInFlight.current = false;
    }
  };

  const reconstructFromIdentityBackup = async (): Promise<void> => {
    if (panelOperationInFlight.current) return;
    setError(null);
    if (networkMode !== "testnet") {
      setError("Path A recovery is available on Stellar Testnet. Switch from the Demo Simulator first.");
      return;
    }
    if (!recoveryFile) {
      setError("Choose the encrypted SPP identity backup first.");
      return;
    }
    if (await hasSppEncryptedStorage()) {
      setError("For safety, Path A recovery requires a clean browser profile. The existing SPP storage was not replaced.");
      return;
    }
    panelOperationInFlight.current = true;
    setRecovering(true);
    try {
      const backup = await recoveryFile.text();
      const verified = await restoreSppIdentityBackup(backup, passphrase);
      const fundingIdentity = await unlockFundingIdentity(passphrase);
      if (fundingIdentity.address !== verified.fundingAddress) {
        throw new Error("The recovered funding identity does not match the encrypted backup address.");
      }
      const binding = freshPayoutIdentityBinding();
      if (!binding) throw new Error("The encrypted backup did not create a recoverable payout identity binding.");
      const payoutIdentity = await unlockFreshPayoutIdentity(passphrase, binding);
      const recovered = await reconstructSppVaultFromIdentity({
        identity: fundingIdentity,
        payoutIdentity,
        passphrase,
        poolContract: SPP_USDC_POOL_CONTRACT_ID,
      });
      const current: SppVaultAccess = {
        passphrase,
        fundingIdentity,
        payoutIdentity,
        payoutIdentityIsFresh: true,
        runtime: recovered.runtime,
        balanceUnits7: recovered.snapshot.balanceUnits7,
        noteCount: recovered.snapshot.notes.length,
        notes: recovered.snapshot.notes,
        synchronizedAt: Date.now(),
      };
      onAccessChange(current);
      onBalanceChange(Number(current.balanceUnits7) / 10_000_000);
      setPassphrase("");
      setRecoveryFile(null);
    } catch (recoveryError) {
      setError(errorMessage(recoveryError));
    } finally {
      setPassphrase("");
      setRecovering(false);
      panelOperationInFlight.current = false;
    }
  };

  const refresh = async (): Promise<void> => {
    if (!access || panelOperationInFlight.current) return;
    panelOperationInFlight.current = true;
    setError(null);
    setRefreshing(true);
    try {
      const current = await readCurrentBalance(access);
      onAccessChange(current);
      onBalanceChange(Number(current.balanceUnits7) / 10_000_000);
    } catch (refreshError) {
      setError(errorMessage(refreshError));
    } finally {
      setRefreshing(false);
      panelOperationInFlight.current = false;
    }
  };

  const lock = (): void => {
    if (panelOperationInFlight.current) return;
    const current = access;
    onAccessChange(null);
    onBalanceChange(0);
    setError(null);
    if (current) void current.runtime.stop();
  };

  const runWithdrawalPreflight = async (): Promise<void> => {
    if (!access || panelOperationInFlight.current) return;
    panelOperationInFlight.current = true;
    setError(null);
    setPreflight(null);
    setPreflighting(true);
    try {
      const result = await sppWithdrawalPreflight(access.runtime, 10n, access.payoutIdentity.address);
      setPreflight(result);
    } catch (preflightError) {
      setError(errorMessage(preflightError));
    } finally {
      setPreflighting(false);
      panelOperationInFlight.current = false;
    }
  };

  const runAuthorizedWithdrawal = async (): Promise<void> => {
    if (!access || !preflight || panelOperationInFlight.current || withdrawalBusy) return;
    panelOperationInFlight.current = true;
    setError(null);
    setWithdrawalBusy(true);
    try {
      const receipt = normalizeSppOperationReceipt(
        await sppWithdrawToPayout(access.runtime, access.payoutIdentity.address, 10n),
      );
      setWithdrawalHash(receipt.hash);
      const current = await readCurrentBalance(access);
      onAccessChange(current);
      onBalanceChange(Number(current.balanceUnits7) / 10_000_000);
      setPreflight(null);
    } catch (withdrawalError) {
      setError(errorMessage(withdrawalError));
    } finally {
      setWithdrawalBusy(false);
      panelOperationInFlight.current = false;
    }
  };

  useEffect(() => {
    if (access && !preflight && !preflighting) void runWithdrawalPreflight();
    // The read-only preflight is intentionally tied to the current unlocked
    // runtime so acceptance evidence is captured without a risky manual click.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [access]);

  return (
    <section className="rounded-xl border border-emerald-500/20 bg-[#111318] p-2.5" data-testid="spp-vault-panel">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Private Vault</h2>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Existing private USDC holdings, synchronized from the encrypted Vault on this browser.
            </p>
          </div>
        </div>
        {access && (
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/[0.1] px-2.5 text-[11px] font-medium text-slate-300 hover:bg-white/[0.05] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Syncing…" : "Sync"}
          </button>
        )}
      </div>

      {access ? (
        <div className="mt-4 space-y-2.5">
          <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.05] p-3">
            <div className="text-[11px] text-emerald-200">Available private balance</div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-white">
              {formatUnits7(access.balanceUnits7)} <span className="text-sm font-medium text-slate-400">USDC</span>
            </div>
            <div className="mt-2 text-[11px] text-slate-400">
              {access.noteCount} synchronized private {access.noteCount === 1 ? "note" : "notes"} · seven-decimal SPP units
            </div>
          </div>
          <div className="grid gap-2 text-[11px] sm:grid-cols-2">
            <div className="rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-2">
              <span className="block text-slate-500">Private Vault owner</span>
              <span className="mt-1 block font-mono text-emerald-200">{publicAddress(access.fundingIdentity.address)}</span>
            </div>
            <div className="rounded-lg border border-white/[0.08] bg-[#090A0D] px-3 py-2">
              <span className="block text-slate-500">{access.payoutIdentityIsFresh ? "Withdrawal signing address" : "Historical signing address"}</span>
              <span className="mt-1 block font-mono text-sky-200">{publicAddress(access.payoutIdentity.address)}</span>
              {!access.payoutIdentityIsFresh && <span className="mt-1 block leading-4 text-amber-200/80">Read-only recovery signer. Private payments require a separate fresh payout identity.</span>}
            </div>
          </div>
          <details className="rounded-lg border border-white/[0.08] bg-[#090A0D] p-2.5">
            <summary className="cursor-pointer text-[11px] font-medium text-slate-300">Inspect synchronized note evidence</summary>
            <div className="mt-2 text-[10px] leading-4 text-slate-500">
              Client A/B labels correlate note creation ledgers with the recorded receiving receipts. The SDK does not expose a source transaction or change-note flag, so unknown historical notes are not reclassified.
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[10px]">
                <thead className="text-slate-500"><tr><th className="pb-1 pr-3 font-medium">Origin evidence</th><th className="pb-1 pr-3 font-medium">Amount</th><th className="pb-1 pr-3 font-medium">Status</th><th className="pb-1 pr-3 font-medium">Created ledger</th><th className="pb-1 font-medium">Leaf</th></tr></thead>
                <tbody className="divide-y divide-white/[0.05] text-slate-300">
                  {access.notes.map((note) => <tr key={`${note.id}-${note.leafIndex}`}>
                    <td className="py-1.5 pr-3">{noteOrigin(note)}</td>
                    <td className="py-1.5 pr-3 font-mono tabular-nums">{formatUnits7(note.amount)} USDC</td>
                    <td className="py-1.5 pr-3">{noteStatus(note)}</td>
                    <td className="py-1.5 pr-3 font-mono tabular-nums">{note.createdAtLedger}</td>
                    <td className="py-1.5 font-mono tabular-nums">{note.leafIndex}</td>
                  </tr>)}
                </tbody>
              </table>
            </div>
          </details>
          <div className="rounded-lg border border-sky-500/20 bg-sky-500/[0.04] p-3">
            <div className="text-[11px] font-medium text-sky-100">Spending-authority preflight</div>
            <p className="mt-1 text-[10px] leading-4 text-slate-400">
              Runs the pinned SDK&apos;s checkTransact and estimate for 0.000001 USDC to the saved payout signer. No proof, signature or transaction is created.
            </p>
            <button
              type="button"
              onClick={() => void runWithdrawalPreflight()}
              disabled={preflighting || busy || refreshing}
              className="mt-2 min-h-[34px] rounded-lg border border-sky-400/40 bg-sky-400/10 px-2.5 text-[11px] font-semibold text-sky-100 hover:bg-sky-400/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {preflighting ? "Running SDK preflight…" : "Run no-submit SDK preflight"}
            </button>
            {preflight && <dl className="mt-3 grid gap-x-4 gap-y-1.5 border-t border-sky-500/15 pt-2 text-[10px] text-slate-400 sm:grid-cols-2">
              <div><dt>Requested</dt><dd className="font-mono text-slate-200">{formatUnits7(preflight.amountUnits7)} USDC</dd></div>
              <div><dt>Recipient</dt><dd className="font-mono text-slate-200">{publicAddress(preflight.recipient)}</dd></div>
              <div><dt>SDK result</dt><dd className="font-semibold text-emerald-200">checkTransact passed</dd></div>
              <div><dt>Estimated pool txs</dt><dd className="font-mono text-slate-200">{preflight.estimateTransactionCount}</dd></div>
              <div><dt>Pool fee</dt><dd className="font-mono text-slate-200">{formatUnits7(preflight.poolFeeUnits7)} USDC</dd></div>
              <div><dt>Estimated pool fees</dt><dd className="font-mono text-slate-200">{formatUnits7(preflight.estimatePoolFeeUnits7)} USDC</dd></div>
              <div><dt>Available at preflight</dt><dd className="font-mono text-slate-200">{formatUnits7(preflight.availableUnits7)} USDC</dd></div>
              <div><dt>Spendable notes</dt><dd className="font-mono text-slate-200">{preflight.availableNoteCount} · pending {access.notes.filter((note) => note.pending).length}</dd></div>
              <div><dt>Max spend after fee</dt><dd className="font-mono text-slate-200">{formatUnits7(preflight.maxSpendUnits7)} USDC</dd></div>
              <div><dt>Selected input</dt><dd className="font-mono text-slate-200">{formatUnits7(preflight.selectedInputUnits7)} USDC</dd></div>
              <div><dt>Expected change</dt><dd className="font-mono text-slate-200">{formatUnits7(preflight.changeUnits7)} USDC</dd></div>
              <div><dt>Expected remaining balance</dt><dd className="font-mono text-slate-200">{formatUnits7(preflight.availableUnits7 - preflight.amountUnits7 - preflight.estimatePoolFeeUnits7)} USDC</dd></div>
              <div><dt>Protocol minimum deposit</dt><dd className="font-mono text-slate-200">{formatUnits7(preflight.minimumDepositUnits7)} USDC</dd></div>
              <div><dt>Deposit state</dt><dd className="text-slate-200">{preflight.depositsPaused ? "paused" : "open"}</dd></div>
              <div className="sm:col-span-2"><dt>Stellar network fee</dt><dd className="text-sky-200">The estimate does not expose an XLM amount. The standard SDK withdrawal simulates internally, applies the Soroban resource fee, and charges the withdrawal signer in Testnet XLM before signing and submitting.</dd></div>
              <div className="sm:col-span-2 border-t border-sky-500/15 pt-2"><dt>Authorized execution</dt><dd className="text-slate-200">The approved candidate submits exactly once through the pinned SDK to the saved withdrawal signer. No external funding wallet is used.</dd></div>
              <div className="sm:col-span-2"><button type="button" onClick={() => void runAuthorizedWithdrawal()} disabled={withdrawalBusy || busy || refreshing || preflighting} className="min-h-[36px] rounded-lg bg-emerald-500 px-3 py-2 text-[11px] font-semibold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50">{withdrawalBusy ? "Submitting authorized withdrawal…" : "Submit authorized 0.0000010 USDC withdrawal"}</button></div>
            </dl>}
            {withdrawalHash && <div className="mt-3 rounded-lg border border-emerald-500/25 bg-emerald-500/[0.05] px-3 py-2 text-[10px] text-emerald-100"><div className="font-medium">SPP withdrawal submitted and confirmed</div><div className="mt-1 break-all font-mono text-emerald-200">{withdrawalHash}</div></div>}
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3">
            <span className="text-[11px] text-slate-500">Receive notes and private payments use this same note owner.</span>
            <div className="flex items-center gap-2">
              {onWithdraw && (
                <button type="button" onClick={onWithdraw} className="inline-flex min-h-[34px] items-center rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-2.5 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-400/20">
                  Withdraw private funds
                </button>
              )}
              {onStartPayment && (
                <button type="button" onClick={onStartPayment} className="inline-flex min-h-[34px] items-center rounded-lg bg-sky-500 px-2.5 text-[11px] font-semibold text-slate-950 hover:bg-sky-400">
                  Start a payment
                </button>
              )}
              <button type="button" onClick={lock} disabled={busy || refreshing} className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/[0.1] px-2.5 text-[11px] font-medium text-slate-300 hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-50">
                <Lock className="h-3.5 w-3.5" />
                Lock
              </button>
            </div>
          </div>
        </div>
      ) : (
          <div className="mt-4 space-y-3">
          <form
            className="rounded-lg border border-white/[0.08] bg-[#090A0D] p-3"
            autoComplete="off"
            onSubmit={(event) => {
              event.preventDefault();
              void unlock();
            }}
          >
            <div className="text-xs font-medium text-white">Unlock the existing SPP Vault</div>
            <p className="mt-1 text-[11px] leading-5 text-slate-500">
              This unlocks the saved primary note owner and saved withdrawal signer. It does not create a wallet, register an identity or submit a transaction.
            </p>
            <label className="mt-3 block text-[11px] text-slate-400" htmlFor="spp-vault-passphrase">Existing Vault recovery passphrase</label>
            <input
              id="spp-vault-passphrase"
              name="vault-passphrase"
              type="password"
              value={passphrase}
              onChange={(event) => setPassphrase(event.target.value)}
              autoComplete="current-password"
              spellCheck={false}
              className="mt-1 min-h-[40px] w-full rounded-lg border border-white/[0.1] bg-[#111318] px-3 text-[13px] text-white outline-none focus:border-emerald-400/60"
            />
            <button type="submit" disabled={busy || !passphrase} className="mt-3 min-h-[40px] rounded-lg bg-emerald-500 px-3.5 text-[11px] font-semibold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40">
              {busy ? "Unlocking and synchronizing…" : "Unlock SPP Vault"}
            </button>
          </form>
          <div className="rounded-lg border border-sky-500/20 bg-sky-500/[0.04] p-3">
            <div className="text-xs font-medium text-white">Reconstruct Vault from Stellar history</div>
            <p className="mt-1 text-[11px] leading-5 text-slate-400">
              In a clean browser profile, restore the encrypted SPP identity backup and rebuild the private notes from verified Testnet events. This does not copy the old browser database or submit a transaction.
            </p>
            <label className="mt-3 block text-[11px] text-slate-400" htmlFor="spp-vault-recovery-file">Encrypted SPP identity backup</label>
            <input
              id="spp-vault-recovery-file"
              type="file"
              accept="application/json,.json"
              onChange={(event) => setRecoveryFile(event.target.files?.[0] || null)}
              disabled={recovering || busy}
              className="mt-1 block w-full text-[11px] text-slate-400 file:mr-2 file:rounded-md file:border-0 file:bg-sky-400/15 file:px-2.5 file:py-1.5 file:text-[10px] file:font-semibold file:text-sky-100 hover:file:bg-sky-400/25"
            />
            <button
              type="button"
              onClick={() => void reconstructFromIdentityBackup()}
              disabled={recovering || busy || !passphrase || !recoveryFile}
              className="mt-3 min-h-[40px] rounded-lg border border-sky-400/40 bg-sky-400/10 px-3.5 text-[11px] font-semibold text-sky-100 hover:bg-sky-400/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {recovering ? "Reconstructing and synchronizing…" : "Reconstruct from Stellar history"}
            </button>
            <div className="mt-2 text-[10px] leading-4 text-slate-500">If historical RPC data is unavailable, recovery stops and requires the configured SPP bootnode. The existing Vault is never overwritten.</div>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/[0.06] px-3 py-2.5 text-[11px] leading-5 text-amber-100">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </section>
  );
}
