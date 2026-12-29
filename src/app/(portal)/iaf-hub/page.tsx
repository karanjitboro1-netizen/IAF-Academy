import { prisma } from "@/lib/db";
import { IafHubClient } from "@/components/iaf-hub/IafHubClient";

export const dynamic = "force-dynamic";

export default async function IafHubPage() {
  const [iafExam, iafOverviewItems] = await Promise.all([
    prisma.exam.findFirst({
      where: {
        isPublished: true,
        subjectFilter: "IAF_DEFENCE",
      },
      select: { id: true },
    }),

    prisma.iafOverviewItem.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
  ]);

  return (
    <IafHubClient
      iafExamId={iafExam?.id ?? null}
      initialIafKnowledgeItems={[]}
      initialIafOverviewItems={iafOverviewItems}
      initialIafCommands={[]}
      initialIafOperations={[]}
      initialIafRoadmapItems={[]}
    />
  );
}
