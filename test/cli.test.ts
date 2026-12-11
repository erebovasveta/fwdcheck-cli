import assert from "node:assert/strict";
import net from "node:net";
import { test } from "node:test";
import { parseArgs, parseTarget, UsageError } from "../src/args.ts";
import { checkForward } from "../src/check.ts";
import { encodeEvent } from "../src/jsonl.ts";

test("parseTarget reads host and port", () => {
  assert.deepEqual(parseTarget("localhost:5432"), { host: "localhost", port: 5432 });
});

test("parseTarget accepts bracketed IPv6", () => {
  assert.deepEqual(parseTarget("[::1]:5432"), { host: "::1", port: 5432 });
});

test("parseTarget rejects bare IPv6", () => {
  assert.throws(() => parseTarget("::1:5432"), UsageError);
});

test("parseArgs applies defaults", () => {
  const options = parseArgs(["localhost:5432"]);
  assert.equal(options.timeoutMs, 2000);
  assert.equal(options.attempts, 1);
  assert.equal(options.jsonl, false);
});

test("parseArgs reads timeout and attempts", () => {
  const options = parseArgs(["localhost:5432", "--timeout", "0.5", "--attempts", "3", "--jsonl"]);
  assert.equal(options.timeoutMs, 500);
  assert.equal(options.attempts, 3);
  assert.equal(options.jsonl, true);
});

test("parseArgs rejects bad timeout", () => {
  assert.throws(() => parseArgs(["localhost:5432", "--timeout", "0"]), UsageError);
});

test("encodeEvent adds a newline", () => {
  assert.equal(encodeEvent({ ok: true }), JSON.stringify({ ok: true }) + "\n");
});

test("checkForward measures a local connection", async () => {
  const server = net.createServer((socket) => socket.end());
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const result = await checkForward({ host: "127.0.0.1", port: address.port }, 1000);
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  assert.equal(result.ok, true);
  assert.ok(result.rttMs !== null && result.rttMs >= 1);
});
