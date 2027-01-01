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

test("official SDK17 deployment host XDR survives the fee-only relayer boundary", () => {
  const deployer = smartAccountSdk.Keypair.random().publicKey();
  const preimage =
    smartAccountSdk.xdr.ContractIdPreimage.contractIdPreimageFromAddress(
      new smartAccountSdk.xdr.ContractIdPreimageFromAddress({
        address: smartAccountSdk.Address.fromString(deployer).toScAddress(),
        salt: new Uint8Array(32).fill(9),
      }),
    );
  const func = smartAccountSdk.xdr.HostFunction.hostFunctionTypeCreateContractV2(
    new smartAccountSdk.xdr.CreateContractArgsV2({
      contractIdPreimage: preimage,
      executable: smartAccountSdk.xdr.ContractExecutable.contractExecutableWasm(
        "c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1",
      ),
      constructorArgs: [],
    }),
  );
  const funcXdr = func.toXdr("base64");

  // The browser kit and the fee-only route now use the kit's SDK17 XDR class
  // for the deployment payload. The confidential SDK14 boundary is covered by
  // the argument test above; it never receives this host-function instance.
  const decoded = smartAccountSdk.xdr.HostFunction.fromXDR(funcXdr, "base64");
  const transaction = new smartAccountSdk.TransactionBuilder(
    new smartAccountSdk.Account(deployer, "0"),
    { fee: "100000", networkPassphrase: smartAccountSdk.Networks.TESTNET },
  )
    .addOperation(smartAccountSdk.Operation.invokeHostFunction({ func: decoded, auth: [] }))
    .setTimeout(180)
    .build();

  assert.equal(decoded.toXDR("base64"), funcXdr);
  assert.ok(transaction.toXDR().length > 0);
});

test("SDK17 smart-account V2 credentials reproduce the SDK14 read failure", () => {
  const address = smartAccountSdk.Address.fromString(CONFIDENTIAL_TOKEN_ID);
  const credentials = smartAccountSdk.xdr.SorobanCredentials.sorobanCredentialsAddressV2(
    new smartAccountSdk.xdr.SorobanAddressCredentials({
      address: address.toScAddress(),
      nonce: smartAccountSdk.xdr.Int64.fromString("0"),
      signatureExpirationLedger: 999999,
      signature: smartAccountSdk.xdr.ScVal.scvVoid(),
    }),
  );
  const encoded = credentials.toXdr("base64");

  assert.throws(
    () => confidentialXdr.SorobanCredentials.fromXDR(encoded, "base64"),
    /unknown SorobanCredentialsType member for value 2/,
  );
  assert.equal(
    smartAccountSdk.xdr.SorobanCredentials.fromXDR(encoded, "base64").type,
    "sorobanCredentialsAddressV2",
  );
});
