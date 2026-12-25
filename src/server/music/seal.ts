import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

/** Encrypts small values so that they can travel in a cookie without anyone reading or changing them. */
const keyFor = (secret: string, purpose: string) => Buffer.from(hkdfSync("sha256", secret, "mi-pomodoro", purpose, 32));

export function seal(value: unknown, secret: string, purpose: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", keyFor(secret, purpose), iv);
  const body = Buffer.concat([c.update(JSON.stringify(value), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}

export function unseal<T>(text: string | undefined, secret: string, purpose: string): T | null {
  if (!text) return null;
  try {
    const b = Buffer.from(text, "base64url");
    const d = createDecipheriv("aes-256-gcm", keyFor(secret, purpose), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8")) as T;
  } catch {
    // made with another secret, or tampered with
    return null;
  }
}
