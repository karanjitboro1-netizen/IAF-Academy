import { prisma } from "@/lib/db";
import { TestsCatalogClient } from "@/components/tests/TestsCatalogClient";

export const dynamic = "force-dynamic";

export default async function TestsPage() {
  const exams = await prisma.exam.findMany({
    where: { isPublished: true },
    include: {
      questions: { select: { id: true } },
      attempts: {
        orderBy: { startedAt: "desc" },
        select: { id: true, status: true, percentage: true },
      },
    },
    orderBy: [{ type: "asc" }, { scheduledDate: "desc" }, { createdAt: "asc" }],
  });

  const payload = exams.map((e) => {
    const inProgress = e.attempts.find((a) => a.status === "IN_PROGRESS");
    const completed = e.attempts.filter((a) => a.status === "COMPLETED");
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
      questionCount: e.questions.length,
      inProgressAttemptId: inProgress?.id ?? null,
      attemptCount: completed.length,
      bestPercentage: best,
    };
  });

  return <TestsCatalogClient exams={payload} />;
}
