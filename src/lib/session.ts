
import { SignJWT, jwtVerify } from "jose";

export type UserRole = "OWNER" | "CADET" | "MENTOR";

export interface SessionPayload {
  userId?: string;
  role: UserRole;
  username: string;
  displayName: string;
}

export const SESSION_COOKIE_NAME = "iaf_academy_session";

const SESSION_MAX_AGE = 60 * 60 * 24 * 14;
const SESSION_ISSUER = "iaf-prep";
const SESSION_AUDIENCE = "iaf-prep-users";

function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

export function getSessionMaxAge(): number {
  return SESSION_MAX_AGE;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;

  if (isProduction() && (!secret || secret.length < 32)) {
    throw new Error(
      "AUTH_SECRET must be configured with at least 32 characters."
    );
  }

  if (!isProduction() && !secret) {
    throw new Error(
      "AUTH_SECRET must be configured in the local environment."
    );
  }

  return new TextEncoder().encode(secret);
}

export function isValidUserRole(role: unknown): role is UserRole {
  return role === "OWNER" || role === "CADET" || role === "MENTOR";
}

function defaultUserIdForRole(role: UserRole): string {
  if (role === "OWNER") return "owner-primary";
  if (role === "MENTOR") return "mentor-primary";
  return "cadet-primary";
}

export async function signSessionToken(
  payload: SessionPayload,
  maxAgeHours = 24 * 14
): Promise<string> {
  if (
    !isValidUserRole(payload.role) ||
    !payload.username.trim() ||
    !payload.displayName.trim()
  ) {
    throw new Error("Invalid session payload.");
  }

  const userId = payload.userId?.trim() || defaultUserIdForRole(payload.role);
  const clampedHours = Math.max(1, Math.min(24 * 30, Math.round(maxAgeHours)));

  return new SignJWT({
    userId,
    role: payload.role,
    username: payload.username,
    displayName: payload.displayName,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .setExpirationTime(`${clampedHours}h`)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string | undefined
): Promise<SessionPayload | null> {
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
      issuer: SESSION_ISSUER,
      audience: SESSION_AUDIENCE,
    });

    if (
      !isValidUserRole(payload.role) ||
      typeof payload.username !== "string" ||
      !payload.username.trim() ||
      typeof payload.displayName !== "string" ||
      !payload.displayName.trim()
    ) {
      return null;
    }

    const userId =
      typeof payload.userId === "string" && payload.userId.trim()
        ? payload.userId.trim()
        : defaultUserIdForRole(payload.role);

    return {
      userId,
      role: payload.role,
      username: payload.username,
      displayName: payload.displayName,
    };
  } catch {
    return null;
  }
}
