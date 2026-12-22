import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { getMentorPermissionsForUser } from "@/lib/accounts";
import { getSecuritySettings } from "@/lib/rbac";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const [setting, securitySetting, permissions] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { id: "default" } }),
    getSecuritySettings(),
    session.role === "MENTOR"
      ? getMentorPermissionsForUser(session.userId)
      : Promise.resolve(null),
  ]);

  return NextResponse.json({
    authenticated: true,
    session,
    setting,
    securitySetting,
    permissions,
  });
}
