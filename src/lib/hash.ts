
import { createHash } from "node:crypto";

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }

  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, val]) => [key, canonicalize(val)])
    );
  }

  return value;
}

export function sha256(value: string): string {
  return createHash("sha256")
    .update(value)
    .digest("hex");
}

export function hashRequest(body: unknown): string {
  return sha256(JSON.stringify(canonicalize(body)));
}

export function generateAuditHash(data: {
  transactionId: string;
  senderId: string;
  receiverId: string;
  amount: string;
  timestamp: string;
}): string {
  return hashRequest(data);
}