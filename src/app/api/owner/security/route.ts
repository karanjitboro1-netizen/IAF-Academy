import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSecuritySettings, requireOwnerSession } from "@/lib/rbac";

export async function GET() {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const securitySetting = await getSecuritySettings();
  return NextResponse.json({ securitySetting });
}

export async function PATCH(request: Request) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  let body: {
    enforceContentProtection?: boolean;
    allowPauseResume?: boolean;
    maxLoginAttemptsPerMinute?: number;
    sessionMaxAgeHours?: number;
    allowMentorExamCreation?: boolean;
    requireOwnerApprovalToPublish?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const securitySetting = await prisma.securitySetting.upsert({
    where: { id: "default" },
    update: {
      ...(typeof body.enforceContentProtection === "boolean"
        ? { enforceContentProtection: body.enforceContentProtection }
        : {}),
      ...(typeof body.allowPauseResume === "boolean"
        ? { allowPauseResume: body.allowPauseResume }
        : {}),
      ...(typeof body.maxLoginAttemptsPerMinute === "number"
        ? {
            maxLoginAttemptsPerMinute: Math.max(
              3,
              Math.min(60, Math.round(body.maxLoginAttemptsPerMinute))
            ),
          }
        : {}),
      ...(typeof body.sessionMaxAgeHours === "number"
        ? {
            sessionMaxAgeHours: Math.max(
              1,
              Math.min(720, Math.round(body.sessionMaxAgeHours))
            ),
          }
        : {}),
      ...(typeof body.allowMentorExamCreation === "boolean"
        ? { allowMentorExamCreation: body.allowMentorExamCreation }
        : {}),
      ...(typeof body.requireOwnerApprovalToPublish === "boolean"
        ? { requireOwnerApprovalToPublish: body.requireOwnerApprovalToPublish }
        : {}),
    },
    create: { id: "default" },
  });

  return NextResponse.json({ ok: true, securitySetting });
}
