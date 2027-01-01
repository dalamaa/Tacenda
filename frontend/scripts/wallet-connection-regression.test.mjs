import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import test from "node:test";
import * as ts from "typescript";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

function loadDiscoveryModule(fakeWindow) {
  return read("../src/lib/evmWalletDiscovery.ts").then((source) => {
    const output = ts.transpileModule(source, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.CommonJS,
      },
    }).outputText;
    const module = { exports: {} };
    runInNewContext(output, {
      module,
      exports: module.exports,
      window: fakeWindow,
      Event: fakeWindow.Event,
      CustomEvent: fakeWindow.CustomEvent,
      setTimeout,
      clearTimeout,
    });
    return module.exports;
  });
}

function makeProvider(name, account, flags = {}) {
  return {
    ...flags,
    request: async ({ method }) => {
      if (method === "eth_accounts") return account ? [account] : [];
      if (method === "eth_requestAccounts") return account ? [account] : [];
      return null;
    },
    name,
  };
}

function makeWindow(providers, announcementDelay = 100) {
  const listeners = new Map();
  const window = {
    okxwallet: providers.okx,
    ethereum: { providers: [providers.metamask, providers.phantom] },
    Event: class Event {
      constructor(type) { this.type = type; }
    },
    CustomEvent: class CustomEvent {
      constructor(type, init) { this.type = type; this.detail = init?.detail; }
    },
    addEventListener(type, listener) {
      const current = listeners.get(type) || [];
      current.push(listener);
      listeners.set(type, current);
    },
    dispatchEvent(event) {
      if (event.type === "eip6963:requestProvider") {
        setTimeout(() => {
          for (const item of Object.values(providers)) {
            const detail = {
              info: item.info,
              provider: item.provider,
            };
            for (const listener of listeners.get("eip6963:announceProvider") || []) {
              listener(new window.CustomEvent("eip6963:announceProvider", { detail }));
            }
          }
        }, announcementDelay);
      }
      return true;
    },
    setTimeout,
  };
  return window;
}

function providerSet(okx, metamask, phantom) {
  return {
    okx: { provider: okx, info: { uuid: "okx-uuid", name: "OKX Wallet", rdns: "com.okex.wallet" } },
    metamask: { provider: metamask, info: { uuid: "metamask-uuid", name: "MetaMask", rdns: "io.metamask" } },
    phantom: { provider: phantom, info: { uuid: "phantom-uuid", name: "Phantom", rdns: "app.phantom" } },
  };
}

function makeActualFiveProviderWindow(eipProviders, legacyProviders) {
  const listeners = new Map();
  const fakeWindow = {
    okxwallet: legacyProviders.okx,
    ethereum: legacyProviders.metamask,
    Event: class Event {
      constructor(type) { this.type = type; }
    },
    CustomEvent: class CustomEvent {
      constructor(type, init) { this.type = type; this.detail = init?.detail; }
    },
    addEventListener(type, listener) {
      const current = listeners.get(type) || [];
      current.push(listener);
      listeners.set(type, current);
    },
    dispatchEvent(event) {
      if (event.type === "eip6963:requestProvider") {
        for (const item of Object.values(eipProviders)) {
          const detail = { info: item.info, provider: item.provider };
          for (const listener of listeners.get("eip6963:announceProvider") || []) {
            listener(new fakeWindow.CustomEvent("eip6963:announceProvider", { detail }));
          }
        }
      }
      return true;
    },
    setTimeout,
  };
  return fakeWindow;
}

test("EIP-6963 discovery survives delayed announcements and keeps three providers distinct", async () => {
  const account = "0x532647B5E7a59F53f531e0e2ae793db96C2aff98";
  const okx = makeProvider("OKX", account);
  const metamask = makeProvider("MetaMask", account, { isMetaMask: true });
  const phantom = makeProvider("Phantom", account);
  const fakeWindow = makeWindow(providerSet(okx, metamask, phantom));
  const discovery = await loadDiscoveryModule(fakeWindow);

  await discovery.requestEip6963Providers();
  const providers = discovery.listDiscoveredEvmProviders();
  assert.equal(
    [...providers].map((item) => item.brand).sort().join(","),
    "metamask,okx,unknown",
  );
  assert.equal(discovery.selectDiscoveredEvmProvider("okx", undefined, true).provider, okx);
  assert.equal(discovery.selectDiscoveredEvmProvider("metamask", undefined, true).provider, metamask);
  assert.equal(discovery.selectDiscoveredEvmProvider("okx", "eip6963:missing", true), null);
});

test("the reported five-provider snapshot selects OKX despite MetaMask compatibility flags", async () => {
  const account = "0x532647B5E7a59F53f531e0e2ae793db96C2aff98";
  const eipOkx = makeProvider("OKX EIP-6963", account, { isMetaMask: true });
  const eipMetamask = makeProvider("MetaMask EIP-6963", account, { isMetaMask: true });
  const eipPhantom = makeProvider("Phantom EIP-6963", account);
  const legacyOkx = makeProvider("OKX legacy", account, { isMetaMask: true });
  const legacyMetamask = makeProvider("MetaMask legacy", account, { isMetaMask: true });
  const fakeWindow = makeActualFiveProviderWindow(
    {
      phantom: { provider: eipPhantom, info: { uuid: "phantom-uuid", name: "Phantom", rdns: "app.phantom" } },
      okx: { provider: eipOkx, info: { uuid: "okx-uuid", name: "OKX Wallet", rdns: "com.okex.wallet" } },
      metamask: { provider: eipMetamask, info: { uuid: "metamask-uuid", name: "MetaMask", rdns: "io.metamask" } },
    },
    { okx: legacyOkx, metamask: legacyMetamask },
  );
  const discovery = await loadDiscoveryModule(fakeWindow);

  await discovery.requestEip6963Providers();
  const providers = discovery.listDiscoveredEvmProviders();
  assert.equal(providers.length, 5);
  assert.equal(
    providers.map((item) => `${item.name} (${item.discoveryPath})`).join("|"),
    [
      "Phantom (eip6963:announceProvider)",
      "OKX Wallet (eip6963:announceProvider)",
      "MetaMask (eip6963:announceProvider)",
      "OKX Wallet (window.okxwallet)",
      "MetaMask (window.ethereum)",
    ].join("|"),
  );
  assert.equal(providers.filter((item) => item.name === "OKX Wallet").map((item) => item.brand).join(","), "okx,okx");
  assert.equal(providers[1].key, "eip6963:okx-uuid");
  assert.equal(providers[1].uuid, "okx-uuid");
  assert.equal(providers[1].rdns, "com.okex.wallet");

  const selected = discovery.selectDiscoveredEvmProvider("okx", undefined, true, providers);
  assert.equal(selected.brand, "okx");
  assert.ok(selected.provider === eipOkx || selected.provider === legacyOkx);
  assert.notEqual(selected.provider, eipPhantom);
  assert.notEqual(selected.provider, eipMetamask);
  assert.notEqual(selected.provider, legacyMetamask);
  assert.equal(discovery.selectDiscoveredEvmProvider("okx", "eip6963:obsolete-okx", true, providers), null);
});

test("explicit MetaMask selection ignores a Rabby EIP-6963 provider that exposes isMetaMask", async () => {
  const account = "0xbAf228755E5D97112F6EfBf79E03d179eE534fdA";
  const rabby = makeProvider("Rabby Wallet", account, { isMetaMask: true });
  const metamask = makeProvider("MetaMask", account, { isMetaMask: true });
  const fakeWindow = makeActualFiveProviderWindow(
    {
      rabby: { provider: rabby, info: { uuid: "rabby-uuid", name: "Rabby Wallet", rdns: "io.rabby" } },
      metamask: { provider: metamask, info: { uuid: "metamask-uuid", name: "MetaMask", rdns: "io.metamask" } },
    },
    { okx: undefined, metamask: rabby },
  );
  const discovery = await loadDiscoveryModule(fakeWindow);

  await discovery.requestEip6963Providers();
  const providers = discovery.listDiscoveredEvmProviders();
  const selected = discovery.selectDiscoveredEvmProvider("metamask", undefined, true, providers);
  assert.equal(selected.provider, metamask);
  assert.equal(selected.brand, "metamask");
  assert.equal(selected.identitySource, "eip6963");
  assert.equal(selected.key, "eip6963:metamask-uuid");
  assert.notEqual(selected.provider, rabby);
});

test("MetaMask selection fails closed when only an EIP-6963 Rabby compatibility provider is present", async () => {
  const account = "0xbAf228755E5D97112F6EfBf79E03d179eE534fdA";
  const rabby = makeProvider("Rabby Wallet", account, { isMetaMask: true });
  const fakeWindow = makeActualFiveProviderWindow(
    { rabby: { provider: rabby, info: { uuid: "rabby-uuid", name: "Rabby Wallet", rdns: "io.rabby" } } },
    { okx: undefined, metamask: rabby },
  );
  const discovery = await loadDiscoveryModule(fakeWindow);

  await discovery.requestEip6963Providers();
  assert.equal(discovery.selectDiscoveredEvmProvider("metamask", undefined, true), null);
});

test("explicit reconnect refreshes the selected provider without falling through to another extension", async () => {
  const account = "0x532647B5E7a59F53f531e0e2ae793db96C2aff98";
  const oldOkx = makeProvider("OKX", account);
  const metamask = makeProvider("MetaMask", account, { isMetaMask: true });
  const phantom = makeProvider("Phantom", account);
  const fakeWindow = makeWindow(providerSet(oldOkx, metamask, phantom), 0);
  const discovery = await loadDiscoveryModule(fakeWindow);

  await discovery.requestEip6963Providers();
  const oldSelection = discovery.selectDiscoveredEvmProvider("okx", undefined, true);
  assert.equal(oldSelection.provider, oldOkx);

  const freshOkx = makeProvider("OKX", account);
  const refreshed = providerSet(freshOkx, metamask, phantom);
  fakeWindow.okxwallet = freshOkx;
  fakeWindow.dispatchEvent = (event) => {
    if (event.type === "eip6963:requestProvider") {
      for (const item of Object.values(refreshed)) {
        for (const listener of fakeWindow.__listeners || []) listener(item);
      }
    }
    return true;
  };
  // Reinstall the announcement behavior for the refreshed provider set while
  // keeping the same browser window/module lifecycle.
  const listeners = [];
  fakeWindow.addEventListener("eip6963:announceProvider", (listener) => listeners.push(listener));
  fakeWindow.__listeners = listeners;
  fakeWindow.dispatchEvent = (event) => {
    if (event.type === "eip6963:requestProvider") {
      for (const item of Object.values(refreshed)) {
        for (const listener of listeners) {
          listener(new fakeWindow.CustomEvent("eip6963:announceProvider", { detail: { info: item.info, provider: item.provider } }));
        }
      }
    }
    return true;
  };
  await discovery.requestEip6963Providers();
  const freshSelection = discovery.selectDiscoveredEvmProvider("okx", undefined, true);
  assert.equal(freshSelection.provider, freshOkx);
  assert.notEqual(freshSelection.provider, oldSelection.provider);
  assert.equal(discovery.selectDiscoveredEvmProvider("okx", "eip6963:missing", true), null);
});

test("a stale provider key repairs only to the same wallet brand and verified account", async () => {
  const account = "0x532647B5E7a59F53f531e0e2ae793db96C2aff98";
  const freshOkx = makeProvider("OKX", account, { isMetaMask: true });
  const metamask = makeProvider("MetaMask", account, { isMetaMask: true });
  const fakeWindow = makeWindow(providerSet(freshOkx, metamask, makeProvider("Phantom", account)));
  const discovery = await loadDiscoveryModule(fakeWindow);

  await discovery.requestEip6963Providers();
  const providers = discovery.listDiscoveredEvmProviders();
  assert.equal(discovery.selectDiscoveredEvmProvider("okx", "eip6963:stale-okx", true, providers), null);
  const repaired = await discovery.resolveDiscoveredEvmProvider(
    "okx",
    "eip6963:stale-okx",
    true,
    account,
    providers,
  );
  assert.equal(repaired.provider, freshOkx);

  const wrongAccount = makeProvider("OKX", "0x1111111111111111111111111111111111111111");
  const wrongCandidate = {
    provider: wrongAccount,
    brand: "okx",
    key: "window.okxwallet",
    name: "OKX Wallet",
    discoveryPath: "window.okxwallet",
    providerIndex: null,
  };
  assert.equal(
    await discovery.resolveDiscoveredEvmProvider("okx", "eip6963:stale-okx", true, account, [wrongCandidate]),
    null,
  );

  const metamaskCandidate = {
    ...wrongCandidate,
    provider: metamask,
    brand: "metamask",
    name: "MetaMask",
  };
  assert.equal(
    await discovery.resolveDiscoveredEvmProvider("okx", "eip6963:stale-okx", true, account, [metamaskCandidate]),
    null,
  );
});

test("the application preserves connection failures, exposes sanitized diagnostics, and keeps recovery bindings explicit", async () => {
  const [wallet, page, header, spend, runtime] = await Promise.all([
    read("../src/lib/walletPersistence.ts"),
    read("../src/app/page.tsx"),
    read("../src/components/VaultHeader.tsx"),
    read("../src/components/SpendPrivatelyTab.tsx"),
    read("../src/lib/cctp-runtime.ts"),
  ]);
  assert.match(wallet, /connectExplicitEvmWallet/);
  assert.match(wallet, /__tacendaWalletDiagnosticsV1/);
  assert.doesNotMatch(wallet, /Fallback if OKX Wallet is not installed or user rejects/);
  assert.match(page, /connectionBusy/);
  assert.match(header, /Connecting to selected wallet/);
  assert.match(header, /connectionError/);
  assert.match(spend, /reconnected wallet account does not match/);
  assert.match(spend, /await requestEip6963Providers\(\)/);
  assert.match(spend, /walletProviderKey: wallet\.walletProviderKey/);
  assert.match(runtime, /RECOVERY_RPC_TIMEOUT_MS/);
  assert.match(runtime, /resolveDiscoveredEvmProvider/);
  assert.match(runtime, /expectedAccount/);
  assert.match(wallet, /selectedProviderDiagnostic/);
  assert.match(wallet, /isMetaMask: item\.provider\.isMetaMask === true/);
  assert.match(wallet, /one immutable snapshot/);
});
