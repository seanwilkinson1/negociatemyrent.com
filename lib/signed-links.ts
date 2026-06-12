import { createHmac, timingSafeEqual } from "crypto";
import { env } from "@/lib/env";

/**
 * Auth-lite for customer pages (/letter/[id], /welcome?order=…):
 * HMAC-signed tokens embedded in emailed links. No accounts, no passwords.
 */

function hmac(payload: string): string {
  return createHmac("sha256", env.linkSigningSecret()).update(payload).digest("base64url");
}

export function signId(id: string, scope: string): string {
  return hmac(`${scope}:${id}`);
}

export function verifySignedId(id: string, scope: string, token: string | null | undefined): boolean {
  if (!token) return false;
  const expected = signId(id, scope);
  const a = Buffer.from(expected);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function signedUrl(path: string, id: string, scope: string): string {
  const sep = path.includes("?") ? "&" : "?";
  return `${env.baseUrl()}${path}${sep}t=${signId(id, scope)}`;
}
