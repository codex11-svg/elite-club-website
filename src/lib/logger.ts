import crypto from "crypto";

export type LogLevel = "info" | "warn" | "error";

export function makeRequestId(existing?: string | null): string {
  if (existing && existing.trim().length > 0 && existing.trim().length <= 64) {
    return existing.trim();
  }
  return crypto.randomUUID();
}

export function logJson(
  level: LogLevel,
  event: string,
  context: Record<string, unknown> = {},
  requestId?: string
): void {
  const entry = {
    level,
    event,
    timestamp: new Date().toISOString(),
    ...(requestId ? { requestId } : {}),
    ...context,
  };
  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}
