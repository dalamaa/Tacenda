"use client";

import { Address, StrKey, nativeToScVal, xdr } from "@stellar/stellar-sdk";
import {
  ConfidentialRuntime,
  depositConfidentialUsdc,
  withdrawConfidentialUsdc,
} from "./confidentialWallet";
import {
  CCTP_EVM_TESTNET_ROUTES,
  CCTP_IRIS_SANDBOX,
  CCTP_STANDARD_FINALITY,
  CCTP_STELLAR_DOMAIN,
  CCTP_STELLAR_TESTNET,
  buildEvmDepositForBurnWithHook,
  buildEvmReceiveMessage,
  buildStellarForwarderHook,
  evmAddressToBytes32,
  fetchCctpFees,
  grossUpForBps,
  hexFromBytes,
  parseAttestedAmount,
  waitForCctpAttestation,
} from "./cctp.mjs";

export * from "./cctp.mjs";

interface Eip1193Provider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
  isMetaMask?: boolean;
  providers?: Eip1193Provider[];
}

interface InjectedWindow {
  ethereum?: Eip1193Provider;
  okxwallet?: Eip1193Provider;
}

export interface CctpExecutionReceipt {
  sourceChain: "base" | "arbitrum" | "stellar";
  sourceTxHash: string;
  sourceExplorerUrl: string;
  destinationTxHash?: string;
  destinationExplorerUrl?: string;
  confidentialDepositTxHash?: string;
  amountUsdc: string;
  feeUsdc: string;
  stage: "source-burned" | "settled" | "shielded";
}

function getInjectedProvider(preferred?: "metamask" | "okx"): Eip1193Provider {
  if (typeof window === "undefined") throw new Error("External wallet execution requires a browser wallet.");
  const injected = window as unknown as InjectedWindow;
  if (preferred === "okx" && injected.okxwallet) return injected.okxwallet;
  if (preferred === "metamask" && injected.ethereum?.providers) {
    const metaMask = injected.ethereum.providers.find((item) => item.isMetaMask);
    if (metaMask) return metaMask;
  }
  const provider = injected.okxwallet || injected.ethereum;
  if (!provider?.request) throw new Error("Install MetaMask or OKX Wallet to authorize the external-chain leg.");
  return provider;
}

function hexToBytes(value: string): Uint8Array {
  const clean = value.replace(/^0x/i, "");
  if (!/^[0-9a-f]+$/i.test(clean) || clean.length % 2 !== 0) {
    throw new Error("Circle returned malformed message bytes.");
  }
  const bytes = new Uint8Array(clean.length / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(clean.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

function scvBytes(bytes: Uint8Array): xdr.ScVal {
  // SDK 14's declaration uses Buffer here; the browser XDR encoder accepts the
  // same Uint8Array byte representation without introducing a Node polyfill.
  return xdr.ScVal.scvBytes(bytes as never);
}

function parseDecimalUnits(value: string, decimals: number): bigint {
  const normalized = value.trim();
  if (!/^\d+(\.\d+)?$/.test(normalized)) throw new Error("Enter a valid positive USDC amount.");
  const [whole, fraction = ""] = normalized.split(".");
  if (fraction.length > decimals) throw new Error(`USDC supports at most ${decimals} decimal places on this route.`);
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(fraction.padEnd(decimals, "0") || "0");
}

function formatSixDecimalUnits(units: bigint): string {
  const whole = units / 1_000_000n;
  const fraction = (units % 1_000_000n).toString().padStart(6, "0");
  return `${whole}.${fraction}`;
}

function formatSevenDecimalUnits(units: bigint): string {
  const whole = units / 10_000_000n;
  const fraction = (units % 10_000_000n).toString().padStart(7, "0");
  return `${whole}.${fraction}`;
}

function chainIdHex(chainId: number): string {
  return `0x${chainId.toString(16)}`;
}

async function switchEvmChain(provider: Eip1193Provider, chainId: number): Promise<void> {
  await provider.request({
    method: "wallet_switchEthereumChain",
    params: [{ chainId: chainIdHex(chainId) }],
  });
}

async function requestEvmAccount(provider: Eip1193Provider): Promise<string> {
  const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
  const account = accounts?.[0];
  if (!account || !/^0x[0-9a-f]{40}$/i.test(account)) throw new Error("The external wallet did not provide a valid EVM address.");
  return account;
}

async function sendEvmTransaction(
  provider: Eip1193Provider,
  from: string,
  to: string,
  data: string,
): Promise<string> {
  const hash = await provider.request({
    method: "eth_sendTransaction",
    params: [{ from, to, data, value: "0x0" }],
  });
  if (typeof hash !== "string" || !/^0x[0-9a-f]{64}$/i.test(hash)) throw new Error("The wallet returned no valid transaction hash.");
  await waitForEvmReceipt(provider, hash);
  return hash;
}

async function waitForEvmReceipt(provider: Eip1193Provider, hash: string): Promise<void> {
  const deadline = Date.now() + 180_000;
  while (Date.now() < deadline) {
    const receipt = (await provider.request({ method: "eth_getTransactionReceipt", params: [hash] })) as { status?: string } | null;
    if (receipt) {
      if (receipt.status === "0x0") throw new Error(`The external transaction failed on-chain (${hash}).`);
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error(`The external transaction was not confirmed before timeout (${hash}).`);
}

function stellarBytes32(address: string): string {
  if (!StrKey.isValidContract(address)) throw new Error("The configured Stellar CCTP contract address is invalid.");
  return hexFromBytes(StrKey.decodeContract(address));
}

function zeroBytes32(): Uint8Array {
  return new Uint8Array(32);
}

function cctpStellarArgs(params: {
  caller: string;
  amountUnits6: bigint;
  destinationDomain: number;
  mintRecipient: string;
  maxFeeUnits6: bigint;
  hookData?: Uint8Array;
}): xdr.ScVal[] {
  const args = [
    new Address(params.caller).toScVal(),
    nativeToScVal(params.amountUnits6, { type: "i128" }),
    xdr.ScVal.scvU32(params.destinationDomain),
    scvBytes(hexToBytes(params.mintRecipient)),
    new Address(CCTP_STELLAR_TESTNET.usdcSac).toScVal(),
    scvBytes(zeroBytes32()),
    nativeToScVal(params.maxFeeUnits6, { type: "i128" }),
    xdr.ScVal.scvU32(CCTP_STANDARD_FINALITY),
  ];
  return params.hookData ? [...args, scvBytes(params.hookData)] : args;
}

async function quoteStandardFee(sourceDomain: number, destinationDomain: number): Promise<{ minimumFeeBps: number }> {
  const quotes = await fetchCctpFees(sourceDomain, destinationDomain);
  const standard = quotes.find((item) => item.finalityThreshold === CCTP_STANDARD_FINALITY);
  if (!standard || !Number.isInteger(standard.minimumFeeBps) || standard.minimumFeeBps < 0) {
    throw new Error("Circle did not return a usable Standard Transfer fee quote.");
  }
  return standard;
}

/**
 * Execute external EVM USDC -> Stellar CCTP Forwarder -> confidential vault.
 * Every network-changing step is wallet-authorized and the function stops with
 * a stage-specific error if an earlier step did not finalize.
 */
export async function executeEvmToConfidentialVault(params: {
  sourceChain: "base" | "arbitrum";
  amountUsdc: string;
  runtime: ConfidentialRuntime;
  walletProvider?: "metamask" | "okx";
  onStep?: (step: string) => void;
}): Promise<CctpExecutionReceipt> {
  const runtime = params.runtime;
  if (!runtime.address || (!StrKey.isValidEd25519PublicKey(runtime.address) && !StrKey.isValidContract(runtime.address))) {
    throw new Error("Unlock a verified Stellar confidential identity before starting external funding.");
  }
  const route = CCTP_EVM_TESTNET_ROUTES[params.sourceChain];
  const provider = getInjectedProvider(params.walletProvider);
  const from = await requestEvmAccount(provider);
  await switchEvmChain(provider, route.chainId);
  const targetUnits6 = parseDecimalUnits(params.amountUsdc, 6);
  const quote = await quoteStandardFee(route.domain, CCTP_STELLAR_DOMAIN);
  const burnUnits6 = grossUpForBps(targetUnits6, quote.minimumFeeBps);
  const maxFeeUnits6 = burnUnits6 - targetUnits6;
  const forwarderBytes32 = stellarBytes32(CCTP_STELLAR_TESTNET.forwarder);
  const burn = buildEvmDepositForBurnWithHook({
    sourceChain: params.sourceChain,
    amount: burnUnits6,
    destinationDomain: CCTP_STELLAR_DOMAIN,
    mintRecipient: forwarderBytes32,
    destinationCaller: forwarderBytes32,
    maxFee: maxFeeUnits6,
    minFinalityThreshold: CCTP_STANDARD_FINALITY,
    hookData: buildStellarForwarderHook(runtime.address),
  });

  params.onStep?.("Authorizing exact USDC allowance…");
  const approvalHash = await sendEvmTransaction(provider, from, burn.approve.to, burn.approve.data);
  params.onStep?.(`Allowance confirmed (${approvalHash.slice(0, 10)}…). Authorizing CCTP burn…`);
  const sourceTxHash = await sendEvmTransaction(provider, from, burn.burn.to, burn.burn.data);
  params.onStep?.("Burn confirmed. Waiting for Circle attestation…");
  const attestation = await waitForCctpAttestation(route.domain, sourceTxHash);
  const actual = parseAttestedAmount(attestation);
  params.onStep?.("Attestation verified by Circle. Forwarding native USDC to Stellar…");
  const mint = await runtime.client.invoke(
    CCTP_STELLAR_TESTNET.forwarder,
    "mint_and_forward",
    [scvBytes(hexToBytes(attestation.message)), scvBytes(hexToBytes(attestation.attestation))],
    runtime.signer,
  );
  const receivedUnits7 = actual.netUnits6 * 10n;
  params.onStep?.("USDC arrived on Stellar. Depositing into the confidential vault…");
  const deposit = await depositConfidentialUsdc(runtime, formatSevenDecimalUnits(receivedUnits7));
  return {
    sourceChain: params.sourceChain,
    sourceTxHash,
    sourceExplorerUrl: `${route.explorerTx}${sourceTxHash}`,
    destinationTxHash: mint.hash,
    destinationExplorerUrl: `https://stellar.expert/explorer/testnet/tx/${mint.hash}`,
    confidentialDepositTxHash: deposit.receipts[0]?.hash,
    amountUsdc: formatSixDecimalUnits(actual.netUnits6),
    feeUsdc: formatSixDecimalUnits(actual.feeUnits6),
    stage: "shielded",
  };
}

/**
 * Execute confidential Stellar -> CCTP -> Base/Arbitrum. The destination
 * wallet signs only the final receiveMessage call and pays destination gas;
 * the merchant address is never substituted with the connected signer.
 */
export async function executeConfidentialToEvm(params: {
  destinationChain: "base" | "arbitrum";
  merchantAddress: string;
  amountUsdc: string;
  runtime: ConfidentialRuntime;
  walletProvider?: "metamask" | "okx";
  onStep?: (step: string) => void;
}): Promise<CctpExecutionReceipt> {
  const runtime = params.runtime;
  const route = CCTP_EVM_TESTNET_ROUTES[params.destinationChain];
  const provider = getInjectedProvider(params.walletProvider);
  const destinationWallet = await requestEvmAccount(provider);
  await switchEvmChain(provider, route.chainId);
  if (!/^0x[0-9a-f]{40}$/i.test(params.merchantAddress)) throw new Error("Enter a valid merchant EVM address.");
  const targetUnits6 = parseDecimalUnits(params.amountUsdc, 6);
  const quote = await quoteStandardFee(CCTP_STELLAR_DOMAIN, route.domain);
  const burnUnits6 = grossUpForBps(targetUnits6, quote.minimumFeeBps);
  const maxFeeUnits6 = burnUnits6 - targetUnits6;
  const withdrawalAmount = formatSevenDecimalUnits(burnUnits6 * 10n);
  params.onStep?.(`Withdrawing ${withdrawalAmount} USDC from the confidential vault…`);
  const withdrawal = await withdrawConfidentialUsdc(runtime, withdrawalAmount);
  params.onStep?.("Withdrawal confirmed. Burning native Stellar USDC with CCTP…");
  const burn = await runtime.client.invoke(
    CCTP_STELLAR_TESTNET.tokenMessengerMinter,
    "deposit_for_burn",
    cctpStellarArgs({
      caller: runtime.address,
      amountUnits6: burnUnits6,
      destinationDomain: route.domain,
      mintRecipient: evmAddressToBytes32(params.merchantAddress),
      maxFeeUnits6,
    }),
    runtime.signer,
  );
  params.onStep?.("Stellar burn confirmed. Waiting for Circle attestation…");
  const attestation = await waitForCctpAttestation(CCTP_STELLAR_DOMAIN, burn.hash);
  params.onStep?.("Attestation ready. Authorizing destination mint…");
  const mint = buildEvmReceiveMessage({
    message: attestation.message,
    attestation: attestation.attestation,
    messageTransmitter: route.messageTransmitter,
  });
  const destinationTxHash = await sendEvmTransaction(provider, destinationWallet, mint.to, mint.data);
  return {
    sourceChain: "stellar",
    sourceTxHash: burn.hash,
    sourceExplorerUrl: `https://stellar.expert/explorer/testnet/tx/${burn.hash}`,
    destinationTxHash,
    destinationExplorerUrl: `${route.explorerTx}${destinationTxHash}`,
    confidentialDepositTxHash: withdrawal.receipt.hash,
    amountUsdc: formatSixDecimalUnits(parseAttestedAmount(attestation).netUnits6),
    feeUsdc: formatSixDecimalUnits(parseAttestedAmount(attestation).feeUnits6),
    stage: "settled",
  };
}

export function cctpAttestationUrl(sourceDomain: number, transactionHash: string): string {
  const url = new URL(`${CCTP_IRIS_SANDBOX}/v2/messages/${sourceDomain}`);
  url.searchParams.set("transactionHash", transactionHash);
  return url.toString();
}
