"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ExternalLink, KeyRound, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import {
  CONFIDENTIAL_USDC_SAC,
  ConfidentialRuntime,
  ConfidentialSnapshot,
  ConfidentialTxReceipt,
  depositConfidentialUsdc,
  formatUsdc,
  hasEncryptedConfidentialRecord,
  hasEncryptedIdentity,
  mergeConfidentialUsdc,
  prepareConfidentialRuntime,
  publicKeyFingerprint,
  refreshConfidentialRuntime,
  transferConfidentialUsdc,
  withdrawConfidentialUsdc,
} from "@/lib/confidentialWallet";
import { stellarTxUrl } from "@/lib/stellar";
import { NetworkMode, WalletSession } from "@/lib/types";
import {
  getPasskeyDeploymentEvidence,
  smartAccountAuthorization,
  type PasskeyDeploymentEvidence,
} from "@/lib/smartAccountAdapter";

const RECIPIENT2_ADDRESS = "GBAN6WPUFATGXVZZXMSTA3DYEP52YM3BL2RR57EQTB3LAOSKJT72J6TG";

interface ConfidentialWalletPanelProps {
  session: WalletSession;
  networkMode: NetworkMode;
  onBalanceChange: (balanceUsdc: number) => void;
  onRuntimeChange?: (runtime: ConfidentialRuntime | null) => void;
  onConnectPasskey?: () => Promise<void>;
  connectionError?: string | null;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "The confidential wallet operation failed.";
}

function shortAddress(value: string): string {
  return `${value.slice(0, 8)}…${value.slice(-6)}`;
}

function snapshotMessage(success: string, snapshot: ConfidentialSnapshot): string {
  return snapshot.balanceReadErrors.length > 0
    ? `${success} ${snapshot.balanceReadErrors.join(" ")}`
    : success;
}

export function ConfidentialWalletPanel({
  session,
  networkMode,
  onBalanceChange,
  onRuntimeChange,
  onConnectPasskey,
  connectionError,
}: ConfidentialWalletPanelProps) {
  const address = session.smartAccountAddress &&
    (session.smartAccountAddress.startsWith("G") || session.smartAccountAddress.startsWith("C"))
    ? session.smartAccountAddress
    : "";
  const externalAddress = session.evmAddress || session.solanaAddress || "";
  const liveFreighter =
    networkMode === "testnet" &&
    session.isRealWallet === true &&
    (session.provider === "freighter" || session.provider === "varial") &&
    Boolean(address);
  const liveSmartAccount =
    networkMode === "testnet" &&
    session.isRealWallet === true &&
    session.provider === "passkey" &&
    address.startsWith("C");
  const liveSigner = liveFreighter || liveSmartAccount;

  const [passphrase, setPassphrase] = useState("");
  const [backup, setBackup] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [runtime, setRuntime] = useState<ConfidentialRuntime | null>(null);
  const [snapshot, setSnapshot] = useState<ConfidentialSnapshot | null>(null);
  const [receipts, setReceipts] = useState<ConfidentialTxReceipt[]>([]);
  const [depositAmount, setDepositAmount] = useState("1.0000000");
  const [withdrawalAmount, setWithdrawalAmount] = useState("1.0000000");
  const [transferAmount, setTransferAmount] = useState("1.0000000");
  const [recipient, setRecipient] = useState(RECIPIENT2_ADDRESS);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasBackup, setHasBackup] = useState(false);
  const [deploymentEvidence, setDeploymentEvidence] =
    useState<PasskeyDeploymentEvidence | null>(null);

  useEffect(() => {
    setRuntime(null);
    onRuntimeChange?.(null);
    setSnapshot(null);
    setReceipts([]);
    setError(null);
    setMessage(null);
    setHasBackup(Boolean(address && hasEncryptedIdentity(address)));
  }, [address, onRuntimeChange]);

  useEffect(() => {
    setDeploymentEvidence(null);
    if (!liveSmartAccount || !address) return;
    let active = true;
    getPasskeyDeploymentEvidence(address)
      .then((evidence) => {
        if (active) setDeploymentEvidence(evidence);
      })
      .catch(() => {
        if (active) setDeploymentEvidence(null);
      });
    return () => {
      active = false;
    };
  }, [address, liveSmartAccount]);

  const confidentialBalance = useMemo(() => {
    if (!snapshot) return "—";
    return formatUsdc(snapshot.spendableUsdc + snapshot.receivingUsdc);
  }, [snapshot]);

  const applySnapshot = (next: ConfidentialSnapshot) => {
    setSnapshot(next);
    onBalanceChange(Number(next.spendableUsdc + next.receivingUsdc) / 10_000_000);
  };

  const run = async (label: string, action: () => Promise<void>) => {
    setBusy(label);
    setError(null);
    setMessage(null);
    try {
      await action();
    } catch (nextError) {
      setError(errorText(nextError));
    } finally {
      setBusy(null);
    }
  };

  const setupIdentity = (mode: "create" | "unlock" | "import") =>
    run(mode === "create" ? "Creating identity…" : "Recovering identity…", async () => {
      if (!address) throw new Error("Connect Freighter or a deployed passkey smart account before opening a confidential identity.");
      const prepared = await prepareConfidentialRuntime({
        address,
        passphrase,
        mode,
        authorization: liveSmartAccount ? smartAccountAuthorization(address) : undefined,
        backup,
        confirmReplace:
          mode === "import" && hasEncryptedConfidentialRecord(address)
            ? () =>
                window.confirm(
                  "A confidential identity record already exists for this account. Replace it with the recovered, verified backup? The existing record will be preserved if recovery or saving fails.",
                )
            : undefined,
      });
      setRuntime(prepared.runtime);
      onRuntimeChange?.(prepared.runtime);
      setHasBackup(true);
      if (prepared.registration) setReceipts((current) => [prepared.registration!, ...current]);
      const next = await refreshConfidentialRuntime(prepared.runtime);
      applySnapshot(next);
      setBackup("");
      setMessage(snapshotMessage(
          prepared.registration
          ? `Identity registered. The encrypted recovery record stays in this browser; ${liveSmartAccount ? "the passkey smart account authorized the transaction" : "Freighter authorized the transaction"}.${prepared.admission?.admissionTransactionHash ? ` The C address was admitted on Testnet in ${prepared.admission.admissionTransactionHash}.` : ""}`
          : `Confidential identity recovered and event state verified against the on-chain commitment.${prepared.admission?.admissionTransactionHash ? ` The C address was admitted on Testnet in ${prepared.admission.admissionTransactionHash}.` : ""}`,
        next,
      ));
    });

  const refresh = () =>
    run("Refreshing…", async () => {
      if (!runtime) throw new Error("Unlock or create the confidential identity first.");
      const next = await refreshConfidentialRuntime(runtime);
      applySnapshot(next);
      setMessage(snapshotMessage("Balances and event recovery verified against Stellar Testnet.", next));
    });

  const handleDeposit = () =>
    run("Depositing…", async () => {
      if (!runtime) throw new Error("Unlock or create the confidential identity first.");
      const result = await depositConfidentialUsdc(runtime, depositAmount);
      setReceipts((current) => [...result.receipts.reverse(), ...current]);
      applySnapshot(result.snapshot);
      setMessage(snapshotMessage("Public USDC deposit and receiving-balance merge confirmed on-chain.", result.snapshot));
    });

  const handleMerge = () =>
    run("Merging…", async () => {
      if (!runtime) throw new Error("Unlock or create the confidential identity first.");
      const result = await mergeConfidentialUsdc(runtime);
      setReceipts((current) => [result.receipt, ...current]);
      applySnapshot(result.snapshot);
      setMessage(snapshotMessage("Receiving balance merged into the spendable confidential balance.", result.snapshot));
    });

  const handleTransfer = () =>
    run("Proving transfer…", async () => {
      if (!runtime) throw new Error("Unlock or create the confidential identity first.");
      const result = await transferConfidentialUsdc(runtime, recipient, transferAmount);
      setReceipts((current) => [result.receipt, ...current]);
      applySnapshot(result.snapshot);
      setMessage(snapshotMessage("Proof verified in the browser and confidential transfer confirmed on-chain.", result.snapshot));
    });

  const handleWithdraw = () =>
    run("Proving withdrawal…", async () => {
      if (!runtime) throw new Error("Unlock or create the confidential identity first.");
      const result = await withdrawConfidentialUsdc(runtime, withdrawalAmount);
      setReceipts((current) => [result.receipt, ...current]);
      applySnapshot(result.snapshot);
      setMessage(snapshotMessage("Proof verified in the browser and public USDC withdrawal confirmed on-chain.", result.snapshot));
    });

  return (
    <section className="rounded-xl border border-emerald-500/25 bg-[#111318] p-5 lg:col-span-7">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Confidential USDC Wallet</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Official OpenZeppelin Confidential Tokens v0.8.0 on Stellar Testnet.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={!runtime || Boolean(busy)}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-white/[0.1] px-2.5 text-[11px] text-slate-300 disabled:opacity-40"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {!liveSigner ? (
        <div className="space-y-2 rounded-lg border border-amber-500/25 bg-amber-500/[0.06] p-3 text-xs text-amber-100">
          <div className="font-semibold text-amber-200">
            Stellar signer setup is required before private payments can be authorized.
          </div>
          {externalAddress ? (
            <>
              <p className="leading-5">
                The connected external wallet ({externalAddress.slice(0, 6)}…{externalAddress.slice(-4)}) is a funding source only. It is not a Stellar authorization principal, and its balances are not used to unlock this confidential account.
              </p>
              <p className="leading-5 text-amber-100/75">
                Connect the enabled Passkey Smart Account option to deploy or restore a genuine C-account through the official kit. The C-account must still be authorized by the deployed confidential-token allowlist before it can register or hold USDC; no passkey or sponsor behavior is simulated here.
              </p>
            </>
          ) : (
            <p className="leading-5">
              Live confidential operations require a real Stellar G-account signer in Live Testnet mode. The Demo Simulator is isolated and cannot submit these operations.
            </p>
          )}
          {connectionError && (
            <p className="rounded-md border border-rose-500/25 bg-rose-500/[0.06] p-2 text-[11px] leading-5 text-rose-200">
              {connectionError}
            </p>
          )}
          {onConnectPasskey && (
            <button
              type="button"
              onClick={() =>
                run("Setting up passkey…", async () => {
                  await onConnectPasskey();
                })
              }
              disabled={Boolean(busy)}
              className="min-h-[40px] rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 disabled:opacity-40"
            >
              {busy === "Setting up passkey…"
                ? "Setting up passkey…"
                : "Set up Passkey Smart Account"}
            </button>
          )}
          <details className="pt-1 text-[11px] text-amber-100/70">
            <summary className="cursor-pointer font-medium text-amber-200/90">Why this is separate</summary>
            <p className="mt-1.5 leading-5">
              The deployed confidential account is bound to a Stellar address and its registered proof keys. Freighter authorizes G-account transactions; the official Smart Account Kit authorizes C-account calls with a passkey and a fee-only relayer. Connecting an EVM wallet alone cannot authorize registration, deposit, merge, transfer, withdrawal, or the CCTP Stellar leg.
            </p>
          </details>
        </div>
      ) : (
        <>
          <div className="mb-4 rounded-lg border border-white/[0.08] bg-[#090A0D] p-3 text-[11px] text-slate-400">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>Wallet authorization: <span className="font-mono text-slate-200">{shortAddress(address)}</span></span>
              <span>USDC SAC: <span className="font-mono text-slate-300">{shortAddress(CONFIDENTIAL_USDC_SAC)}</span></span>
            </div>
            <p className="mt-2">The confidential identity is separate from the wallet. Its root and event openings are encrypted locally and never sent to Tacenda servers. Passkey authorization controls the C address; it does not make the public funding path unlinkable.</p>
            {liveSmartAccount && deploymentEvidence && (
              <details className="mt-2 border-t border-white/[0.08] pt-2">
                <summary className="cursor-pointer text-slate-300">Verified passkey deployment evidence</summary>
                <div className="mt-2 space-y-1 font-mono text-[10px] text-slate-500">
                  <p className="break-all">C address: {deploymentEvidence.address}</p>
                  <p className="break-all">Deployment transaction: {deploymentEvidence.deploymentTransactionHash}</p>
                  <p>Creation ledger: {deploymentEvidence.creationLedger}</p>
                </div>
              </details>
            )}
          </div>

          {!runtime ? (
            <div className="space-y-3 rounded-lg border border-white/[0.08] bg-[#090A0D] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <KeyRound className="h-4 w-4 text-emerald-400" />
                {hasBackup ? "Unlock confidential identity" : "Create confidential identity"}
              </div>
              <input
                type="password"
                value={passphrase}
                onChange={(event) => setPassphrase(event.target.value)}
                placeholder="Recovery passphrase"
                autoComplete="new-password"
                className="min-h-[40px] w-full rounded-lg border border-white/[0.1] bg-[#111318] px-3 py-2 text-xs text-white outline-none focus:border-emerald-500/60"
              />
              <div className="flex flex-wrap gap-2">
                {!hasBackup && (
                  <button
                    type="button"
                    onClick={() => setupIdentity("create")}
                    disabled={Boolean(busy) || !passphrase}
                    className="min-h-[40px] rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 disabled:opacity-40"
                  >
                    {busy === "Creating identity…" ? "Creating…" : "Create & register"}
                  </button>
                )}
                {hasBackup && (
                  <button
                    type="button"
                    onClick={() => setupIdentity("unlock")}
                    disabled={Boolean(busy) || !passphrase}
                    className="min-h-[40px] rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 disabled:opacity-40"
                  >
                    {busy === "Recovering identity…" ? "Recovering…" : "Unlock identity"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowImport((current) => !current)}
                  className="min-h-[40px] rounded-lg border border-white/[0.1] px-3.5 py-2 text-xs text-slate-300"
                >
                  Import backup
                </button>
              </div>
              {showImport && (
                <div className="space-y-2 border-t border-white/[0.08] pt-3">
                  <p className="text-[11px] text-slate-500">Paste a 32- or 64-byte confidential identity root directly into this browser. It is verified against the registered account before encryption; never send it in chat or to a server.</p>
                  <input
                    type="password"
                    value={backup}
                    onChange={(event) => setBackup(event.target.value)}
                    placeholder="Confidential identity root (hex or base64)"
                    autoComplete="off"
                    className="min-h-[40px] w-full rounded-lg border border-white/[0.1] bg-[#111318] px-3 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500/60"
                  />
                  <button
                    type="button"
                    onClick={() => setupIdentity("import")}
                    disabled={Boolean(busy) || !passphrase || !backup}
                    className="min-h-[38px] rounded-lg border border-emerald-500/30 px-3 py-2 text-xs font-semibold text-emerald-300 disabled:opacity-40"
                  >
                    Import, verify &amp; unlock
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ["Public USDC", snapshot?.publicUsdc != null ? formatUsdc(snapshot.publicUsdc) : "—"],
                  ["Spendable", snapshot ? formatUsdc(snapshot.spendableUsdc) : "—"],
                  ["Receiving", snapshot ? formatUsdc(snapshot.receivingUsdc) : "—"],
                  ["Total confidential", confidentialBalance],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-white/[0.08] bg-[#090A0D] p-3">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
                    <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-white">{value}</div>
                    <div className="text-[10px] text-slate-500">USDC</div>
                  </div>
                ))}
              </div>

              <div className="mb-4 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.05] p-3 text-[11px] text-emerald-200">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>Registered: yes</span>
                  <span>Events: verified</span>
                  <span>Ledger: {snapshot?.syncedLedger.toLocaleString() ?? "—"}</span>
                  <span className="font-mono text-emerald-300/80">PVK {publicKeyFingerprint(runtime.keys).slice(0, 12)}…</span>
                </div>
              </div>

              <details className="mb-4 rounded-lg border border-white/[0.08] bg-[#090A0D] p-3">
                <summary className="cursor-pointer text-[11px] font-medium text-slate-300">Advanced wallet details</summary>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-500">
                  <span>Backing SAC: {snapshot?.backingUsdc != null ? `${formatUsdc(snapshot.backingUsdc)} USDC` : "—"}</span>
                  {snapshot?.balanceReadErrors.map((readError) => <span key={readError} className="text-amber-300">{readError}</span>)}
                </div>
              </details>

              <button type="button" onClick={handleMerge} disabled={Boolean(busy)} className="mb-3 min-h-[38px] w-full rounded-lg border border-white/[0.1] px-2 py-2 text-[11px] font-semibold text-slate-300 disabled:opacity-40">Merge incoming funds</button>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-2 rounded-lg border border-white/[0.08] bg-[#090A0D] p-3">
                  <div className="text-xs font-semibold text-white">Deposit to vault</div>
                  <input
                    value={depositAmount}
                    onChange={(event) => setDepositAmount(event.target.value)}
                    inputMode="decimal"
                    className="min-h-[38px] w-full rounded-lg border border-white/[0.1] bg-[#111318] px-3 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500/60"
                    aria-label="Deposit USDC amount"
                  />
                  <button type="button" onClick={handleDeposit} disabled={Boolean(busy)} className="min-h-[38px] w-full rounded-lg bg-emerald-500 px-2 py-2 text-[11px] font-semibold text-slate-950 disabled:opacity-40">Deposit USDC</button>
                </div>

                <div className="space-y-2 rounded-lg border border-white/[0.08] bg-[#090A0D] p-3">
                  <div className="text-xs font-semibold text-white">Withdraw to wallet</div>
                  <input
                    value={withdrawalAmount}
                    onChange={(event) => setWithdrawalAmount(event.target.value)}
                    inputMode="decimal"
                    className="min-h-[38px] w-full rounded-lg border border-white/[0.1] bg-[#111318] px-3 py-2 font-mono text-xs text-white outline-none focus:border-amber-500/60"
                    aria-label="Withdrawal USDC amount"
                  />
                  <button type="button" onClick={handleWithdraw} disabled={Boolean(busy)} className="min-h-[38px] w-full rounded-lg border border-amber-500/30 px-2 py-2 text-[11px] font-semibold text-amber-200 disabled:opacity-40">Withdraw USDC</button>
                </div>

                <div className="space-y-2 rounded-lg border border-white/[0.08] bg-[#090A0D] p-3">
                  <div className="text-xs font-semibold text-white">Confidential transfer</div>
                  <input
                    value={transferAmount}
                    onChange={(event) => setTransferAmount(event.target.value)}
                    inputMode="decimal"
                    className="min-h-[38px] w-full rounded-lg border border-white/[0.1] bg-[#111318] px-3 py-2 font-mono text-xs text-white outline-none focus:border-sky-500/60"
                    aria-label="Transfer USDC amount"
                  />
                  <input
                    value={recipient}
                    onChange={(event) => setRecipient(event.target.value)}
                    placeholder="Recipient Stellar G address"
                    className="min-h-[38px] w-full rounded-lg border border-white/[0.1] bg-[#111318] px-3 py-2 font-mono text-[10px] text-white outline-none focus:border-sky-500/60"
                    aria-label="Recipient Stellar address"
                  />
                  <button type="button" onClick={handleTransfer} disabled={Boolean(busy)} className="min-h-[38px] w-full rounded-lg bg-sky-500 px-2 py-2 text-[11px] font-semibold text-slate-950 disabled:opacity-40">Prove &amp; transfer USDC</button>
                </div>
              </div>
              <p className="mt-3 text-[10px] text-slate-500">Spendable, receiving and total confidential holdings are shown separately. The recipient must already be registered and allowlisted; no recipient secret is requested.</p>
            </>
          )}
        </>
      )}

          {busy && (
            <div className="mt-3 inline-flex items-center gap-2 text-[11px] text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> {busy} {liveSmartAccount ? "Your passkey may ask for authorization." : "Freighter may ask for approval."}
            </div>
      )}
      {message && <div className="mt-3 rounded-lg border border-emerald-500/25 bg-emerald-500/[0.06] px-3 py-2 text-[11px] text-emerald-200">{message}</div>}
      {error && <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-200">{error}</div>}

      {receipts.length > 0 && (
        <div className="mt-4 border-t border-white/[0.08] pt-3">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Verified live operations</div>
          <div className="space-y-1.5">
            {receipts.slice(0, 6).map((receipt) => (
              <div key={`${receipt.hash}-${receipt.label}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#090A0D] px-3 py-2 text-[10px]">
                <span className="text-slate-300">{receipt.label}</span>
                <span className="inline-flex items-center gap-2">
                  {receipt.proofVerified && <span className="inline-flex items-center gap-1 text-emerald-300"><CheckCircle2 className="h-3 w-3" /> proof</span>}
                  {receipt.ledger && <span className="font-mono text-slate-500">L{receipt.ledger}</span>}
                  <a href={stellarTxUrl(receipt.hash)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-sky-300 hover:underline">{receipt.hash.slice(0, 10)}… <ExternalLink className="h-3 w-3" /></a>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
