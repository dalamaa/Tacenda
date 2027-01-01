import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import test from "node:test";
import WebSocket from "ws";

const browser = process.env.E2E_CHROMIUM_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const baseUrl = process.env.SPP_BROWSER_TEST_URL || "http://127.0.0.1:3001";

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => server.listen(0, "127.0.0.1", resolve).on("error", reject));
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function waitForJson(url, predicate, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        const value = await response.json();
        if (predicate(value)) return value;
      }
    } catch {
      // Chrome is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function cdp(socket, method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = Math.floor(Math.random() * 2 ** 30);
    const onMessage = (message) => {
      const response = JSON.parse(message.toString());
      if (response.id !== id) return;
      socket.off("message", onMessage);
      if (response.error) reject(new Error(response.error.message));
      else resolve(response.result);
    };
    socket.on("message", onMessage);
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function readHarnessResult(socket) {
  const result = await cdp(socket, "Runtime.evaluate", {
    expression: "document.getElementById('spp-storage-harness-result')?.textContent",
    returnByValue: true,
  });
  return result?.result?.value ? JSON.parse(result.result.value) : null;
}

test("actual pinned SPP worker creates, closes and reopens the SDK default database", async () => {
  const port = await freePort();
  const profile = await mkdtemp(join(tmpdir(), "tacenda-spp-browser-"));
  const child = spawn(browser, [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-networking",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    `${baseUrl}/spp-storage-harness?test=disposable`,
  ], { stdio: "ignore" });

  let socket;
  try {
    const targets = await waitForJson(`http://127.0.0.1:${port}/json`, (value) => value.some((entry) => entry.type === "page"));
    const target = targets.find((entry) => entry.type === "page");
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.once("open", resolve);
      socket.once("error", reject);
    });
    const deadline = Date.now() + 45_000;
    let output = null;
    while (Date.now() < deadline) {
      output = await readHarnessResult(socket);
      if (output && output.status !== "running") break;
      await new Promise((resolve) => setTimeout(resolve, 400));
    }

    assert.equal(output?.status, "completed");
    assert.equal(output?.workerUrl, "/spp-v5/workers/storage-worker.js");
    assert.equal(output?.databaseId, "spp.encrypted.db");
    assert.deepEqual(output?.results?.[0]?.purposes, ["create", "open"]);
    assert.equal(output?.results?.[0]?.result, "passed");
    assert.deepEqual(output?.results?.[1]?.purposes, ["create"]);
    assert.equal(output?.results?.[1]?.result, "failed");
    assert.match(output?.results?.[1]?.error || "", /database create\/open purpose does not match existing file/);
    assert.deepEqual(output?.results?.[2]?.purposes, ["open"]);
    assert.equal(output?.results?.[2]?.result, "passed");
    assert.equal(output?.results?.[3]?.result, "failed");
    assert.equal(output?.results?.[4]?.result, "failed");
  } finally {
    socket?.close();
    if (!child.killed) child.kill("SIGTERM");
    await Promise.race([
      new Promise((resolve) => child.once("exit", resolve)),
      new Promise((resolve) => setTimeout(resolve, 5_000)),
    ]);
    for (let attempt = 0; attempt < 10; attempt += 1) {
      try {
        await rm(profile, { recursive: true, force: true });
        break;
      } catch (error) {
        if (error?.code !== "ENOTEMPTY" || attempt === 9) break;
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    }
  }
});
