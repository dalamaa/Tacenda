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
  const result = await kit.createWallet("Tacenda", "Private payments", {
    autoSubmit: true,
    forceMethod: "relayer",
  });
  if (result.submitResult && !result.submitResult.success) {
    throw new Error(`Passkey smart-account deployment failed: ${result.submitResult.error.message}`);
  }
  return { address: result.contractId, credentialId: result.credentialId };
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
