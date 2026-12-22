import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { evaluateAttempt } from "@/lib/evaluator";
import { requireAuthenticated } from "@/lib/rbac";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticated();
  if (auth.error) return auth.error;
  const { session } = auth;

  const { id } = await context.params;
  let body: {
    answers?: Array<{
      questionId: string;
      selectedOption: number | null;
      status: string;
      timeSpentSeconds?: number;
    }>;
  } = {};

  try {
    body = await request.json();
  } catch {
    // Allow empty body submission
  }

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
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }

  if (attempt.userId !== session.userId) {
    return NextResponse.json(
      { error: "Forbidden: Cannot submit another user's attempt" },
      { status: 403 }
    );
  }

  if (attempt.status === "COMPLETED") {
    return NextResponse.json({ ok: true, attemptId: attempt.id, alreadySubmitted: true });
  }

  // Merge any final client answer snapshot before evaluating
  const incomingMap = new Map(
    (body.answers || []).map((a) => [a.questionId, a])
  );
  const existingMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

  const itemsToEval = attempt.exam.questions.map((eq) => {
    const incoming = incomingMap.get(eq.questionId);
    const existing = existingMap.get(eq.questionId);
    const selectedOption =
      incoming !== undefined
        ? incoming.selectedOption
        : existing?.selectedOption ?? null;
    return {
      questionId: eq.questionId,
      subject: eq.question.subject,
      sectionName: eq.sectionName,
      correctOption: eq.question.correctOption,
      selectedOption,
      status: incoming?.status ?? existing?.status ?? "NOT_VISITED",
      timeSpentSeconds:
        incoming?.timeSpentSeconds ?? existing?.timeSpentSeconds ?? 0,
    };
  });

  const evalResult = evaluateAttempt(
    itemsToEval,
    attempt.exam.marksPerCorrect,
    attempt.exam.negativeMarks
  );

  const totalAllowedSec = attempt.exam.durationMinutes * 60;
  const elapsedSeconds = Math.min(
    totalAllowedSec,
    Math.max(1, Math.round((Date.now() - attempt.startedAt.getTime()) / 1000))
  );

  await prisma.$transaction(async (tx) => {
    for (let i = 0; i < itemsToEval.length; i++) {
      const item = itemsToEval[i];
      const res = evalResult.itemResults[i];
      await tx.attemptAnswer.upsert({
        where: {
          attemptId_questionId: {
            attemptId: id,
            questionId: item.questionId,
          },
        },
        update: {
          selectedOption: item.selectedOption,
          status: item.status,
          isCorrect: res.isCorrect,
          timeSpentSeconds: item.timeSpentSeconds,
        },
        create: {
          attemptId: id,
          questionId: item.questionId,
          selectedOption: item.selectedOption,
          status: item.status,
          isCorrect: res.isCorrect,
          timeSpentSeconds: item.timeSpentSeconds,
        },
      });
    }

    await tx.testAttempt.update({
      where: { id },
      data: {
        status: "COMPLETED",
        isPaused: false,
        pausedAt: null,
        submittedAt: new Date(),
        timeSpentSeconds: elapsedSeconds,
        remainingSeconds: Math.max(0, totalAllowedSec - elapsedSeconds),
        totalQuestions: evalResult.totalQuestions,
        correctCount: evalResult.correctCount,
        incorrectCount: evalResult.incorrectCount,
        unattemptedCount: evalResult.unattemptedCount,
        score: evalResult.score,
        maxScore: evalResult.maxScore,
        percentage: evalResult.percentage,
        sectionBreakdown: JSON.stringify(evalResult.sectionBreakdown),
      },
    });
  });

  return NextResponse.json({
    ok: true,
    attemptId: id,
    score: evalResult.score,
    maxScore: evalResult.maxScore,
    percentage: evalResult.percentage,
  });
}
