import net from "node:net";
import { performance } from "node:perf_hooks";

export interface AttemptResult {
  host: string;
  port: number;
  ok: boolean;
  rttMs: number | null;
  error: string | null;
  attempt: number;
}

export interface CheckTarget {
  host: string;
  port: number;
}

export function checkForward(target: CheckTarget, timeoutMs: number, attempt = 1): Promise<AttemptResult> {
  return new Promise((resolve) => {
    const started = performance.now();
    let settled = false;
    const socket = net.connect({ host: target.host, port: target.port });

    const finish = (ok: boolean, error: string | null): void => {
      if (settled) {
        return;
      }
      settled = true;
      const rttMs = ok ? Math.max(1, Math.round(performance.now() - started)) : null;
      socket.destroy();
      resolve({ host: target.host, port: target.port, ok, rttMs, error, attempt });
    };

    socket.setTimeout(timeoutMs);
    socket.once("connect", () => finish(true, null));
    socket.once("timeout", () => finish(false, `timeout after ${timeoutMs}ms`));
    socket.once("error", (error: Error) => finish(false, error.message));
  });
}

export async function runChecks(target: CheckTarget, timeoutMs: number, attempts: number): Promise<AttemptResult[]> {
  const results: AttemptResult[] = [];
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    results.push(await checkForward(target, timeoutMs, attempt));
  }
  return results;
}
