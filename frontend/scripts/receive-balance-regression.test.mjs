import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import vm from "node:vm";

const WALLET = "0xbAf228755E5D97112F6EfBf79E03d179eE534fdA";
const WALLET_1 = "0x532647B5E7a59F53f531e0e2ae793db96C2aff98";
const RECEIVING = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
const USDC = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";
const TOKEN_MESSENGER = "0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA";
const OLD_APPROVAL = "0x752f93eecae3095cd616bbfb8d59f0dbd65e482ffd0cd9b777b1e203b671af74";
const REPLACEMENT_APPROVAL = "0xd250bc1f98dd0b89d93e5b72cb7bb38fbdb470364364ae9d540c0f14f092dc42";

const runtimeSource = await readFile(new URL("../src/lib/cctp-runtime.ts", import.meta.url), "utf8");
const harnessSource = await readFile(new URL("../src/app/receive-test/page.tsx", import.meta.url), "utf8");
const checkoutSource = await readFile(new URL("../src/components/ReceivingCheckout.tsx", import.meta.url), "utf8");

function hexUnits(value) {
  return `0x${BigInt(value).toString(16).padStart(64, "0")}`;
}

function feeUnitsForBps(units, bps) {
  return (BigInt(units) * BigInt(Math.round(Number(bps) * 10))) / 100_000n;
}

function mockCctp() {
  const route = {
    id: "base",
    label: "Base Sepolia",
    chainId: 84532,
    domain: 6,
    rpcUrl: "https://sepolia.base.org",
    usdc: USDC,
    tokenMessenger: TOKEN_MESSENGER,
    messageTransmitter: "0xE737e5cebeeba77EFE34d4AA090756590b1CE275",
  };
  return {
    CCTP_EVM_TESTNET_ROUTES: { base: route, arbitrum: route },
    CCTP_ATTESTATION_ESTIMATES: { base: { fast: "about 8 seconds", standard: "about 15 minutes" } },
    CCTP_IRIS_SANDBOX: "https://iris-api-sandbox.circle.com",
    CCTP_STANDARD_FINALITY: 2000,
    CCTP_STELLAR_DOMAIN: 2,
    CCTP_STELLAR_TESTNET: { forwarder: "CA66Q2WFBND6V4UEB7RD4SAXSVIWMD6RA4X3U32ELVFGXV5PJK4T4VSZ" },
    fetchCctpFees: async () => [],
    selectCctpFeeQuote: () => ({ minimumFeeBps: 1.3, finalityThreshold: 2000 }),
    feeUnitsForBps,
    grossUpForBps: (target) => BigInt(target),
    buildEvmDepositForBurnWithHook: ({ amount }) => ({
      approve: { to: USDC, data: "0xapprove" },
      burn: { to: TOKEN_MESSENGER, data: `0xburn${BigInt(amount).toString(16)}` },
    }),
    buildStellarForwarderHook: () => "0xhook",
    stellarBytes32: () => `0x${"00".repeat(32)}`,
    evmAddressToBytes32: (address) => `0x${address.slice(2).padStart(64, "0")}`,
    hexFromBytes: () => "0x",
    normalizeCctpSourceTransactionHash: (value) => value,
    parseAttestedAmount: () => 0n,
  };
}

function makeProvider(liveBalanceUnits6, account = WALLET, chainId = "0x14a34", options = {}) {
  const sentTransactions = [];
  const providerCalls = [];
  let allowanceReads = 0;
  const provider = {
    isMetaMask: true,
    async request({ method, params }) {
      providerCalls.push(method);
      if (method === "eth_requestAccounts") return [account];
      if (method === "eth_accounts") return [account];
      if (method === "eth_getTransactionCount") return options.nonce ?? "0x6";
      if (method === "wallet_switchEthereumChain") return null;
      if (method === "eth_chainId") return chainId;
      if (method === "eth_call") {
        const data = String(params?.[0]?.data || "");
        if (data.startsWith("0x70a08231")) return hexUnits(liveBalanceUnits6);
        if (data.startsWith("0xdd62ed3e")) {
          allowanceReads += 1;
          const allowance = sentTransactions.length > 0 && options.allowanceAfterSendUnits6 !== undefined
            ? options.allowanceAfterSendUnits6
            : options.allowanceUnits6 ?? 0;
          return hexUnits(allowance);
        }
        throw new Error(`Unexpected read-only eth_call: ${data}`);
      }
      if (method === "eth_sendTransaction") {
        sentTransactions.push(params);
        if (options.sendError !== undefined) throw options.sendError;
        if (options.sendHash) return options.sendHash;
        throw new Error("READ_ONLY_PROVIDER_REFUSED_TRANSACTION");
      }
      if (method === "eth_getTransactionReceipt") {
        if (Object.hasOwn(options, "receipt")) return options.receipt;
        return { status: "0x1" };
      }
      if (method === "eth_getTransactionByHash") return options.transaction ?? null;
      throw new Error(`Unexpected provider method: ${method}`);
    },
  };
  return { provider, sentTransactions, providerCalls };
}

async function loadRuntime(fetchImpl = async (_url, options) => {
  const request = JSON.parse(options.body);
  return request.method === "eth_blockNumber"
    ? { ok: true, json: async () => ({ result: "0x100" }) }
    : { ok: true, json: async () => ({}) };
}) {
  const compiled = ts.transpileModule(runtimeSource, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const cctp = mockCctp();
  const module = { exports: {} };
  const sandbox = {
    module,
    exports: module.exports,
    window: undefined,
    BigInt,
    URL,
    setTimeout,
    clearTimeout,
    fetch: fetchImpl,
    require(id) {
      if (id === "./cctp.mjs") return cctp;
      if (id === "@stellar/stellar-sdk") return {
        StrKey: { isValidEd25519PublicKey: () => true, isValidContract: () => true, decodeContract: () => new Uint8Array(32) },
      };
      if (id === "viem") return {};
      if (id === "./confidentialWallet") return { depositConfidentialUsdc: async () => ({ receipts: [] }), withdrawConfidentialUsdc: async () => ({}) };
      if (id === "./payoutIdentity") return { readPayoutAccount: async () => ({}), payoutIdentityHasEnoughUsdc: () => true };
      if (id === "./spp") return {
        normalizeSppOperationReceipt: (value) => value,
        sppDeposit: async () => ({ hash: "spp" }),
        sppReceivingDeposit: async () => ({ hash: "spp" }),
        sppWithdrawToPayout: async () => ({ hash: "spp" }),
        SPP_USDC_POOL_FEE_UNITS: 1000n,
      };
      if (id === "./smartAccountAdapter") return { submitPublicContractCall: async () => ({ hash: "smart" }) };
      if (id === "./evmWalletDiscovery") {
        const list = () => {
          const injected = sandbox.window?.ethereum;
          const providers = Array.isArray(injected?.providers) && injected.providers.length > 0
            ? injected.providers
            : injected ? [injected] : [];
          return providers.map((provider, index) => ({
            provider,
            brand: provider.isMetaMask ? "metamask" : "unknown",
            key: `window.ethereum.providers:${index}`,
            name: provider.isMetaMask ? "MetaMask" : "Injected EVM wallet",
            discoveryPath: "window.ethereum.providers",
            providerIndex: index,
          }));
        };
        const select = (preferred, preferredKey, _requirePreferred, candidates) => {
          const providers = candidates || list();
          if (preferredKey) return providers.find((item) => item.key === preferredKey) || null;
          return providers.find((item) => item.brand === preferred) || providers[0] || null;
        };
        return {
          requestEip6963Providers: async () => {},
          selectDiscoveredEvmProvider: select,
          resolveDiscoveredEvmProvider: async (preferred, preferredKey, requirePreferred, _expectedAccount, candidates) => {
            const selected = select(preferred, preferredKey, requirePreferred, candidates);
            if (selected || !requirePreferred) return selected;
            return null;
          },
        };
      }
      if (id === "./gasPreflight") {
        return {
          preflightEvmGas: async () => ({ status: "ready", legs: [] }),
          assertEvmGasSufficient: () => {},
        };
      }
      if (id === "./stellar") return { STELLAR_TESTNET_RPC: "https://soroban-testnet.stellar.org" };
      throw new Error(`Unexpected runtime import: ${id}`);
    },
  };
  vm.runInNewContext(compiled, sandbox, { filename: "cctp-runtime.ts" });
  return { runtime: module.exports, sandbox };
}

function makeReview(provider, providerIdentity, payerAddress = WALLET) {
  return {
    provider,
    providerIdentity,
    payerAddress,
    chainId: 84532,
    usdcContract: USDC,
    balanceUnits6: "260000",
    grossDebitUnits6: "200026",
  };
}

async function runReceivingValidation({ liveBalanceUnits6, account = WALLET, reviewedSource = true, injectedProvider, injectedProviders, providerOptions, fetchImpl }) {
  const { runtime, sandbox } = await loadRuntime(fetchImpl);
  const { provider, sentTransactions, providerCalls } = makeProvider(liveBalanceUnits6, account, "0x14a34", providerOptions);
  sandbox.window = { ethereum: { providers: [provider] } };
  const reviewedSelection = runtime.selectEvmProvider("metamask");
  sandbox.window = { ethereum: { providers: injectedProviders ?? [injectedProvider ?? provider] } };
  const checks = [];
  const progress = [];
  let error;
  try {
    await runtime.executeEvmToSppReceiving({
      sourceChain: "base",
      sourceId: "receive-client-a",
      amountUsdc: "0.200000",
      approvedGrossAmountUsdc: "0.200026",
      approvedMaximumGrossAmountUsdc: "0.200026",
      approvedBalanceUnits6: "260000",
      approvedFeeBps: "1.3",
      receivingStellarAddress: RECEIVING,
      sppRuntime: {
        receivingAddress: RECEIVING,
        noteOwnerAddress: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHG",
        registrationRequired: false,
      },
      walletProvider: "metamask",
      reviewedSource: reviewedSource ? makeReview(provider, reviewedSelection.identity) : undefined,
      onBalanceCheck: (check) => checks.push(check),
      onProgress: (value) => progress.push(value),
    });
  } catch (nextError) {
    error = nextError;
  }
  return { checks, error, sentTransactions, providerCalls, progress };
}

test("the former unbound receiving path reproduces the exact wallet-1 substitution", async () => {
  const result = await runReceivingValidation({ liveBalanceUnits6: 8359794n, account: WALLET_1, reviewedSource: false });
  assert.equal(result.checks.length, 1);
  assert.equal(result.checks[0].walletAddress, WALLET_1);
  assert.equal(result.checks[0].liveBalanceUnits6, "8359794");
  assert.equal(result.checks[0].plannedDebitUnits6, "200026");
  assert.equal(result.sentTransactions.length, 0);
  assert.match(String(result.error?.message), /live source balance changed after review/);
});

test("bound receiving execution rejects a different selected wallet before reading or authorizing", async () => {
  const result = await runReceivingValidation({ liveBalanceUnits6: 8359794n, account: WALLET_1 });
  assert.equal(result.checks.length, 0);
  assert.equal(result.sentTransactions.length, 0);
  assert.match(String(result.error?.message), /reviewed EVM payer .* selected account/);
});

test("bound receiving execution rejects an injected provider replacement after review", async () => {
  const okxProvider = makeProvider(260000n, WALLET).provider;
  okxProvider.isMetaMask = false;
  const replacement = makeProvider(260000n, WALLET).provider;
  const result = await runReceivingValidation({ liveBalanceUnits6: 260000n, injectedProviders: [okxProvider, replacement] });
  assert.equal(result.checks.length, 0);
  assert.equal(result.sentTransactions.length, 0);
  assert.match(String(result.error?.message), /injected EVM provider changed after review/);
  assert.match(String(result.error?.message), /stableIdentityEqual\":false/);
});

test("equivalent MetaMask wrappers do not fail reference identity, but execution still uses the reviewed provider", async () => {
  const wrapper = makeProvider(260000n, WALLET).provider;
  const result = await runReceivingValidation({ liveBalanceUnits6: 260000n, injectedProvider: wrapper });
  assert.equal(result.checks[0].providerComparison.referenceEqual, false);
  assert.equal(result.checks[0].providerComparison.stableIdentityEqual, true);
  assert.equal(result.checks[0].providerComparison.brandEqual, true);
  assert.match(result.error?.message, /CCTP approval submission failed: READ_ONLY_PROVIDER_REFUSED_TRANSACTION/);
  assert.equal(result.sentTransactions.length, 1);
  assert.equal(result.providerCalls.includes("eth_getTransactionReceipt"), false);
});

test("bound receiving execution rejects a network change after review", async () => {
  const { runtime, sandbox } = await loadRuntime();
  const { provider, sentTransactions } = makeProvider(260000n, WALLET, "0x66eee");
  sandbox.window = { ethereum: { providers: [provider] } };
  const reviewedSelection = runtime.selectEvmProvider("metamask");
  let error;
  try {
    await runtime.executeEvmToSppReceiving({
      sourceChain: "base",
      amountUsdc: "0.200000",
      approvedGrossAmountUsdc: "0.200026",
      approvedMaximumGrossAmountUsdc: "0.200026",
      approvedBalanceUnits6: "260000",
      approvedFeeBps: "1.3",
      receivingStellarAddress: RECEIVING,
      sppRuntime: { receivingAddress: RECEIVING, noteOwnerAddress: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHG", registrationRequired: false },
      walletProvider: "metamask",
      reviewedSource: makeReview(provider, reviewedSelection.identity),
    });
  } catch (nextError) {
    error = nextError;
  }
  assert.match(String(error?.message), /wallet is not on Base Sepolia|EVM network changed after review/);
  assert.equal(sentTransactions.length, 0);
});

test("bound receiving runtime captures and rejects a changed raw balance before authorization", async () => {
  const result = await runReceivingValidation({ liveBalanceUnits6: 259999n });
  assert.equal(result.checks.length, 1);
  const serializedCheck = JSON.parse(JSON.stringify(result.checks[0]));
  const providerComparison = serializedCheck.providerComparison;
  delete serializedCheck.providerComparison;
  assert.deepEqual(serializedCheck, {
    walletAddress: WALLET,
    chainIdHex: "0x14a34",
    chainIdDecimal: 84532,
    usdcContract: USDC,
    configuredRpcUrl: "https://sepolia.base.org",
    provider: "bound reviewed EIP-1193 provider",
    providerBound: true,
    reviewedPayerAddress: WALLET,
    reviewedBalanceUnits6: "260000",
    reviewedBalanceType: "string",
    liveBalanceUnits6: "259999",
    liveBalanceType: "bigint",
    plannedDebitUnits6: "200026",
    reviewedBalanceUsdc: "0.260000",
    liveBalanceUsdc: "0.259999",
    plannedDebitUsdc: "0.200026",
  });
  assert.equal(providerComparison.referenceEqual, true);
  assert.equal(providerComparison.stableIdentityEqual, true);
  assert.equal(providerComparison.brandEqual, true);
  assert.match(String(result.error?.message), /live source balance changed after review/);
  assert.equal(result.sentTransactions.length, 0);
});

test("bound receiving runtime accepts the reviewed 260000 balance and exact 200026 debit", async () => {
  const result = await runReceivingValidation({ liveBalanceUnits6: 260000n });
  assert.equal(result.checks[0].walletAddress, WALLET);
  assert.equal(result.checks[0].reviewedPayerAddress, WALLET);
  assert.equal(result.checks[0].providerBound, true);
  assert.equal(result.checks[0].reviewedBalanceUnits6, "260000");
  assert.equal(result.checks[0].liveBalanceUnits6, "260000");
  assert.equal(result.checks[0].plannedDebitUnits6, "200026");
  assert.equal(result.checks[0].reviewedBalanceType, "string");
  assert.equal(result.checks[0].liveBalanceType, "bigint");
  assert.match(result.error?.message, /CCTP approval submission failed: READ_ONLY_PROVIDER_REFUSED_TRANSACTION/);
  assert.equal(result.sentTransactions.length, 1);
  assert.equal(result.sentTransactions[0][0].from, WALLET);
});

test("receiving execution preserves a plain EIP-1193 approval rejection and reports no hash", async () => {
  const result = await runReceivingValidation({
    liveBalanceUnits6: 260000n,
    providerOptions: { sendError: { code: 4001, message: "User rejected the request" } },
  });
  assert.equal(result.error?.name, "EvmExecutionError");
  assert.match(result.error?.message, /CCTP approval submission failed: User rejected the request/);
  assert.equal(result.error?.code, 4001);
  assert.equal(result.error?.providerError?.code, 4001);
  assert.equal(result.progress.at(-1).stage, "wallet-authorization");
  assert.equal(result.progress.some((item) => item.transactionHash), false);
  assert.equal(result.sentTransactions.length, 1);
});

test("receiving execution retains a submitted approval hash when receipt polling fails", async () => {
  const approvalHash = `0x${"ab".repeat(32)}`;
  const result = await runReceivingValidation({
    liveBalanceUnits6: 260000n,
    providerOptions: { sendHash: approvalHash, receipt: { status: "0x0" } },
  });
  assert.equal(result.error?.name, "EvmExecutionError");
  assert.match(result.error?.message, new RegExp(`CCTP approval receipt polling failed \\(${approvalHash}\\)`));
  assert.equal(result.error?.transactionHash, approvalHash);
  assert.equal(result.error?.transactionState, "reverted");
  assert.equal(result.progress.at(-1).stage, "approval-observation");
  assert.equal(result.progress.at(-1).transactionState, "reverted");
  assert.equal(result.progress.at(-1).approvalTxHash, approvalHash);
  assert.equal(result.progress.at(-1).transactionHash, approvalHash);
  assert.equal(result.sentTransactions.length, 1);
});

test("configured public RPC confirms an approval before the injected provider is queried", async () => {
  const approvalHash = `0x${"cd".repeat(32)}`;
  const publicCalls = [];
  const result = await runReceivingValidation({
    liveBalanceUnits6: 260000n,
    providerOptions: {
      sendHash: approvalHash,
      allowanceAfterSendUnits6: 0n,
      receipt: new Error("injected receipt must not be used when public RPC confirms"),
    },
    fetchImpl: async (_url, options) => {
      const request = JSON.parse(options.body);
      publicCalls.push(request.method);
      if (request.method === "eth_getTransactionReceipt") return { ok: true, json: async () => ({ result: { status: "0x1" } }) };
      return { ok: true, json: async () => ({ result: null }) };
    },
  });
  assert.equal(result.sentTransactions.length, 1);
  assert.equal(result.sentTransactions[0][0].from, WALLET);
  assert.equal(result.providerCalls.includes("eth_getTransactionReceipt"), false);
  assert.equal(publicCalls.includes("eth_getTransactionReceipt"), true);
  assert.equal(result.progress.some((item) => item.transactionState === "confirmed" && item.observationSource === "configured-public-rpc"), true);
  assert.match(String(result.error?.message), /confirmed USDC allowance/);
});

test("a MetaMask speed-up replacement is discovered and the obsolete approval hash is not polled forever", async () => {
  let blockNumberReads = 0;
  const result = await runReceivingValidation({
    liveBalanceUnits6: 260000n,
    providerOptions: {
      sendHash: OLD_APPROVAL,
      transaction: { hash: OLD_APPROVAL },
      receipt: null,
      allowanceAfterSendUnits6: 0n,
    },
    fetchImpl: async (_url, options) => {
      const request = JSON.parse(options.body);
      if (request.method === "eth_blockNumber") {
        blockNumberReads += 1;
        return { ok: true, json: async () => ({ result: blockNumberReads === 1 ? "0x100" : "0x101" }) };
      }
      if (request.method === "eth_getTransactionReceipt") {
        return { ok: true, json: async () => ({ result: request.params[0] === REPLACEMENT_APPROVAL ? { status: "0x1" } : null }) };
      }
      if (request.method === "eth_getTransactionByHash") return { ok: true, json: async () => ({ result: null }) };
      if (request.method === "eth_getBlockByNumber") {
        return {
          ok: true,
          json: async () => ({ result: request.params[0] === "0x101" ? {
            transactions: [{
              hash: REPLACEMENT_APPROVAL,
              from: WALLET,
              to: USDC,
              nonce: "0x6",
              input: "0xapprove",
            }],
          } : { transactions: [] } }),
        };
      }
      return { ok: true, json: async () => ({}) };
    },
  });
  assert.equal(result.sentTransactions.length, 1);
  assert.equal(result.progress.some((item) => item.replacementOf === OLD_APPROVAL && item.transactionHash === REPLACEMENT_APPROVAL), true);
  assert.match(String(result.progress.find((item) => item.replacementOf)?.label), /replacement approval/);
  assert.equal(result.progress.some((item) => item.approvalTxHash === REPLACEMENT_APPROVAL), true);
  assert.match(String(result.error?.message), /confirmed USDC allowance/);
});

test("a public RPC pending original is replaced by the confirmed same-nonce approval", async () => {
  let blockNumberReads = 0;
  const result = await runReceivingValidation({
    liveBalanceUnits6: 260000n,
    providerOptions: {
      sendHash: OLD_APPROVAL,
      nonce: "0x6",
      transaction: {
        hash: OLD_APPROVAL,
        from: WALLET,
        to: USDC,
        nonce: "0x6",
        input: "0xapprove",
      },
      receipt: null,
      allowanceAfterSendUnits6: 0n,
    },
    fetchImpl: async (_url, options) => {
      const request = JSON.parse(options.body);
      if (request.method === "eth_blockNumber") {
        blockNumberReads += 1;
        return { ok: true, json: async () => ({ result: blockNumberReads === 1 ? "0x100" : "0x101" }) };
      }
      if (request.method === "eth_getTransactionReceipt") {
        return { ok: true, json: async () => ({ result: request.params[0] === REPLACEMENT_APPROVAL ? { status: "0x1" } : null }) };
      }
      if (request.method === "eth_getTransactionByHash") {
        return { ok: true, json: async () => ({ result: request.params[0] === OLD_APPROVAL ? {
          hash: OLD_APPROVAL,
          from: WALLET,
          to: USDC,
          nonce: "0x6",
          input: "0xapprove",
        } : null }) };
      }
      if (request.method === "eth_getTransactionCount") {
        return { ok: true, json: async () => ({ result: "0x7" }) };
      }
      if (request.method === "eth_getBlockByNumber") {
        return {
          ok: true,
          json: async () => ({ result: request.params[0] === "0x101" ? {
            transactions: [{
              hash: REPLACEMENT_APPROVAL,
              from: WALLET,
              to: USDC,
              nonce: "0x6",
              input: "0xapprove",
            }],
          } : { transactions: [] } }),
        };
      }
      return { ok: true, json: async () => ({}) };
    },
  });
  assert.equal(result.sentTransactions.length, 1);
  assert.equal(result.progress.some((item) => item.replacementOf === OLD_APPROVAL && item.transactionHash === REPLACEMENT_APPROVAL), true);
  assert.equal(result.progress.some((item) => item.approvalTxHash === REPLACEMENT_APPROVAL), true);
  assert.match(String(result.error?.message), /confirmed USDC allowance/);
});

test("receive harness forwards the captured provider and payer binding into the receiving runtime", () => {
  assert.match(harnessSource, /reviewBindings\.current\[chain\] = \{ \.\.\.liveReview, grossDebitUnits6 \}/);
  assert.match(harnessSource, /reviewedSource: sourceReview/);
  assert.match(harnessSource, /const selection = metaMask\(\)/);
  assert.match(harnessSource, /providerIdentity: selection\.identity/);
  assert.match(harnessSource, /describeRuntimeFailure/);
  assert.match(harnessSource, /setFailure\(nextFailure\)/);
  assert.match(harnessSource, /observedApprovalHash = progress\.approvalTxHash/);
  assert.match(harnessSource, /CONFIRMED_CLIENT_B_BURN/);
  assert.match(harnessSource, /resumeSourceTxHash/);
  assert.match(harnessSource, /eth_accounts/);
});

test("the customer checkout carries the explicit reviewed MetaMask discovery key through validation and burn", () => {
  assert.equal((checkoutSource.match(/walletProviderKey: payerReview\.providerIdentity\.stableKey/g) || []).length, 2);
  assert.match(checkoutSource, /walletProvider: "metamask", walletProviderKey: payerReview\.providerIdentity\.stableKey/);
  assert.match(runtimeSource, /walletProviderKey\?: string;/);
  assert.match(runtimeSource, /walletProviderKey: params\.walletProviderKey/);
});

test("Review to Validate uses the bound read-only EVM path without opening SPP", async () => {
  const { runtime, sandbox } = await loadRuntime();
  const { provider, sentTransactions } = makeProvider(260000n, WALLET);
  sandbox.window = { ethereum: { providers: [provider] } };
  const reviewedSelection = runtime.selectEvmProvider("metamask");
  const checks = [];
  const result = await runtime.validateReviewedEvmSource({
    sourceChain: "base",
    amountUsdc: "0.200000",
    approvedGrossAmountUsdc: "0.200026",
    approvedMaximumGrossAmountUsdc: "0.200026",
    approvedBalanceUnits6: "260000",
    approvedFeeBps: "1.3",
    reviewedSource: makeReview(provider, reviewedSelection.identity),
    walletProvider: "metamask",
    onBalanceCheck: (check) => checks.push(check),
  });
  assert.equal(result.liveBalanceUnits6, "260000");
  assert.equal(result.plannedDebitUnits6, "200026");
  assert.equal(checks.length, 1);
  assert.equal(sentTransactions.length, 0);

  const validateStart = harnessSource.indexOf("const validateInboundReadOnly");
  const runStart = harnessSource.indexOf("const runInbound");
  assert.ok(validateStart >= 0 && runStart > validateStart);
  const validatePath = harnessSource.slice(validateStart, runStart);
  assert.match(validatePath, /validateReviewedEvmSource/);
  assert.doesNotMatch(validatePath, /openSppReceivingRuntime|executeEvmToSppReceiving|sppSync|client\.sync/);
});

test("the transaction observer keeps unobserved and pending states distinct", () => {
  assert.match(runtimeSource, /state: "unobserved"/);
  assert.match(runtimeSource, /state: "pending"/);
  assert.match(runtimeSource, /remains unobserved by both transaction observers/);
  assert.match(runtimeSource, /was observed by the network but remains pending/);
  assert.match(runtimeSource, /eth_getTransactionByHash/);
});
