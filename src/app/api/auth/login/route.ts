import { NextResponse } from "next/server";
import {
  authenticateUser,
  isValidUserRole,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import { getSecuritySettings } from "@/lib/rbac";

// In-memory login throttle per IP to protect private credentials
const attemptsMap = new Map<string, { count: number; resetAt: number }>();

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const entry = attemptsMap.get(ip);

  const security = await getSecuritySettings();
  const maxAttempts = Math.max(3, security.maxLoginAttemptsPerMinute || 12);

  if (entry && entry.resetAt > now && entry.count >= maxAttempts) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  let body: {
    username?: string;
    password?: string;
    expectedRole?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const username = String(body.username || "");
  const password = String(body.password || "");
  const expectedRole = isValidUserRole(body.expectedRole)
    ? body.expectedRole
    : undefined;

  const result = await authenticateUser(username, password, expectedRole);
  if (!result.session) {
    const nextCount = entry && entry.resetAt > now ? entry.count + 1 : 1;
    attemptsMap.set(ip, { count: nextCount, resetAt: now + 60_000 });

    if (result.reason === "OWNER_NOT_CONFIGURED") {
      return NextResponse.json(
        {
          error:
            "Owner credentials are not configured in environment variables (OWNER_USERNAME / OWNER_PASSWORD).",
        },
        { status: 503 }
      );
    }
    if (result.reason === "DISABLED") {
      return NextResponse.json(
        { error: "This account is currently disabled by Academy Owner." },
        { status: 403 }
      );
    }
    if (result.reason === "ROLE_MISMATCH") {
      return NextResponse.json(
        {
          error:
            "Credentials do not match the selected portal role. Please choose the correct login tab.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: "Invalid credentials / अमान्य लॉगिन विवरण" },
      { status: 401 }
    );
  }

  attemptsMap.delete(ip);
  const maxAgeHours = Math.max(1, security.sessionMaxAgeHours || 336);
  const token = await signSessionToken(result.session, maxAgeHours);

  const response = NextResponse.json({
    ok: true,
    userId: result.session.userId,
    role: result.session.role,
    username: result.session.username,
    displayName: result.session.displayName,
  });

  const isHttps =
    request.headers.get("x-forwarded-proto") === "https" ||
    request.url.startsWith("https://");

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: maxAgeHours * 60 * 60,
  });

  return response;
}
