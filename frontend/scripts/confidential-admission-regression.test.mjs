import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  Account,
  Address,
  BASE_FEE,
  Contract,
  Networks,
  TransactionBuilder,
} from "../node_modules/smart-account-kit/node_modules/@stellar/stellar-sdk/lib/esm/index.js";

const routePath = new URL(
  "../src/app/api/relayer/confidential-admission/route.ts",
  import.meta.url,
);
const allowlist = "CAYQKHJ2PP37Z6ADSD27I7O2Q2GACC2SCU6BPVFHVF76VIJTZLPCDACS";
const target = "CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW";
const manager = "GC3GCHLDLAJHUDWYCVSEDSE4TCJT5T626FLOZUMF72NTVZ2MZFS4FB4B";

test("builds the official allowlist allow(account, operator) XDR with SDK 17", () => {
  const transaction = new TransactionBuilder(
    new Account(manager, "1"),
    { fee: BASE_FEE, networkPassphrase: Networks.TESTNET },
  )
    .addOperation(
      new Contract(allowlist).call(
        "allow",
        Address.fromString(target).toScVal(),
        Address.fromString(manager).toScVal(),
      ),
    )
    .setTimeout(180)
    .build();

  const operation = transaction.operations[0];
  assert.equal(operation.type, "invokeHostFunction");
  assert.equal(operation.func.type, "hostFunctionTypeInvokeContract");
  const call = operation.func.invokeContract;
  assert.equal(call.functionName.toString(), "allow");
  assert.equal(call.args.length, 2);
  assert.equal(Address.fromScAddress(call.contractAddress).toString(), allowlist);
  assert.equal(Address.fromScVal(call.args[0]).toString(), target);
  assert.equal(Address.fromScVal(call.args[1]).toString(), manager);
});

test("admission route is fixed to the deployed policy and never accepts browser admin input", async () => {
  const source = await readFile(routePath, "utf8");
  assert.match(source, /CONFIDENTIAL_ALLOWLIST_ID/);
  assert.match(source, /new Contract\(CONFIDENTIAL_ALLOWLIST_ID\)\.call\(/);
  assert.match(source, /\.call\(\s*"allow"/);
  assert.match(source, /STELLAR_CONFIDENTIAL_ADMIN_SECRET/);
  assert.match(source, /STELLAR_ALLOWLIST_MANAGER_SECRET/);
  assert.doesNotMatch(source, /STELLAR_SPONSOR_SECRET/);
  assert.doesNotMatch(source, /request\.(method|operator|contract|secret)/);
  assert.match(source, /const inFlight = new Map/);
  assert.match(source, /if \(await readAllowed\(server, address\)\)/);
  assert.match(source, /getTransaction\(deploymentTransactionHash\)/);
  assert.match(source, /SMART_ACCOUNT_WASM_HASH/);
});

test("deployment admission requires a complete C address and confirmed hash", async () => {
  const source = await readFile(routePath, "utf8");
  assert.match(source, /StrKey\.isValidContract\(request\.address\)/);
  assert.match(source, /HASH_PATTERN\.test\(request\.deploymentTransactionHash\)/);
  assert.match(source, /matchingCreates\.length !== 1/);
  assert.match(source, /readInstanceWasmHash\(instance\) !== SMART_ACCOUNT_WASM_HASH/);
});
