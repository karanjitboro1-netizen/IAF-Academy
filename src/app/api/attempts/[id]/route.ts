import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { safeParseOptions } from "@/lib/constants";
import { evaluateAttempt } from "@/lib/evaluator";

async function finalizeAttempt(attemptId: string) {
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
  if (!attempt) return null;
  if (attempt.status === "COMPLETED") return attempt;

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));
  const evalResult = evaluateAttempt(
    attempt.exam.questions.map((eq) => ({
      questionId: eq.questionId,
      subject: eq.question.subject,
      sectionName: eq.sectionName,
      correctOption: eq.question.correctOption,
      selectedOption: answerMap.get(eq.questionId)?.selectedOption ?? null,
    })),
    attempt.exam.marksPerCorrect,
    attempt.exam.negativeMarks
  );

  const elapsedSeconds = Math.min(
    attempt.exam.durationMinutes * 60,
    Math.max(0, Math.round((Date.now() - attempt.startedAt.getTime()) / 1000))
  );

  await prisma.$transaction(async (tx) => {
    for (const r of evalResult.itemResults) {
      await tx.attemptAnswer.updateMany({
        where: { attemptId, questionId: r.questionId },
        data: { isCorrect: r.isCorrect },
      });
    }
    await tx.testAttempt.update({
      where: { id: attemptId },
      data: {
        status: "COMPLETED",
        submittedAt: new Date(),
        remainingSeconds: Math.max(
          0,
          attempt.exam.durationMinutes * 60 - elapsedSeconds
        ),
        timeSpentSeconds: elapsedSeconds,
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

  return prisma.testAttempt.findUnique({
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
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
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

  if (!attempt) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }

  // Auto-submit if time expired while in progress
  if (
    attempt.status === "IN_PROGRESS" &&
    Date.now() >= attempt.expiresAt.getTime()
  ) {
    attempt = await finalizeAttempt(attempt.id);
    if (!attempt) {
      return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
    }
  }

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));
  const isCompleted = attempt.status === "COMPLETED";
  const serverRemaining = isCompleted
    ? 0
    : Math.max(0, Math.floor((attempt.expiresAt.getTime() - Date.now()) / 1000));

  const questions = attempt.exam.questions.map((eq, index) => {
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
      answerStatus: ans?.status ?? "NOT_VISITED",
      timeSpentSeconds: ans?.timeSpentSeconds ?? 0,
      ...(isCompleted
        ? {
            correctOption: eq.question.correctOption,
            isCorrect: ans?.isCorrect ?? null,
            explanationEn: eq.question.explanationEn,
            explanationHi: eq.question.explanationHi,
          }
        : {}),
    };
  });

  let sectionBreakdown = [];
  if (attempt.sectionBreakdown) {
    try {
      sectionBreakdown = JSON.parse(attempt.sectionBreakdown);
    } catch {
      sectionBreakdown = [];
    }
  }

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      examId: attempt.examId,
      candidateName: attempt.candidateName,
      status: attempt.status,
      preferredLang: attempt.preferredLang,
      startedAt: attempt.startedAt,
      submittedAt: attempt.submittedAt,
      expiresAt: attempt.expiresAt,
      remainingSeconds: serverRemaining,
      timeSpentSeconds: attempt.timeSpentSeconds,
      currentQuestionIndex: attempt.currentQuestionIndex,
      totalQuestions: attempt.totalQuestions,
      correctCount: attempt.correctCount,
      incorrectCount: attempt.incorrectCount,
      unattemptedCount: attempt.unattemptedCount,
      score: attempt.score,
      maxScore: attempt.maxScore,
      percentage: attempt.percentage,
      sectionBreakdown,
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
    questions,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let body: {
    currentQuestionIndex?: number;
    preferredLang?: string;
    remainingSeconds?: number;
    answer?: {
      questionId: string;
      selectedOption: number | null;
      status: string;
      timeSpentSeconds?: number;
    };
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const attempt = await prisma.testAttempt.findUnique({ where: { id } });
  if (!attempt) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }
  if (attempt.status !== "IN_PROGRESS") {
    return NextResponse.json(
      { error: "Attempt already completed" },
      { status: 409 }
    );
  }

  if (Date.now() >= attempt.expiresAt.getTime()) {
    await finalizeAttempt(id);
    return NextResponse.json({ expired: true, status: "COMPLETED" });
  }

  await prisma.$transaction(async (tx) => {
    await tx.testAttempt.update({
      where: { id },
      data: {
        ...(typeof body.currentQuestionIndex === "number"
          ? { currentQuestionIndex: body.currentQuestionIndex }
          : {}),
        ...(body.preferredLang
          ? { preferredLang: body.preferredLang }
          : {}),
        ...(typeof body.remainingSeconds === "number"
          ? { remainingSeconds: Math.max(0, body.remainingSeconds) }
          : {}),
      },
    });

    if (body.answer?.questionId) {
      await tx.attemptAnswer.upsert({
        where: {
          attemptId_questionId: {
            attemptId: id,
            questionId: body.answer.questionId,
          },
        },
        update: {
          selectedOption: body.answer.selectedOption,
          status: body.answer.status,
          ...(typeof body.answer.timeSpentSeconds === "number"
            ? { timeSpentSeconds: body.answer.timeSpentSeconds }
            : {}),
        },
        create: {
          attemptId: id,
          questionId: body.answer.questionId,
          selectedOption: body.answer.selectedOption,
          status: body.answer.status,
          timeSpentSeconds: body.answer.timeSpentSeconds ?? 0,
        },
      });
    }
  });

  return NextResponse.json({ ok: true });
}
