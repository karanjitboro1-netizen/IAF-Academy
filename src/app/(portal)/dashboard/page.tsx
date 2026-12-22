import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { SUBJECT_LIST } from "@/lib/constants";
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

  const [setting, exams, completedAttempts] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { id: "default" } }),
    prisma.exam.findMany({
      where: { isPublished: true },
      include: {
        questions: { select: { id: true, sectionName: true } },
        attempts: {
          where: { userId: session.userId },
          orderBy: { startedAt: "desc" },
          select: { id: true, status: true, percentage: true },
        },
      },
      orderBy: [{ scheduledDate: "desc" }, { createdAt: "desc" }],
    }),
    prisma.testAttempt.findMany({
      where: { status: "COMPLETED", userId: session.userId },
      include: {
        exam: { select: { titleEn: true, titleHi: true } },
        answers: {
          include: { question: { select: { subject: true } } },
        },
      },
      orderBy: { submittedAt: "desc" },
    }),
  ]);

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
      questionCount: e.questions.length,
      sectionCount: new Set(e.questions.map((q) => q.sectionName)).size,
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

  const subjMap = new Map<string, { total: number; correct: number; incorrect: number }>();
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
