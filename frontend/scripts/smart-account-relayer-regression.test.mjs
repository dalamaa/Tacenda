import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import {
  authorizationBindsToHostFunction,
  hasBoundAuthorization,
  isPublicCctpForwardInvocation,
} from "../src/lib/smartAccountRelayerPolicy.mjs";

const route = await readFile(new URL("../src/app/api/relayer/smart-account/route.ts", import.meta.url), "utf8");

function invokeFunction() {
  return {
    type: "hostFunctionTypeInvokeContract",
    invokeContract: { toXDR: () => "invoke-xdr" },
  };
}

function boundEntry() {
  return {
    credentials: { type: "sorobanCredentialsAddress" },
    rootInvocation: {
      function: {
        type: "sorobanAuthorizedFunctionTypeContractFn",
        contractFn: { toXDR: () => "invoke-xdr" },
      },
    },
  };
}

test("empty or source-account authorization cannot reach the sponsorship policy", () => {
  const func = invokeFunction();
  assert.equal(hasBoundAuthorization(func, []), false);
  assert.equal(hasBoundAuthorization(func, [{ ...boundEntry(), credentials: { type: "sorobanCredentialsSourceAccount" } }]), false);
  assert.equal(hasBoundAuthorization(func, [{ ...boundEntry(), rootInvocation: { function: { type: "other" } } }]), false);
  assert.equal(hasBoundAuthorization(func, [boundEntry()]), true);
});

test("the intentionally permissionless path is limited to shaped CCTP forwarding", () => {
  const bytes = (value) => ({ type: "scvBytes", bytes: { toBytes: () => Uint8Array.from(value) } });
  const call = {
    contractAddress: { toString: () => "CA_FORWARDER" },
    functionName: { toString: () => "mint_and_forward" },
    args: [bytes([1]), bytes([2])],
  };
  assert.equal(isPublicCctpForwardInvocation(call, "CA_FORWARDER"), true);
  assert.equal(isPublicCctpForwardInvocation({ ...call, functionName: { toString: () => "approve" } }, "CA_FORWARDER"), false);
  assert.equal(isPublicCctpForwardInvocation({ ...call, args: [bytes([]), bytes([2])] }, "CA_FORWARDER"), false);
  assert.equal(isPublicCctpForwardInvocation({ ...call, contractAddress: { toString: () => "CA_OTHER" } }, "CA_FORWARDER"), false);
});

test("the route applies authorization and sponsor-abuse guards before signing or sending", () => {
  assert.match(route, /hasBoundAuthorization\(func, auth\)/);
  assert.match(route, /isPublicCctpForwardInvocation\(call, CCTP_FORWARDER, target\) && auth\.length === 0/);
  assert.match(route, /MAX_REQUESTS_PER_WINDOW/);
  assert.match(route, /MAX_GLOBAL_REQUESTS_PER_WINDOW/);
  assert.match(route, /MAX_IN_FLIGHT_REQUESTS/);
  assert.match(route, /isReplay\(requestFingerprint\(body\.func, body\.auth as string\[\]\)\)/);
  assert.match(route, /preparedFee > maxFeeStroops\(\)/);
  assert.ok(route.indexOf("hostFunctionIsAllowed(server, func, auth)") < route.indexOf("prepared.sign(sponsor)"));
  assert.ok(route.indexOf("preparedFee > maxFeeStroops()") < route.indexOf("prepared.sign(sponsor)"));
});
