import { redirect } from "next/navigation";
import { computeSubjectMastery } from "@/lib/attempt-stats";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HistoryClient } from "@/components/history/HistoryClient";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const completedAttempts = await prisma.testAttempt.findMany({
    where: { status: "COMPLETED", userId: session.userId },
    select: {
      id: true,
      examId: true,
      submittedAt: true,
      timeSpentSeconds: true,
      totalQuestions: true,
      correctCount: true,
      incorrectCount: true,
      unattemptedCount: true,
      score: true,
      maxScore: true,
      percentage: true,
      sectionBreakdown: true,
      exam: {
        select: {
          titleEn: true,
          titleHi: true,
          type: true,
        },
      },
    },
    orderBy: { submittedAt: "desc" },
  });

  const totalTests = completedAttempts.length;
  const averagePercentage =
    totalTests > 0
      ? Number(
          (
            completedAttempts.reduce((acc, a) => acc + a.percentage, 0) /
            totalTests
          ).toFixed(1)
        )
      : 0;
  const bestPercentage =
    totalTests > 0
      ? Math.max(...completedAttempts.map((a) => a.percentage))
      : 0;

  const totalAttempted = completedAttempts.reduce(
    (acc, a) => acc + a.correctCount + a.incorrectCount,
    0
  );
  const totalCorrect = completedAttempts.reduce(
    (acc, a) => acc + a.correctCount,
    0
  );
  const overallAccuracy =
    totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;

  const subjectMastery = await computeSubjectMastery(completedAttempts);

  const history = completedAttempts.map((a) => ({
    id: a.id,
    examId: a.examId,
    titleEn: a.exam.titleEn,
    titleHi: a.exam.titleHi,
    type: a.exam.type,
    submittedAt: a.submittedAt ? a.submittedAt.toISOString() : null,
    timeSpentSeconds: a.timeSpentSeconds,
    totalQuestions: a.totalQuestions,
    correctCount: a.correctCount,
    incorrectCount: a.incorrectCount,
    unattemptedCount: a.unattemptedCount,
    score: a.score,
    maxScore: a.maxScore,
    percentage: a.percentage,
  }));

  return (
    <HistoryClient
      summary={{
        totalTests,
        averagePercentage,
        bestPercentage,
        overallAccuracy,
      }}
      subjectMastery={subjectMastery}
      history={history}
    />
  );
}
