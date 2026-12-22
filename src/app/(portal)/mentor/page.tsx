import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { getMentorPermissionsForUser } from "@/lib/accounts";
import { getSecuritySettings } from "@/lib/rbac";
import { prisma } from "@/lib/db";
import { MentorDashboardClient } from "@/components/mentor/MentorDashboardClient";

export const dynamic = "force-dynamic";

export default async function MentorDashboardPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role === "CADET") {
    redirect("/dashboard");
  }

  const [permissions, security, personalCompleted, publishedExamsCount] =
    await Promise.all([
      session.role === "OWNER"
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
      prisma.testAttempt.findMany({
        where: { status: "COMPLETED", userId: session.userId },
        include: {
          exam: { select: { titleEn: true, titleHi: true } },
        },
        orderBy: { submittedAt: "desc" },
      }),
      prisma.exam.count({ where: { isPublished: true } }),
    ]);

  const totalTests = personalCompleted.length;
  const averagePercentage =
    totalTests > 0
      ? Number(
          (
            personalCompleted.reduce((s, a) => s + a.percentage, 0) / totalTests
          ).toFixed(1)
        )
      : 0;
  const bestPercentage =
    totalTests > 0
      ? Math.max(...personalCompleted.map((a) => a.percentage))
      : 0;
  const answeredCount = personalCompleted.reduce(
    (s, a) => s + a.correctCount + a.incorrectCount,
    0
  );
  const correctCount = personalCompleted.reduce((s, a) => s + a.correctCount, 0);
  const overallAccuracy =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  return (
    <MentorDashboardClient
      mentorName={session.displayName}
      permissions={permissions}
      allowMentorExamCreation={security.allowMentorExamCreation}
      requireOwnerApprovalToPublish={security.requireOwnerApprovalToPublish}
      personalStats={{
        totalTests,
        averagePercentage,
        bestPercentage,
        overallAccuracy,
      }}
      recentPersonalAttempts={personalCompleted.slice(0, 8).map((a) => ({
        id: a.id,
        titleEn: a.exam.titleEn,
        titleHi: a.exam.titleHi,
        score: a.score,
        maxScore: a.maxScore,
        percentage: a.percentage,
        submittedAt: a.submittedAt ? a.submittedAt.toISOString() : null,
      }))}
      publishedExamsCount={publishedExamsCount}
    />
  );
}
