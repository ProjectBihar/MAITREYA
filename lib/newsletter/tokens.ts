import { randomBytes } from "crypto";

export function newSubscriberToken(): string {
  return randomBytes(32).toString("hex");
}
