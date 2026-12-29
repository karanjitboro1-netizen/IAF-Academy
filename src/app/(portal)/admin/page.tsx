import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getServerSession } from "@/lib/auth";
import { getDefaultSiteSetting, getMentorPermissionsForUser } from "@/lib/accounts";
import { isCloudProductionRuntime } from "@/lib/exam-sync";
import { getSecuritySettings } from "@/lib/rbac";
import { prisma } from "@/lib/db";
import { safeParseOptions } from "@/lib/constants";
import { AdminClient } from "@/components/admin/AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getServerSession();
  if (!session || (session.role !== "MENTOR" && session.role !== "OWNER")) {
    redirect("/dashboard");
  }

  const isOwner = session.role === "OWNER";
  const [permissions, security] = await Promise.all([
    isOwner
      ? Promise.resolve({
          canCreateExams: true,
          canEditExams: true,
          canDeleteExams: true,
          canPublishExams: true,
          canManageQuestions: true,
          canViewCadetResults: true,
          canViewAnalytics: true,
          canTakeExams: true,
        })
      : getMentorPermissionsForUser(session.userId),
    getSecuritySettings(),
  ]);

  const canReadQuestions = isOwner || permissions.canManageQuestions;
  const canReadExams =
    isOwner ||
    permissions.canCreateExams ||
    permissions.canEditExams ||
    permissions.canPublishExams ||
    permissions.canDeleteExams;
  const canReadCadetStats = isOwner || permissions.canViewCadetResults;
  const initialTab = canReadQuestions ? "QUESTIONS" : "EXAMS";

  const [
    setting,
    questionCount,
    examCount,
    questions,
    exams,
    cadetAggregate,
    syncRequests,
  ] = await Promise.all([
    getDefaultSiteSetting(),
    canReadQuestions ? prisma.question.count() : Promise.resolve(0),
    canReadExams ? prisma.exam.count() : Promise.resolve(0),
    initialTab === "QUESTIONS" && canReadQuestions
      ? prisma.question.findMany({ orderBy: { createdAt: "desc" } })
      : Promise.resolve([]),
    initialTab === "EXAMS" && canReadExams
      ? prisma.exam.findMany({
          include: {
            questions: {
              select: { questionId: true },
              orderBy: { orderIndex: "asc" },
            },
            _count: { select: { questions: true, attempts: true } },
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    canReadCadetStats
      ? prisma.testAttempt.aggregate({
          where: { status: "COMPLETED", accountRole: "CADET" },
          _count: { _all: true },
          _avg: { percentage: true },
        })
      : Promise.resolve(null),
    initialTab === "EXAMS" && canReadExams
      ? prisma.examPublicationRequest.findMany({
          select: {
            id: true,
            packageId: true,
            sourceExamId: true,
            titleEn: true,
            titleHi: true,
            questionCount: true,
            status: true,
            publishedExamId: true,
            approvedBy: true,
            publishedAt: true,
            notifiedCount: true,
            errorMessage: true,
            retryCount: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
          take: 30,
        })
      : Promise.resolve([]),
  ]);

  const cadetStats = cadetAggregate
    ? {
        totalAttempts: cadetAggregate._count._all,
        avgPercentage:
          cadetAggregate._count._all > 0 && cadetAggregate._avg.percentage !== null
            ? Number(cadetAggregate._avg.percentage.toFixed(1))
            : 0,
      }
    : null;

  const headerStore = await headers();
  const isProductionRuntime = isCloudProductionRuntime(headerStore.get("host"));

  return (
    <AdminClient
      userRole={isOwner ? "OWNER" : "MENTOR"}
      isProductionRuntime={isProductionRuntime}
      permissions={permissions}
      allowMentorExamCreation={security.allowMentorExamCreation}
      requireOwnerApprovalToPublish={security.requireOwnerApprovalToPublish}
      initialSyncRequests={syncRequests.map((s) => ({
        ...s,
        publishedAt: s.publishedAt ? s.publishedAt.toISOString() : null,
        createdAt: s.createdAt.toISOString(),
      }))}
      initialSetting={{
        cadetName: setting?.cadetName || "Cadet",
        targetGoal:
          setting?.targetGoal || "Foundation (Class 6–12) → Indian Air Force",
        defaultLanguage: setting?.defaultLanguage || "en",
      }}
      initialQuestions={questions.map((q) => ({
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
        explanationImage: q.explanationImage,
      }))}
      initialExams={exams.map((e) => ({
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
        isPublished: e.isPublished,
        questionCount: e._count.questions,
        attemptCount: e._count.attempts,
        questionIds: e.questions.map((eq) => eq.questionId),
      }))}
      cadetStats={cadetStats}
      initialQuestionCount={questionCount}
      initialExamCount={examCount}
      initialIafKnowledgeItems={[]}
      initialIafOverviewItems={[]}
      initialIafCommands={[]}
      initialIafOperations={[]}
      initialIafRanks={[]}
      initialIafRoadmapItems={[]}
    />
  );
}

