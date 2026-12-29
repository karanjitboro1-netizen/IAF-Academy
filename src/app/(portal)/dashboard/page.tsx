import { redirect } from "next/navigation";
import { getDefaultSiteSetting } from "@/lib/accounts";
import { computeSubjectMastery } from "@/lib/attempt-stats";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

function calcStreak(dates: Date[]): number {
  if (dates.length === 0) return 0;
  const days = Array.from(
    new Set(dates.map((d) => d.toISOString().slice(0, 10)))
  ).sort((a, b) => (a > b ? -1 : 1));
  const today = new Date().toISOString().slice(0, 10);
  const yest = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  if (days[0] !== today && days[0] !== yest) return 0;
  let streak = 1;
  for (let i = 1; i < days.length; i++) {
    const diff = Math.round(
      (new Date(days[i - 1]).getTime() - new Date(days[i]).getTime()) / 86_400_000
    );
    if (diff === 1) streak += 1;
    else break;
  }
  return streak;
}

export default async function DashboardPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const [setting, exams, sectionGroups, completedAttempts] = await Promise.all([
    getDefaultSiteSetting(),
    prisma.exam.findMany({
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
      orderBy: [{ scheduledDate: "desc" }, { createdAt: "desc" }],
    }),
    prisma.examQuestion.groupBy({
      by: ["examId", "sectionName"],
    }),
    prisma.testAttempt.findMany({
      where: { status: "COMPLETED", userId: session.userId },
      select: {
        id: true,
        startedAt: true,
        submittedAt: true,
        correctCount: true,
        incorrectCount: true,
        score: true,
        maxScore: true,
        percentage: true,
        sectionBreakdown: true,
        exam: { select: { titleEn: true, titleHi: true } },
      },
      orderBy: { submittedAt: "desc" },
    }),
  ]);

  const sectionCountByExam = new Map<string, number>();
  for (const g of sectionGroups) {
    sectionCountByExam.set(g.examId, (sectionCountByExam.get(g.examId) || 0) + 1);
  }

  const examItems = exams.map((e) => {
    const latestAttempt = e.attempts[0];
    const inProgress =
      latestAttempt?.status === "IN_PROGRESS" ? latestAttempt : null;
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
      questionCount: e._count.questions,
      sectionCount: sectionCountByExam.get(e.id) || 0,
      inProgressAttemptId: inProgress?.id ?? null,
      attemptCount: completed.length,
      bestPercentage: best,
    };
  });

  const totalTests = completedAttempts.length;
  const averagePercentage =
    totalTests > 0
      ? Number(
          (
            completedAttempts.reduce((s, a) => s + a.percentage, 0) / totalTests
          ).toFixed(1)
        )
      : 0;
  const bestPercentage =
    totalTests > 0
      ? Math.max(...completedAttempts.map((a) => a.percentage))
      : 0;
  const totalAttemptedQs = completedAttempts.reduce(
    (s, a) => s + a.correctCount + a.incorrectCount,
    0
  );
  const totalCorrect = completedAttempts.reduce(
    (s, a) => s + a.correctCount,
    0
  );
  const overallAccuracy =
    totalAttemptedQs > 0
      ? Math.round((totalCorrect / totalAttemptedQs) * 100)
      : 0;

  const subjectMastery = await computeSubjectMastery(completedAttempts);

  const recentHistory = completedAttempts.slice(0, 5).map((a) => ({
    id: a.id,
    titleEn: a.exam.titleEn,
    titleHi: a.exam.titleHi,
    score: a.score,
    maxScore: a.maxScore,
    percentage: a.percentage,
    submittedAt: a.submittedAt ? a.submittedAt.toISOString() : null,
  }));

  return (
    <DashboardClient
      cadetName={setting?.cadetName || "Cadet"}
      targetGoal={
        setting?.targetGoal || "Foundation (Class 6–12) → Indian Air Force"
      }
      welcomeMessageEn={
        setting?.welcomeMessageEn ||
        "Stay consistent with your daily MCQ drills and Sunday Full-Length Mocks to build your foundation for the Indian Air Force."
      }
      welcomeMessageHi={
        setting?.welcomeMessageHi ||
        "भारतीय वायु सेना की मजबूत नींव बनाने के लिए रोज़ाना अभ्यास सेट और रविवार पूर्ण-लंबाई मॉक टेस्ट हल करें।"
      }
      exams={examItems}
      summary={{
        totalTests,
        averagePercentage,
        bestPercentage,
        overallAccuracy,
        streakDays: calcStreak(
          completedAttempts.map((a) => a.submittedAt || a.startedAt)
        ),
      }}
      subjectMastery={subjectMastery}
      recentHistory={recentHistory}
    />
  );
}
