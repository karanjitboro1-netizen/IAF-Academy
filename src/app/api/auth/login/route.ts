import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPrivateCredentials,
} from "@/lib/auth";

// Simple in-memory login throttle per IP to protect private credentials
const attemptsMap = new Map<string, { count: number; resetAt: number }>();

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const entry = attemptsMap.get(ip);

  if (entry && entry.resetAt > now && entry.count >= 12) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  let body: { username?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const username = String(body.username || "");
  const password = String(body.password || "");

  const session = verifyPrivateCredentials(username, password);
  if (!session) {
    const nextCount = entry && entry.resetAt > now ? entry.count + 1 : 1;
    attemptsMap.set(ip, { count: nextCount, resetAt: now + 60_000 });
    return NextResponse.json(
      { error: "Invalid credentials / अमान्य लॉगिन विवरण" },
      { status: 401 }
    );
  }

  attemptsMap.delete(ip);
  const token = await signSessionToken(session);
  const response = NextResponse.json({
    ok: true,
    role: session.role,
    displayName: session.displayName,
  });

  const isHttps =
    request.headers.get("x-forwarded-proto") === "https" ||
    request.url.startsWith("https://");

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 14, // 14 days
  });

  return response;
}
