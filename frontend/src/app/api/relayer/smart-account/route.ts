import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import {
  Address,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  rpc,
  xdr,
} from "../../../../../node_modules/smart-account-kit/node_modules/@stellar/stellar-sdk/lib/esm/index.js";
import {
  hasBoundAuthorization,
  isPublicCctpForwardInvocation,
} from "../../../../lib/smartAccountRelayerPolicy.mjs";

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

const MAX_REQUESTS_PER_WINDOW = 8;
const MAX_GLOBAL_REQUESTS_PER_WINDOW = 32;
const MAX_IN_FLIGHT_REQUESTS = 2;
const MAX_TRACKED_CLIENTS = 2_048;
const RATE_WINDOW_MS = 60_000;
const REPLAY_WINDOW_MS = 10 * 60_000;
const DEFAULT_MAX_FEE_STROOPS = 5_000_000;

const clientBuckets = new Map<string, { startedAt: number; count: number }>();
const replayedRequests = new Map<string, number>();
let globalBucket = { startedAt: 0, count: 0 };
let inFlightRequests = 0;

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
  auth: xdr.SorobanAuthorizationEntry[],
): Promise<boolean> {
  const kind = func.type;
  if (kind === "hostFunctionTypeCreateContractV2") {
    const executable = func.createContractV2.executable;
    if (executable.type !== "contractExecutableWasm") return false;
    const hash = Buffer.from(executable.wasmHash.toBytes()).toString("hex");
    return hash === SMART_ACCOUNT_WASM_HASH && hasBoundAuthorization(func, auth);
  }
  if (kind !== "hostFunctionTypeInvokeContract") return false;

  const call = func.invokeContract;
  const target = contractAddress(call.contractAddress);
  const method = call.functionName.toString();
  if (target === CCTP_FORWARDER) {
    return isPublicCctpForwardInvocation(call, CCTP_FORWARDER, target) && auth.length === 0;
  }
  if (method === "execute") {
    return hasBoundAuthorization(func, auth) && smartAccountExecuteIsAllowed(server, call);
  }
  return false;
}

function invalid(message: string, status = 400, headers?: HeadersInit) {
  return NextResponse.json({ success: false, error: message }, { status, headers });
}

function requestClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
}

function acquireSponsorSlot(request: Request): (() => void) | null {
  const now = Date.now();
  if (now - globalBucket.startedAt >= RATE_WINDOW_MS) globalBucket = { startedAt: now, count: 0 };
  for (const [trackedKey, trackedBucket] of clientBuckets) {
    if (now - trackedBucket.startedAt >= RATE_WINDOW_MS) clientBuckets.delete(trackedKey);
  }
  const key = requestClientKey(request);
  if (!clientBuckets.has(key) && clientBuckets.size >= MAX_TRACKED_CLIENTS) return null;
  const current = clientBuckets.get(key);
  const bucket = !current || now - current.startedAt >= RATE_WINDOW_MS
    ? { startedAt: now, count: 0 }
    : current;
  if (globalBucket.count >= MAX_GLOBAL_REQUESTS_PER_WINDOW || bucket.count >= MAX_REQUESTS_PER_WINDOW) return null;
  if (inFlightRequests >= MAX_IN_FLIGHT_REQUESTS) return null;
  globalBucket.count += 1;
  bucket.count += 1;
  clientBuckets.set(key, bucket);
  inFlightRequests += 1;
  return () => { inFlightRequests = Math.max(0, inFlightRequests - 1); };
}

function requestFingerprint(func: string, auth: string[]): string {
  return createHash("sha256").update(func).update("\0").update(auth.join("\0")).digest("hex");
}

function isReplay(fingerprint: string): boolean {
  const now = Date.now();
  for (const [key, expiresAt] of replayedRequests) {
    if (expiresAt <= now) replayedRequests.delete(key);
  }
  if (replayedRequests.has(fingerprint)) return true;
  replayedRequests.set(fingerprint, now + REPLAY_WINDOW_MS);
  return false;
}

function maxFeeStroops(): number {
  const configured = Number(process.env.STELLAR_SPONSOR_MAX_FEE_STROOPS || DEFAULT_MAX_FEE_STROOPS);
  return Number.isSafeInteger(configured) && configured > 0 ? configured : DEFAULT_MAX_FEE_STROOPS;
}

export async function POST(request: Request) {
  const sponsorSecret = process.env.STELLAR_SPONSOR_SECRET;
  if (!sponsorSecret) {
    return invalid("Testnet fee sponsorship is not configured on this server.", 503);
  }

  const releaseSponsorSlot = acquireSponsorSlot(request);
  if (!releaseSponsorSlot) {
    return invalid("The Testnet sponsor is temporarily rate-limited; retry later.", 429, { "Retry-After": "60" });
  }

  let stage = "request validation";
  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 128 * 1024) return invalid("The smart-account relayer request is too large.", 413);
    const body = (await request.json()) as { func?: unknown; auth?: unknown };
    if (typeof body.func !== "string" || !Array.isArray(body.auth) || body.auth.some((item) => typeof item !== "string")) {
      return invalid("The smart-account relayer requires a host-function XDR and authorization-entry XDRs.");
    }
    if (isReplay(requestFingerprint(body.func, body.auth as string[]))) {
      return invalid("This relayer request was already submitted or is still within its replay window.", 409);
    }

    stage = "XDR decoding";
    const func = xdr.HostFunction.fromXDR(body.func, "base64");
    const auth = (body.auth as string[]).map((entry) =>
      xdr.SorobanAuthorizationEntry.fromXDR(entry, "base64"),
    );
    const server = new rpc.Server("https://soroban-testnet.stellar.org");
    if (!(await hostFunctionIsAllowed(server, func, auth))) {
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
    const preparedFee = Number((prepared as unknown as { fee?: string }).fee);
    if (!Number.isSafeInteger(preparedFee) || preparedFee <= 0 || preparedFee > maxFeeStroops()) {
      return invalid("The sponsored transaction exceeds the server fee limit.", 403);
    }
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
  } finally {
    releaseSponsorSlot();
  }
}
