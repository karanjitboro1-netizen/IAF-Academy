import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { SUBJECT_LIST } from "@/lib/constants";
import { HistoryClient } from "@/components/history/HistoryClient";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const completedAttempts = await prisma.testAttempt.findMany({
    where: { status: "COMPLETED", userId: session.userId },
    include: {
      exam: {
        select: {
          titleEn: true,
          titleHi: true,
          type: true,
        },
      },
      answers: {
        include: {
          question: { select: { subject: true } },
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

  const subjMap = new Map<
    string,
    { total: number; correct: number; incorrect: number }
  >();
  for (const s of SUBJECT_LIST) {
    subjMap.set(s.code, { total: 0, correct: 0, incorrect: 0 });
  }
  for (const att of completedAttempts) {
    for (const ans of att.answers) {
      const b = subjMap.get(ans.question.subject);
      if (!b) continue;
      b.total += 1;
      if (ans.selectedOption !== null) {
        if (ans.isCorrect) b.correct += 1;
        else b.incorrect += 1;
      }
    }
  }

  const subjectMastery = SUBJECT_LIST.map((s) => {
    const b = subjMap.get(s.code)!;
    const attempted = b.correct + b.incorrect;
    return {
      subject: s.code,
      labelEn: s.labelEn,
      labelHi: s.labelHi,
      total: b.total,
      correct: b.correct,
      accuracy: attempted > 0 ? Math.round((b.correct / attempted) * 100) : 0,
    };
  });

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
