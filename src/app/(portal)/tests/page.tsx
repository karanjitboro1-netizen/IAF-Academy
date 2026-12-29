import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TestsCatalogClient } from "@/components/tests/TestsCatalogClient";

export const dynamic = "force-dynamic";

export default async function TestsPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const exams = await prisma.exam.findMany({
    where: { isPublished: true },
    select: {
      id: true,
      titleEn: true,
      titleHi: true,
      descriptionEn: true,
      descriptionHi: true,
      type: true,
      subjectFilter: true,
      examTrack: true,
      difficulty: true,
      durationMinutes: true,
      marksPerCorrect: true,
      negativeMarks: true,
      scheduledDate: true,
      _count: { select: { questions: true } },
      attempts: {
        where: { userId: session.userId },
        orderBy: { startedAt: "desc" },
        select: { id: true, status: true, percentage: true },
      },
    },
    orderBy: [{ type: "asc" }, { scheduledDate: "desc" }, { createdAt: "desc" }],
  });

  const payload = exams.map((e) => {
    const latestAttempt = e.attempts[0];

const inProgress =
  latestAttempt?.status === "IN_PROGRESS" ? latestAttempt : null;

const completed = e.attempts.filter(
  (a) => a.status === "COMPLETED"
);
    const best =
      completed.length > 0
        ? Math.max(...completed.map((a) => a.percentage))
        : null;
    return {
      id: e.id,
      titleEn: e.titleEn,
      titleHi: e.titleHi,
      descriptionEn: e.descriptionEn,
      descriptionHi: e.descriptionHi,
      type: e.type,
      subjectFilter: e.subjectFilter,
      examTrack: e.examTrack,
      difficulty: e.difficulty,
      durationMinutes: e.durationMinutes,
      marksPerCorrect: e.marksPerCorrect,
      negativeMarks: e.negativeMarks,
      scheduledDate: e.scheduledDate,
      questionCount: e._count.questions,
      inProgressAttemptId: inProgress?.id ?? null,
      attemptCount: completed.length,
      bestPercentage: best,
    };
  });

  return <TestsCatalogClient exams={payload} />;
}
