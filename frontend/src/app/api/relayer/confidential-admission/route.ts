import { NextResponse } from "next/server";
import {
  Account,
  Address,
  BASE_FEE,
  Contract,
  FeeBumpTransaction,
  hash,
  Keypair,
  Networks,
  rpc,
  StrKey,
  TransactionBuilder,
  xdr,
} from "../../../../../node_modules/smart-account-kit/node_modules/@stellar/stellar-sdk/lib/esm/index.js";

export const dynamic = "force-dynamic";

const NETWORK_PASSPHRASE = Networks.TESTNET;
const RPC_URL = "https://soroban-testnet.stellar.org";
const CONFIDENTIAL_ALLOWLIST_ID =
  "CAYQKHJ2PP37Z6ADSD27I7O2Q2GACC2SCU6BPVFHVF76VIJTZLPCDACS";
const SMART_ACCOUNT_WASM_HASH =
  "c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1";
const NULL_ACCOUNT =
  "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
const HASH_PATTERN = /^[0-9a-f]{64}$/i;

interface AdmissionRequest {
  address?: unknown;
  deploymentTransactionHash?: unknown;
}

export interface AdmissionResponse {
  success: true;
  address: string;
  deploymentTransactionHash: string;
  creationLedger: number;
  alreadyAllowed: boolean;
  admissionTransactionHash?: string;
  admissionLedger?: number;
}

const inFlight = new Map<string, Promise<AdmissionResponse>>();

function invalid(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status });
}

function readInstanceWasmHash(instance: Awaited<ReturnType<rpc.Server["getContractData"]>>): string | null {
  if (instance.val.type !== "contractData") return null;
  const value = instance.val.contractData.val;
  if (value.type !== "scvContractInstance") return null;
  const executable = value.instance.executable;
  if (executable.type !== "contractExecutableWasm") return null;
  return Buffer.from(executable.wasmHash.toBytes()).toString("hex");
}

function buildReadTransaction(server: rpc.Server, contractId: string, method: string, args: xdr.ScVal[] = []) {
  return server
    .simulateTransaction(
      new TransactionBuilder(new Account(NULL_ACCOUNT, "0"), {
        fee: BASE_FEE,
        networkPassphrase: NETWORK_PASSPHRASE,
      })
        .addOperation(new Contract(contractId).call(method, ...args))
        .setTimeout(30)
        .build(),
    );
}

async function simulateRead(server: rpc.Server, method: string, args: xdr.ScVal[] = []): Promise<xdr.ScVal> {
  const result = await buildReadTransaction(server, CONFIDENTIAL_ALLOWLIST_ID, method, args);
  if (rpc.Api.isSimulationError(result) || !result.result) {
    throw new Error(`allowlist ${method} read failed on Stellar Testnet`);
  }
  return result.result.retval;
}

function scValType(value: xdr.ScVal): string {
  return (value as unknown as { switch: () => { name: string } }).switch().name;
}

async function readAllowed(server: rpc.Server, address: string): Promise<boolean> {
  const result = await simulateRead(server, "allowed", [Address.fromString(address).toScVal()]);
  return scValType(result) === "scvBool" && (result as unknown as { b: () => boolean }).b();
}

async function readAdmin(server: rpc.Server): Promise<string> {
  const result = await simulateRead(server, "get_admin");
  if (scValType(result) === "scvVoid") {
    throw new Error("The deployed confidential-token allowlist has no administrator.");
  }
  return Address.fromScVal(result).toString();
}

async function readManagerRole(server: rpc.Server, address: string): Promise<boolean> {
  const result = await simulateRead(server, "has_role", [
    Address.fromString(address).toScVal(),
    xdr.ScVal.scvSymbol("manager"),
  ]);
  return scValType(result) !== "scvVoid";
}

function deriveCreatedContractId(create: xdr.CreateContractArgsV2): string | null {
  if (create.contractIdPreimage.type !== "contractIdPreimageFromAddress") return null;
  const preimage = xdr.HashIdPreimage.envelopeTypeContractId(
    new xdr.HashIdPreimageContractId({
      networkId: hash(Buffer.from(NETWORK_PASSPHRASE)),
      contractIdPreimage: create.contractIdPreimage,
    }),
  );
  return StrKey.encodeContract(hash(preimage.toXdr()));
}

async function verifyDeployment(
  server: rpc.Server,
  address: string,
  deploymentTransactionHash: string,
): Promise<{ creationLedger: number }> {
  const response = await server.getTransaction(deploymentTransactionHash);
  if (response.status !== rpc.Api.GetTransactionStatus.SUCCESS || !response.ledger) {
    throw new Error("The supplied smart-account deployment transaction is not a successful Testnet transaction.");
  }
  const parsed = TransactionBuilder.fromXdr(response.envelopeXdr, NETWORK_PASSPHRASE);
  if (Buffer.from(parsed.hash()).toString("hex") !== deploymentTransactionHash.toLowerCase()) {
    throw new Error("The supplied smart-account deployment transaction hash does not match its envelope.");
  }
  const transaction = parsed instanceof FeeBumpTransaction ? parsed.innerTransaction : parsed;
  const matchingCreates = transaction.operations.filter(
    (operation) =>
      operation.type === "invokeHostFunction" &&
      operation.func.type === "hostFunctionTypeCreateContractV2" &&
      operation.func.createContractV2.executable.type === "contractExecutableWasm" &&
      Buffer.from(operation.func.createContractV2.executable.wasmHash.toBytes()).toString("hex") ===
        SMART_ACCOUNT_WASM_HASH &&
      deriveCreatedContractId(operation.func.createContractV2) === address,
  );
  if (matchingCreates.length !== 1) {
    throw new Error("The supplied deployment transaction does not create this accepted Tacenda smart account.");
  }
  const instance = await server.getContractData(
    address,
    xdr.ScVal.scvLedgerKeyContractInstance(),
  );
  if (readInstanceWasmHash(instance) !== SMART_ACCOUNT_WASM_HASH) {
    throw new Error("The deployed C address does not run the accepted Tacenda smart-account WASM.");
  }
  return { creationLedger: response.ledger };
}

async function pollSuccessfulTransaction(server: rpc.Server, hashValue: string): Promise<number> {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const result = await server.getTransaction(hashValue);
    if (result.status === rpc.Api.GetTransactionStatus.SUCCESS && result.ledger) return result.ledger;
    if (result.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new Error("The confidential-token allowlist admission transaction failed on Testnet.");
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error("The confidential-token allowlist admission transaction did not finalize on Testnet.");
}

async function admit(request: AdmissionRequest): Promise<AdmissionResponse> {
  if (typeof request.address !== "string" || !StrKey.isValidContract(request.address)) {
    throw new Error("Admission requires the complete Stellar C address from the verified deployment record.");
  }
  if (
    typeof request.deploymentTransactionHash !== "string" ||
    !HASH_PATTERN.test(request.deploymentTransactionHash)
  ) {
    throw new Error("Admission requires the confirmed smart-account deployment transaction hash.");
  }

  const address = request.address;
  const deploymentTransactionHash = request.deploymentTransactionHash.toLowerCase();
  const server = new rpc.Server(RPC_URL);
  const { creationLedger } = await verifyDeployment(server, address, deploymentTransactionHash);

  if (await readAllowed(server, address)) {
    return {
      success: true,
      address,
      deploymentTransactionHash,
      creationLedger,
      alreadyAllowed: true,
    };
  }

  const adminSecret =
    process.env.STELLAR_CONFIDENTIAL_ADMIN_SECRET ||
    process.env.STELLAR_ALLOWLIST_MANAGER_SECRET;
  if (!adminSecret) {
    throw new Error(
      "Confidential-token admission is not configured on this server; the existing allowlist manager secret is required.",
    );
  }

  let admin: Keypair;
  try {
    admin = Keypair.fromSecret(adminSecret);
  } catch {
    throw new Error("The configured confidential-token administrator secret is invalid.");
  }
  const configuredAdmin = await readAdmin(server);
  if (configuredAdmin !== admin.publicKey() || !(await readManagerRole(server, admin.publicKey()))) {
    throw new Error(
      "The configured confidential-token administrator is not the deployed allowlist manager; no admission was submitted.",
    );
  }

  // Re-check after authorization validation so a concurrent request that
  // admitted the same address wins without a second submission.
  if (await readAllowed(server, address)) {
    return {
      success: true,
      address,
      deploymentTransactionHash,
      creationLedger,
      alreadyAllowed: true,
    };
  }

  const source = await server.getAccount(admin.publicKey());
  const transaction = new TransactionBuilder(source, {
    fee: "100000",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(
      new Contract(CONFIDENTIAL_ALLOWLIST_ID).call(
        "allow",
        Address.fromString(address).toScVal(),
        Address.fromString(admin.publicKey()).toScVal(),
      ),
    )
    .setTimeout(180)
    .build();
  const simulated = await server.simulateTransaction(transaction);
  if (rpc.Api.isSimulationError(simulated)) {
    throw new Error("The confidential-token allowlist rejected the admission simulation; no transaction was submitted.");
  }
  const prepared = rpc.assembleTransaction(transaction, simulated).build();
  prepared.sign(admin);
  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") {
    throw new Error("The confidential-token allowlist rejected the admission transaction on Testnet.");
  }
  const admissionLedger = await pollSuccessfulTransaction(server, sent.hash);
  if (!(await readAllowed(server, address))) {
    throw new Error("The allowlist admission transaction finalized but the account is still not allowlisted.");
  }
  return {
    success: true,
    address,
    deploymentTransactionHash,
    creationLedger,
    alreadyAllowed: false,
    admissionTransactionHash: sent.hash,
    admissionLedger,
  };
}

export async function POST(request: Request) {
  let body: AdmissionRequest;
  try {
    body = (await request.json()) as AdmissionRequest;
  } catch {
    return invalid("The confidential-token admission request must be valid JSON.");
  }
  if (
    typeof body.address !== "string" ||
    typeof body.deploymentTransactionHash !== "string"
  ) {
    return invalid("The confidential-token admission request requires an address and deployment transaction hash.");
  }

  const existing = inFlight.get(body.address);
  if (existing) {
    try {
      return NextResponse.json(await existing);
    } catch (error) {
      return invalid(error instanceof Error ? error.message : "Confidential-token admission failed.", 502);
    }
  }

  const operation = admit(body);
  inFlight.set(body.address, operation);
  try {
    return NextResponse.json(await operation);
  } catch (error) {
    return invalid(error instanceof Error ? error.message : "Confidential-token admission failed.", 502);
  } finally {
    inFlight.delete(body.address);
  }
}
