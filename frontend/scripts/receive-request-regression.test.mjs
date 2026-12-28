import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("application receiving requests carry a genuine G address, never a fake muxed address", async () => {
  const source = await readFile(new URL("../src/lib/receivingRequest.ts", import.meta.url), "utf8");
  assert.match(source, /StrKey\.isValidEd25519PublicKey\(params\.receivingIdentity\.address\)/);
  assert.match(source, /receivingAddress: params\.receivingIdentity\.address/);
  assert.doesNotMatch(source, /M[A-Z2-7]\{55\}/);
  assert.doesNotMatch(source, /W[A-Z2-7]\{55\}/);
  assert.match(source, /never invents an M\/W/);
});
