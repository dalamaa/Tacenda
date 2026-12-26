import test from "node:test";
import assert from "node:assert/strict";
import {
  Address,
  nativeToScVal,
  xdr as confidentialXdr,
} from "@stellar/stellar-sdk";
import * as smartAccountSdk from "../node_modules/smart-account-kit/node_modules/@stellar/stellar-sdk/lib/esm/index.js";
import { Client } from "../node_modules/smart-account-kit/node_modules/smart-account-kit-bindings/dist/client.js";

const CONFIDENTIAL_TOKEN_ID =
  "CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW";

function reencodeForSmartAccount(value) {
  return smartAccountSdk.xdr.ScVal.fromXDR(value.toXDR());
}

test("smart-account adapter re-encodes confidential SDK arguments at the XDR boundary", () => {
  const confidentialArgs = [
    new Address(CONFIDENTIAL_TOKEN_ID).toScVal(),
    nativeToScVal(1000000n, { type: "i128" }),
    confidentialXdr.ScVal.scvU32(2000),
  ];
  const kit = new Client({
    contractId: CONFIDENTIAL_TOKEN_ID,
    rpcUrl: "https://soroban-testnet.stellar.org",
    networkPassphrase: smartAccountSdk.Networks.TESTNET,
  });

  assert.throws(
    () =>
      kit.spec.funcArgsToScVals("execute", {
        target: CONFIDENTIAL_TOKEN_ID,
        target_fn: "balance",
        target_args: confidentialArgs,
      }),
    /cannot interpret ChildUnion value as ScVal/,
  );

  const encoded = kit.spec.funcArgsToScVals("execute", {
    target: CONFIDENTIAL_TOKEN_ID,
    target_fn: "balance",
    target_args: confidentialArgs.map(reencodeForSmartAccount),
  });
  assert.equal(encoded.length, 3);
  assert.match(encoded[2].toXdr("base64"), /^AAAAEAAA/);
});
