import { createHash } from "crypto";

/** Stable, non-reversible viewer token. Never store the raw IP. */
export function hashViewerKey(ip: string, userAgent: string): string {
  return createHash("sha256")
    .update(`${ip.trim()}\0${userAgent.trim()}`)
    .digest("hex");
}
