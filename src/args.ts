export interface CheckOptions {
  host: string;
  port: number;
  timeoutMs: number;
  attempts: number;
  jsonl: boolean;
}

export class UsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UsageError";
  }
}

export const USAGE = `Usage: fwdcheck <host:port> [options]

Options:
  --timeout <seconds>   Connection timeout in seconds (default: 2)
  --attempts <count>    Number of checks to run (default: 1)
  --jsonl               Write JSON Lines output
  --help                Show this message
`;

export function parseTarget(value: string): { host: string; port: number } {
  if (value.startsWith("[")) {
    const end = value.indexOf("]");
    if (end === -1 || value[end + 1] !== ":") {
      throw new UsageError(`invalid target: ${value}`);
    }
    const host = value.slice(1, end);
    const portText = value.slice(end + 2);
    return { host, port: parsePort(portText) };
  }
  const split = value.lastIndexOf(":");
  if (split <= 0 || split === value.length - 1) {
    throw new UsageError(`invalid target: ${value}`);
  }
  const host = value.slice(0, split);
  const portText = value.slice(split + 1);
  if (host.includes(":")) {
    throw new UsageError("IPv6 addresses must use brackets");
  }
  return { host, port: parsePort(portText) };
}

function parsePort(value: string): number {
  if (!/^\d+$/.test(value)) {
    throw new UsageError(`invalid port: ${value}`);
  }
  const port = Number(value);
  if (port < 1 || port > 65535) {
    throw new UsageError(`port out of range: ${value}`);
  }
  return port;
}

export function parseArgs(argv: string[]): CheckOptions {
  if (argv.includes("--help") || argv.includes("-h")) {
    throw new UsageError(USAGE.trim());
  }
  const target = argv[0];
  if (!target || target.startsWith("--")) {
    throw new UsageError("missing target");
  }
  const options: CheckOptions = {
    ...parseTarget(target),
    timeoutMs: 2000,
    attempts: 1,
    jsonl: false,
  };
  for (let index = 1; index < argv.length; index += 1) {
    const flag = argv[index];
    if (flag === "--jsonl") {
      options.jsonl = true;
      continue;
    }
    if (flag === "--timeout" || flag === "--attempts") {
      const raw = argv[index + 1];
      if (raw === undefined || raw.startsWith("--")) {
        throw new UsageError(`missing value for ${flag}`);
      }
      index += 1;
      if (flag === "--timeout") {
        const seconds = Number(raw);
        if (!Number.isFinite(seconds) || seconds <= 0) {
          throw new UsageError("timeout must be a positive number");
        }
        options.timeoutMs = Math.round(seconds * 1000);
      } else {
        const attempts = Number(raw);
        if (!Number.isInteger(attempts) || attempts < 1) {
          throw new UsageError("attempts must be a positive integer");
        }
        options.attempts = attempts;
      }
      continue;
    }
    throw new UsageError(`unknown option: ${flag}`);
  }
  return options;
}
