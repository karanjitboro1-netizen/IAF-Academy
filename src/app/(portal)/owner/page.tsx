import { redirect } from "next/navigation";
import { ensureCoreAccounts, getDefaultSiteSetting } from "@/lib/accounts";
import { computeSubjectMastery } from "@/lib/attempt-stats";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSecuritySettings } from "@/lib/rbac";
import {
  OwnerDashboardClient,
  type RoleAnalyticsSummary,
} from "@/components/owner/OwnerDashboardClient";

export const dynamic = "force-dynamic";

async function summarizeAttempts(
  attempts: Array<{
    id: string;
    status: string;
    percentage: number;
    correctCount: number;
    incorrectCount: number;
    isPaused: boolean;
    pauseCount: number;
    sectionBreakdown: string | null;
  }>
): Promise<RoleAnalyticsSummary> {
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

  const subjectMastery = await computeSubjectMastery(completed);

  return {
    totalTests,
    averagePercentage,
    bestPercentage,
    overallAccuracy,
    inProgressCount: attempts.filter(
      (a) => a.status === "IN_PROGRESS" && !a.isPaused
    ).length,
    pausedCount: attempts.filter(
      (a) => a.status === "IN_PROGRESS" && a.isPaused
    ).length,
    totalPauseEvents: attempts.reduce((sum, a) => sum + a.pauseCount, 0),
    subjectMastery,
  };
}

export default async function OwnerPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "OWNER") {
    redirect(session.role === "MENTOR" ? "/mentor" : "/dashboard");
  }

  await ensureCoreAccounts();

  const [
    users,
    siteSetting,
    securitySetting,
    exams,
    questionGroups,
    allAttempts,
    pauseEvents,
    publicationRequests,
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
        mentorPermission: true,
      },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    }),
    getDefaultSiteSetting(),
    getSecuritySettings(),
    prisma.exam.findMany({
      include: { _count: { select: { questions: true, attempts: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.question.groupBy({
      by: ["subject"],
      _count: { _all: true },
    }),
    prisma.testAttempt.findMany({
      select: {
        id: true,
        examId: true,
        userId: true,
        accountRole: true,
        candidateName: true,
        status: true,
        isPaused: true,
        pauseCount: true,
        pausedAt: true,
        startedAt: true,
        submittedAt: true,
        timeSpentSeconds: true,
        remainingSeconds: true,
        totalQuestions: true,
        correctCount: true,
        incorrectCount: true,
        unattemptedCount: true,
        score: true,
        maxScore: true,
        percentage: true,
        sectionBreakdown: true,
        exam: { select: { titleEn: true, titleHi: true, type: true } },
      },
      orderBy: { startedAt: "desc" },
    }),
    prisma.attemptPauseEvent.findMany({
      include: {
        attempt: {
          select: {
            candidateName: true,
            exam: { select: { titleEn: true, titleHi: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 150,
    }),
    prisma.examPublicationRequest.findMany({
      select: {
        id: true,
        packageId: true,
        sourceExamId: true,
        sourceOrigin: true,
        submittedBy: true,
        submittedRole: true,
        titleEn: true,
        titleHi: true,
        examType: true,
        examTrack: true,
        difficulty: true,
        durationMinutes: true,
        questionCount: true,
        checksum: true,
        status: true,
        publishedExamId: true,
        approvedBy: true,
        approvedAt: true,
        publishedAt: true,
        notifiedCount: true,
        errorMessage: true,
        retryCount: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  let totalQuestionsCount = 0;
  const bySubject: Record<string, number> = {};
  for (const g of questionGroups) {
    bySubject[g.subject] = g._count._all;
    totalQuestionsCount += g._count._all;
  }

  const [overallAnalytics, cadetAnalytics, mentorAnalytics, ownerAnalytics] =
    await Promise.all([
      summarizeAttempts(allAttempts),
      summarizeAttempts(allAttempts.filter((a) => a.accountRole === "CADET")),
      summarizeAttempts(allAttempts.filter((a) => a.accountRole === "MENTOR")),
      summarizeAttempts(allAttempts.filter((a) => a.accountRole === "OWNER")),
    ]);

  return (
    <OwnerDashboardClient
      ownerName={session.displayName}
      initialUsers={users.map((u) => ({
        id: u.id,
        username: u.username,
        role: u.role,
        displayName: u.displayName,
        isActive: u.isActive,
        isProtected: u.isProtected,
        lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
        createdAt: u.createdAt.toISOString(),
        mentorPermission: u.mentorPermission
          ? {
              canCreateExams: u.mentorPermission.canCreateExams,
              canEditExams: u.mentorPermission.canEditExams,
              canDeleteExams: u.mentorPermission.canDeleteExams,
              canPublishExams: u.mentorPermission.canPublishExams,
              canManageQuestions: u.mentorPermission.canManageQuestions,
              canViewCadetResults: u.mentorPermission.canViewCadetResults,
              canViewAnalytics: u.mentorPermission.canViewAnalytics,
              canTakeExams: u.mentorPermission.canTakeExams,
            }
          : null,
      }))}
      initialSiteSetting={{
        cadetName: siteSetting.cadetName,
        targetGoal: siteSetting.targetGoal,
        welcomeMessageEn: siteSetting.welcomeMessageEn,
        welcomeMessageHi: siteSetting.welcomeMessageHi,
        defaultLanguage: siteSetting.defaultLanguage,
      }}
      initialSecuritySetting={{
        enforceContentProtection: securitySetting.enforceContentProtection,
        allowPauseResume: securitySetting.allowPauseResume,
        maxLoginAttemptsPerMinute: securitySetting.maxLoginAttemptsPerMinute,
        sessionMaxAgeHours: securitySetting.sessionMaxAgeHours,
        allowMentorExamCreation: securitySetting.allowMentorExamCreation,
        requireOwnerApprovalToPublish:
          securitySetting.requireOwnerApprovalToPublish,
      }}
      initialExams={exams.map((e) => ({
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
      }))}
      questionCounts={{ total: totalQuestionsCount, bySubject }}
      initialAttempts={allAttempts.map((a) => ({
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
        pausedAt: a.pausedAt ? a.pausedAt.toISOString() : null,
        startedAt: a.startedAt.toISOString(),
        submittedAt: a.submittedAt ? a.submittedAt.toISOString() : null,
        timeSpentSeconds: a.timeSpentSeconds,
        remainingSeconds: a.remainingSeconds,
        totalQuestions: a.totalQuestions,
        correctCount: a.correctCount,
        incorrectCount: a.incorrectCount,
        unattemptedCount: a.unattemptedCount,
        score: a.score,
        maxScore: a.maxScore,
        percentage: a.percentage,
      }))}
      initialPauseHistory={pauseEvents.map((ev) => ({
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
        createdAt: ev.createdAt.toISOString(),
      }))}
      initialPublicationRequests={publicationRequests.map((r) => ({
        id: r.id,
        packageId: r.packageId,
        sourceExamId: r.sourceExamId,
        sourceOrigin: r.sourceOrigin,
        submittedBy: r.submittedBy,
        submittedRole: r.submittedRole,
        titleEn: r.titleEn,
        titleHi: r.titleHi,
        examType: r.examType,
        examTrack: r.examTrack,
        difficulty: r.difficulty,
        durationMinutes: r.durationMinutes,
        questionCount: r.questionCount,
        checksum: r.checksum,
        status: r.status,
        publishedExamId: r.publishedExamId,
        approvedBy: r.approvedBy,
        approvedAt: r.approvedAt ? r.approvedAt.toISOString() : null,
        publishedAt: r.publishedAt ? r.publishedAt.toISOString() : null,
        notifiedCount: r.notifiedCount,
        errorMessage: r.errorMessage,
        retryCount: r.retryCount,
        createdAt: r.createdAt.toISOString(),
      }))}
      analytics={{
        overall: overallAnalytics,
        cadet: cadetAnalytics,
        mentor: mentorAnalytics,
        owner: ownerAnalytics,
      }}
    />
  );
}
