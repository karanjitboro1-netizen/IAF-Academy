import { prisma } from "@/lib/db";
import { IafHubClient } from "@/components/iaf-hub/IafHubClient";

export const dynamic = "force-dynamic";

export default async function IafHubPage() {
  const iafExam = await prisma.exam.findFirst({
    where: {
      isPublished: true,
      subjectFilter: "IAF_DEFENCE",
    },
    select: { id: true },
  });

  return <IafHubClient iafExamId={iafExam?.id ?? null} />;
}
