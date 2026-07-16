import type { Writable } from "node:stream";

export function encodeEvent(event: Record<string, unknown>): string {
  return `${JSON.stringify(event)}\n`;
}

export function writeEvent(stream: Writable, event: Record<string, unknown>): void {
  stream.write(encodeEvent(event));
}
