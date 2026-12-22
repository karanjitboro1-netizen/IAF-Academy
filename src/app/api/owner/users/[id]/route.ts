import { NextResponse } from "next/server";
import { ensureCoreAccounts } from "@/lib/accounts";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { requireOwnerSession } from "@/lib/rbac";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  await ensureCoreAccounts();

  const { id } = await context.params;
  let body: {
    displayName?: string;
    isActive?: boolean;
    password?: string;
    role?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const target = await prisma.userAccount.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  // Strictly block arbitrary role changes on Owner or protected core accounts
  if (typeof body.role === "string" && body.role !== target.role) {
    return NextResponse.json(
      { error: "Changing account roles is prohibited for security." },
      { status: 400 }
    );
  }

  // Owner cannot disable their own active Owner account
  if (target.id === auth.session.userId && body.isActive === false) {
    return NextResponse.json(
      { error: "Cannot disable your own Owner account." },
      { status: 400 }
    );
  }

  if (typeof body.password === "string" && body.password.length > 0 && body.password.length < 8) {
    return NextResponse.json(
      { error: "New passcode must be at least 8 characters." },
      { status: 400 }
    );
  }

  const updated = await prisma.userAccount.update({
    where: { id },
    data: {
      ...(typeof body.displayName === "string" && body.displayName.trim()
        ? { displayName: body.displayName.trim() }
        : {}),
      ...(typeof body.isActive === "boolean"
        ? { isActive: body.isActive }
        : {}),
      ...(typeof body.password === "string" && body.password.length >= 8
        ? { passwordHash: hashPassword(body.password) }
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

  return NextResponse.json({ ok: true, user: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const target = await prisma.userAccount.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  // Never allow deleting core protected Cadet / Mentor / Owner accounts
  if (target.isProtected || target.role === "OWNER") {
    return NextResponse.json(
      {
        error:
          "Protected primary accounts (Cadet, Mentor, Owner) cannot be deleted.",
      },
      { status: 403 }
    );
  }

  await prisma.userAccount.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
