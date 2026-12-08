import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { evaluateAttempt } from "@/lib/evaluator";

export async function POST(request: Request) {
  let body: { examId?: string; forceNew?: boolean; preferredLang?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const examId = body.examId;
  if (!examId) {
    return NextResponse.json({ error: "examId is required" }, { status: 400 });
  }

  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: {
      questions: {
        include: { question: true },
        orderBy: { orderIndex: "asc" },
      },
    },
  });

  if (!exam || !exam.isPublished || exam.questions.length === 0) {
    return NextResponse.json(
      { error: "Exam not found or has no questions" },
      { status: 404 }
    );
  }

  const existingInProgress = await prisma.testAttempt.findFirst({
    where: { examId: exam.id, status: "IN_PROGRESS" },
    include: {
      answers: true,
    },
    orderBy: { startedAt: "desc" },
  });

  if (existingInProgress) {
    const isExpired = Date.now() >= existingInProgress.expiresAt.getTime();
    if (!isExpired && !body.forceNew) {
      return NextResponse.json({
        attemptId: existingInProgress.id,
        resumed: true,
      });
    }

    // Finalize previous expired or superseded attempt cleanly
    const answerMap = new Map(
      existingInProgress.answers.map((a) => [a.questionId, a])
    );
    const evalResult = evaluateAttempt(
      exam.questions.map((eq) => ({
        questionId: eq.questionId,
        subject: eq.question.subject,
        sectionName: eq.sectionName,
        correctOption: eq.question.correctOption,
        selectedOption: answerMap.get(eq.questionId)?.selectedOption ?? null,
      })),
      exam.marksPerCorrect,
      exam.negativeMarks
    );

    await prisma.$transaction(async (tx) => {
      for (const r of evalResult.itemResults) {
        await tx.attemptAnswer.updateMany({
          where: {
            attemptId: existingInProgress.id,
            questionId: r.questionId,
          },
          data: { isCorrect: r.isCorrect },
        });
      }
      await tx.testAttempt.update({
        where: { id: existingInProgress.id },
        data: {
          status: "COMPLETED",
          submittedAt: new Date(),
          remainingSeconds: 0,
          timeSpentSeconds: exam.durationMinutes * 60,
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
  }

  const setting = await prisma.siteSetting.findUnique({
    where: { id: "default" },
  });

  const now = new Date();
  const durationSeconds = exam.durationMinutes * 60;
  const expiresAt = new Date(now.getTime() + durationSeconds * 1000);
  const preferredLang =
    body.preferredLang === "hi" || body.preferredLang === "both"
      ? body.preferredLang
      : setting?.defaultLanguage || "en";

  const attempt = await prisma.testAttempt.create({
    data: {
      examId: exam.id,
      candidateName: setting?.cadetName || "Cadet",
      status: "IN_PROGRESS",
      preferredLang,
      startedAt: now,
      expiresAt,
      remainingSeconds: durationSeconds,
      totalQuestions: exam.questions.length,
      maxScore: Number((exam.questions.length * exam.marksPerCorrect).toFixed(2)),
      answers: {
        create: exam.questions.map((eq) => ({
          questionId: eq.questionId,
          status: "NOT_VISITED",
        })),
      },
    },
  });

  return NextResponse.json({ attemptId: attempt.id, resumed: false });
}
