import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuthenticated } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAuthenticated();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const tab = searchParams.get("tab");

  switch (tab) {
    case "COMMANDS": {
      const items = await prisma.iafCommand.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      });
      return NextResponse.json({ items });
    }
    case "FLEET": {
      const items = await prisma.iafKnowledgeItem.findMany({
        orderBy: [{ category: "asc" }, { nameEn: "asc" }],
        include: {
          photos: {
            orderBy: { sortOrder: "asc" },
            select: {
              id: true,
              imageUrl: true,
              sortOrder: true,
            },
          },
        },
      });
      return NextResponse.json({ items });
    }
    case "HISTORY": {
      const items = await prisma.iafOperation.findMany({
        where: {
          isActive: true,
          status: "PUBLISHED",
        },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      });
      return NextResponse.json({ items });
    }
    case "ROADMAP": {
      const items = await prisma.iafRoadmapItem.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      });
      return NextResponse.json({ items });
    }
    default:
      return NextResponse.json(
        { error: "Invalid section tab." },
        { status: 400 }
      );
  }
}
