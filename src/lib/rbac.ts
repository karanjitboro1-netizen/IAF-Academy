import { cache } from "react";
import { NextResponse } from "next/server";
import { getServerSession, type VerifiedSession } from "@/lib/auth";
import {
  ensureCoreAccounts,
  getMentorPermissionsForUser,
  type MentorPermissionFlags,
} from "@/lib/accounts";
import { prisma } from "@/lib/db";

export const getSecuritySettings = cache(async () => {
  await ensureCoreAccounts();
  return prisma.securitySetting.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });
});

export async function requireAuthenticated(): Promise<
  { session: VerifiedSession; error?: never } | { session?: never; error: NextResponse }
> {
  const session = await getServerSession();
  if (!session) {
    return {
      error: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }
  return { session };
}

export async function requireOwnerSession(): Promise<
  { session: VerifiedSession; error?: never } | { session?: never; error: NextResponse }
> {
  const auth = await requireAuthenticated();
  if (auth.error) return auth;

  if (auth.session.role !== "OWNER") {
    return {
      error: NextResponse.json(
        { error: "Forbidden: Academy Owner authorization required" },
        { status: 403 }
      ),
    };
  }
  return { session: auth.session };
}

export type MentorPermissionKey = keyof MentorPermissionFlags;

export async function requireAdminOrMentorPermission(
  requiredPermission?: MentorPermissionKey | MentorPermissionKey[]
): Promise<
  | {
      session: VerifiedSession;
      permissions: MentorPermissionFlags;
      error?: never;
    }
  | { session?: never; permissions?: never; error: NextResponse }
> {
  const auth = await requireAuthenticated();
  if (auth.error) return auth;

  const { session } = auth;
  if (session.role === "OWNER") {
    return {
      session,
      permissions: {
        canCreateExams: true,
        canEditExams: true,
        canDeleteExams: true,
        canPublishExams: true,
        canManageQuestions: true,
        canViewCadetResults: true,
        canViewAnalytics: true,
        canTakeExams: true,
      },
    };
  }

  if (session.role !== "MENTOR") {
    return {
      error: NextResponse.json(
        { error: "Forbidden: Insufficient role permissions" },
        { status: 403 }
      ),
    };
  }

  const permissions = await getMentorPermissionsForUser(session.userId);
  if (!requiredPermission) {
    return { session, permissions };
  }

  const keys = Array.isArray(requiredPermission)
    ? requiredPermission
    : [requiredPermission];

  // For array check, pass if ANY of the listed permissions is granted (e.g. GET /api/admin/exams)
  const hasPermission = Array.isArray(requiredPermission)
    ? keys.some((k) => permissions[k])
    : permissions[keys[0]];

  if (!hasPermission) {
    return {
      error: NextResponse.json(
        { error: "Forbidden: Permission not granted by Academy Owner" },
        { status: 403 }
      ),
    };
  }

  return { session, permissions };
}
