import { redirect } from "next/navigation";
import { ensureCoreAccounts } from "@/lib/accounts";
import { getServerSession } from "@/lib/auth";
import { SUBJECT_LIST } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { getSecuritySettings } from "@/lib/rbac";
import {
  OwnerDashboardClient,
  type RoleAnalyticsSummary,
} from "@/components/owner/OwnerDashboardClient";

export const dynamic = "force-dynamic";

function summarizeAttempts(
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
): RoleAnalyticsSummary {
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

  const subjBuckets = new Map<
    string,
    { total: number; correct: number; attempted: number }
  >();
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
    subjectMastery: SUBJECT_LIST.map((s) => {
      const b = subjBuckets.get(s.code)!;
      return {
        subject: s.code,
        labelEn: s.labelEn,
        labelHi: s.labelHi,
        total: b.total,
        correct: b.correct,
        accuracy:
          b.attempted > 0 ? Math.round((b.correct / b.attempted) * 100) : 0,
      };
    }),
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
    questions,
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
    prisma.siteSetting.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    }),
    getSecuritySettings(),
    prisma.exam.findMany({
      include: { _count: { select: { questions: true, attempts: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.question.findMany({ select: { subject: true } }),
    prisma.testAttempt.findMany({
      include: {
        exam: { select: { titleEn: true, titleHi: true, type: true } },
        answers: {
          include: { question: { select: { subject: true } } },
        },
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
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  const bySubject: Record<string, number> = {};
  for (const q of questions) {
    bySubject[q.subject] = (bySubject[q.subject] || 0) + 1;
  }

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
      questionCounts={{ total: questions.length, bySubject }}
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
      initialPublicationRequests={publicationRequests.map((r) => {
        let previewQuestions: Array<{
          subject: string;
          topic: string;
          questionEn: string;
          questionHi: string;
          explanationEn: string;
          explanationImage: string | null;
        }> = [];
        try {
          const parsed = JSON.parse(r.payloadJson);
          if (Array.isArray(parsed?.questions)) {
            previewQuestions = parsed.questions
              .slice(0, 10)
              .map((q: Record<string, string | null>) => ({
                subject: q.subject || "",
                topic: q.topic || "",
                questionEn: q.questionEn || "",
                questionHi: q.questionHi || "",
                explanationEn: q.explanationEn || "",
                explanationImage: q.explanationImage || null,
              }));
          }
        } catch {}
        return {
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
          previewQuestions,
        };
      })}
      analytics={{
        overall: summarizeAttempts(allAttempts),
        cadet: summarizeAttempts(
          allAttempts.filter((a) => a.accountRole === "CADET")
        ),
        mentor: summarizeAttempts(
          allAttempts.filter((a) => a.accountRole === "MENTOR")
        ),
        owner: summarizeAttempts(
          allAttempts.filter((a) => a.accountRole === "OWNER")
        ),
      }}
    />
  );
}
