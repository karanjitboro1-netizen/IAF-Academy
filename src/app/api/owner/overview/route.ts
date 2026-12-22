import { NextResponse } from "next/server";
import { ensureCoreAccounts } from "@/lib/accounts";
import { SUBJECT_LIST, safeParseOptions } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { requireOwnerSession } from "@/lib/rbac";

function summarizeRoleAttempts(
  attempts: Array<{
    status: string;
    percentage: number;
    correctCount: number;
    incorrectCount: number;
    isPaused: boolean;
    pauseCount: number;
    answers: Array<{
      selectedOption: number | null;
      isCorrect: boolean | null;
      question: { subject: string };
    }>;
  }>
) {
  const completed = attempts.filter((a) => a.status === "COMPLETED");
  const totalTests = completed.length;
  const averagePercentage =
    totalTests > 0
      ? Number(
          (
            completed.reduce((sum, a) => sum + a.percentage, 0) / totalTests
          ).toFixed(1)
        )
      : 0;
  const bestPercentage =
    totalTests > 0 ? Math.max(...completed.map((a) => a.percentage)) : 0;
  const answeredCount = completed.reduce(
    (sum, a) => sum + a.correctCount + a.incorrectCount,
    0
  );
  const correctCount = completed.reduce((sum, a) => sum + a.correctCount, 0);
  const overallAccuracy =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
  const inProgressCount = attempts.filter(
    (a) => a.status === "IN_PROGRESS" && !a.isPaused
  ).length;
  const pausedCount = attempts.filter(
    (a) => a.status === "IN_PROGRESS" && a.isPaused
  ).length;
  const totalPauseEvents = attempts.reduce((sum, a) => sum + a.pauseCount, 0);

  const subjBuckets = new Map<string, { total: number; correct: number; attempted: number }>();
  for (const s of SUBJECT_LIST) {
    subjBuckets.set(s.code, { total: 0, correct: 0, attempted: 0 });
  }
  for (const att of completed) {
    for (const ans of att.answers) {
      const b = subjBuckets.get(ans.question.subject);
      if (!b) continue;
      b.total++;
      if (ans.selectedOption !== null) {
        b.attempted++;
        if (ans.isCorrect) b.correct++;
      }
    }
  }
  const subjectMastery = SUBJECT_LIST.map((s) => {
    const b = subjBuckets.get(s.code)!;
    return {
      subject: s.code,
      labelEn: s.labelEn,
      labelHi: s.labelHi,
      total: b.total,
      correct: b.correct,
      accuracy: b.attempted > 0 ? Math.round((b.correct / b.attempted) * 100) : 0,
    };
  });

  return {
    totalTests,
    averagePercentage,
    bestPercentage,
    overallAccuracy,
    inProgressCount,
    pausedCount,
    totalPauseEvents,
    subjectMastery,
  };
}

export async function GET(request: Request) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  await ensureCoreAccounts();

  const { searchParams } = new URL(request.url);
  const roleFilter = searchParams.get("role");

  const [
    users,
    siteSetting,
    securitySetting,
    exams,
    questions,
    allAttempts,
    pauseEvents,
  ] = await Promise.all([
    prisma.userAccount.findMany({
      select: {
        id: true,
        username: true,
        role: true,
        displayName: true,
        isActive: true,
        isProtected: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        mentorPermission: true,
      },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    }),
    prisma.siteSetting.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    }),
    prisma.securitySetting.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    }),
    prisma.exam.findMany({
      include: { _count: { select: { questions: true, attempts: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.question.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.testAttempt.findMany({
      include: {
        exam: {
          select: {
            id: true,
            titleEn: true,
            titleHi: true,
            type: true,
            durationMinutes: true,
          },
        },
        answers: {
          include: {
            question: { select: { subject: true } },
          },
        },
      },
      orderBy: { startedAt: "desc" },
    }),
    prisma.attemptPauseEvent.findMany({
      include: {
        attempt: {
          select: {
            id: true,
            candidateName: true,
            exam: { select: { titleEn: true, titleHi: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 150,
    }),
  ]);

  const cadetAttempts = allAttempts.filter((a) => a.accountRole === "CADET");
  const mentorAttempts = allAttempts.filter((a) => a.accountRole === "MENTOR");
  const ownerAttempts = allAttempts.filter((a) => a.accountRole === "OWNER");

  const filteredAttempts =
    roleFilter && ["OWNER", "CADET", "MENTOR"].includes(roleFilter)
      ? allAttempts.filter((a) => a.accountRole === roleFilter)
      : allAttempts;

  return NextResponse.json({
    users,
    siteSetting,
    securitySetting,
    exams: exams.map((e) => ({
      id: e.id,
      titleEn: e.titleEn,
      titleHi: e.titleHi,
      type: e.type,
      examTrack: e.examTrack,
      difficulty: e.difficulty,
      durationMinutes: e.durationMinutes,
      marksPerCorrect: e.marksPerCorrect,
      negativeMarks: e.negativeMarks,
      scheduledDate: e.scheduledDate,
      isPublished: e.isPublished,
      questionCount: e._count.questions,
      attemptCount: e._count.attempts,
    })),
    questions: questions.map((q) => ({
      id: q.id,
      subject: q.subject,
      topic: q.topic,
      difficulty: q.difficulty,
      examTrack: q.examTrack,
      questionEn: q.questionEn,
      questionHi: q.questionHi,
      optionsEn: safeParseOptions(q.optionsEn),
      optionsHi: safeParseOptions(q.optionsHi),
      correctOption: q.correctOption,
      explanationEn: q.explanationEn,
      explanationHi: q.explanationHi,
    })),
    attempts: filteredAttempts.map((a) => ({
      id: a.id,
      examId: a.examId,
      examTitleEn: a.exam.titleEn,
      examTitleHi: a.exam.titleHi,
      examType: a.exam.type,
      userId: a.userId,
      accountRole: a.accountRole,
      candidateName: a.candidateName,
      status: a.status,
      isPaused: a.isPaused,
      pauseCount: a.pauseCount,
      pausedAt: a.pausedAt,
      startedAt: a.startedAt,
      submittedAt: a.submittedAt,
      timeSpentSeconds: a.timeSpentSeconds,
      remainingSeconds: a.remainingSeconds,
      totalQuestions: a.totalQuestions,
      correctCount: a.correctCount,
      incorrectCount: a.incorrectCount,
      unattemptedCount: a.unattemptedCount,
      score: a.score,
      maxScore: a.maxScore,
      percentage: a.percentage,
    })),
    pauseHistory: pauseEvents.map((ev) => ({
      id: ev.id,
      attemptId: ev.attemptId,
      userId: ev.userId,
      accountRole: ev.accountRole,
      candidateName: ev.attempt.candidateName,
      examTitleEn: ev.attempt.exam.titleEn,
      examTitleHi: ev.attempt.exam.titleHi,
      action: ev.action,
      questionIndex: ev.questionIndex,
      remainingSeconds: ev.remainingSeconds,
      createdAt: ev.createdAt,
    })),
    analytics: {
      overall: summarizeRoleAttempts(allAttempts),
      cadet: summarizeRoleAttempts(cadetAttempts),
      mentor: summarizeRoleAttempts(mentorAttempts),
      owner: summarizeRoleAttempts(ownerAttempts),
    },
  });
}
