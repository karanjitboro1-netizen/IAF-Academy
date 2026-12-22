import { NextResponse } from "next/server";
import {
  DEFAULT_MENTOR_PERMISSIONS,
  ensureCoreAccounts,
} from "@/lib/accounts";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { requireOwnerSession } from "@/lib/rbac";

export async function GET() {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  await ensureCoreAccounts();

  const users = await prisma.userAccount.findMany({
    select: {
      id: true,
      username: true,
      role: true,
      displayName: true,
      isActive: true,
      isProtected: true,
      lastLoginAt: true,
      createdAt: true,
      updatedAt: true,
      mentorPermission: true,
    },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  await ensureCoreAccounts();

  let body: {
    username?: string;
    role?: string;
    displayName?: string;
    password?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const username = (body.username || "").trim().toLowerCase();
  const displayName = (body.displayName || "").trim();
  const password = body.password || "";
  const role = body.role;

  // Never allow creating duplicate Owner accounts through API
  if (role !== "CADET" && role !== "MENTOR") {
    return NextResponse.json(
      { error: "Role must be CADET or MENTOR" },
      { status: 400 }
    );
  }

  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    return NextResponse.json(
      {
        error:
          "Username must be 3-32 characters (letters, numbers, dot, underscore, hyphen).",
      },
      { status: 400 }
    );
  }

  if (!displayName) {
    return NextResponse.json(
      { error: "Display name is required." },
      { status: 400 }
    );
  }

  if (password.length < 8) {
    return NextResponse.json(
      { error: "Passcode must be at least 8 characters." },
      { status: 400 }
    );
  }

  const existing = await prisma.userAccount.findUnique({
    where: { username },
  });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this Login ID already exists." },
      { status: 409 }
    );
  }

  const created = await prisma.userAccount.create({
    data: {
      username,
      role,
      displayName,
      passwordHash: hashPassword(password),
      isActive: true,
      isProtected: false,
      ...(role === "MENTOR"
        ? {
            mentorPermission: {
              create: { ...DEFAULT_MENTOR_PERMISSIONS },
            },
          }
        : {}),
    },
    select: {
      id: true,
      username: true,
      role: true,
      displayName: true,
      isActive: true,
      isProtected: true,
      lastLoginAt: true,
      createdAt: true,
      mentorPermission: true,
    },
  });

  return NextResponse.json({ ok: true, user: created }, { status: 201 });
}
