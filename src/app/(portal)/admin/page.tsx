import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { safeParseOptions } from "@/lib/constants";
import { AdminClient } from "@/components/admin/AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getServerSession();
  if (!session || session.role !== "MENTOR") {
    redirect("/dashboard");
  }

  const [setting, questions, exams, completedAttempts] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { id: "default" } }),
    prisma.question.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.exam.findMany({
      include: { _count: { select: { questions: true, attempts: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.testAttempt.findMany({
      where: { status: "COMPLETED" },
      select: { percentage: true },
    }),
  ]);

  const totalAttempts = completedAttempts.length;
  const avgPercentage =
    totalAttempts > 0
      ? Number(
          (
            completedAttempts.reduce((acc, a) => acc + a.percentage, 0) /
            totalAttempts
          ).toFixed(1)
        )
      : 0;

  return (
    <AdminClient
      initialSetting={{
        cadetName: setting?.cadetName || "Cadet",
        targetGoal:
          setting?.targetGoal || "Foundation (Class 6–9) → Indian Air Force",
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
      }))}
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
      cadetStats={{ totalAttempts, avgPercentage }}
    />
  );
}
