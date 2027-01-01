"use client";

import { useEffect, useRef, useState } from "react";
import initSpp, { Storage, configureTelemetry, dump_recent_logs } from "stellar-private-payments";

type Probe = {
  directory: string | null;
  before: { directory: boolean; database: boolean };
  afterCreate: { directory: boolean; database: boolean };
  afterClose: { directory: boolean; database: boolean };
  afterReopen: { directory: boolean; database: boolean };
  purposes: string[];
  result: "passed" | "failed";
  error?: string;
  workerLogHints?: string[];
};

const WORKER_URL = "/spp-v5/workers/storage-worker.js";
const DATABASE_ID = "spp.encrypted.db";
const TEST_KEY = new Uint8Array(32).fill(0x5a);

async function workerLogHints(): Promise<string[]> {
  try {
    const logs = await dump_recent_logs();
    return logs.split(/\r?\n/)
      .filter((line) => /storage|opfs|sahpool|sqlite|directory|error|database/i.test(line))
      .slice(-40)
      .map((line) => line.replace(/0x[0-9a-f]{64}/gi, "<redacted-hex>"));
  } catch {
    return [];
  }
}

async function probe(directory: string | null): Promise<{ directory: boolean; database: boolean }> {
  if (!directory) return { directory: false, database: false };
  const root = await navigator.storage.getDirectory();
  try {
    const handle = await root.getDirectoryHandle(directory, { create: false });
    let database = false;
    try {
      await handle.getFileHandle(DATABASE_ID, { create: false });
      database = true;
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== "NotFoundError") throw error;
    }
    return { directory: true, database };
  } catch (error) {
    if (error instanceof DOMException && error.name === "NotFoundError") {
      return { directory: false, database: false };
    }
    throw error;
  }
}

async function exercise(directory: string | null): Promise<Probe> {
  const purposes: string[] = [];
  const physicalDirectory = directory || ".opfs-sahpool-encrypted";
  if (directory) {
    const root = await navigator.storage.getDirectory();
    await root.getDirectoryHandle(directory, { create: true });
  }
  const before = await probe(physicalDirectory);
  const keyProvider = async (databaseId: string, purpose: string): Promise<Uint8Array> => {
    if (databaseId !== DATABASE_ID) throw new Error(`unexpected database id: ${databaseId}`);
    purposes.push(purpose);
    return new Uint8Array(TEST_KEY);
  };
  let storage: Awaited<ReturnType<typeof Storage.open>> | null = null;
  let afterCreate = before;
  let afterClose = before;
  let afterReopen = before;
  try {
    const openOptions = { workerUrl: WORKER_URL, keyProvider, createNew: true } as Parameters<typeof Storage.open>[0];
    if (directory) openOptions.directory = directory;
    storage = await Storage.open(openOptions);
    afterCreate = await probe(physicalDirectory);
    await storage.close();
    storage = null;
    afterClose = await probe(physicalDirectory);
    const reopenOptions = { workerUrl: WORKER_URL, keyProvider, createNew: false } as Parameters<typeof Storage.open>[0];
    if (directory) reopenOptions.directory = directory;
    storage = await Storage.open(reopenOptions);
    afterReopen = await probe(physicalDirectory);
    await storage.close();
    storage = null;
    return { directory, before, afterCreate, afterClose, afterReopen, purposes, result: "passed" };
  } catch (error) {
    if (storage) {
      try { await storage.close(); } catch { /* disposable harness cleanup */ }
    }
    return {
      directory,
      before,
      afterCreate,
      afterClose,
      afterReopen,
      purposes,
      result: "failed",
      error: error instanceof Error ? error.message : String(error),
      workerLogHints: await workerLogHints(),
    };
  }
}

async function openExistingOverride(directory: string): Promise<Probe> {
  const purposes: string[] = [];
  const root = await navigator.storage.getDirectory();
  await root.getDirectoryHandle(directory, { create: true });
  const keyProvider = async (databaseId: string, purpose: string): Promise<Uint8Array> => {
    if (databaseId !== DATABASE_ID) throw new Error(`unexpected database id: ${databaseId}`);
    purposes.push(purpose);
    return new Uint8Array(TEST_KEY);
  };
  let storage: Awaited<ReturnType<typeof Storage.open>> | null = null;
  try {
    storage = await Storage.open({ workerUrl: WORKER_URL, keyProvider, createNew: false, directory });
    await storage.close();
    storage = null;
    return { directory, before: { directory: true, database: false }, afterCreate: { directory: true, database: false }, afterClose: { directory: true, database: false }, afterReopen: { directory: true, database: false }, purposes, result: "passed" };
  } catch (error) {
    if (storage) {
      try { await storage.close(); } catch { /* disposable harness cleanup */ }
    }
    return { directory, before: { directory: true, database: false }, afterCreate: { directory: true, database: false }, afterClose: { directory: true, database: false }, afterReopen: { directory: true, database: false }, purposes, result: "failed", error: error instanceof Error ? error.message : String(error), workerLogHints: await workerLogHints() };
  }
}

async function createExistingDefault(): Promise<Probe> {
  const purposes: string[] = [];
  const keyProvider = async (databaseId: string, purpose: string): Promise<Uint8Array> => {
    if (databaseId !== DATABASE_ID) throw new Error(`unexpected database id: ${databaseId}`);
    purposes.push(purpose);
    return new Uint8Array(TEST_KEY);
  };
  let storage: Awaited<ReturnType<typeof Storage.open>> | null = null;
  try {
    storage = await Storage.open({ workerUrl: WORKER_URL, keyProvider, createNew: true });
    await storage.close();
    storage = null;
    return { directory: null, before: { directory: true, database: true }, afterCreate: { directory: true, database: true }, afterClose: { directory: true, database: true }, afterReopen: { directory: true, database: true }, purposes, result: "passed" };
  } catch (error) {
    if (storage) {
      try { await storage.close(); } catch { /* disposable harness cleanup */ }
    }
    return { directory: null, before: { directory: true, database: true }, afterCreate: { directory: true, database: true }, afterClose: { directory: true, database: true }, afterReopen: { directory: true, database: true }, purposes, result: "failed", error: error instanceof Error ? error.message : String(error), workerLogHints: await workerLogHints() };
  }
}

async function openExistingDefault(): Promise<Probe> {
  const purposes: string[] = [];
  const keyProvider = async (databaseId: string, purpose: string): Promise<Uint8Array> => {
    if (databaseId !== DATABASE_ID) throw new Error(`unexpected database id: ${databaseId}`);
    purposes.push(purpose);
    return new Uint8Array(TEST_KEY);
  };
  let storage: Awaited<ReturnType<typeof Storage.open>> | null = null;
  try {
    storage = await Storage.open({ workerUrl: WORKER_URL, keyProvider, createNew: false });
    await storage.close();
    storage = null;
    return { directory: null, before: { directory: true, database: true }, afterCreate: { directory: true, database: true }, afterClose: { directory: true, database: true }, afterReopen: { directory: true, database: true }, purposes, result: "passed" };
  } catch (error) {
    if (storage) {
      try { await storage.close(); } catch { /* disposable harness cleanup */ }
    }
    return { directory: null, before: { directory: true, database: true }, afterCreate: { directory: true, database: true }, afterClose: { directory: true, database: true }, afterReopen: { directory: true, database: true }, purposes, result: "failed", error: error instanceof Error ? error.message : String(error), workerLogHints: await workerLogHints() };
  }
}

export default function SppStorageHarnessPage() {
  const [output, setOutput] = useState<unknown>({ status: "running" });
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (window.location.hostname !== "127.0.0.1") {
      setOutput({ status: "failed", error: "This disposable storage harness only runs on 127.0.0.1." });
      return;
    }
    void (async () => {
      const runId = `tacenda-spp-harness-${Date.now()}`;
      await initSpp();
      configureTelemetry({ level: "debug", sink: "ringBuffer", ringBufferBytes: 256 * 1024, revealSensitive: false });
      if (new URLSearchParams(window.location.search).get("test") === "reopen") {
        const result = await openExistingDefault();
        setOutput({
          status: result.result === "passed" ? "completed" : "failed",
          workerUrl: WORKER_URL,
          databaseId: DATABASE_ID,
          results: [result],
        });
        return;
      }
      const defaultResult = await exercise(null);
      const createExistingResult = await createExistingDefault();
      const sameDirectoryOverride = await openExistingOverride(".opfs-sahpool-encrypted");
      const overrideResult = await openExistingOverride(`.${runId}-empty-override`);
      const results = [
        defaultResult,
        createExistingResult,
        sameDirectoryOverride,
        overrideResult,
        await exercise(`.${runId}-explicit`),
      ];
      setOutput({
        status: defaultResult.result === "passed" ? "completed" : "failed",
        workerUrl: WORKER_URL,
        databaseId: DATABASE_ID,
        results,
      });
    })().catch((error) => setOutput({
      status: "failed",
      error: error instanceof Error ? error.message : String(error),
    }));
  }, []);

  return <pre id="spp-storage-harness-result">{JSON.stringify(output, null, 2)}</pre>;
}
