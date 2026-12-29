import { cache } from "react";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import {
  ensureCoreAccounts,
  getEnvCredentialsForRole,
} from "@/lib/accounts";
import {
  timingSafeStringMatch,
  verifyPasswordHash,
} from "@/lib/password";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  isValidUserRole,
  type SessionPayload,
  type UserRole,
} from "@/lib/session";

export {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  isValidUserRole,
  type SessionPayload,
  type UserRole,
};

export interface VerifiedSession extends SessionPayload {
  userId: string;
}

export interface AuthAttemptResult {
  session: VerifiedSession | null;
  reason?: "INVALID" | "DISABLED" | "ROLE_MISMATCH" | "OWNER_NOT_CONFIGURED";
}

/**
 * Authenticates credentials against database UserAccount records while preserving
 * existing environment-configured Cadet/Mentor credentials seamlessly.
 */
export async function authenticateUser(
  usernameInput: string,
  passwordInput: string,
  expectedRole?: UserRole
): Promise<AuthAttemptResult> {
  await ensureCoreAccounts();

  const normalizedInput = usernameInput.trim().toLowerCase();
  if (!normalizedInput || !passwordInput) {
    return { session: null, reason: "INVALID" };
  }

  if (expectedRole === "OWNER") {
    const ownerAccountsCount = await prisma.userAccount.count({
      where: { role: "OWNER" },
    });
    if (
      ownerAccountsCount === 0 &&
      (!process.env.OWNER_USERNAME || !process.env.OWNER_PASSWORD)
    ) {
      return { session: null, reason: "OWNER_NOT_CONFIGURED" };
    }
  }

  // Look up matching account case-insensitively across stored UserAccounts
  const accounts = await prisma.userAccount.findMany();
  const matchedAccount = accounts.find(
    (a) => a.username.trim().toLowerCase() === normalizedInput
  );

  if (matchedAccount) {
    if (!isValidUserRole(matchedAccount.role)) {
      return { session: null, reason: "INVALID" };
    }

    let passwordValid = false;
    if (matchedAccount.passwordHash) {
      passwordValid = verifyPasswordHash(
        passwordInput,
        matchedAccount.passwordHash
      );
    } else {
      const envCred = getEnvCredentialsForRole(matchedAccount.role);
      passwordValid = Boolean(
        envCred.password && timingSafeStringMatch(passwordInput, envCred.password)
      );
    }

    if (!passwordValid) {
      return { session: null, reason: "INVALID" };
    }

    if (!matchedAccount.isActive) {
      return { session: null, reason: "DISABLED" };
    }

    if (expectedRole && matchedAccount.role !== expectedRole) {
      return { session: null, reason: "ROLE_MISMATCH" };
    }

    await prisma.userAccount.update({
      where: { id: matchedAccount.id },
      data: { lastLoginAt: new Date() },
    });

    return {
      session: {
        userId: matchedAccount.id,
        role: matchedAccount.role,
        username: matchedAccount.username,
        displayName: matchedAccount.displayName,
      },
    };
  }

  return { session: null, reason: "INVALID" };
}

/**
 * Legacy synchronous helper preserved for compatibility; prefers authenticateUser().
 */
export function verifyPrivateCredentials(
  usernameInput: string,
  passwordInput: string
): SessionPayload | null {
  const username = usernameInput.trim();
  const password = passwordInput;
  if (!username || !password) return null;

  const roles: UserRole[] = ["OWNER", "MENTOR", "CADET"];
  for (const role of roles) {
    const envCred = getEnvCredentialsForRole(role);
    if (
      envCred.username &&
      envCred.password &&
      timingSafeStringMatch(username.toLowerCase(), envCred.username.toLowerCase()) &&
      timingSafeStringMatch(password, envCred.password)
    ) {
      return {
        userId:
          role === "OWNER"
            ? "owner-primary"
            : role === "MENTOR"
            ? "mentor-primary"
            : "cadet-primary",
        role,
        username: envCred.username,
        displayName:
          role === "OWNER"
            ? "Academy Owner"
            : role === "MENTOR"
            ? "Mentor"
            : "Cadet",
      };
    }
  }

  return null;
}

/**
 * Server-side session verification against database account status and role.
 * Memoized per React server request to eliminate duplicate DB lookups across
 * shared layouts and page components.
 */
const readVerifiedSession = cache(async (): Promise<VerifiedSession | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const parsed = await verifySessionToken(token);
  if (!parsed) return null;

  await ensureCoreAccounts();

  const userId =
    parsed.userId ||
    (parsed.role === "OWNER"
      ? "owner-primary"
      : parsed.role === "MENTOR"
      ? "mentor-primary"
      : "cadet-primary");

  const dbAccount = await prisma.userAccount.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      username: true,
      displayName: true,
      isActive: true,
    },
  });

  if (!dbAccount || !dbAccount.isActive || !isValidUserRole(dbAccount.role)) {
    return null;
  }

  // Authoritative role & identity always come from the server database record
  return {
    userId: dbAccount.id,
    role: dbAccount.role,
    username: dbAccount.username,
    displayName: dbAccount.displayName,
  };
});

export async function getServerSession(): Promise<VerifiedSession | null> {
  return readVerifiedSession();
}
