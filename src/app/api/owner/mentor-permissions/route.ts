import { NextResponse } from "next/server";
import { ensureCoreAccounts } from "@/lib/accounts";
import { prisma } from "@/lib/db";
import { requireOwnerSession } from "@/lib/rbac";

export async function PATCH(request: Request) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  await ensureCoreAccounts();

  let body: {
    userId?: string;
    canCreateExams?: boolean;
    canEditExams?: boolean;
    canDeleteExams?: boolean;
    canPublishExams?: boolean;
    canManageQuestions?: boolean;
    canViewCadetResults?: boolean;
    canViewAnalytics?: boolean;
    canTakeExams?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const targetUserId = body.userId || "mentor-primary";
  const targetUser = await prisma.userAccount.findUnique({
    where: { id: targetUserId },
  });

  if (!targetUser || targetUser.role !== "MENTOR") {
    return NextResponse.json(
      { error: "Target user must be an existing Mentor account." },
      { status: 400 }
    );
  }

  const data = {
    ...(typeof body.canCreateExams === "boolean"
      ? { canCreateExams: body.canCreateExams }
      : {}),
    ...(typeof body.canEditExams === "boolean"
      ? { canEditExams: body.canEditExams }
      : {}),
    ...(typeof body.canDeleteExams === "boolean"
      ? { canDeleteExams: body.canDeleteExams }
      : {}),
    ...(typeof body.canPublishExams === "boolean"
      ? { canPublishExams: body.canPublishExams }
      : {}),
    ...(typeof body.canManageQuestions === "boolean"
      ? { canManageQuestions: body.canManageQuestions }
      : {}),
    ...(typeof body.canViewCadetResults === "boolean"
      ? { canViewCadetResults: body.canViewCadetResults }
      : {}),
    ...(typeof body.canViewAnalytics === "boolean"
      ? { canViewAnalytics: body.canViewAnalytics }
      : {}),
    ...(typeof body.canTakeExams === "boolean"
      ? { canTakeExams: body.canTakeExams }
      : {}),
  };

  const permissions = await prisma.mentorPermission.upsert({
    where: { userId: targetUserId },
    update: data,
    create: {
      userId: targetUserId,
      ...data,
    },
  });

  return NextResponse.json({ ok: true, permissions });
}
