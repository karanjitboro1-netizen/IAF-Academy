import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { SUBJECT_LIST } from "@/lib/constants";

function calculateDailyStreak(dates: Date[]): number {
  if (dates.length === 0) return 0;
  const uniqueDays = Array.from(
    new Set(dates.map((d) => d.toISOString().slice(0, 10)))
  ).sort((a, b) => (a > b ? -1 : 1));

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  if (uniqueDays[0] !== todayStr && uniqueDays[0] !== yesterdayStr) {
    return 0;
  }

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(uniqueDays[i - 1]);
    const curr = new Date(uniqueDays[i]);
    const diffDays = Math.round(
      (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays === 1) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export async function GET(request: Request) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope");
  const filterRole = searchParams.get("role");
  const filterUserId = searchParams.get("userId");

  // Strict personal history isolation for Cadet & Mentor; only OWNER may query across users
  let whereClause: Record<string, unknown> = {
    status: "COMPLETED",
    userId: session.userId,
  };

  if (session.role === "OWNER") {
    if (filterUserId) {
      whereClause = { status: "COMPLETED", userId: filterUserId };
    } else if (filterRole && ["OWNER", "CADET", "MENTOR"].includes(filterRole)) {
      whereClause = { status: "COMPLETED", accountRole: filterRole };
    } else if (scope === "ALL") {
      whereClause = { status: "COMPLETED" };
    }
  }

  const completedAttempts = await prisma.testAttempt.findMany({
    where: whereClause,
    include: {
      exam: {
        select: {
          id: true,
          titleEn: true,
          titleHi: true,
          type: true,
          subjectFilter: true,
          examTrack: true,
          difficulty: true,
          durationMinutes: true,
        },
      },
      answers: {
        include: {
          question: {
            select: { subject: true },
          },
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

  const totalQuestionsAnswered = completedAttempts.reduce(
    (acc, a) => acc + a.correctCount + a.incorrectCount,
    0
  );
  const totalCorrect = completedAttempts.reduce(
    (acc, a) => acc + a.correctCount,
    0
  );
  const overallAccuracy =
    totalQuestionsAnswered > 0
      ? Math.round((totalCorrect / totalQuestionsAnswered) * 100)
      : 0;

  const streakDays = calculateDailyStreak(
    completedAttempts
      .map((a) => a.submittedAt || a.startedAt)
      .filter(Boolean)
  );

  // Subject-wise cumulative mastery
  const subjStats = new Map<
    string,
    { correct: number; incorrect: number; unattempted: number; total: number }
  >();
  for (const s of SUBJECT_LIST) {
    subjStats.set(s.code, {
      correct: 0,
      incorrect: 0,
      unattempted: 0,
      total: 0,
    });
  }

  for (const attempt of completedAttempts) {
    for (const ans of attempt.answers) {
      const bucket = subjStats.get(ans.question.subject);
      if (!bucket) continue;
      bucket.total += 1;
      if (ans.selectedOption === null) {
        bucket.unattempted += 1;
      } else if (ans.isCorrect) {
        bucket.correct += 1;
      } else {
        bucket.incorrect += 1;
      }
    }
  }

  const subjectMastery = SUBJECT_LIST.map((s) => {
    const b = subjStats.get(s.code)!;
    const attempted = b.correct + b.incorrect;
    return {
      subject: s.code,
      labelEn: s.labelEn,
      labelHi: s.labelHi,
      total: b.total,
      correct: b.correct,
      incorrect: b.incorrect,
      accuracy: attempted > 0 ? Math.round((b.correct / attempted) * 100) : 0,
    };
  });

  const history = completedAttempts.map((a) => ({
    id: a.id,
    examId: a.examId,
    userId: a.userId,
    accountRole: a.accountRole,
    candidateName: a.candidateName,
    titleEn: a.exam.titleEn,
    titleHi: a.exam.titleHi,
    type: a.exam.type,
    examTrack: a.exam.examTrack,
    difficulty: a.exam.difficulty,
    submittedAt: a.submittedAt,
    timeSpentSeconds: a.timeSpentSeconds,
    pauseCount: a.pauseCount,
    totalQuestions: a.totalQuestions,
    correctCount: a.correctCount,
    incorrectCount: a.incorrectCount,
    unattemptedCount: a.unattemptedCount,
    score: a.score,
    maxScore: a.maxScore,
    percentage: a.percentage,
  }));

  return NextResponse.json({
    summary: {
      totalTests,
      averagePercentage,
      bestPercentage,
      overallAccuracy,
      totalCorrect,
      totalQuestionsAnswered,
      streakDays,
    },
    subjectMastery,
    history,
  });
}
