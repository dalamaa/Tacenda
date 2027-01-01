import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import vm from "node:vm";
import { xdr } from "@stellar/stellar-sdk";

const RECIPIENT = "GDGP7TZ4PS3ANGQ7IN3BFLHOPOI6K2K7YMIEZF2K3WEGD2WSH52YSXTM";
const MINT_HASH = "2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117";
const MESSAGE = "00000001000000060000001bdcc18ac23f7f1ba3f8461298120952fa7ebc7329f67fdd2dceadecb8d698e0e60000000000000000000000008fe6b999dc680ccfdd5bf7eb0974218be2542daa6f9ee0786c812344d82817ef19b648b4af120f8bd10bf658e6b99eacff24b83de86ac50b47eaf2840fe23e48179551660fd1072fba6f445d4a6bd7af4ab93e000003e8000003e800000001000000000000000000000000036cbd53842c5426634e7929541ec2318f3dcf7e3de86ac50b47eaf2840fe23e48179551660fd1072fba6f445d4a6bd7af4ab93e000000000000000000000000000000000000000000000000000000000000c356000000000000000000000000baf228755e5d97112f6efbf79e03d179ee534fda000000000000000000000000000000000000000000000000000000000000000600000000000000000000000000000000000000000000000000000000000000060000000000000000000000000000000000000000000000000000000000000643f4f00000000000000000000000000000000000000000000000000000000000000384744475037545a34505333414e475137494e3342464c484f504f49364b324b37594d49455a46324b3357454744325753483532595358544d";

const VERIFIED_MESSAGE = (() => {
  const correctedSender = MESSAGE.replace("2542daa6f9ee", "2542daada6f9ee");
  return correctedSender.slice(0, 746) + correctedSender.slice(749);
})();
const runtimeSource = await readFile(new URL("../src/lib/cctp-runtime.ts", import.meta.url), "utf8");

function scv(value) {
  return value.toXDR("base64");
}

const MINT_OPERATION = {
  type: "invoke_host_function",
  transaction_hash: MINT_HASH,
  parameters: [
    { type: "Sym", value: scv(xdr.ScVal.scvSymbol("mint_and_forward")) },
    { type: "Bytes", value: scv(xdr.ScVal.scvBytes(Uint8Array.from(Buffer.from(VERIFIED_MESSAGE, "hex")))) },
  ],
};

function horizonEffect(operationId = "mint-operation") {
  return {
    type: "account_credited",
    account: RECIPIENT,
    asset_type: "credit_alphanum4",
    asset_code: "USDC",
    asset_issuer: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
    amount: "0.0500000",
    // Horizon does not include transaction_hash on this contract-generated
    // effect; the linked operation is the authoritative hash boundary.
    _links: { operation: { href: `https://horizon-testnet.stellar.org/operations/${operationId}` } },
  };
}

async function loadRuntime(fetchImpl) {
  const compiled = ts.transpileModule(runtimeSource, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const module = { exports: {} };
  const sdk = {
    Account: class {},
    Address: class {},
    Contract: class {},
    Networks: { TESTNET: "Test SDF Network ; September 2015" },
    StrKey: { isValidEd25519PublicKey: () => true, isValidContract: () => true },
    TransactionBuilder: class {},
    nativeToScVal: () => ({}),
    rpc: {},
    xdr,
  };
  const sandbox = {
    module,
    exports: module.exports,
    BigInt,
    Buffer,
    URL,
    setTimeout,
    clearTimeout,
    fetch: fetchImpl,
    window: undefined,
    require(id) {
      if (id === "@stellar/stellar-sdk") return sdk;
      if (id === "./cctp.mjs") return {
        CCTP_EVM_TESTNET_ROUTES: {},
        CCTP_DEPOSIT_FOR_BURN_TOPIC0: "0x",
        CCTP_ATTESTATION_ESTIMATES: {},
        CCTP_IRIS_SANDBOX: "",
        CCTP_STANDARD_FINALITY: 2000,
        CCTP_STELLAR_DOMAIN: 27,
        CCTP_STELLAR_TESTNET: { usdcIssuer: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5" },
        buildEvmDepositForBurnWithHook: () => ({}),
        buildEvmDepositForBurn: () => ({}),
        buildEvmUsdcTransferData: () => "0x",
        buildStellarForwarderHook: () => "0x",
        evmAddressToBytes32: () => "0x",
        feeUnitsForBps: () => 0n,
        fetchCctpFees: async () => [],
        fetchCctpAttestationStatus: async () => ({}),
        getDecodedCctpMessageBody: () => ({}),
        grossUpForBps: () => 0n,
        hexFromBytes: () => "0x",
        normalizeCctpSourceTransactionHash: (value) => value,
        parseAttestedAmount: () => ({ grossUnits6: 0n, feeUnits6: 0n, netUnits6: 0n }),
        selectCctpFeeQuote: () => ({}),
        validateCctpDepositForBurnEvent: () => ({}),
        waitForCctpAttestation: async () => ({}),
      };
      if (id === "./confidentialWallet") return {};
      if (id === "./payoutIdentity") return {};
      if (id === "./spp") return {};
      if (id === "./smartAccountAdapter") return {};
      if (id === "./evmWalletDiscovery") return {};
      if (id === "./stellar") return {};
      if (id === "./gasPreflight") return {};
      if (id === "viem") return {};
      throw new Error(`Unexpected runtime import: ${id}`);
    },
  };
  vm.runInNewContext(compiled, sandbox, { filename: "cctp-runtime.ts" });
  return module.exports;
}

function makeFetch({ operation = MINT_OPERATION, secondOperation } = {}) {
  return async (url) => {
    const value = String(url);
    if (value.includes("/effects?")) {
      const records = [horizonEffect("mint-operation")];
      if (secondOperation) records.push({ ...horizonEffect("second-operation"), amount: "0.0500000" });
      return { ok: true, json: async () => ({ _embedded: { records } }) };
    }
    if (value.endsWith("/operations/mint-operation")) {
      return { ok: true, json: async () => operation };
    }
    if (value.endsWith("/operations/second-operation")) {
      return { ok: true, json: async () => secondOperation };
    }
    if (value.includes("/transactions/")) {
      const hash = value.split("/transactions/")[1];
      return { ok: true, json: async () => ({ hash, successful: true }) };
    }
    return { ok: false, json: async () => ({}) };
  };
}

test("reconciles the existing Receive #1 mint through Horizon's linked operation", async () => {
  const runtime = await loadRuntime(makeFetch());
  const result = await runtime.findConfirmedStellarMintByCredit(RECIPIENT, 500000n, `0x${VERIFIED_MESSAGE}`);
  assert.equal(result, MINT_HASH);
});

test("does not accept an exact credit unless the linked operation carries the exact CCTP message", async () => {
  const wrongMessage = `${VERIFIED_MESSAGE.slice(0, -2)}00`;
  const runtime = await loadRuntime(makeFetch({
    operation: {
      ...MINT_OPERATION,
      parameters: MINT_OPERATION.parameters.map((parameter) =>
        parameter.type === "Bytes"
          ? { ...parameter, value: scv(xdr.ScVal.scvBytes(Uint8Array.from(Buffer.from(wrongMessage, "hex")))) }
          : parameter,
      ),
    },
  }));
  const result = await runtime.findConfirmedStellarMintByCredit(RECIPIENT, 500000n, VERIFIED_MESSAGE);
  assert.equal(result, undefined);
});

test("blocks ambiguous exact CCTP mint matches instead of selecting one arbitrarily", async () => {
  const secondHash = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  const runtime = await loadRuntime(makeFetch({
    secondOperation: { ...MINT_OPERATION, transaction_hash: secondHash },
  }));
  await assert.rejects(
    runtime.findConfirmedStellarMintByCredit(RECIPIENT, 500000n, VERIFIED_MESSAGE),
    /Multiple confirmed Stellar mints match this CCTP message/,
  );
});
