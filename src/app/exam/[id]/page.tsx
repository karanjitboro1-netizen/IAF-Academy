import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { safeParseOptions, type AnswerStatus, type LangMode } from "@/lib/constants";
import { CbtExamClient } from "@/components/cbt/CbtExamClient";

export const dynamic = "force-dynamic";

export default async function ExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const attempt = await prisma.testAttempt.findUnique({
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

  if (!attempt) {
    redirect("/tests");
  }

  if (attempt.status === "COMPLETED") {
    redirect(`/results/${attempt.id}`);
  }

  const remainingSeconds = Math.max(
    0,
    Math.floor((attempt.expiresAt.getTime() - Date.now()) / 1000)
  );

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

  const initialData = {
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
