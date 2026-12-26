"use client";

import { xdr as confidentialXdr } from "@stellar/stellar-sdk";
// The confidential-token SDK is pinned to Stellar SDK 14, while the official
// Smart Account Kit currently bundles SDK 17. Keep the conversion at this
// boundary instead of passing either package's class instances to the other.
// This path is present because smart-account-kit is a direct, locked frontend
// dependency; its SDK is intentionally not re-exported by the kit package.
import { xdr as smartAccountXdr } from "../../node_modules/smart-account-kit/node_modules/@stellar/stellar-sdk/lib/esm/index.js";
// Import the kit core directly so Next does not bundle the kit's optional
// StellarWalletsKit peer adapter. Tacenda uses WebAuthn only here; Freighter
// remains on its existing confidential-SDK path.
import { SmartAccountKit } from "../../node_modules/smart-account-kit/dist/kit.js";
import { IndexedDBStorage } from "../../node_modules/smart-account-kit/dist/storage/indexeddb.js";
import type { TransactionResult } from "../../node_modules/smart-account-kit/dist/types.js";
import {
  ChainClient,
  type InvokeResult,
  type Signer,
} from "stellar-confidential-token-sdk";
import { STELLAR_TESTNET_RPC } from "./stellar";

const TESTNET_NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";
type ChainConfig = ConstructorParameters<typeof ChainClient>[0];

export const SMART_ACCOUNT_WASM_HASH =
  "c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1";
export const SMART_ACCOUNT_WEBAUTHN_VERIFIER =
  "CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F";
export const SMART_ACCOUNT_RELAYER_URL =
  process.env.NEXT_PUBLIC_SMART_ACCOUNT_RELAYER_URL || "/api/relayer/smart-account";

export interface SmartAccountAuthorization {
  kind: "smart-account";
  address: string;
  kit: SmartAccountKit;
}

export interface PasskeyDeploymentEvidence {
  address: string;
  deploymentTransactionHash: string;
  creationLedger: number;
  birthWasmHash: string;
  deploymentStatus: string;
}

export interface ConfidentialAdmissionResult {
  address: string;
  deploymentTransactionHash: string;
  creationLedger: number;
  alreadyAllowed: boolean;
  admissionTransactionHash?: string;
  admissionLedger?: number;
}

let kitInstance: SmartAccountKit | null = null;

export function getSmartAccountKit(): SmartAccountKit {
  if (typeof window === "undefined") {
    throw new Error("Passkey smart accounts require a browser context.");
  }
  if (!kitInstance) {
    kitInstance = new SmartAccountKit({
      rpcUrl: STELLAR_TESTNET_RPC,
      networkPassphrase: TESTNET_NETWORK_PASSPHRASE,
      accountWasmHash: SMART_ACCOUNT_WASM_HASH,
      webauthnVerifierAddress: SMART_ACCOUNT_WEBAUTHN_VERIFIER,
      relayerUrl: SMART_ACCOUNT_RELAYER_URL,
      storage: new IndexedDBStorage("tacenda-smart-account-v1"),
      rpName: "Tacenda",
    });
  }
  return kitInstance;
}

export async function createPasskeySmartAccount(): Promise<{
  address: string;
  credentialId: string;
}> {
  const kit = getSmartAccountKit();
  if (!kit.relayer) {
    throw new Error("Passkey setup is unavailable until the Testnet fee-sponsoring relayer is configured.");
  }

  // A WebAuthn credential is persisted before the kit submits its deployment.
  // Resume that credential first so a relayer/RPC failure cannot create a
  // second passkey (or a second predicted C address) on the next click.
  const pending = await kit.credentials.getPending();
  const unresolved = pending.filter((credential) =>
    credential.deploymentStatus === "pending" || credential.deploymentStatus === "failed",
  );
  if (pending.some((credential) => credential.deploymentStatus === "occupied")) {
    throw new Error(
      "A previous passkey deployment may already occupy its Testnet C address but is not verified locally. Reconnect or inspect that credential before retrying; no new passkey was created.",
    );
  }
  if (unresolved.length > 1) {
    throw new Error(
      "Multiple incomplete passkey deployments are stored in this browser. No new credential was created; resolve the existing deployment records before retrying.",
    );
  }
  if (unresolved.length === 1) {
    const credential = unresolved[0];
    const wasOnChain = await kit.credentials.sync(credential.credentialId);
    if (wasOnChain) {
      throw new Error(
        "The existing passkey deployment is present on Testnet but its local birth record is incomplete. No duplicate deployment was attempted.",
      );
    }
    const refreshed = (await kit.credentials.getAll()).find(
      (candidate) => candidate.credentialId === credential.credentialId,
    );
    if (refreshed?.deploymentStatus === "occupied") {
      throw new Error(
        "A previous passkey deployment occupies its Testnet C address but is not verified locally. No duplicate deployment was attempted.",
      );
    }
    const resumed = await kit.credentials.deploy(credential.credentialId, {
      autoSubmit: true,
      forceMethod: "relayer",
    });
    if (resumed.submitResult && !resumed.submitResult.success) {
      throw deploymentFailure(resumed.submitResult);
    }
    if (!resumed.submitResult?.success) {
      throw new Error("Passkey smart-account deployment did not return a submission result.");
    }
    const connected = await kit.connectWallet({
      credentialId: credential.credentialId,
      contractId: resumed.contractId,
      prompt: false,
    });
    if (!connected) throw new Error("The resumed passkey deployment could not be connected.");
    return { address: connected.contractId, credentialId: connected.credentialId };
  }

  const result = await kit.createWallet("Tacenda", "Private payments", {
    autoSubmit: true,
    forceMethod: "relayer",
  });
  if (result.submitResult && !result.submitResult.success) {
    throw deploymentFailure(result.submitResult);
  }
  if (!result.submitResult?.success) {
    throw new Error("Passkey smart-account deployment did not return a submission result.");
  }
  return { address: result.contractId, credentialId: result.credentialId };
}

function deploymentFailure(result: TransactionResult): Error {
  if (result.success) return new Error("Unexpected successful deployment failure.");
  const message = result.error?.message || "The Testnet smart-account deployment failed.";
  const code = result.error?.code ? ` [kit error ${result.error.code}]` : "";
  const hash = result.hash ? ` Testnet transaction: ${result.hash}.` : "";
  return new Error(`Passkey smart-account deployment failed: ${message}${code}${hash}`);
}

export async function connectPasskeySmartAccount(prompt = true): Promise<{
  address: string;
  credentialId: string;
}> {
  const kit = getSmartAccountKit();
  const result = await kit.connectWallet({ prompt });
  if (!result) throw new Error("No deployed Tacenda passkey smart account was found.");
  return { address: result.contractId, credentialId: result.credentialId };
}

/**
 * Reads the immutable deployment facts saved by the official kit. The
 * credential ID and WebAuthn public key never leave this browser; only the
 * public C address and its already-confirmed creation transaction are returned.
 */
export async function getPasskeyDeploymentEvidence(
  address: string,
): Promise<PasskeyDeploymentEvidence> {
  const kit = getSmartAccountKit();
  if (kit.contractId !== address) {
    throw new Error("Reconnect the passkey smart account before reading its deployment record.");
  }
  const records = (await kit.credentials.getAll()).filter(
    (credential) => credential.contractId === address,
  );
  if (records.length !== 1) {
    throw new Error("The browser has no unique deployment record for this passkey smart account.");
  }
  const record = records[0];
  if (
    record.deploymentStatus !== "deployed" ||
    !record.creationTransactionHash ||
    !Number.isSafeInteger(record.creationLedger) ||
    !record.birthWasmHash
  ) {
    throw new Error("The passkey deployment record is incomplete or not confirmed on Testnet.");
  }
  const creationLedger = record.creationLedger;
  if (creationLedger === undefined) {
    throw new Error("The passkey deployment record is missing its confirmed creation ledger.");
  }
  const birthWasmHash = record.birthWasmHash;
  return {
    address,
    deploymentTransactionHash: record.creationTransactionHash,
    creationLedger,
    birthWasmHash,
    deploymentStatus: record.deploymentStatus,
  };
}

/**
 * Admit one verified passkey C address to Tacenda's fixed deployed allowlist.
 * The manager secret remains server-side; this request contains no credential,
 * root, signer or arbitrary contract/method input.
 */
export async function ensureConfidentialAccountAdmission(
  address: string,
): Promise<ConfidentialAdmissionResult> {
  const evidence = await getPasskeyDeploymentEvidence(address);
  const response = await fetch("/api/relayer/confidential-admission", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      address: evidence.address,
      deploymentTransactionHash: evidence.deploymentTransactionHash,
    }),
  });
  const payload = (await response.json().catch(() => null)) as
    | Partial<ConfidentialAdmissionResult> & { success?: boolean; error?: string }
    | null;
  if (!response.ok || !payload?.success) {
    throw new Error(
      payload?.error ||
        "The passkey C address could not be admitted to the deployed confidential-token allowlist.",
    );
  }
  if (
    payload.address !== address ||
    payload.deploymentTransactionHash !== evidence.deploymentTransactionHash ||
    !Number.isSafeInteger(payload.creationLedger)
  ) {
    throw new Error("The admission service returned unverifiable deployment evidence.");
  }
  const creationLedger = payload.creationLedger;
  if (creationLedger === undefined) {
    throw new Error("The admission service returned no confirmed creation ledger.");
  }
  return {
    address,
    deploymentTransactionHash: payload.deploymentTransactionHash,
    creationLedger,
    alreadyAllowed: Boolean(payload.alreadyAllowed),
    admissionTransactionHash: payload.admissionTransactionHash,
    admissionLedger: payload.admissionLedger,
  };
}

function toSmartAccountScVal(value: confidentialXdr.ScVal): smartAccountXdr.ScVal {
  return smartAccountXdr.ScVal.fromXDR(value.toXDR());
}

function transactionError(result: TransactionResult): Error {
  if (result.success) return new Error("Unexpected successful transaction error.");
  return new Error(result.error.message || "The passkey smart-account transaction failed.");
}

/**
 * Adapts the confidential SDK's source-account invocation interface to the
 * official smart-account execute path. Reads and proof/state recovery remain
 * on the confidential SDK client; only state-changing invocations cross this
 * authorization boundary.
 */
export class SmartAccountChainClient extends ChainClient {
  private readonly authorization: SmartAccountAuthorization;

  constructor(config: ChainConfig, authorization: SmartAccountAuthorization) {
    super(config);
    this.authorization = authorization;
  }

  override async invoke(
    contractId: string,
    method: string,
    args: confidentialXdr.ScVal[],
    _signer: Signer,
  ): Promise<InvokeResult> {
    if (this.authorization.kit.contractId !== this.authorization.address) {
      throw new Error("The connected passkey is not connected to this Stellar smart account.");
    }
    const result = await this.authorization.kit.executeAndSubmit(
      contractId,
      method,
      args.map(toSmartAccountScVal),
      { forceMethod: "relayer" },
    );
    if (!result.success) throw transactionError(result);
    return { hash: result.hash, status: "SUCCESS" };
  }
}

export function smartAccountSigner(address: string): Signer {
  return {
    publicKey: address,
    async sign(): Promise<string> {
      throw new Error("Smart-account transactions are signed by the passkey kit, not by a source-account signer.");
    },
  };
}

export function smartAccountAuthorization(address: string): SmartAccountAuthorization {
  const kit = getSmartAccountKit();
  if (kit.contractId !== address) {
    throw new Error("Reconnect the passkey smart account before authorizing Stellar operations.");
  }
  return { kind: "smart-account", address, kit };
}
