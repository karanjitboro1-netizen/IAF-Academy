import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuthenticated } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuthenticated();
  if (auth.error) return auth.error;

  const [setting, publishedExamCount] = await Promise.all([
    prisma.siteSetting.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
      select: { catalogVersion: true, lastPublishedAt: true },
    }),
    prisma.exam.count({ where: { isPublished: true } }),
  ]);

  return NextResponse.json(
    {
      catalogVersion: setting.catalogVersion,
      lastPublishedAt: setting.lastPublishedAt,
      publishedExamCount,
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
      },
    }
  );
}
