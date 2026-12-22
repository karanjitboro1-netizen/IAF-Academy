import { prisma } from "@/lib/db";
import { IafHubClient } from "@/components/iaf-hub/IafHubClient";

export const dynamic = "force-dynamic";

export default async function IafHubPage() {
  const [iafExam, iafKnowledgeItems, iafOverviewItems, iafCommands, iafOperations] = await Promise.all([
    prisma.exam.findFirst({
      where: {
        isPublished: true,
        subjectFilter: "IAF_DEFENCE",
      },
      select: { id: true },
    }),

    prisma.iafKnowledgeItem.findMany({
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
    }),

    prisma.iafOverviewItem.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),

    prisma.iafCommand.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),

    prisma.iafOperation.findMany({
      where: {
        isActive: true,
        status: "PUBLISHED",
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
  ]);

  return (
    <IafHubClient
      iafExamId={iafExam?.id ?? null}
      initialIafKnowledgeItems={iafKnowledgeItems}
      initialIafOverviewItems={iafOverviewItems}
      initialIafCommands={iafCommands}
      initialIafOperations={iafOperations}
    />
  );
}

