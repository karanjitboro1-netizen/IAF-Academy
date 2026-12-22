import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";

/**
 * Constant-time comparison of two UTF-8 strings using SHA-256 digests
 * so string length differences never short-circuit or leak timing info.
 */
export function timingSafeStringMatch(a: string, b: string): boolean {
  const digestA = createHash("sha256").update(a, "utf8").digest();
  const digestB = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(digestA, digestB);
}

/**
 * Hash a password with per-user random salt using Node's scrypt KDF.
 */
export function hashPassword(plain: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(plain, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

/**
 * Verify a plaintext password against a stored `scrypt$salt$hash` string.
 */
export function verifyPasswordHash(plain: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const expectedBuf = Buffer.from(expectedHex, "hex");
  const actualBuf = scryptSync(plain, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return timingSafeEqual(expectedBuf, actualBuf);
}
