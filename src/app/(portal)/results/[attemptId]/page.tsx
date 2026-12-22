import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { safeParseOptions } from "@/lib/constants";
import type { SectionSummary } from "@/lib/evaluator";
import { ResultsClient } from "@/components/results/ResultsClient";

export const dynamic = "force-dynamic";

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const { attemptId } = await params;

  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId },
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

  if (attempt.userId !== session.userId && session.role !== "OWNER") {
    redirect("/tests");
  }

  if (attempt.status === "IN_PROGRESS") {
    redirect(`/exam/${attempt.id}`);
  }

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

  let sectionBreakdown: SectionSummary[] = [];
  if (attempt.sectionBreakdown) {
    try {
      sectionBreakdown = JSON.parse(attempt.sectionBreakdown);
    } catch {
      sectionBreakdown = [];
    }
  }

  const questions = attempt.exam.questions.map((eq, index) => {
    const ans = answerMap.get(eq.questionId);
    return {
      index,
      questionId: eq.questionId,
      subject: eq.question.subject,
      topic: eq.question.topic,
      difficulty: eq.question.difficulty,
      questionEn: eq.question.questionEn,
      questionHi: eq.question.questionHi,
      optionsEn: safeParseOptions(eq.question.optionsEn),
      optionsHi: safeParseOptions(eq.question.optionsHi),
      selectedOption: ans?.selectedOption ?? null,
      correctOption: eq.question.correctOption,
      isCorrect: ans?.isCorrect ?? null,
      explanationEn: eq.question.explanationEn,
      explanationHi: eq.question.explanationHi,
      explanationImage: eq.question.explanationImage,
      timeSpentSeconds: ans?.timeSpentSeconds ?? 0,
    };
  });

  return (
    <ResultsClient
      attempt={{
        id: attempt.id,
        examId: attempt.examId,
        candidateName: attempt.candidateName,
        submittedAt: attempt.submittedAt
          ? attempt.submittedAt.toISOString()
          : null,
        timeSpentSeconds: attempt.timeSpentSeconds,
        totalQuestions: attempt.totalQuestions,
        correctCount: attempt.correctCount,
        incorrectCount: attempt.incorrectCount,
        unattemptedCount: attempt.unattemptedCount,
        score: attempt.score,
        maxScore: attempt.maxScore,
        percentage: attempt.percentage,
        sectionBreakdown,
      }}
      exam={{
        id: attempt.exam.id,
        titleEn: attempt.exam.titleEn,
        titleHi: attempt.exam.titleHi,
        marksPerCorrect: attempt.exam.marksPerCorrect,
        negativeMarks: attempt.exam.negativeMarks,
      }}
      questions={questions}
    />
  );
}
