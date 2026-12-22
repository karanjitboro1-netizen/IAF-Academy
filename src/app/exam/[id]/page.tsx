import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { getSecuritySettings } from "@/lib/rbac";
import { prisma } from "@/lib/db";
import { safeParseOptions, type AnswerStatus, type LangMode } from "@/lib/constants";
import { CbtExamClient } from "@/components/cbt/CbtExamClient";

export const dynamic = "force-dynamic";

export default async function ExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const { id } = await params;

  let attempt = await prisma.testAttempt.findUnique({
    where: { id },
    include: {
      exam: {
        include: {
          questions: {
            include: { question: true },
            orderBy: { orderIndex: "asc" },
          },
        },
      },
      answers: true,
    },
  });

  if (!attempt || attempt.userId !== session.userId) {
    redirect("/tests");
  }

  if (attempt.status === "COMPLETED") {
    redirect(`/results/${attempt.id}`);
  }

  // Resume paused attempt smoothly when reopened by its owner
  if (attempt.isPaused) {
    const resumeSec = Math.max(
      1,
      attempt.remainingSeconds || attempt.exam.durationMinutes * 60
    );
    await prisma.$transaction([
      prisma.testAttempt.update({
        where: { id: attempt.id },
        data: {
          isPaused: false,
          pausedAt: null,
          expiresAt: new Date(Date.now() + resumeSec * 1000),
        },
      }),
      prisma.attemptPauseEvent.create({
        data: {
          attemptId: attempt.id,
          userId: session.userId,
          accountRole: session.role,
          action: "RESUME",
          questionIndex: attempt.currentQuestionIndex,
          remainingSeconds: resumeSec,
        },
      }),
    ]);
    const refreshed = await prisma.testAttempt.findUnique({
      where: { id: attempt.id },
      include: {
        exam: {
          include: {
            questions: {
              include: { question: true },
              orderBy: { orderIndex: "asc" },
            },
          },
        },
        answers: true,
      },
    });
    if (!refreshed) {
      redirect("/tests");
    }
    attempt = refreshed;
  }

  const security = await getSecuritySettings();

  const remainingSeconds = Math.max(
    0,
    Math.floor((attempt.expiresAt.getTime() - Date.now()) / 1000)
  );

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

  const initialData = {
    allowPauseResume: security.allowPauseResume || session.role === "OWNER",
    attempt: {
      id: attempt.id,
      examId: attempt.examId,
      candidateName: attempt.candidateName,
      status: attempt.status,
      preferredLang: (attempt.preferredLang as LangMode) || "en",
      remainingSeconds,
      currentQuestionIndex: attempt.currentQuestionIndex,
      totalQuestions: attempt.exam.questions.length,
    },
    exam: {
      id: attempt.exam.id,
      titleEn: attempt.exam.titleEn,
      titleHi: attempt.exam.titleHi,
      type: attempt.exam.type,
      examTrack: attempt.exam.examTrack,
      difficulty: attempt.exam.difficulty,
      durationMinutes: attempt.exam.durationMinutes,
      marksPerCorrect: attempt.exam.marksPerCorrect,
      negativeMarks: attempt.exam.negativeMarks,
    },
    questions: attempt.exam.questions.map((eq, index) => {
      const ans = answerMap.get(eq.questionId);
      return {
        index,
        questionId: eq.questionId,
        sectionName: eq.sectionName,
        subject: eq.question.subject,
        topic: eq.question.topic,
        difficulty: eq.question.difficulty,
        questionEn: eq.question.questionEn,
        questionHi: eq.question.questionHi,
        optionsEn: safeParseOptions(eq.question.optionsEn),
        optionsHi: safeParseOptions(eq.question.optionsHi),
        selectedOption: ans?.selectedOption ?? null,
        answerStatus: (ans?.status as AnswerStatus) || "NOT_VISITED",
        timeSpentSeconds: ans?.timeSpentSeconds ?? 0,
      };
    }),
  };

  return <CbtExamClient initialData={initialData} />;
}
