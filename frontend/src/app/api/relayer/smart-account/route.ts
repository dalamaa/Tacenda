import { NextResponse } from "next/server";
import {
  Address,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  rpc,
  xdr,
} from "../../../../../node_modules/smart-account-kit/node_modules/@stellar/stellar-sdk/lib/esm/index.js";

export const dynamic = "force-dynamic";

const CONFIDENTIAL_TOKEN_ID =
  "CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW";
const CCTP_FORWARDER =
  "CA66Q2WFBND6V4UEB7RD4SAXSVIWMD6RA4X3U32ELVFGXV5PJK4T4VSZ";
const CCTP_TOKEN_MESSENGER_MINTER =
  "CDNG7HXAPBWICI2E3AUBP3YZWZELJLYSB6F5CC7WLDTLTHVM74SLRTHP";
const CCTP_USDC_SAC =
  "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";
const SMART_ACCOUNT_WASM_HASH =
  "c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1";

const ALLOWED_TOKEN_METHODS = new Set([
  "register",
  "deposit",
  "merge",
  "confidential_transfer",
  "withdraw",
  "set_spender",
  "revoke_spender",
]);

function contractAddress(scAddress: xdr.ScAddress): string {
  return Address.fromScAddress(scAddress).toString();
}

function invocationIsAllowed(target: string, method: string): boolean {
  if (target === CONFIDENTIAL_TOKEN_ID) return ALLOWED_TOKEN_METHODS.has(method);
  if (target === CCTP_FORWARDER) return method === "mint_and_forward";
  if (target === CCTP_TOKEN_MESSENGER_MINTER) return method === "deposit_for_burn";
  if (target === CCTP_USDC_SAC) return method === "approve";
  return false;
}

function readInstanceWasmHash(
  instance: Awaited<ReturnType<rpc.Server["getContractData"]>>,
): string | null {
  if (instance.val.type !== "contractData") return null;
  const value = instance.val.contractData.val;
  if (value.type !== "scvContractInstance") return null;
  const executable = value.instance.executable;
  if (executable.type !== "contractExecutableWasm") return null;
  return Buffer.from(executable.wasmHash.toBytes()).toString("hex");
}

async function smartAccountExecuteIsAllowed(
  server: rpc.Server,
  call: xdr.InvokeContractArgs,
): Promise<boolean> {
  const smartAccount = contractAddress(call.contractAddress);
  let instance: Awaited<ReturnType<rpc.Server["getContractData"]>>;
  try {
    instance = await server.getContractData(
      smartAccount,
      xdr.ScVal.scvLedgerKeyContractInstance(),
    );
  } catch {
    return false;
  }
  if (readInstanceWasmHash(instance) !== SMART_ACCOUNT_WASM_HASH) return false;

  const args = call.args;
  if (args.length !== 3) return false;
  const targetArg = args[0] as unknown as { type?: string; address?: xdr.ScAddress };
  const methodArg = args[1] as unknown as { type?: string; sym?: { toString(): string } };
  const targetArgsArg = args[2] as unknown as { type?: string; vec?: xdr.ScVal[] };
  if (
    targetArg.type !== "scvAddress" ||
    !targetArg.address ||
    methodArg.type !== "scvSymbol" ||
    !methodArg.sym ||
    targetArgsArg.type !== "scvVec" ||
    !Array.isArray(targetArgsArg.vec)
  ) {
    return false;
  }

  return invocationIsAllowed(
    Address.fromScAddress(targetArg.address).toString(),
    methodArg.sym.toString(),
  );
}

async function hostFunctionIsAllowed(
  server: rpc.Server,
  func: xdr.HostFunction,
): Promise<boolean> {
  const kind = func.type;
  if (kind === "hostFunctionTypeCreateContractV2") {
    const executable = func.createContractV2.executable;
    if (executable.type !== "contractExecutableWasm") return false;
    const hash = Buffer.from(executable.wasmHash.toBytes()).toString("hex");
    return hash === SMART_ACCOUNT_WASM_HASH;
  }
  if (kind !== "hostFunctionTypeInvokeContract") return false;

  const call = func.invokeContract;
  const target = contractAddress(call.contractAddress);
  const method = call.functionName.toString();
  if (invocationIsAllowed(target, method)) return true;
  if (method === "execute") return smartAccountExecuteIsAllowed(server, call);
  return false;
}

function invalid(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status });
}

export async function POST(request: Request) {
  const sponsorSecret = process.env.STELLAR_SPONSOR_SECRET;
  if (!sponsorSecret) {
    return invalid("Testnet fee sponsorship is not configured on this server.", 503);
  }

  let stage = "request validation";
  try {
    const body = (await request.json()) as { func?: unknown; auth?: unknown };
    if (typeof body.func !== "string" || !Array.isArray(body.auth) || body.auth.some((item) => typeof item !== "string")) {
      return invalid("The smart-account relayer requires a host-function XDR and authorization-entry XDRs.");
    }

    stage = "XDR decoding";
    const func = xdr.HostFunction.fromXDR(body.func, "base64");
    const auth = (body.auth as string[]).map((entry) =>
      xdr.SorobanAuthorizationEntry.fromXDR(entry, "base64"),
    );
    const server = new rpc.Server("https://soroban-testnet.stellar.org");
    if (!(await hostFunctionIsAllowed(server, func))) {
      return invalid("This relayer only sponsors the configured Testnet smart-account, confidential-token and CCTP operations.", 403);
    }

    const sponsor = Keypair.fromSecret(sponsorSecret);
    stage = "sponsor account lookup";
    const account = await server.getAccount(sponsor.publicKey());
    stage = "Testnet transaction simulation";
    const transaction = new TransactionBuilder(account, {
      fee: "100000",
      networkPassphrase: Networks.TESTNET,
    })
      .addOperation(Operation.invokeHostFunction({ func, auth }))
      .setTimeout(180)
      .build();

    const prepared = await server.prepareTransaction(transaction);
    stage = "sponsored transaction submission";
    prepared.sign(sponsor);
    const sent = await server.sendTransaction(prepared);
    if (sent.status === "ERROR") {
      return invalid("The sponsored smart-account transaction was rejected by Stellar Testnet RPC.", 502);
    }
    return NextResponse.json({ success: true, hash: sent.hash, status: sent.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Smart-account relayer failure.";
    return invalid(`Smart-account relayer failed during ${stage}: ${message}`, 502);
  }
}
