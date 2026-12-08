import crypto from "crypto";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
  type UserRole,
} from "./session";

export {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
  type UserRole,
};

function timingSafeMatch(input: string, expected: string): boolean {
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function isCloudProduction(): boolean {
  return (
    process.env.VERCEL === "1" ||
    (process.env.NODE_ENV === "production" &&
      (process.env.DATABASE_URL || "").startsWith("postgres"))
  );
}

export function verifyPrivateCredentials(
  usernameInput: string,
  passwordInput: string
): SessionPayload | null {
  const username = usernameInput.trim();
  const password = passwordInput;
  const cloudProd = isCloudProduction();

  const cadetUser = process.env.CADET_USERNAME || (cloudProd ? "" : "cadet");
  const cadetPass =
    process.env.CADET_PASSWORD || (cloudProd ? "" : "IAF@Cadet2026");
  const mentorUser = process.env.MENTOR_USERNAME || (cloudProd ? "" : "mentor");
  const mentorPass =
    process.env.MENTOR_PASSWORD || (cloudProd ? "" : "IAF@Mentor2026");

  if (
    mentorUser &&
    mentorPass &&
    timingSafeMatch(username.toLowerCase(), mentorUser.toLowerCase()) &&
    timingSafeMatch(password, mentorPass)
  ) {
    return {
      role: "MENTOR",
      username: mentorUser,
      displayName: "Mentor (Admin)",
    };
  }

  if (
    cadetUser &&
    cadetPass &&
    timingSafeMatch(username.toLowerCase(), cadetUser.toLowerCase()) &&
    timingSafeMatch(password, cadetPass)
  ) {
    return {
      role: "CADET",
      username: cadetUser,
      displayName: "Cadet",
    };
  }

  return null;
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
