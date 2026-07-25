#!/usr/bin/env node
import process from "node:process";
import { parseArgs, USAGE, UsageError } from "./args.ts";
import { runChecks } from "./check.ts";
import { writeEvent } from "./jsonl.ts";

function printHuman(result: Awaited<ReturnType<typeof runChecks>>[number]): void {
  if (result.ok) {
    process.stdout.write(`${result.host}:${result.port} reachable in ${result.rttMs} ms\n`);
    return;
  }
  process.stdout.write(`${result.host}:${result.port} failed: ${result.error}\n`);
}

export async function main(argv: string[]): Promise<number> {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(USAGE);
    return 0;
  }

  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`${error.message}\n`);
      return 2;
    }
    throw error;
  }

  if (options.jsonl) {
    writeEvent(process.stdout, {
      event: "start",
      host: options.host,
      port: options.port,
      attempts: options.attempts,
    });
  }

  const results = await runChecks(options, options.timeoutMs, options.attempts);
  let failed = false;
  for (const result of results) {
    failed ||= !result.ok;
    if (options.jsonl) {
      writeEvent(process.stdout, { event: "result", ...result });
    } else {
      printHuman(result);
    }
  }
  return failed ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
