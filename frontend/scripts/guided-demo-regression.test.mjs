import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(scriptDir, "..");
const routeFile = path.join(frontendDir, "src/app/guided-demo/page.tsx");
const styleFile = path.join(frontendDir, "src/app/guided-demo/guided-demo.module.css");
const liveHeaderFile = path.join(frontendDir, "src/components/VaultHeader.tsx");
const homePageFile = path.join(frontendDir, "src/app/page.tsx");
const nextConfigFile = path.join(frontendDir, "next.config.mjs");

const routeSource = fs.readFileSync(routeFile, "utf8");
const styleSource = fs.readFileSync(styleFile, "utf8");
const liveHeaderSource = fs.readFileSync(liveHeaderFile, "utf8");
const homePageSource = fs.readFileSync(homePageFile, "utf8");
const nextConfigSource = fs.readFileSync(nextConfigFile, "utf8");

test("guided demo is a standalone route with no live execution imports", () => {
  assert.match(routeSource, /"use client"/);
  assert.match(routeSource, /from "lucide-react"/);
  assert.doesNotMatch(routeSource, /from ["']@\/(lib|components)\//);
  assert.doesNotMatch(routeSource, /\b(fetch|localStorage|sessionStorage|indexedDB|window|document|navigator)\b/);
  assert.doesNotMatch(routeSource, /\.\.\/\.\.\/\.\.\//);
});

test("guided demo contains all three deterministic missions and isolation copy", () => {
  for (const phrase of [
    "Spend fragmented balances",
    "Receive and protect money",
    "Obtain cross-chain gas",
    "No wallet required",
    "No request is written to browser storage",
    "The delivery result is simulated",
  ]) {
    assert.match(routeSource, new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});

test("historical evidence links are explicit and point to real public records", () => {
  for (const href of [
    "0x1d16ba7a3462b351dd42a7d2d948ba14b6bef9f2b0d02847def4511d67567a98",
    "0x868751edaafc0340c5154f625a5446ad018f4aee6fb655a17a43c1ca6718412f",
    "2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117",
    "137ed2e6dc923a269b2b319a4dc29c7b46a3b5bececc91514c794d132b904a86",
    "b0c81188236624c1cc3ad965f1c1cf74afae6ccfbf1d32a9756ff713a7408cc2",
    "0x19050b255dc7e2d769afc176c12a1649fc83a8b253d16cbfec695bee82996b96",
  ]) {
    assert.match(routeSource, new RegExp(href));
  }
  assert.match(routeSource, /target="_blank" rel="noreferrer"/);
});

test("guided demo is responsive and keyboard-visible", () => {
  assert.match(styleSource, /@media \(max-width: 720px\)/);
  assert.match(styleSource, /@media \(max-width: 420px\)/);
  assert.match(styleSource, /:focus-visible/);
  assert.match(styleSource, /prefers-reduced-motion: reduce/);
});

test("public app has no simulator or guided-demo entry point", () => {
  assert.doesNotMatch(liveHeaderSource, /href="\/guided-demo"/);
  assert.doesNotMatch(liveHeaderSource, /Explore Guided Demo/);
  assert.doesNotMatch(liveHeaderSource, /Demo Simulator/);
  assert.doesNotMatch(liveHeaderSource, /Try Sample Fragmented Wallet/);
  assert.doesNotMatch(liveHeaderSource, /chooseWallet\(\s*"sample"/);
  assert.match(homePageSource, /if \(saved && !saved\.isSampleWallet\)/);
  assert.match(nextConfigSource, /source:\s*"\/guided-demo"/);
  assert.match(nextConfigSource, /destination:\s*"\/"/);
});
