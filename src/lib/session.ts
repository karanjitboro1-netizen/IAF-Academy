import { SignJWT, jwtVerify } from "jose";

export type UserRole = "CADET" | "MENTOR";

export interface SessionPayload {
  role: UserRole;
  username: string;
  displayName: string;
}

export const SESSION_COOKIE_NAME = "iaf_academy_session";

function isCloudProduction(): boolean {
  return (
    process.env.VERCEL === "1" ||
    (process.env.NODE_ENV === "production" &&
      (process.env.DATABASE_URL || "").startsWith("postgres"))
  );
}

function getSecretKey(): Uint8Array {
  const envSecret = process.env.AUTH_SECRET;
  if (isCloudProduction()) {
    if (!envSecret || envSecret.length < 32) {
      throw new Error(
        "AUTH_SECRET must be set (min 32 chars) in production."
      );
    }
    return new TextEncoder().encode(envSecret);
  }
  const secret = envSecret || "iaf-academy-dev-fallback-secret-change-me";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    role: payload.role,
    username: payload.username,
    displayName: payload.displayName,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string | undefined
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (payload.role !== "CADET" && payload.role !== "MENTOR") {
      return null;
    }
    return {
      role: payload.role,
      username: String(payload.username || ""),
      displayName: String(payload.displayName || "Cadet"),
    };
  } catch {
    return null;
  }
}
